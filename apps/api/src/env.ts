import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  PUBLIC_BASE_URL: z.string().url().default("http://localhost:5173"),
  DATABASE_URL: z.string().min(1).optional(),

  ADMIN_EMAIL: z.string().email().optional(),
  ADMIN_INITIAL_PASSWORD: z.string().min(8).optional(),
  SESSION_SECRET: z
    .string()
    .min(16)
    .default("dev-only-change-me-session-secret-32chars"),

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
  PUBLIC_ZALO_LINK: z.string().default("https://zalo.me/0901315275"),
});

export type AppEnv = z.infer<typeof EnvSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv;
  const rawEnv = {
    ...process.env,
    PUBLIC_BASE_URL:
      process.env.PUBLIC_BASE_URL ||
      process.env.RENDER_EXTERNAL_URL ||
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
