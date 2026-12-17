import { z } from "zod";

export const DEV_SESSION_SECRET = "dev-only-change-me-session-secret-32chars";
export const CLOUDFLARE_TEST_SECRET = "1x0000000000000000000000000000000AA";

const EnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    PUBLIC_BASE_URL: z.string().url().default("http://localhost:5173"),
    DATABASE_URL: z.string().min(1).optional(),

    ADMIN_EMAIL: z.string().email().optional(),
    ADMIN_INITIAL_PASSWORD: z.string().min(8).optional(),
    SESSION_SECRET: z.string().min(16).default(DEV_SESSION_SECRET),

    ANTHROPIC_API_KEY: z.string().optional(),
    AI_MODEL_CHAT: z.string().default("claude-haiku-5-5"),
    AI_MAX_TURNS: z.coerce.number().int().min(1).max(20).default(10),
    AI_MAX_TOKENS_PER_SESSION: z.coerce.number().int().min(1000).default(20000),
    AI_MONTHLY_CAP_USD: z.coerce.number().min(0).default(5),
    AI_PRICE_INPUT_PER_MTOK: z.coerce.number().min(0).default(0.1),
    AI_PRICE_OUTPUT_PER_MTOK: z.coerce.number().min(0).default(0.5),

    EMAIL_PROVIDER: z.enum(["resend", "smtp", "console"]).default("resend"),
    RESEND_API_KEY: z.string().optional(),
    EMAIL_FROM: z.string().default("TA Studio <studio@tuananhtinhoc.info.vn>"),
    ADMIN_NOTIFY_EMAIL: z.string().email().optional(),

    TURNSTILE_SITE_KEY: z.string().optional(),
    TURNSTILE_SECRET_KEY: z.string().optional(),

    CRON_SECRET: z.string().optional(),

    // Tài khoản nhận tiền của thầy để tạo mã VietQR (U11). Không phải dữ liệu khách, không lưu DB.
    VIETQR_BANK_BIN: z
      .string()
      .regex(/^\d{6}$/, "VIETQR_BANK_BIN là mã 6 số của ngân hàng (NAPAS), vd 970436.")
      .optional(),
    VIETQR_ACCOUNT_NO: z
      .string()
      .regex(/^[0-9A-Za-z]{4,20}$/, "VIETQR_ACCOUNT_NO chỉ gồm chữ/số, 4–20 ký tự.")
      .optional(),
    VIETQR_ACCOUNT_NAME: z.string().max(60).optional(),
    PUBLIC_ZALO_LINK: z.string().default("https://zalo.me/0901315275"),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== "production") return;

    if (!env.DATABASE_URL || env.DATABASE_URL.includes("CHANGE_ME")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["DATABASE_URL"],
        message: "Bắt buộc cấu hình DATABASE_URL thật ở môi trường production.",
      });
    }

    if (env.SESSION_SECRET === DEV_SESSION_SECRET || env.SESSION_SECRET.length < 32) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["SESSION_SECRET"],
        message: "SESSION_SECRET ở production phải là chuỗi ngẫu nhiên ≥ 32 ký tự.",
      });
    }

    if (env.EMAIL_PROVIDER === "smtp") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["EMAIL_PROVIDER"],
        message: "EMAIL_PROVIDER=smtp chưa được cài đặt, production dùng EMAIL_PROVIDER=resend.",
      });
    }

    if (env.EMAIL_PROVIDER === "console") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["EMAIL_PROVIDER"],
        message: "Không được dùng EMAIL_PROVIDER=console ở production.",
      });
    }

    if (env.EMAIL_PROVIDER === "resend" && !env.RESEND_API_KEY?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["RESEND_API_KEY"],
        message: "Bắt buộc có RESEND_API_KEY ở production để gửi email xác nhận.",
      });
    }

    if (!env.TURNSTILE_SITE_KEY?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["TURNSTILE_SITE_KEY"],
        message: "Bắt buộc có TURNSTILE_SITE_KEY ở production để hiển thị chống spam.",
      });
    }

    if (
      !env.TURNSTILE_SECRET_KEY?.trim() ||
      env.TURNSTILE_SECRET_KEY.trim() === CLOUDFLARE_TEST_SECRET
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["TURNSTILE_SECRET_KEY"],
        message:
          "Bắt buộc có TURNSTILE_SECRET_KEY thật ở production (không dùng key thử của Cloudflare).",
      });
    }
  });

export type AppEnv = z.infer<typeof EnvSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv;
  const cleaned: Record<string, string | undefined> = {};
  for (const [key, val] of Object.entries(process.env)) {
    cleaned[key] = typeof val === "string" && val.trim() === "" ? undefined : val;
  }
  const rawEnv = {
    ...cleaned,
    PUBLIC_BASE_URL:
      cleaned.PUBLIC_BASE_URL ||
      cleaned.RENDER_EXTERNAL_URL ||
      undefined,
  };
  const parsed = EnvSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Biến môi trường không hợp lệ:\n${issues}`);
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

export function resetEnvCache(): void {
  cachedEnv = null;
}

export function isDatabaseConfigured(): boolean {
  const url = getEnv().DATABASE_URL;
  return Boolean(url && !url.includes("CHANGE_ME"));
}
