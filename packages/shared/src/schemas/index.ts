import { z } from "zod";

export const CustomerGroupSchema = z.enum([
  "TEACHER",
  "SHOP",
  "ONLINE_SELLER",
  "PERSONAL",
]);
export type CustomerGroup = z.infer<typeof CustomerGroupSchema>;

export const PackageTypeSchema = z.enum(["SKETCH", "SMALL_TOOL", "MINI_APP"]);
export type PackageType = z.infer<typeof PackageTypeSchema>;

export const RequestStatusSchema = z.enum([
  "CHATTING",
  "PENDING_EMAIL",
  "CONFIRMED",
  "NEED_INFO",
  "QUOTED",
  "QUOTE_ACCEPTED",
  "IN_PROGRESS",
  "DEMO",
  "ACCEPTED_UNPAID",
  "DELIVERED",
  "PAUSED",
  "REJECTED",
  "EXPIRED",
]);
export type RequestStatus = z.infer<typeof RequestStatusSchema>;

export const ActorRoleSchema = z.enum(["customer", "admin", "system"]);
export type ActorRole = z.infer<typeof ActorRoleSchema>;

export const IdeaSummarySchema = z.object({
  roleAndDomain: z.string().trim().min(1).max(300),
  painPoint: z.string().trim().min(1).max(600),
  desiredTool: z.string().trim().min(1).max(600),
  usersAndDevices: z.string().trim().min(1).max(400),
  referenceSample: z.string().trim().max(400).default("Chưa có mẫu cụ thể"),
  deadlineAndBudget: z.string().trim().max(300).default("Chưa chốt"),
  missing: z.array(z.string().trim().min(1)).max(6).default([]),
  outOfScope: z.boolean().default(false),
});
export type IdeaSummary = z.infer<typeof IdeaSummarySchema>;

export const ScreenSpecSchema = z.object({
  name: z.string().trim().min(1).max(120),
  purpose: z.string().trim().min(1).max(300),
});
export type ScreenSpec = z.infer<typeof ScreenSpecSchema>;

export const AiAnalysisResultSchema = z.object({
  suggestedPackage: PackageTypeSchema,
  screens: z.array(ScreenSpecSchema).min(1).max(10),
  features: z.array(z.string().trim().min(1).max(200)).min(1).max(15),
  hasLogin: z.boolean(),
  hasReport: z.boolean(),
  difficulty: z.number().int().min(1).max(5),
  risks: z.array(z.string().trim().min(1).max(250)).max(5).default([]),
  followUpQuestions: z.array(z.string().trim().min(1).max(250)).max(3).default([]),
});
export type AiAnalysisResult = z.infer<typeof AiAnalysisResultSchema>;

export const AiChatTurnSchema = z.object({
  reply: z.string().trim().min(1).max(1200),
  suggestions: z.array(z.string().trim().min(1).max(80)).max(4).default([]),
  topic: z.number().int().min(1).max(6),
  done: z.boolean().default(false),
});
export type AiChatTurn = z.infer<typeof AiChatTurnSchema>;

export const CreateChatSessionInputSchema = z.object({
  group: CustomerGroupSchema.optional(),
  turnstileToken: z.string().trim().optional().default(""),
});
export type CreateChatSessionInput = z.infer<typeof CreateChatSessionInputSchema>;

export const SendChatMessageInputSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập nội dung câu trả lời.")
    .max(1000, "Mỗi tin nhắn tối đa 1.000 ký tự."),
});
export type SendChatMessageInput = z.infer<typeof SendChatMessageInputSchema>;

export const UpdateSummaryInputSchema = IdeaSummarySchema;
export type UpdateSummaryInput = z.infer<typeof UpdateSummaryInputSchema>;

export const ContactFormInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Vui lòng nhập tên hoặc cách xưng hô (tối thiểu 2 ký tự).")
    .max(100, "Tên tối đa 100 ký tự."),
  email: z
    .string()
    .trim()
    .email("Email chưa đúng định dạng.")
    .max(254, "Email quá dài."),
  zalo: z
    .string()
    .trim()
    .max(20, "Số Zalo tối đa 20 ký tự.")
    .optional()
    .or(z.literal("")),
  consent: z.literal(true, {
    errorMap: () => ({
      message: "Vui lòng đồng ý cho TA Studio dùng thông tin để liên hệ.",
    }),
  }),
});
export type ContactFormInput = z.infer<typeof ContactFormInputSchema>;

export const CustomerReplyInputSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập nội dung trả lời.")
    .max(2000, "Nội dung tối đa 2.000 ký tự."),
});

export const AdminLoginInputSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ."),
  password: z.string().min(1, "Vui lòng nhập mật khẩu."),
});

export const AdminManualAnalysisInputSchema = z.object({
  suggestedPackage: PackageTypeSchema,
  screenCount: z.number().int().min(1).max(10),
  screenNames: z.array(z.string().trim().min(1)).optional(),
  features: z.array(z.string().trim().min(1)).default([]),
  hasLogin: z.boolean(),
  hasReport: z.boolean(),
  difficulty: z.number().int().min(1).max(5).default(2),
  risks: z.array(z.string().trim().min(1)).max(5).default([]),
  followUpQuestions: z.array(z.string().trim().min(1)).max(3).default([]),
});

export const AdminAskInputSchema = z.object({
  questions: z
    .array(z.string().trim().min(1).max(300))
    .min(1, "Cần ít nhất 1 câu hỏi.")
    .max(5, "Tối đa 5 câu hỏi mỗi lần."),
});

export const AdminRejectInputSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Vui lòng ghi rõ lý do từ chối (tối thiểu 5 ký tự).")
    .max(1000, "Lý do tối đa 1.000 ký tự."),
});

export const AdminCreateQuoteInputSchema = z.object({
  package: PackageTypeSchema,
  price: z.number().int().min(0).max(100_000_000),
  deliveryDays: z.number().int().min(1).max(60),
  note: z.string().trim().max(1000).optional(),
});

export const CUSTOMER_GROUP_LABELS: Record<CustomerGroup, string> = {
  TEACHER: "Giáo viên",
  SHOP: "Chủ cửa hàng, quán",
  ONLINE_SELLER: "Bán hàng online",
  PERSONAL: "Cá nhân, hội nhóm",
};

export const PACKAGE_LABELS: Record<PackageType, string> = {
  SKETCH: "Phác thảo",
  SMALL_TOOL: "Công cụ nhỏ",
  MINI_APP: "Mini app",
};

export const STATUS_LABELS: Record<RequestStatus, string> = {
  CHATTING: "Đang chat",
  PENDING_EMAIL: "Chờ xác nhận email",
  CONFIRMED: "Chờ duyệt",
  NEED_INFO: "Cần hỏi thêm",
  QUOTED: "Đã báo giá",
  QUOTE_ACCEPTED: "Đã đồng ý báo giá",
  IN_PROGRESS: "Đang làm",
  DEMO: "Có bản chạy thử",
  ACCEPTED_UNPAID: "Đã nghiệm thu – chờ thanh toán",
  DELIVERED: "Đã bàn giao",
  PAUSED: "Tạm dừng",
  REJECTED: "Đã từ chối",
  EXPIRED: "Hết hạn",
};

// ─── Đợt 2 ───────────────────────────────────────────────────────────

export const FeedbackKindSchema = z.enum(["BUG", "IN_SCOPE", "OUT_OF_SCOPE"]);
export type FeedbackKind = z.infer<typeof FeedbackKindSchema>;

export const FEEDBACK_KIND_LABELS: Record<FeedbackKind, string> = {
  BUG: "Lỗi so với SPEC (miễn phí)",
  IN_SCOPE: "Chỉnh trong phạm vi (tính vòng)",
  OUT_OF_SCOPE: "Yêu cầu mới (báo giá riêng)",
};

const httpsUrl = (label: string) =>
  z
    .string()
    .trim()
    .url(`${label} chưa đúng dạng đường dẫn.`)
    .max(500)
    .refine((u) => /^https:\/\//i.test(u), `${label} phải bắt đầu bằng https://`);

export const QuoteDeclineInputSchema = z.object({
  reason: z.string().trim().max(1000, "Lý do tối đa 1.000 ký tự.").optional(),
});

export const FeedbackSubmitInputSchema = z.object({
  items: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Mục góp ý không được để trống.")
        .max(1000, "Mỗi mục góp ý tối đa 1.000 ký tự."),
    )
    .min(1, "Cần ít nhất 1 mục góp ý.")
    .max(10, "Mỗi vòng tối đa 10 mục góp ý."),
});

export const AdminAddDemoInputSchema = z.object({
  url: httpsUrl("Link bản chạy thử"),
  label: z.string().trim().min(1).max(80).optional(),
});

export const AdminFeedbackKindInputSchema = z.object({
  finalKind: FeedbackKindSchema,
});

export const AdminConfirmPaymentInputSchema = z.object({
  deliveryUrl: httpsUrl("Link chính thức"),
  sourceCodeUrl: httpsUrl("Link mã nguồn").optional(),
  guideUrl: httpsUrl("Link hướng dẫn").optional(),
});

export const AiFeedbackClassificationSchema = z.object({
  items: z
    .array(z.object({ index: z.number().int().min(0), kind: FeedbackKindSchema }))
    .max(10),
});
export type AiFeedbackClassification = z.infer<typeof AiFeedbackClassificationSchema>;
