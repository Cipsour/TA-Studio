import { Router, type Request, type Response, type NextFunction } from "express";
import {
  AdminAskInputSchema,
  AdminCreateQuoteInputSchema,
  AdminLoginInputSchema,
  AdminManualAnalysisInputSchema,
  AdminRejectInputSchema,
  calculateExtraRoundPrice,
  estimatePrice,
  formatVnd,
  IdeaSummarySchema,
  includedRoundsForPackage,
  PACKAGE_LABELS,
  RequestStatusSchema,
  transition,
  type RequestStatus,
} from "@ta-studio/shared";
import { prisma } from "../db.js";
import { getEnv, isDatabaseConfigured } from "../env.js";
import { generateAiAnalysis, getMonthlyAiSpendUsd } from "../lib/ai.js";
import {
  signSessionCookie,
  verifyPassword,
  verifySessionCookie,
} from "../lib/crypto.js";
import { sendRejectEmail } from "../lib/email.js";
import { deliveryAdminRouter } from "./delivery.js";

export const adminRouter = Router();

const COOKIE_NAME = "ta_admin";
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;

const loginAttempts = new Map<string, { count: number; resetAt: number }>();

interface AuthedRequest extends Request {
  admin?: { adminId: string; email: string };
}

function getClientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return req.socket.remoteAddress || "unknown";
}

function requireCsrfHeader(req: Request, res: Response, next: NextFunction): void {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    const header = req.headers["x-requested-with"];
    if (header !== "XMLHttpRequest" && header !== "ta-studio") {
      res.status(403).json({
        error: {
          code: "CSRF_REQUIRED",
          message: "Thiếu header bảo vệ CSRF (X-Requested-With).",
        },
      });
      return;
    }
  }
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = req.cookies?.[COOKIE_NAME];
  if (typeof token !== "string") {
    res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "Vui lòng đăng nhập quản trị.",
      },
    });
    return;
  }

  const verified = verifySessionCookie(token, getEnv().SESSION_SECRET);
  if (!verified) {
    res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
      },
    });
    return;
  }

  req.admin = { adminId: verified.adminId, email: verified.email };
  next();
}

function requireDb(res: Response): boolean {
  if (!isDatabaseConfigured()) {
    res.status(503).json({
      error: {
        code: "DB_NOT_CONFIGURED",
        message: "Chưa cấu hình DATABASE_URL.",
      },
    });
    return false;
  }
  return true;
}

adminRouter.use(requireCsrfHeader);

// A1: POST /api/v1/admin/login
adminRouter.post(
  "/login",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!requireDb(res)) return;
      const ip = getClientIp(req);
      const now = Date.now();
      const attempt = loginAttempts.get(ip);

      if (attempt && attempt.resetAt > now && attempt.count >= MAX_LOGIN_ATTEMPTS) {
        res.status(429).json({
          error: {
            code: "LOGIN_LOCKED",
            message:
              "Bạn đã nhập sai quá 5 lần. Vui lòng đợi 15 phút rồi thử lại.",
          },
        });
        return;
      }

      const parsed = AdminLoginInputSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Thông tin đăng nhập chưa hợp lệ.",
          },
        });
        return;
      }

      const admin = await prisma.adminUser.findUnique({
        where: { email: parsed.data.email.toLowerCase() },
      });

      const ok = admin
        ? await verifyPassword(admin.passwordHash, parsed.data.password)
        : false;

      if (!admin || !ok) {
        const nextCount =
          attempt && attempt.resetAt > now ? attempt.count + 1 : 1;
        loginAttempts.set(ip, {
          count: nextCount,
          resetAt: attempt && attempt.resetAt > now ? attempt.resetAt : now + LOGIN_WINDOW_MS,
        });
        res.status(401).json({
          error: {
            code: "INVALID_CREDENTIALS",
            message: "Email hoặc mật khẩu không đúng.",
          },
        });
        return;
      }

      loginAttempts.delete(ip);
      const env = getEnv();
      const cookieVal = signSessionCookie(
        {
          adminId: admin.id,
          email: admin.email,
          exp: now + 7 * 24 * 60 * 60 * 1000,
        },
        env.SESSION_SECRET,
      );

      res.cookie(COOKIE_NAME, cookieVal, {
        httpOnly: true,
        secure: env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: "/",
      });

      res.json({ ok: true, email: admin.email });
    } catch (err) {
      next(err);
    }
  },
);

// A2: POST /api/v1/admin/logout
adminRouter.post("/logout", (_req: Request, res: Response) => {
  res.clearCookie(COOKIE_NAME, { path: "/" });
  res.json({ ok: true });
});

// Tất cả route phía dưới yêu cầu đăng nhập admin
adminRouter.use(requireAdmin);

// A3: GET /api/v1/admin/me
adminRouter.get("/me", (req: AuthedRequest, res: Response) => {
  res.json({ admin: req.admin });
});

// A18: GET /api/v1/admin/ai-usage?month=YYYY-MM
adminRouter.get(
  "/ai-usage",
  async (req: AuthedRequest, res: Response, next: NextFunction) => {
    try {
      if (!requireDb(res)) return;
      const monthParam =
        typeof req.query.month === "string" ? req.query.month : "";
      let targetDate = new Date();
      if (/^\d{4}-\d{2}$/.test(monthParam)) {
        const [y, m] = monthParam.split("-").map(Number);
        if (y && m && m >= 1 && m <= 12) {
          targetDate = new Date(Date.UTC(y, m - 1, 1));
        }
      }

      const start = new Date(
        Date.UTC(targetDate.getUTCFullYear(), targetDate.getUTCMonth(), 1),
      );
      const end = new Date(
        Date.UTC(targetDate.getUTCFullYear(), targetDate.getUTCMonth() + 1, 1),
      );

      const [budget, byPurpose] = await Promise.all([
        getMonthlyAiSpendUsd(targetDate),
        prisma.aiUsage.groupBy({
          by: ["purpose"],
          where: { createdAt: { gte: start, lt: end } },
          _sum: { costMicroUsd: true, inputTokens: true, outputTokens: true },
          _count: { id: true },
        }),
      ]);

      res.json({
        month: `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, "0")}`,
        spentUsd: Number(budget.spentUsd.toFixed(4)),
        capUsd: budget.capUsd,
        capped: budget.capped,
        byPurpose: byPurpose.map((p) => ({
          purpose: p.purpose,
          calls: p._count.id,
          inputTokens: p._sum.inputTokens ?? 0,
          outputTokens: p._sum.outputTokens ?? 0,
          costUsd: Number(((p._sum.costMicroUsd ?? 0) / 1_000_000).toFixed(4)),
        })),
      });
    } catch (err) {
      next(err);
    }
  },
);

// A4: GET /api/v1/admin/requests?status=&group=&page=
adminRouter.get(
  "/requests",
  async (req: AuthedRequest, res: Response, next: NextFunction) => {
    try {
      if (!requireDb(res)) return;
      const statusParam =
        typeof req.query.status === "string" ? req.query.status : "CONFIRMED";
      const page = Math.max(1, Number(req.query.page ?? 1) || 1);
      const take = 20;

      let statusFilter: RequestStatus | undefined;
      if (statusParam && statusParam !== "ALL") {
        const parsedStatus = RequestStatusSchema.safeParse(statusParam);
        if (parsedStatus.success) {
          statusFilter = parsedStatus.data;
        }
      }

      const [items, total, counts] = await Promise.all([
        prisma.projectRequest.findMany({
          where: statusFilter ? { status: statusFilter } : undefined,
          orderBy: [{ reviewDueAt: "asc" }, { createdAt: "desc" }],
          skip: (page - 1) * take,
          take,
          include: {
            customer: { select: { name: true, email: true, zalo: true } },
            analyses: { orderBy: { createdAt: "desc" }, take: 1 },
          },
        }),
        prisma.projectRequest.count({
          where: statusFilter ? { status: statusFilter } : undefined,
        }),
        prisma.projectRequest.groupBy({
          by: ["status"],
          _count: { id: true },
        }),
      ]);

      res.json({
        page,
        total,
        counts: Object.fromEntries(counts.map((c) => [c.status, c._count.id])),
        items: items.map((r) => {
          const latest = r.analyses[0];
          const screens = Array.isArray(latest?.screens) ? latest.screens : [];
          return {
            id: r.id,
            code: r.code,
            status: r.status,
            group: r.group,
            outOfScope: r.outOfScope,
            customer: r.customer,
            summary: r.summary,
            confirmedAt: r.confirmedAt,
            reviewDueAt: r.reviewDueAt,
            createdAt: r.createdAt,
            latestAnalysis: latest
              ? {
                  suggestedPackage: latest.suggestedPackage,
                  screenCount: screens.length,
                  estimatedPrice: latest.estimatedPrice,
                  source: latest.source,
                }
              : null,
          };
        }),
      });
    } catch (err) {
      next(err);
    }
  },
);

// A5: GET /api/v1/admin/requests/:id
adminRouter.get(
  "/requests/:id",
  async (req: AuthedRequest, res: Response, next: NextFunction) => {
    try {
      if (!requireDb(res)) return;
      const id = String(req.params.id ?? "");
      const request = await prisma.projectRequest.findUnique({
        where: { id },
        include: {
          customer: true,
          chatSession: {
            include: { messages: { orderBy: { createdAt: "asc" } } },
          },
          analyses: { orderBy: { createdAt: "desc" } },
          quotes: { orderBy: { createdAt: "desc" } },
          events: { orderBy: { createdAt: "desc" } },
        },
      });

      if (!request) {
        res.status(404).json({
          error: { code: "NOT_FOUND", message: "Không tìm thấy yêu cầu." },
        });
        return;
      }

      res.json({ request });
    } catch (err) {
      next(err);
    }
  },
);

// A6: POST /api/v1/admin/requests/:id/reanalyze (tối đa 3 lần)
adminRouter.post(
  "/requests/:id/reanalyze",
  async (req: AuthedRequest, res: Response, next: NextFunction) => {
    try {
      if (!requireDb(res)) return;
      const id = String(req.params.id ?? "");
      const request = await prisma.projectRequest.findUnique({
        where: { id },
        include: { _count: { select: { analyses: true } } },
      });
      if (!request) {
        res.status(404).json({
          error: { code: "NOT_FOUND", message: "Không tìm thấy yêu cầu." },
        });
        return;
      }

      if (request._count.analyses >= 4) {
        res.status(400).json({
          error: {
            code: "REANALYZE_LIMIT",
            message: "Đã đạt giới hạn phân tích lại (tối đa 3 lần).",
          },
        });
        return;
      }

      const summary = IdeaSummarySchema.parse(request.summary);
      const { analysis, source } = await generateAiAnalysis({
        requestId: request.id,
        summary,
      });
      const priceResult = estimatePrice({
        packageType: analysis.suggestedPackage,
        screenCount: analysis.screens.length,
        hasLogin: analysis.hasLogin,
        hasReport: analysis.hasReport,
      });

      const saved = await prisma.aiAnalysis.create({
        data: {
          requestId: request.id,
          suggestedPackage: analysis.suggestedPackage,
          screens: analysis.screens,
          features: analysis.features,
          hasLogin: analysis.hasLogin,
          hasReport: analysis.hasReport,
          difficulty: analysis.difficulty,
          risks: analysis.risks,
          followUpQuestions: analysis.followUpQuestions,
          estimatedPrice: priceResult.estimatedPrice,
          priceBreakdown: priceResult.breakdown.map((b) => ({
            label: b.label,
            amount: b.amount,
          })),
          source,
        },
      });

      res.json({ analysis: saved });
    } catch (err) {
      next(err);
    }
  },
);

// A7: PUT /api/v1/admin/requests/:id/analysis (thầy tự điền/sửa để tính lại giá)
adminRouter.put(
  "/requests/:id/analysis",
  async (req: AuthedRequest, res: Response, next: NextFunction) => {
    try {
      if (!requireDb(res)) return;
      const parsed = AdminManualAnalysisInputSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Dữ liệu phân tích chưa hợp lệ.",
          },
        });
        return;
      }

      const id = String(req.params.id ?? "");
      const exists = await prisma.projectRequest.findUnique({ where: { id } });
      if (!exists) {
        res.status(404).json({
          error: { code: "NOT_FOUND", message: "Không tìm thấy yêu cầu." },
        });
        return;
      }

      const priceResult = estimatePrice({
        packageType: parsed.data.suggestedPackage,
        screenCount: parsed.data.screenCount,
        hasLogin: parsed.data.hasLogin,
        hasReport: parsed.data.hasReport,
      });

      const screens = Array.from({ length: parsed.data.screenCount }, (_, idx) => ({
        name: parsed.data.screenNames?.[idx] ?? `Màn hình ${idx + 1}`,
        purpose: "Thầy tự cấu hình",
      }));

      const saved = await prisma.aiAnalysis.create({
        data: {
          requestId: id,
          suggestedPackage: parsed.data.suggestedPackage,
          screens,
          features: parsed.data.features,
          hasLogin: parsed.data.hasLogin,
          hasReport: parsed.data.hasReport,
          difficulty: parsed.data.difficulty,
          risks: parsed.data.risks,
          followUpQuestions: parsed.data.followUpQuestions,
          estimatedPrice: priceResult.estimatedPrice,
          priceBreakdown: priceResult.breakdown.map((b) => ({
            label: b.label,
            amount: b.amount,
          })),
          source: "manual",
        },
      });

      res.json({ analysis: saved });
    } catch (err) {
      next(err);
    }
  },
);

// A8: POST /api/v1/admin/requests/:id/ask
adminRouter.post(
  "/requests/:id/ask",
  async (req: AuthedRequest, res: Response, next: NextFunction) => {
    try {
      if (!requireDb(res)) return;
      const parsed = AdminAskInputSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Câu hỏi không hợp lệ.",
          },
        });
        return;
      }

      const id = String(req.params.id ?? "");
      const request = await prisma.projectRequest.findUnique({
        where: { id },
        include: { customer: true },
      });
      if (!request) {
        res.status(404).json({
          error: { code: "NOT_FOUND", message: "Không tìm thấy yêu cầu." },
        });
        return;
      }

      const nextStatus = transition(request.status, "NEED_INFO", "admin");
      const questionList = parsed.data.questions
        .map((q, i) => `${i + 1}. ${q}`)
        .join("\n");

      await prisma.$transaction([
        prisma.projectRequest.update({
          where: { id },
          data: { status: nextStatus },
        }),
        prisma.projectEvent.create({
          data: {
            requestId: id,
            fromStatus: request.status,
            toStatus: nextStatus,
            actor: "admin",
            adminId: req.admin?.adminId ?? null,
            note: questionList,
          },
        }),
      ]);

      const zaloText = [
        `Chào ${request.customer.name}, mình là Tuấn Anh (TA Studio).`,
        `Mình đã xem yêu cầu ${request.code}, nhờ bạn bổ sung nhanh mấy ý sau để mình gửi báo giá chính xác nhé:`,
        questionList,
      ].join("\n\n");

      res.json({ status: nextStatus, zaloText });
    } catch (err) {
      next(err);
    }
  },
);

// A9: POST /api/v1/admin/requests/:id/reject
adminRouter.post(
  "/requests/:id/reject",
  async (req: AuthedRequest, res: Response, next: NextFunction) => {
    try {
      if (!requireDb(res)) return;
      const parsed = AdminRejectInputSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Vui lòng nhập lý do từ chối.",
          },
        });
        return;
      }

      const id = String(req.params.id ?? "");
      const request = await prisma.projectRequest.findUnique({
        where: { id },
        include: { customer: true },
      });
      if (!request) {
        res.status(404).json({
          error: { code: "NOT_FOUND", message: "Không tìm thấy yêu cầu." },
        });
        return;
      }

      const nextStatus = transition(request.status, "REJECTED", "admin");
      await prisma.$transaction([
        prisma.projectRequest.update({
          where: { id },
          data: { status: nextStatus, rejectReason: parsed.data.reason },
        }),
        prisma.projectEvent.create({
          data: {
            requestId: id,
            fromStatus: request.status,
            toStatus: nextStatus,
            actor: "admin",
            adminId: req.admin?.adminId ?? null,
            note: parsed.data.reason,
          },
        }),
      ]);

      await sendRejectEmail({
        to: request.customer.email,
        customerName: request.customer.name,
        projectCode: request.code,
        reason: parsed.data.reason,
      });

      res.json({ status: nextStatus });
    } catch (err) {
      next(err);
    }
  },
);

// A10: POST /api/v1/admin/requests/:id/quotes (Đợt 1: lưu báo giá & trả mẫu tin Zalo để chép)
adminRouter.post(
  "/requests/:id/quotes",
  async (req: AuthedRequest, res: Response, next: NextFunction) => {
    try {
      if (!requireDb(res)) return;
      const parsed = AdminCreateQuoteInputSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Dữ liệu báo giá chưa hợp lệ.",
          },
        });
        return;
      }

      const id = String(req.params.id ?? "");
      const request = await prisma.projectRequest.findUnique({
        where: { id },
        include: { customer: true },
      });
      if (!request) {
        res.status(404).json({
          error: { code: "NOT_FOUND", message: "Không tìm thấy yêu cầu." },
        });
        return;
      }

      if (request.status !== "CONFIRMED" && request.status !== "QUOTED") {
        res.status(409).json({
          error: {
            code: "QUOTE_NOT_ALLOWED",
            message: "Chỉ tạo báo giá khi yêu cầu đang chờ duyệt hoặc chờ khách trả lời báo giá.",
          },
        });
        return;
      }

      const includedRounds = includedRoundsForPackage(parsed.data.package);
      const extraRoundPrice = calculateExtraRoundPrice(parsed.data.price);
      const nextStatus =
        request.status === "CONFIRMED"
          ? transition(request.status, "QUOTED", "admin")
          : request.status;

      const [quote] = await prisma.$transaction([
        prisma.quote.create({
          data: {
            requestId: id,
            package: parsed.data.package,
            price: parsed.data.price,
            includedRounds,
            extraRoundPrice,
            deliveryDays: parsed.data.deliveryDays,
            note: parsed.data.note ?? null,
            sentAt: new Date(),
          },
        }),
        prisma.projectRequest.update({
          where: { id },
          data: { status: nextStatus },
        }),
        prisma.projectEvent.create({
          data: {
            requestId: id,
            fromStatus: request.status,
            toStatus: nextStatus,
            actor: "admin",
            adminId: req.admin?.adminId ?? null,
            note: `Tạo báo giá ${PACKAGE_LABELS[parsed.data.package]}: ${formatVnd(parsed.data.price)} (${parsed.data.deliveryDays} ngày).`,
          },
        }),
      ]);

      const zaloText = [
        `Chào ${request.customer.name}, mình là Tuấn Anh (TA Studio).`,
        `Mình đã xem kỹ yêu cầu ${request.code} và gửi báo giá dự kiến:`,
        `• Gói: ${PACKAGE_LABELS[parsed.data.package]}`,
        `• Chi phí: ${formatVnd(parsed.data.price)} (không cần đặt cọc, thanh toán 1 lần khi nghiệm thu)`,
        `• Thời gian làm: khoảng ${parsed.data.deliveryDays} ngày`,
        `• Góp ý: gồm ${includedRounds} vòng góp ý (mỗi vòng tối đa 10 mục trong 3 ngày); vượt gói ${formatVnd(extraRoundPrice)}/vòng; lỗi kỹ thuật sửa miễn phí 30 ngày.`,
        ...(parsed.data.note ? [`• Ghi chú: ${parsed.data.note}`] : []),
        `Bạn xem thấy ổn thì nhắn xác nhận để mình khoá phạm vi và bắt đầu làm ngay nhé!`,
      ].join("\n");

      res.status(201).json({ quote, status: nextStatus, zaloText });
    } catch (err) {
      next(err);
    }
  },
);

// Đợt 2 (A11, A13–A17 và GET /requests/:id/flow): xem routes/delivery.ts
adminRouter.use(deliveryAdminRouter);
