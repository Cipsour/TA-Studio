import { Router, type Request, type Response, type NextFunction } from "express";
import {
  ContactFormInputSchema,
  CreateChatSessionInputSchema,
  CUSTOMER_GROUP_LABELS,
  CustomerReplyInputSchema,
  estimatePrice,
  IdeaSummarySchema,
  sanitizeSensitiveText,
  SendChatMessageInputSchema,
  transition,
  UpdateSummaryInputSchema,
  type CustomerGroup,
  type IdeaSummary,
} from "@ta-studio/shared";
import { prisma } from "../db.js";
import { getEnv, isDatabaseConfigured } from "../env.js";
import {
  generateAiAnalysis,
  generateIdeaSummary,
  generateNextChatTurn,
  getGreetingTurn,
  getMonthlyAiSpendUsd,
} from "../lib/ai.js";
import {
  encryptTrackToken,
  generateProjectCode,
  generateSecretToken,
  hashIp,
  sha256Hex,
} from "../lib/crypto.js";
import {
  sendAdminNewConfirmedEmail,
  sendConfirmationEmail,
} from "../lib/email.js";
import { verifyTurnstileToken } from "../lib/turnstile.js";
import { buildFlowView } from "./delivery.js";

export const publicRouter = Router();

function getClientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return req.socket.remoteAddress || "unknown";
}

function requireDb(res: Response): boolean {
  if (!isDatabaseConfigured()) {
    res.status(503).json({
      error: {
        code: "DB_NOT_CONFIGURED",
        message:
          "Hệ thống chưa kết nối cơ sở dữ liệu (DATABASE_URL). Vui lòng hoàn tất cấu hình trên Vercel/Neon.",
      },
    });
    return false;
  }
  return true;
}

// Health check
publicRouter.get("/health", async (_req: Request, res: Response) => {
  const env = getEnv();
  const dbConfigured = isDatabaseConfigured();
  let dbConnected = false;

  if (dbConfigured) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbConnected = true;
    } catch {
      dbConnected = false;
    }
  }

  res.json({
    ok: true,
    service: "ta-studio-api",
    env: env.NODE_ENV,
    db: dbConfigured ? (dbConnected ? "connected" : "error") : "not_configured",
    turnstileSiteKey: env.TURNSTILE_SITE_KEY || "",
    zaloLink: env.PUBLIC_ZALO_LINK,
  });
});

// C1: POST /api/v1/chat/sessions
publicRouter.post(
  "/chat/sessions",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!requireDb(res)) return;
      const env = getEnv();
      const parsed = CreateChatSessionInputSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ.",
          },
        });
        return;
      }

      const clientIp = getClientIp(req);
      const turnstileOk = await verifyTurnstileToken(
        parsed.data.turnstileToken,
        clientIp,
      );
      if (!turnstileOk) {
        res.status(400).json({
          error: {
            code: "TURNSTILE_FAILED",
            message: "Xác minh chống spam chưa thành công. Vui lòng thử lại.",
          },
        });
        return;
      }

      const ipHash = hashIp(clientIp, env.SESSION_SECRET);
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      const recentCount = await prisma.chatSession.count({
        where: { ipHash, createdAt: { gte: oneHourAgo } },
      });

      if (recentCount >= 5) {
        res.status(429).json({
          error: {
            code: "RATE_LIMITED",
            message:
              "Bạn đã mở tối đa 5 phiên trò chuyện trong 1 giờ. Vui lòng thử lại sau hoặc nhắn trực tiếp qua Zalo.",
          },
        });
        return;
      }

      const budget = await getMonthlyAiSpendUsd();
      const aiDisabled = budget.capped || !env.ANTHROPIC_API_KEY;
      const sessionToken = generateSecretToken(16);
      const tokenHash = sha256Hex(sessionToken);
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      const greeting = getGreetingTurn(parsed.data.group ?? null);

      const session = await prisma.chatSession.create({
        data: {
          tokenHash,
          group: parsed.data.group ?? null,
          aiDisabled,
          ipHash,
          expiresAt,
          messages: {
            create: {
              role: "ASSISTANT",
              content: greeting.content,
              suggestions: greeting.suggestions,
              topic: greeting.topic,
            },
          },
        },
        include: {
          messages: { orderBy: { createdAt: "asc" } },
        },
      });

      res.status(201).json({
        sessionToken,
        group: session.group,
        turnCount: session.turnCount,
        maxTurns: env.AI_MAX_TURNS,
        summary: session.summary,
        messages: session.messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          suggestions: m.suggestions,
          topic: m.topic,
          redacted: m.redacted,
          createdAt: m.createdAt,
        })),
      });
    } catch (err) {
      next(err);
    }
  },
);

// C2: GET /api/v1/chat/sessions/:sessionToken
publicRouter.get(
  "/chat/sessions/:sessionToken",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!requireDb(res)) return;
      const token = String(req.params.sessionToken ?? "");
      const tokenHash = sha256Hex(token);
      const session = await prisma.chatSession.findUnique({
        where: { tokenHash },
        include: {
          messages: { orderBy: { createdAt: "asc" } },
          request: { select: { code: true, status: true } },
        },
      });

      if (!session) {
        res.status(404).json({
          error: {
            code: "SESSION_NOT_FOUND",
            message: "Không tìm thấy phiên trò chuyện hoặc nháp đã hết hạn.",
          },
        });
        return;
      }

      if (session.expiresAt < new Date() && !session.request) {
        res.status(410).json({
          error: {
            code: "SESSION_EXPIRED",
            message:
              "Bản nháp trò chuyện đã quá 7 ngày. Bạn có thể bắt đầu cuộc trò chuyện mới.",
          },
        });
        return;
      }

      res.json({
        group: session.group,
        turnCount: session.turnCount,
        maxTurns: getEnv().AI_MAX_TURNS,
        summary: session.summary,
        submitted: Boolean(session.request),
        projectCode: session.request?.code ?? null,
        messages: session.messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          suggestions: m.suggestions,
          topic: m.topic,
          redacted: m.redacted,
          createdAt: m.createdAt,
        })),
      });
    } catch (err) {
      next(err);
    }
  },
);

// C3: POST /api/v1/chat/sessions/:sessionToken/messages
publicRouter.post(
  "/chat/sessions/:sessionToken/messages",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!requireDb(res)) return;
      const env = getEnv();
      const parsed = SendChatMessageInputSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Tin nhắn không hợp lệ.",
          },
        });
        return;
      }

      const tokenHash = sha256Hex(String(req.params.sessionToken ?? ""));
      const session = await prisma.chatSession.findUnique({
        where: { tokenHash },
        include: {
          messages: { orderBy: { createdAt: "asc" } },
          request: { select: { id: true } },
        },
      });

      if (!session) {
        res.status(404).json({
          error: {
            code: "SESSION_NOT_FOUND",
            message: "Không tìm thấy phiên trò chuyện.",
          },
        });
        return;
      }

      if (session.request) {
        res.status(409).json({
          error: {
            code: "ALREADY_SUBMITTED",
            message: "Phiên trò chuyện này đã được gửi yêu cầu trước đó.",
          },
        });
        return;
      }

      if (session.turnCount >= env.AI_MAX_TURNS) {
        res.status(400).json({
          error: {
            code: "MAX_TURNS_REACHED",
            message:
              "Bạn đã dùng đủ 10 lượt hỏi. Vui lòng xem thẻ tóm tắt bên dưới để gửi yêu cầu.",
          },
        });
        return;
      }

      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      const recentMsgs = await prisma.chatMessage.count({
        where: {
          sessionId: session.id,
          role: "USER",
          createdAt: { gte: oneHourAgo },
        },
      });
      if (recentMsgs >= 30) {
        res.status(429).json({
          error: {
            code: "RATE_LIMITED",
            message: "Bạn gửi tin quá nhanh. Vui lòng đợi một lát rồi thử lại.",
          },
        });
        return;
      }

      // Lọc dữ liệu nhạy cảm TRƯỚC KHI lưu
      const clean = sanitizeSensitiveText(parsed.data.text);

      // Tự suy ra nhóm khách nếu chưa chọn ở câu 1
      let inferredGroup: CustomerGroup | null = session.group;
      if (!inferredGroup) {
        const lower = clean.sanitized.toLowerCase();
        if (/giáo viên|thầy|cô|học sinh|trung tâm|lớp/.test(lower)) {
          inferredGroup = "TEACHER";
        } else if (/cửa hàng|quán|tạp hoá|tạp hóa|tiệm|hộ kinh doanh/.test(lower)) {
          inferredGroup = "SHOP";
        } else if (/online|bán hàng|đặc sản|ctv|cộng tác viên/.test(lower)) {
          inferredGroup = "ONLINE_SELLER";
        } else if (/cá nhân|hội nhóm|clb|quỹ/.test(lower)) {
          inferredGroup = "PERSONAL";
        }
      }

      const nextTurnCount = session.turnCount + 1;
      const userMsg = await prisma.chatMessage.create({
        data: {
          sessionId: session.id,
          role: "USER",
          content: clean.sanitized,
          suggestions: [],
          redacted: clean.redacted,
          topic: Math.min(6, nextTurnCount + (session.group ? 1 : 0)),
        },
      });

      const history = [
        ...session.messages.map((m) => ({
          role: (m.role === "USER" ? "user" : "assistant") as "user" | "assistant",
          content: m.content,
        })),
        { role: "user" as const, content: clean.sanitized },
      ];

      const overTokenLimit = session.tokenUsed >= env.AI_MAX_TOKENS_PER_SESSION;
      const aiReply = await generateNextChatTurn({
        sessionId: session.id,
        group: inferredGroup,
        history,
        userTurnCount: nextTurnCount,
        aiDisabled: session.aiDisabled || overTokenLimit,
      });

      const assistantMsg = await prisma.chatMessage.create({
        data: {
          sessionId: session.id,
          role: "ASSISTANT",
          content: aiReply.turn.reply,
          suggestions: aiReply.turn.suggestions,
          topic: aiReply.turn.topic,
        },
      });

      let summary: IdeaSummary | null = null;
      if (aiReply.turn.done || nextTurnCount >= env.AI_MAX_TURNS) {
        summary = await generateIdeaSummary({
          sessionId: session.id,
          group: inferredGroup,
          history: [
            ...history,
            { role: "assistant", content: aiReply.turn.reply },
          ],
          aiDisabled: session.aiDisabled || aiReply.usedFallback,
        });
      }

      await prisma.chatSession.update({
        where: { id: session.id },
        data: {
          group: inferredGroup,
          turnCount: nextTurnCount,
          tokenUsed: session.tokenUsed + aiReply.tokensUsed,
          aiDisabled: session.aiDisabled || overTokenLimit,
          ...(summary ? { summary, missing: summary.missing } : {}),
        },
      });

      res.json({
        userMessage: {
          id: userMsg.id,
          role: userMsg.role,
          content: userMsg.content,
          redacted: userMsg.redacted,
          createdAt: userMsg.createdAt,
        },
        assistantMessage: {
          id: assistantMsg.id,
          role: assistantMsg.role,
          content: assistantMsg.content,
          suggestions: assistantMsg.suggestions,
          topic: assistantMsg.topic,
          createdAt: assistantMsg.createdAt,
        },
        redactedCategories: clean.categories,
        turnCount: nextTurnCount,
        maxTurns: env.AI_MAX_TURNS,
        done: Boolean(summary),
        summary,
      });
    } catch (err) {
      next(err);
    }
  },
);

// C4: PUT /api/v1/chat/sessions/:sessionToken/summary
publicRouter.put(
  "/chat/sessions/:sessionToken/summary",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!requireDb(res)) return;
      const parsed = UpdateSummaryInputSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Tóm tắt chưa hợp lệ.",
          },
        });
        return;
      }

      const tokenHash = sha256Hex(String(req.params.sessionToken ?? ""));
      const session = await prisma.chatSession.findUnique({
        where: { tokenHash },
      });
      if (!session) {
        res.status(404).json({
          error: {
            code: "SESSION_NOT_FOUND",
            message: "Không tìm thấy phiên trò chuyện.",
          },
        });
        return;
      }

      // Lọc nhạy cảm lại trên các trường khách tự sửa
      const sanitizedSummary: IdeaSummary = {
        roleAndDomain: sanitizeSensitiveText(parsed.data.roleAndDomain).sanitized,
        painPoint: sanitizeSensitiveText(parsed.data.painPoint).sanitized,
        desiredTool: sanitizeSensitiveText(parsed.data.desiredTool).sanitized,
        usersAndDevices: sanitizeSensitiveText(parsed.data.usersAndDevices).sanitized,
        referenceSample: sanitizeSensitiveText(parsed.data.referenceSample).sanitized,
        deadlineAndBudget: sanitizeSensitiveText(parsed.data.deadlineAndBudget).sanitized,
        missing: parsed.data.missing,
        outOfScope: parsed.data.outOfScope,
      };

      await prisma.chatSession.update({
        where: { id: session.id },
        data: { summary: sanitizedSummary, missing: sanitizedSummary.missing },
      });

      res.json({ summary: sanitizedSummary });
    } catch (err) {
      next(err);
    }
  },
);

// C5: POST /api/v1/chat/sessions/:sessionToken/submit
publicRouter.post(
  "/chat/sessions/:sessionToken/submit",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!requireDb(res)) return;
      const env = getEnv();
      const parsed = ContactFormInputSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Thông tin liên hệ chưa hợp lệ.",
          },
        });
        return;
      }

      const tokenHash = sha256Hex(String(req.params.sessionToken ?? ""));
      const session = await prisma.chatSession.findUnique({
        where: { tokenHash },
        include: {
          messages: { orderBy: { createdAt: "asc" } },
          request: { select: { id: true, code: true } },
        },
      });

      if (!session) {
        res.status(404).json({
          error: {
            code: "SESSION_NOT_FOUND",
            message: "Không tìm thấy phiên trò chuyện.",
          },
        });
        return;
      }

      if (session.request) {
        res.status(409).json({
          error: {
            code: "ALREADY_SUBMITTED",
            message: `Yêu cầu ${session.request.code} đã được gửi trước đó.`,
          },
        });
        return;
      }

      let summary: IdeaSummary;
      const existingSummary = IdeaSummarySchema.safeParse(session.summary);
      if (existingSummary.success) {
        summary = existingSummary.data;
      } else {
        summary = await generateIdeaSummary({
          sessionId: session.id,
          group: session.group,
          history: session.messages.map((m) => ({
            role: m.role === "USER" ? "user" : "assistant",
            content: m.content,
          })),
          aiDisabled: session.aiDisabled,
        });
      }

      const nextStatus = transition("CHATTING", "PENDING_EMAIL", "customer");
      const projectToken = generateSecretToken(16);
      const emailToken = generateSecretToken(16);
      const code = generateProjectCode();
      const group: CustomerGroup = session.group ?? "PERSONAL";

      const customer = await prisma.customer.create({
        data: {
          name: parsed.data.name,
          email: parsed.data.email.toLowerCase(),
          zalo: parsed.data.zalo ? parsed.data.zalo : null,
          consentAt: new Date(),
        },
      });

      const request = await prisma.projectRequest.create({
        data: {
          code,
          trackTokenHash: sha256Hex(projectToken),
          trackTokenEnc: encryptTrackToken(projectToken, env.SESSION_SECRET),
          status: nextStatus,
          group,
          customerId: customer.id,
          chatSessionId: session.id,
          summary,
          outOfScope: summary.outOfScope,
          emailTokens: {
            create: {
              purpose: "EMAIL_CONFIRM",
              tokenHash: sha256Hex(emailToken),
              expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            },
          },
          events: {
            create: {
              fromStatus: "CHATTING",
              toStatus: nextStatus,
              actor: "customer",
              note: "Khách gửi bản yêu cầu và chờ xác nhận email.",
            },
          },
        },
      });

      // Chạy phân tích AI + tính giá trước khi trả response (an toàn trên Vercel Serverless)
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

      await prisma.aiAnalysis.create({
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

      const baseUrl = env.PUBLIC_BASE_URL.replace(/\/$/, "");
      const confirmUrl = `${baseUrl}/xac-nhan/${emailToken}`;
      const trackUrl = `${baseUrl}/du-an/${projectToken}`;

      const emailResult = await sendConfirmationEmail({
        to: customer.email,
        customerName: customer.name,
        projectCode: code,
        confirmUrl,
        trackUrl,
        summary,
      });

      res.status(201).json({
        projectCode: code,
        projectToken,
        trackUrl,
        emailDelivered: emailResult.delivered,
        // Chỉ dev/test: chưa cấu hình Resend thì trả link xác nhận để thử ngay. Production không bao giờ trả.
        ...(env.NODE_ENV !== "production" && emailResult.provider === "console"
          ? { previewConfirmUrl: confirmUrl }
          : {}),
      });
    } catch (err) {
      next(err);
    }
  },
);

// C6: GET /api/v1/confirm/:emailToken (KHÔNG đổi trạng thái — tránh bộ quét email)
publicRouter.get(
  "/confirm/:emailToken",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!requireDb(res)) return;
      const tokenHash = sha256Hex(String(req.params.emailToken ?? ""));
      const record = await prisma.emailToken.findUnique({
        where: { tokenHash },
        include: {
          request: {
            include: { customer: { select: { name: true, email: true } } },
          },
        },
      });

      if (!record) {
        res.status(404).json({
          error: {
            code: "TOKEN_INVALID",
            message: "Liên kết xác nhận không hợp lệ.",
          },
        });
        return;
      }

      const now = new Date();
      const state = record.usedAt
        ? "used"
        : record.expiresAt < now
          ? "expired"
          : "valid";

      res.json({
        state,
        projectCode: record.request.code,
        customerName: record.request.customer.name,
        summary: record.request.summary,
        status: record.request.status,
      });
    } catch (err) {
      next(err);
    }
  },
);

// C7: POST /api/v1/confirm/:emailToken (bấm nút mới tính xác nhận)
publicRouter.post(
  "/confirm/:emailToken",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!requireDb(res)) return;
      const tokenHash = sha256Hex(String(req.params.emailToken ?? ""));
      const record = await prisma.emailToken.findUnique({
        where: { tokenHash },
        include: {
          request: {
            include: { customer: { select: { name: true } } },
          },
        },
      });

      if (!record) {
        res.status(404).json({
          error: {
            code: "TOKEN_INVALID",
            message: "Liên kết xác nhận không hợp lệ.",
          },
        });
        return;
      }

      if (record.usedAt) {
        res.json({
          alreadyConfirmed: true,
          projectCode: record.request.code,
          status: record.request.status,
        });
        return;
      }

      if (record.expiresAt < new Date()) {
        res.status(410).json({
          error: {
            code: "TOKEN_EXPIRED",
            message:
              "Liên kết xác nhận đã quá hạn 7 ngày. Hãy mở link theo dõi để gửi lại email xác nhận mới.",
          },
        });
        return;
      }

      const nextStatus = transition(
        record.request.status,
        "CONFIRMED",
        "customer",
      );
      const confirmedAt = new Date();
      const reviewDueAt = new Date(confirmedAt.getTime() + 48 * 60 * 60 * 1000);

      await prisma.$transaction([
        prisma.emailToken.update({
          where: { id: record.id },
          data: { usedAt: confirmedAt },
        }),
        prisma.projectRequest.update({
          where: { id: record.requestId },
          data: {
            status: nextStatus,
            confirmedAt,
            reviewDueAt,
            lastCustomerActivityAt: confirmedAt,
          },
        }),
        prisma.projectEvent.create({
          data: {
            requestId: record.requestId,
            fromStatus: record.request.status,
            toStatus: nextStatus,
            actor: "customer",
            note: "Khách đã bấm nút xác nhận qua email.",
          },
        }),
      ]);

      const baseUrl = getEnv().PUBLIC_BASE_URL.replace(/\/$/, "");
      await sendAdminNewConfirmedEmail({
        projectCode: record.request.code,
        customerName: record.request.customer.name,
        groupLabel: CUSTOMER_GROUP_LABELS[record.request.group],
        adminUrl: `${baseUrl}/admin/yeu-cau/${record.requestId}`,
      });

      res.json({
        confirmed: true,
        projectCode: record.request.code,
        status: nextStatus,
        reviewDueAt,
      });
    } catch (err) {
      next(err);
    }
  },
);

// C8: POST /api/v1/projects/:projectToken/resend-email
publicRouter.post(
  "/projects/:projectToken/resend-email",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!requireDb(res)) return;
      const projectToken = String(req.params.projectToken ?? "");
      const request = await prisma.projectRequest.findUnique({
        where: { trackTokenHash: sha256Hex(projectToken) },
        include: { customer: true },
      });

      if (!request) {
        res.status(404).json({
          error: {
            code: "PROJECT_NOT_FOUND",
            message: "Không tìm thấy dự án theo liên kết này.",
          },
        });
        return;
      }

      if (request.status !== "PENDING_EMAIL") {
        res.status(409).json({
          error: {
            code: "ALREADY_CONFIRMED",
            message: "Yêu cầu này đã được xác nhận rồi.",
          },
        });
        return;
      }

      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const sentToday = await prisma.emailToken.count({
        where: { requestId: request.id, createdAt: { gte: oneDayAgo } },
      });
      if (sentToday >= 3) {
        res.status(429).json({
          error: {
            code: "RESEND_LIMIT",
            message:
              "Bạn đã gửi lại email tối đa 3 lần trong 24 giờ. Vui lòng kiểm tra hộp thư rác hoặc nhắn Zalo.",
          },
        });
        return;
      }

      const newEmailToken = generateSecretToken(16);
      const now = new Date();
      await prisma.$transaction([
        prisma.emailToken.updateMany({
          where: { requestId: request.id, usedAt: null },
          data: { expiresAt: now },
        }),
        prisma.emailToken.create({
          data: {
            requestId: request.id,
            purpose: "EMAIL_CONFIRM",
            tokenHash: sha256Hex(newEmailToken),
            expiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
          },
        }),
      ]);

      const baseUrl = getEnv().PUBLIC_BASE_URL.replace(/\/$/, "");
      const confirmUrl = `${baseUrl}/xac-nhan/${newEmailToken}`;
      const trackUrl = `${baseUrl}/du-an/${projectToken}`;
      const summary = IdeaSummarySchema.parse(request.summary);

      const emailResult = await sendConfirmationEmail({
        to: request.customer.email,
        customerName: request.customer.name,
        projectCode: request.code,
        confirmUrl,
        trackUrl,
        summary,
      });

      res.json({
        sent: true,
        ...(getEnv().NODE_ENV !== "production" && emailResult.provider === "console"
          ? { previewConfirmUrl: confirmUrl }
          : {}),
      });
    } catch (err) {
      next(err);
    }
  },
);

// C9: GET /api/v1/projects/:projectToken
publicRouter.get(
  "/projects/:projectToken",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!requireDb(res)) return;
      const projectToken = String(req.params.projectToken ?? "");
      const request = await prisma.projectRequest.findUnique({
        where: { trackTokenHash: sha256Hex(projectToken) },
        include: {
          customer: { select: { name: true } },
          quotes: { orderBy: { createdAt: "desc" }, take: 1 },
          demos: {
            where: { publishedAt: { not: null } },
            orderBy: { publishedAt: "desc" },
            take: 1,
          },
          events: { orderBy: { createdAt: "desc" }, take: 10 },
        },
      });

      if (!request) {
        res.status(404).json({
          error: {
            code: "PROJECT_NOT_FOUND",
            message: "Không tìm thấy dự án. Vui lòng kiểm tra lại đường dẫn.",
          },
        });
        return;
      }

      const latestAskEvent = request.events.find(
        (e) => e.toStatus === "NEED_INFO" && e.note,
      );

      res.json({
        code: request.code,
        status: request.status,
        group: request.group,
        customerName: request.customer.name,
        summary: request.summary,
        confirmedAt: request.confirmedAt,
        reviewDueAt: request.reviewDueAt,
        rejectReason: request.rejectReason,
        pendingQuestions:
          request.status === "NEED_INFO" ? latestAskEvent?.note ?? null : null,
        latestQuote: request.quotes[0] ?? null,
        latestDemo: request.demos[0] ?? null,
        flow: await buildFlowView(request.id, "customer"),
        events: request.events.map((e) => ({
          id: e.id,
          toStatus: e.toStatus,
          actor: e.actor,
          note: e.note,
          createdAt: e.createdAt,
        })),
      });
    } catch (err) {
      next(err);
    }
  },
);

// C10: POST /api/v1/projects/:projectToken/reply (NEED_INFO -> CONFIRMED)
publicRouter.post(
  "/projects/:projectToken/reply",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!requireDb(res)) return;
      const parsed = CustomerReplyInputSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Nội dung chưa hợp lệ.",
          },
        });
        return;
      }

      const projectToken = String(req.params.projectToken ?? "");
      const request = await prisma.projectRequest.findUnique({
        where: { trackTokenHash: sha256Hex(projectToken) },
      });

      if (!request) {
        res.status(404).json({
          error: {
            code: "PROJECT_NOT_FOUND",
            message: "Không tìm thấy dự án.",
          },
        });
        return;
      }

      const nextStatus = transition(request.status, "CONFIRMED", "customer");
      const clean = sanitizeSensitiveText(parsed.data.message);
      const now = new Date();

      await prisma.$transaction([
        prisma.projectRequest.update({
          where: { id: request.id },
          data: {
            status: nextStatus,
            lastCustomerActivityAt: now,
            reviewDueAt: new Date(now.getTime() + 48 * 60 * 60 * 1000),
          },
        }),
        prisma.projectEvent.create({
          data: {
            requestId: request.id,
            fromStatus: request.status,
            toStatus: nextStatus,
            actor: "customer",
            note: `Khách trả lời thêm: ${clean.sanitized}`,
          },
        }),
      ]);

      res.json({
        status: nextStatus,
        redacted: clean.redacted,
      });
    } catch (err) {
      next(err);
    }
  },
);

// Job J1 (Vercel Cron): GET /api/v1/cron/expire-drafts
publicRouter.get(
  "/cron/expire-drafts",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const env = getEnv();
      const authHeader = req.headers.authorization;
      if (env.CRON_SECRET && authHeader !== `Bearer ${env.CRON_SECRET}`) {
        res.status(401).json({
          error: { code: "UNAUTHORIZED", message: "Cron secret không hợp lệ." },
        });
        return;
      }

      if (!requireDb(res)) return;

      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      // 1. Xoá nháp chat chưa gửi yêu cầu quá 7 ngày
      const expiredSessions = await prisma.chatSession.deleteMany({
        where: {
          expiresAt: { lt: now },
          request: null,
        },
      });

      // 2. Chuyển PENDING_EMAIL quá 30 ngày -> EXPIRED và xoá mềm Customer
      const staleRequests = await prisma.projectRequest.findMany({
        where: {
          status: "PENDING_EMAIL",
          createdAt: { lt: thirtyDaysAgo },
        },
        select: { id: true, customerId: true },
      });

      for (const reqItem of staleRequests) {
        const nextStatus = transition("PENDING_EMAIL", "EXPIRED", "system");
        await prisma.$transaction([
          prisma.projectRequest.update({
            where: { id: reqItem.id },
            data: { status: nextStatus },
          }),
          prisma.customer.update({
            where: { id: reqItem.customerId },
            data: { deletedAt: now },
          }),
          prisma.projectEvent.create({
            data: {
              requestId: reqItem.id,
              fromStatus: "PENDING_EMAIL",
              toStatus: nextStatus,
              actor: "system",
              note: "Hết hạn sau 30 ngày không xác nhận email.",
            },
          }),
        ]);
      }

      res.json({
        ok: true,
        deletedDraftSessions: expiredSessions.count,
        expiredRequests: staleRequests.length,
      });
    } catch (err) {
      next(err);
    }
  },
);
