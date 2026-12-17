import { Router, type NextFunction, type Request, type Response } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import {
  AdminAddDemoInputSchema,
  AdminConfirmPaymentInputSchema,
  AdminFeedbackKindInputSchema,
  buildSpecMarkdown,
  buildTransferNote,
  buildVietQrImageUrl,
  computeAcceptanceAmount,
  computeRoundUsage,
  feedbackDueAt,
  FeedbackSubmitInputSchema,
  IdeaSummarySchema,
  isPastDue,
  PACKAGE_LABELS,
  QuoteDeclineInputSchema,
  sanitizeSensitiveText,
  ScreenSpecSchema,
  transition,
  type ActorRole,
  type BankAccountConfig,
  type FeedbackKindValue,
  type RequestStatus,
} from "@ta-studio/shared";
import { prisma } from "../db.js";
import { getEnv, isDatabaseConfigured } from "../env.js";
import { classifyFeedbackItems } from "../lib/ai.js";
import { runDailyJobs } from "../lib/jobs.js";
import {
  decryptTrackToken,
  encryptTrackToken,
  generateSecretToken,
  sha256Hex,
} from "../lib/crypto.js";
import {
  adminNotify,
  sendAcceptedEmail,
  sendDeliveredEmail,
  sendDemoPublishedEmail,
  sendQuoteEmail,
} from "../lib/email-flow.js";

/**
 * Đợt 2: báo giá → SPEC v1 → demo → vòng góp ý → nghiệm thu → thanh toán → bàn giao.
 * Mã route theo docs/03 (C11–C15, A11, A13–A17). Logic thuần nằm ở packages/shared/src/delivery.ts.
 */

export const deliveryPublicRouter = Router();
export const deliveryAdminRouter = Router();

type Tx = Prisma.TransactionClient;

class FlowError extends Error {
  constructor(
    readonly httpStatus: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

function fail(status: number, code: string, message: string): never {
  throw new FlowError(status, code, message);
}

function handle(
  fn: (req: Request, res: Response) => Promise<void>,
): (req: Request, res: Response, next: NextFunction) => Promise<void> {
  return async (req, res, next) => {
    try {
      if (!isDatabaseConfigured()) {
        fail(503, "DB_NOT_CONFIGURED", "Chưa cấu hình cơ sở dữ liệu.");
      }
      await fn(req, res);
    } catch (err) {
      if (err instanceof FlowError) {
        res.status(err.httpStatus).json({ error: { code: err.code, message: err.message } });
        return;
      }
      next(err);
    }
  };
}

function parseBody<T>(schema: z.ZodType<T, z.ZodTypeDef, unknown>, body: unknown): T {
  const parsed = schema.safeParse(body ?? {});
  if (!parsed.success) {
    fail(400, "VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Dữ liệu chưa hợp lệ.");
  }
  return parsed.data;
}

function adminIdOf(req: Request): string | null {
  const admin = (req as Request & { admin?: { adminId: string } }).admin;
  return admin?.adminId ?? null;
}

/** Đổi trạng thái có điều kiện: chỉ ghi nếu trạng thái hiện tại vẫn là `from` (chống bấm 2 lần / chạy song song). */
async function moveStatus(
  tx: Tx,
  params: {
    requestId: string;
    from: RequestStatus;
    to: RequestStatus;
    actor: ActorRole;
    adminId?: string | null;
    note: string;
    data?: Prisma.ProjectRequestUpdateManyMutationInput;
  },
): Promise<void> {
  const to = transition(params.from, params.to, params.actor);
  const updated = await tx.projectRequest.updateMany({
    where: { id: params.requestId, status: params.from },
    data: { ...params.data, status: to },
  });
  if (updated.count === 0) {
    fail(409, "STATUS_CHANGED", "Trạng thái dự án vừa thay đổi. Vui lòng tải lại trang.");
  }
  await tx.projectEvent.create({
    data: {
      requestId: params.requestId,
      fromStatus: params.from,
      toStatus: to,
      actor: params.actor,
      adminId: params.adminId ?? null,
      note: params.note,
    },
  });
}

function baseUrl(): string {
  return getEnv().PUBLIC_BASE_URL.replace(/\/$/, "");
}

function adminUrlFor(requestId: string): string {
  return `${baseUrl()}/admin?id=${encodeURIComponent(requestId)}`;
}

/**
 * Link theo dõi để gửi trong email. Giải mã token đã lưu; nếu không có (yêu cầu cũ) hoặc giải mã hỏng
 * thì cấp token mới (link cũ hết hiệu lực) và ghi sự kiện.
 */
async function trackUrlFor(request: { id: string; status: RequestStatus; trackTokenEnc: string | null }): Promise<string> {
  const env = getEnv();
  const existing = request.trackTokenEnc ? decryptTrackToken(request.trackTokenEnc, env.SESSION_SECRET) : null;
  if (existing) return `${baseUrl()}/du-an/${existing}`;

  const token = generateSecretToken(16);
  await prisma.$transaction([
    prisma.projectRequest.update({
      where: { id: request.id },
      data: {
        trackTokenHash: sha256Hex(token),
        trackTokenEnc: encryptTrackToken(token, env.SESSION_SECRET),
      },
    }),
    prisma.projectEvent.create({
      data: {
        requestId: request.id,
        toStatus: request.status,
        actor: "system",
        note: "Cấp link theo dõi mới (link cũ hết hiệu lực).",
      },
    }),
  ]);
  return `${baseUrl()}/du-an/${token}`;
}

function bankConfig(): BankAccountConfig | null {
  const env = getEnv();
  if (!env.VIETQR_BANK_BIN || !env.VIETQR_ACCOUNT_NO || !env.VIETQR_ACCOUNT_NAME) return null;
  return {
    bankBin: env.VIETQR_BANK_BIN,
    accountNo: env.VIETQR_ACCOUNT_NO,
    accountName: env.VIETQR_ACCOUNT_NAME,
  };
}

async function findByProjectToken(token: string) {
  const request = await prisma.projectRequest.findUnique({
    where: { trackTokenHash: sha256Hex(token) },
    include: { customer: true },
  });
  if (!request) fail(404, "PROJECT_NOT_FOUND", "Không tìm thấy dự án. Vui lòng kiểm tra lại đường dẫn.");
  if (!request.trackTokenEnc) {
    // Yêu cầu tạo trước đợt 2: lưu bản mã hoá của chính token khách đang dùng để email sau không phải cấp link mới.
    const enc = encryptTrackToken(token, getEnv().SESSION_SECRET);
    await prisma.projectRequest.updateMany({ where: { id: request.id, trackTokenEnc: null }, data: { trackTokenEnc: enc } });
    return { ...request, trackTokenEnc: enc };
  }
  return request;
}

async function acceptedQuoteOf(tx: Tx | typeof prisma, requestId: string) {
  return tx.quote.findFirst({
    where: { requestId, acceptedAt: { not: null } },
    orderBy: { acceptedAt: "desc" },
  });
}

type Viewer = "customer" | "admin";

function kindOf(
  item: { aiKind: FeedbackKindValue | null; finalKind: FeedbackKindValue | null },
  viewer: Viewer,
): FeedbackKindValue | null {
  // Khách chỉ thấy loại thầy đã duyệt; phân loại của AI là thông tin nội bộ.
  return viewer === "admin" ? item.finalKind ?? item.aiKind : item.finalKind;
}

async function loadRounds(tx: Tx | typeof prisma, requestId: string) {
  return tx.feedbackRound.findMany({
    where: { requestId },
    orderBy: { number: "asc" },
    include: { items: { orderBy: [{ position: "asc" }, { id: "asc" }] } },
  });
}

/** Số vòng đã dùng, tính theo loại của thầy, chưa duyệt thì theo AI, chưa có thì coi như trong phạm vi. */
function usageFor(
  includedRounds: number,
  rounds: Awaited<ReturnType<typeof loadRounds>>,
) {
  return computeRoundUsage(
    includedRounds,
    rounds.map((r) => ({
      number: r.number,
      itemKinds: r.items.map((i) => i.finalKind ?? i.aiKind ?? null),
    })),
  );
}

/** Dữ liệu đợt 2 cho trang theo dõi (khách) và trang chi tiết (admin). */
export async function buildFlowView(requestId: string, viewer: Viewer) {
  const request = await prisma.projectRequest.findUniqueOrThrow({ where: { id: requestId } });
  const [quote, spec, rounds, demos, payment] = await Promise.all([
    acceptedQuoteOf(prisma, requestId),
    prisma.specVersion.findFirst({ where: { requestId }, orderBy: { version: "desc" } }),
    loadRounds(prisma, requestId),
    prisma.demo.findMany({
      where: viewer === "admin" ? { requestId } : { requestId, publishedAt: { not: null }, disabledAt: null },
      orderBy: { createdAt: "desc" },
    }),
    prisma.payment.findFirst({
      where: { requestId, status: { not: "CANCELLED" } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const usage = quote ? usageFor(quote.includedRounds, rounds) : null;
  const openRound = rounds.find((r) => r.status === "OPEN") ?? null;
  const now = new Date();

  return {
    acceptedQuote: quote && {
      id: quote.id,
      package: quote.package,
      packageLabel: PACKAGE_LABELS[quote.package],
      price: quote.price,
      includedRounds: quote.includedRounds,
      extraRoundPrice: quote.extraRoundPrice,
      deliveryDays: quote.deliveryDays,
      acceptedAt: quote.acceptedAt,
    },
    spec: spec && { version: spec.version, markdown: spec.markdown, lockedAt: spec.lockedAt },
    demos: demos.map((d) => ({
      id: d.id,
      url: d.url,
      label: d.label,
      publishedAt: d.publishedAt,
      ...(viewer === "admin" ? { reviewedByAdminAt: d.reviewedByAdminAt, disabledAt: d.disabledAt } : {}),
    })),
    rounds: rounds.map((r) => ({
      id: r.id,
      number: r.number,
      status: r.status,
      dueAt: r.dueAt,
      submittedAt: r.submittedAt,
      isPaidExtra: usage?.paidRoundNumbers.includes(r.number) ?? false,
      items: r.items.map((i) => ({
        id: i.id,
        content: i.content,
        kind: kindOf(i, viewer),
        ...(viewer === "admin" ? { aiKind: i.aiKind, finalKind: i.finalKind } : {}),
      })),
    })),
    usage,
    openRound:
      openRound && !isPastDue(openRound.dueAt, now)
        ? { number: openRound.number, dueAt: openRound.dueAt }
        : null,
    payment: payment && {
      id: payment.id,
      amount: payment.amount,
      transferNote: payment.transferNote,
      status: payment.status,
      paidAt: payment.paidAt,
      qrImageUrl:
        payment.status === "PAID" ? null : buildVietQrImageUrl(bankConfig(), payment.amount, payment.transferNote),
      bankAccountName: bankConfig()?.accountName ?? null,
    },
    // Link chính thức chỉ lộ khi đã xác nhận nhận tiền (U12).
    delivery:
      request.status === "DELIVERED" || viewer === "admin"
        ? {
            deliveryUrl: request.deliveryUrl,
            sourceCodeUrl: request.sourceCodeUrl,
            guideUrl: request.guideUrl,
            deliveredAt: request.deliveredAt,
          }
        : null,
    actions: {
      canRespondQuote: request.status === "QUOTED",
      canSubmitFeedback: request.status === "DEMO" && openRound !== null && !isPastDue(openRound.dueAt, now),
      canAccept: request.status === "DEMO",
      canResume: request.status === "PAUSED",
    },
  };
}

// ─── API khách ───────────────────────────────────────────────────────

// C11: đồng ý báo giá → QUOTE_ACCEPTED, khoá SPEC v1. Bấm 2 lần chỉ ghi 1 lần.
deliveryPublicRouter.post(
  "/projects/:projectToken/quote/accept",
  handle(async (req, res) => {
    const request = await findByProjectToken(String(req.params.projectToken ?? ""));
    if (request.status === "QUOTE_ACCEPTED") {
      res.json({ status: request.status, alreadyAccepted: true });
      return;
    }
    if (request.status !== "QUOTED") {
      fail(409, "QUOTE_NOT_OPEN", "Báo giá này không còn chờ trả lời.");
    }

    const quote = await prisma.quote.findFirst({
      where: { requestId: request.id },
      orderBy: { createdAt: "desc" },
    });
    if (!quote || quote.declinedAt) fail(409, "QUOTE_NOT_OPEN", "Chưa có báo giá để đồng ý.");

    const summary = IdeaSummarySchema.parse(request.summary);
    const analysisRow = await prisma.aiAnalysis.findFirst({
      where: { requestId: request.id },
      orderBy: { createdAt: "desc" },
    });
    const screens = z.array(ScreenSpecSchema).safeParse(analysisRow?.screens);
    const now = new Date();
    const markdown = buildSpecMarkdown({
      projectCode: request.code,
      customerName: request.customer.name,
      summary,
      analysis: analysisRow
        ? {
            screens: screens.success ? screens.data : [],
            features: analysisRow.features,
            hasLogin: analysisRow.hasLogin,
            hasReport: analysisRow.hasReport,
          }
        : null,
      quote: {
        packageLabel: PACKAGE_LABELS[quote.package],
        package: quote.package,
        price: quote.price,
        includedRounds: quote.includedRounds,
        extraRoundPrice: quote.extraRoundPrice,
        deliveryDays: quote.deliveryDays,
        note: quote.note,
      },
      lockedAt: now,
    });

    try {
      await prisma.$transaction(async (tx) => {
        await moveStatus(tx, {
          requestId: request.id,
          from: "QUOTED",
          to: "QUOTE_ACCEPTED",
          actor: "customer",
          note: `Khách đồng ý báo giá ${PACKAGE_LABELS[quote.package]}. SPEC v1 đã khoá.`,
          data: { lastCustomerActivityAt: now },
        });
        await tx.quote.update({ where: { id: quote.id }, data: { acceptedAt: now } });
        await tx.specVersion.create({ data: { requestId: request.id, version: 1, markdown, lockedAt: now } });
      });
    } catch (err) {
      // Hai lần bấm song song: lần sau vấp trạng thái hoặc unique (requestId, version).
      if (
        (err instanceof FlowError && err.code === "STATUS_CHANGED") ||
        (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002")
      ) {
        res.json({ status: "QUOTE_ACCEPTED", alreadyAccepted: true });
        return;
      }
      throw err;
    }

    await adminNotify.quoteAccepted(request.code, request.customer.name, adminUrlFor(request.id));
    res.json({ status: "QUOTE_ACCEPTED", alreadyAccepted: false });
  }),
);

// C12: từ chối báo giá
deliveryPublicRouter.post(
  "/projects/:projectToken/quote/decline",
  handle(async (req, res) => {
    const body = parseBody(QuoteDeclineInputSchema, req.body);
    const request = await findByProjectToken(String(req.params.projectToken ?? ""));
    if (request.status !== "QUOTED") fail(409, "QUOTE_NOT_OPEN", "Báo giá này không còn chờ trả lời.");
    const reason = body.reason ? sanitizeSensitiveText(body.reason).sanitized : undefined;
    const now = new Date();

    await prisma.$transaction(async (tx) => {
      await moveStatus(tx, {
        requestId: request.id,
        from: "QUOTED",
        to: "REJECTED",
        actor: "customer",
        note: reason ? `Khách từ chối báo giá: ${reason}` : "Khách từ chối báo giá.",
        data: { rejectReason: reason ? `Khách từ chối báo giá: ${reason}` : "Khách từ chối báo giá.", lastCustomerActivityAt: now },
      });
      await tx.quote.updateMany({
        where: { requestId: request.id, acceptedAt: null, declinedAt: null },
        data: { declinedAt: now },
      });
    });

    await adminNotify.quoteDeclined(request.code, request.customer.name, reason, adminUrlFor(request.id));
    res.json({ status: "REJECTED" });
  }),
);

// C13: gửi vòng góp ý (1–10 mục, trước hạn). AI phân loại, thầy duyệt sau.
deliveryPublicRouter.post(
  "/projects/:projectToken/feedback",
  handle(async (req, res) => {
    const body = parseBody(FeedbackSubmitInputSchema, req.body);
    const request = await findByProjectToken(String(req.params.projectToken ?? ""));
    if (request.status !== "DEMO") fail(409, "NO_DEMO", "Chưa có bản chạy thử để góp ý.");

    const round = await prisma.feedbackRound.findFirst({
      where: { requestId: request.id, status: "OPEN" },
      orderBy: { number: "desc" },
    });
    if (!round) fail(409, "NO_OPEN_ROUND", "Vòng góp ý này đã gửi. Chờ bản chạy thử mới để góp ý tiếp.");
    const now = new Date();
    if (isPastDue(round.dueAt, now)) {
      await prisma.feedbackRound.updateMany({ where: { id: round.id, status: "OPEN" }, data: { status: "AUTO_CLOSED" } });
      fail(409, "ROUND_CLOSED", "Đã quá hạn 3 ngày của vòng góp ý này, bản chạy thử được coi là đồng ý.");
    }

    const cleaned = body.items.map((t) => sanitizeSensitiveText(t));
    const items = cleaned.map((c) => c.sanitized);

    await prisma.$transaction(async (tx) => {
      const closed = await tx.feedbackRound.updateMany({
        where: { id: round.id, status: "OPEN" },
        data: { status: "SUBMITTED", submittedAt: now },
      });
      if (closed.count === 0) fail(409, "NO_OPEN_ROUND", "Vòng góp ý này đã gửi.");
      await tx.feedbackItem.createMany({
        data: items.map((content, position) => ({ roundId: round.id, content, position })),
      });
      await tx.projectRequest.update({ where: { id: request.id }, data: { lastCustomerActivityAt: now } });
      await tx.projectEvent.create({
        data: {
          requestId: request.id,
          toStatus: request.status,
          actor: "customer",
          note: `Khách gửi ${items.length} mục góp ý vòng ${round.number}.`,
        },
      });
    });

    // Phân loại sau khi đã lưu: AI lỗi cũng không làm mất góp ý của khách.
    const spec = await prisma.specVersion.findFirst({ where: { requestId: request.id }, orderBy: { version: "desc" } });
    const kinds = await classifyFeedbackItems({
      requestId: request.id,
      specMarkdown: spec?.markdown ?? "",
      items,
    });
    const saved = await prisma.feedbackItem.findMany({ where: { roundId: round.id }, orderBy: { position: "asc" } });
    await Promise.all(
      saved.map((item, i) => {
        const kind = kinds[i] ?? null;
        return kind ? prisma.feedbackItem.update({ where: { id: item.id }, data: { aiKind: kind } }) : null;
      }),
    );

    await adminNotify.feedbackSubmitted(request.code, round.number, items.length, adminUrlFor(request.id));
    res.status(201).json({
      roundNumber: round.number,
      itemCount: items.length,
      redacted: cleaned.some((c) => c.redacted),
    });
  }),
);

// C14: nghiệm thu → ACCEPTED_UNPAID, tạo Payment, trả dữ liệu VietQR.
deliveryPublicRouter.post(
  "/projects/:projectToken/accept",
  handle(async (req, res) => {
    const request = await findByProjectToken(String(req.params.projectToken ?? ""));
    if (request.status === "ACCEPTED_UNPAID") {
      res.json({ status: request.status, alreadyAccepted: true });
      return;
    }
    if (request.status !== "DEMO") fail(409, "NOT_IN_DEMO", "Chỉ nghiệm thu được khi đang có bản chạy thử.");

    const now = new Date();
    let amount = 0;
    let transferNote = buildTransferNote(request.code);
    try {
      await prisma.$transaction(async (tx) => {
        const quote = await acceptedQuoteOf(tx, request.id);
        if (!quote) fail(409, "NO_ACCEPTED_QUOTE", "Dự án chưa có báo giá đã đồng ý.");
        const rounds = await loadRounds(tx, request.id);
        const usage = usageFor(quote.includedRounds, rounds);
        const unreviewed = rounds.some(
          (r) => usage.paidRoundNumbers.includes(r.number) && r.items.some((i) => i.finalKind === null),
        );
        if (unreviewed) {
          fail(409, "FEEDBACK_UNDER_REVIEW", "Thầy đang xem góp ý vòng phát sinh của bạn. Vui lòng nghiệm thu sau khi thầy phân loại xong.");
        }
        const payable = computeAcceptanceAmount({
          quotePrice: quote.price,
          extraRoundPrice: quote.extraRoundPrice,
          extraRounds: usage.extraRounds,
        });
        amount = payable.total;
        transferNote = buildTransferNote(request.code);

        await moveStatus(tx, {
          requestId: request.id,
          from: "DEMO",
          to: "ACCEPTED_UNPAID",
          actor: "customer",
          note: `Khách nghiệm thu. Cần thanh toán ${payable.lines.map((l) => `${l.label}: ${l.amount}`).join("; ")}.`,
          data: { lastCustomerActivityAt: now },
        });
        await tx.feedbackRound.updateMany({ where: { requestId: request.id, status: "OPEN" }, data: { status: "DONE" } });
        await tx.payment.updateMany({ where: { requestId: request.id, status: { in: ["PENDING", "REMINDED"] } }, data: { status: "CANCELLED" } });
        await tx.payment.create({ data: { requestId: request.id, amount, transferNote } });
      });
    } catch (err) {
      if (err instanceof FlowError && err.code === "STATUS_CHANGED") {
        res.json({ status: "ACCEPTED_UNPAID", alreadyAccepted: true });
        return;
      }
      throw err;
    }

    const trackUrl = await trackUrlFor(request);
    if (amount > 0) {
      await sendAcceptedEmail({
        to: request.customer.email,
        customerName: request.customer.name,
        projectCode: request.code,
        trackUrl,
        amount,
        transferNote,
      });
    }
    await adminNotify.accepted(request.code, amount, adminUrlFor(request.id));
    res.json({
      status: "ACCEPTED_UNPAID",
      alreadyAccepted: false,
      amount,
      transferNote,
      qrImageUrl: buildVietQrImageUrl(bankConfig(), amount, transferNote),
    });
  }),
);

// C15: khách quay lại sau khi tạm dừng → về đúng trạng thái trước đó.
deliveryPublicRouter.post(
  "/projects/:projectToken/resume",
  handle(async (req, res) => {
    const request = await findByProjectToken(String(req.params.projectToken ?? ""));
    if (request.status !== "PAUSED") fail(409, "NOT_PAUSED", "Dự án không ở trạng thái tạm dừng.");
    const back = request.pausedFromStatus ?? "IN_PROGRESS";
    await prisma.$transaction(async (tx) => {
      await moveStatus(tx, {
        requestId: request.id,
        from: "PAUSED",
        to: back,
        actor: "customer",
        note: "Khách bấm tiếp tục dự án.",
        data: { pausedFromStatus: null, lastCustomerActivityAt: new Date() },
      });
    });
    await adminNotify.resumed(request.code, adminUrlFor(request.id));
    res.json({ status: back });
  }),
);

// ─── API admin (gắn sau requireAdmin trong admin.ts) ─────────────────

async function findRequestById(id: string) {
  const request = await prisma.projectRequest.findUnique({ where: { id }, include: { customer: true } });
  if (!request) fail(404, "NOT_FOUND", "Không tìm thấy yêu cầu.");
  return request;
}

// Dữ liệu đợt 2 cho trang chi tiết admin (kèm link theo dõi để chép gửi Zalo).
deliveryAdminRouter.get(
  "/requests/:id/flow",
  handle(async (req, res) => {
    const request = await findRequestById(String(req.params.id ?? ""));
    const flow = await buildFlowView(request.id, "admin");
    const payments = await prisma.payment.findMany({ where: { requestId: request.id }, orderBy: { createdAt: "desc" } });
    // Chỉ đọc: không cấp token mới ở đây, nếu không thầy mở trang là link của khách mất hiệu lực.
    const token = request.trackTokenEnc ? decryptTrackToken(request.trackTokenEnc, getEnv().SESSION_SECRET) : null;
    res.json({ ...flow, payments, trackUrl: token ? `${baseUrl()}/du-an/${token}` : null });
  }),
);

// A11: gửi email báo giá mới nhất (PDF để U02, cần thêm thư viện).
deliveryAdminRouter.post(
  "/quotes/:id/send",
  handle(async (req, res) => {
    const quote = await prisma.quote.findUnique({ where: { id: String(req.params.id ?? "") } });
    if (!quote) fail(404, "NOT_FOUND", "Không tìm thấy báo giá.");
    const request = await findRequestById(quote.requestId);
    if (request.status !== "QUOTED") fail(409, "QUOTE_NOT_OPEN", "Yêu cầu không ở trạng thái chờ khách trả lời báo giá.");
    const latest = await prisma.quote.findFirst({ where: { requestId: request.id }, orderBy: { createdAt: "desc" } });
    if (latest?.id !== quote.id) fail(409, "QUOTE_OUTDATED", "Đây không phải báo giá mới nhất.");

    const result = await sendQuoteEmail({
      to: request.customer.email,
      customerName: request.customer.name,
      projectCode: request.code,
      trackUrl: await trackUrlFor(request),
      packageLabel: PACKAGE_LABELS[quote.package],
      price: quote.price,
      deliveryDays: quote.deliveryDays,
      includedRounds: quote.includedRounds,
      extraRoundPrice: quote.extraRoundPrice,
      note: quote.note,
    });
    await prisma.$transaction([
      prisma.quote.update({ where: { id: quote.id }, data: { sentAt: new Date() } }),
      prisma.projectEvent.create({
        data: {
          requestId: request.id,
          toStatus: request.status,
          actor: "admin",
          adminId: adminIdOf(req),
          note: result.delivered ? "Đã gửi email báo giá." : "Gửi email báo giá thất bại.",
        },
      }),
    ]);
    res.json({ delivered: result.delivered });
  }),
);

// A13: bắt đầu làm
deliveryAdminRouter.post(
  "/requests/:id/start",
  handle(async (req, res) => {
    const request = await findRequestById(String(req.params.id ?? ""));
    await prisma.$transaction((tx) =>
      moveStatus(tx, {
        requestId: request.id,
        from: request.status,
        to: "IN_PROGRESS",
        actor: "admin",
        adminId: adminIdOf(req),
        note: "Thầy bắt đầu làm.",
      }),
    );
    res.json({ status: "IN_PROGRESS" });
  }),
);

// A14: thêm demo (chưa công bố, khách chưa thấy)
deliveryAdminRouter.post(
  "/requests/:id/demos",
  handle(async (req, res) => {
    const body = parseBody(AdminAddDemoInputSchema, req.body);
    const request = await findRequestById(String(req.params.id ?? ""));
    if (!["IN_PROGRESS", "DEMO", "ACCEPTED_UNPAID"].includes(request.status)) {
      fail(409, "INVALID_STATUS", "Chỉ thêm bản chạy thử khi dự án đang làm hoặc đang góp ý.");
    }
    const demo = await prisma.demo.create({
      data: { requestId: request.id, url: body.url, ...(body.label ? { label: body.label } : {}) },
    });
    res.status(201).json({ demo });
  }),
);

// A15: thầy đã xem demo → công bố, mở vòng góp ý mới → DEMO
deliveryAdminRouter.post(
  "/demos/:id/publish",
  handle(async (req, res) => {
    const demo = await prisma.demo.findUnique({ where: { id: String(req.params.id ?? "") } });
    if (!demo) fail(404, "NOT_FOUND", "Không tìm thấy bản chạy thử.");
    if (demo.publishedAt) fail(409, "ALREADY_PUBLISHED", "Bản chạy thử này đã công bố.");
    const request = await findRequestById(demo.requestId);
    const from = request.status;
    if (!["IN_PROGRESS", "DEMO", "ACCEPTED_UNPAID"].includes(from)) {
      fail(409, "INVALID_STATUS", "Chỉ công bố bản chạy thử khi dự án đang làm hoặc đang góp ý.");
    }
    const quote = await acceptedQuoteOf(prisma, request.id);
    const now = new Date();
    const dueAt = feedbackDueAt(now);
    let roundNumber = 1;

    await prisma.$transaction(async (tx) => {
      // Chiếm quyền công bố trước: bấm 2 lần thì lần sau dừng ở đây, không tạo trùng vòng.
      const claimed = await tx.demo.updateMany({
        where: { id: demo.id, publishedAt: null },
        data: { reviewedByAdminAt: now, publishedAt: now },
      });
      if (claimed.count === 0) fail(409, "ALREADY_PUBLISHED", "Bản chạy thử này đã công bố.");
      const last = await tx.feedbackRound.findFirst({ where: { requestId: request.id }, orderBy: { number: "desc" } });
      roundNumber = (last?.number ?? 0) + 1;
      await moveStatus(tx, {
        requestId: request.id,
        from,
        to: "DEMO",
        actor: "admin",
        adminId: adminIdOf(req),
        note: `Công bố bản chạy thử, mở vòng góp ý ${roundNumber}.`,
        data: { lastCustomerActivityAt: now },
      });
      await tx.feedbackRound.updateMany({ where: { requestId: request.id, status: "OPEN" }, data: { status: "DONE" } });
      // Quay lại DEMO từ ACCEPTED_UNPAID (thầy phát hiện lỗi trước khi nhận tiền): huỷ yêu cầu thanh toán cũ.
      await tx.payment.updateMany({ where: { requestId: request.id, status: { in: ["PENDING", "REMINDED"] } }, data: { status: "CANCELLED" } });
      await tx.feedbackRound.create({ data: { requestId: request.id, demoId: demo.id, number: roundNumber, dueAt } });
    });

    const result = await sendDemoPublishedEmail({
      to: request.customer.email,
      customerName: request.customer.name,
      projectCode: request.code,
      trackUrl: await trackUrlFor(request),
      roundNumber,
      includedRounds: quote?.includedRounds ?? 1,
      dueAt,
    });
    res.json({ status: "DEMO", roundNumber, dueAt, emailDelivered: result.delivered });
  }),
);

// A16: thầy duyệt loại góp ý. Lỗi không tính vòng; nếu đang chờ tiền thì tính lại số tiền.
deliveryAdminRouter.put(
  "/feedback-items/:id",
  handle(async (req, res) => {
    const body = parseBody(AdminFeedbackKindInputSchema, req.body);
    const item = await prisma.feedbackItem.findUnique({
      where: { id: String(req.params.id ?? "") },
      include: { round: true },
    });
    if (!item) fail(404, "NOT_FOUND", "Không tìm thấy mục góp ý.");
    const requestId = item.round.requestId;

    const result = await prisma.$transaction(async (tx) => {
      await tx.feedbackItem.update({ where: { id: item.id }, data: { finalKind: body.finalKind } });
      const quote = await acceptedQuoteOf(tx, requestId);
      if (!quote) return { usage: null, paymentAmount: null };
      const usage = usageFor(quote.includedRounds, await loadRounds(tx, requestId));
      for (const r of await tx.feedbackRound.findMany({ where: { requestId } })) {
        const paid = usage.paidRoundNumbers.includes(r.number);
        if (r.isPaidExtra !== paid) await tx.feedbackRound.update({ where: { id: r.id }, data: { isPaidExtra: paid } });
      }
      let paymentAmount: number | null = null;
      const pending = await tx.payment.findFirst({ where: { requestId, status: { in: ["PENDING", "REMINDED"] } } });
      if (pending) {
        paymentAmount = computeAcceptanceAmount({
          quotePrice: quote.price,
          extraRoundPrice: quote.extraRoundPrice,
          extraRounds: usage.extraRounds,
        }).total;
        if (paymentAmount !== pending.amount) {
          await tx.payment.update({ where: { id: pending.id }, data: { amount: paymentAmount } });
        }
      }
      return { usage, paymentAmount };
    });
    res.json({ id: item.id, finalKind: body.finalKind, ...result });
  }),
);

// A17: xác nhận đã nhận tiền → DELIVERED, mở link chính thức.
deliveryAdminRouter.post(
  "/payments/:id/confirm",
  handle(async (req, res) => {
    const body = parseBody(AdminConfirmPaymentInputSchema, req.body);
    const payment = await prisma.payment.findUnique({ where: { id: String(req.params.id ?? "") } });
    if (!payment) fail(404, "NOT_FOUND", "Không tìm thấy thanh toán.");
    if (payment.status === "PAID") fail(409, "ALREADY_PAID", "Thanh toán này đã xác nhận.");
    if (payment.status === "CANCELLED") fail(409, "PAYMENT_CANCELLED", "Thanh toán này đã huỷ.");
    const request = await findRequestById(payment.requestId);
    const now = new Date();

    await prisma.$transaction(async (tx) => {
      await moveStatus(tx, {
        requestId: request.id,
        from: "ACCEPTED_UNPAID",
        to: "DELIVERED",
        actor: "admin",
        adminId: adminIdOf(req),
        note: `Đã nhận ${payment.amount} đ, bàn giao.`,
        data: {
          deliveryUrl: body.deliveryUrl,
          sourceCodeUrl: body.sourceCodeUrl ?? null,
          guideUrl: body.guideUrl ?? null,
          deliveredAt: now,
        },
      });
      await tx.payment.update({ where: { id: payment.id }, data: { status: "PAID", paidAt: now } });
    });

    const result = await sendDeliveredEmail({
      to: request.customer.email,
      customerName: request.customer.name,
      projectCode: request.code,
      trackUrl: await trackUrlFor(request),
      deliveryUrl: body.deliveryUrl,
      sourceCodeUrl: body.sourceCodeUrl ?? null,
      guideUrl: body.guideUrl ?? null,
    });
    res.json({ status: "DELIVERED", emailDelivered: result.delivered });
  }),
);

// ─── Job định kỳ J2–J5 (U13) ─────────────────────────────────────────
// Vercel Hobby chỉ cho cron chạy 1 lần/ngày, nên gom J2–J5 vào 1 route. J2 vẫn đúng vì C13 tự chặn khi quá hạn.
deliveryPublicRouter.get(
  "/cron/daily-jobs",
  handle(async (req, res) => {
    const env = getEnv();
    if (!env.CRON_SECRET) {
      if (env.NODE_ENV === "production") fail(503, "CRON_NOT_CONFIGURED", "Chưa cấu hình CRON_SECRET.");
    } else if (req.headers.authorization !== `Bearer ${env.CRON_SECRET}`) {
      fail(401, "UNAUTHORIZED", "Cron secret không hợp lệ.");
    }
    res.json({ ok: true, ...(await runDailyJobs(new Date())) });
  }),
);
