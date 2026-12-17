import { afterEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../app.js";
import {
  CLOUDFLARE_TEST_SECRET,
  DEV_SESSION_SECRET,
  getEnv,
  resetEnvCache,
} from "../env.js";
import {
  hashPassword,
  signSessionCookie,
  verifyPassword,
  verifySessionCookie,
} from "../lib/crypto.js";
import { buildFallbackAnalysis, buildFallbackSummary, getFixedNextTurn } from "../lib/ai.js";
import { sendEmail } from "../lib/email.js";
import { verifyTurnstileToken } from "../lib/turnstile.js";

const originalEnv = { ...process.env };

afterEach(() => {
  for (const key of Object.keys(process.env)) {
    if (!(key in originalEnv)) {
      delete process.env[key];
    }
  }
  Object.assign(process.env, originalEnv);
  resetEnvCache();
});

describe("TA Studio API core routes & security", () => {
  const app = createApp();

  it("GET /api/v1/health trả về 200 OK", async () => {
    const res = await request(app).get("/api/v1/health");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.service).toBe("ta-studio-api");
  });

  it("GET /api/v1/admin/requests không có cookie trả về 401", async () => {
    const res = await request(app).get("/api/v1/admin/requests");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("POST /api/v1/admin/login thiếu header CSRF trả về 403", async () => {
    const res = await request(app)
      .post("/api/v1/admin/login")
      .send({ email: "admin@example.com", password: "secret" });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("CSRF_REQUIRED");
  });

  it("route API không tồn tại trả 404 đúng định dạng lỗi", async () => {
    const res = await request(app).get("/api/v1/khong-ton-tai");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });
});

describe("B1 production security guards (Resend, Turnstile, SESSION_SECRET)", () => {
  function setValidProdEnv() {
    process.env.NODE_ENV = "production";
    process.env.DATABASE_URL = "postgresql://user:pass@db.example.com/ta_studio";
    process.env.SESSION_SECRET = "prod-secret-random-string-at-least-32-chars-01";
    process.env.EMAIL_PROVIDER = "resend";
    process.env.RESEND_API_KEY = "re_live_example_key_12345";
    process.env.TURNSTILE_SITE_KEY = "0x4AAAAAAA_live_site_key";
    process.env.TURNSTILE_SECRET_KEY = "0x4AAAAAAA_live_secret_key";
    resetEnvCache();
  }

  it("chấp nhận cấu hình production khi đủ biến bắt buộc", () => {
    setValidProdEnv();
    const env = getEnv();
    expect(env.NODE_ENV).toBe("production");
    expect(env.RESEND_API_KEY).toBe("re_live_example_key_12345");
  });

  it("báo lỗi khởi động ở production nếu thiếu RESEND_API_KEY", () => {
    setValidProdEnv();
    delete process.env.RESEND_API_KEY;
    resetEnvCache();
    expect(() => getEnv()).toThrow(/RESEND_API_KEY/);
  });

  it("báo lỗi khởi động ở production nếu thiếu TURNSTILE_SECRET_KEY hoặc dùng key thử", () => {
    setValidProdEnv();
    delete process.env.TURNSTILE_SECRET_KEY;
    resetEnvCache();
    expect(() => getEnv()).toThrow(/TURNSTILE_SECRET_KEY/);

    setValidProdEnv();
    process.env.TURNSTILE_SECRET_KEY = CLOUDFLARE_TEST_SECRET;
    resetEnvCache();
    expect(() => getEnv()).toThrow(/TURNSTILE_SECRET_KEY/);
  });

  it("báo lỗi khởi động ở production nếu dùng SESSION_SECRET mặc định hoặc EMAIL_PROVIDER=console", () => {
    setValidProdEnv();
    process.env.SESSION_SECRET = DEV_SESSION_SECRET;
    resetEnvCache();
    expect(() => getEnv()).toThrow(/SESSION_SECRET/);

    setValidProdEnv();
    process.env.EMAIL_PROVIDER = "console";
    resetEnvCache();
    expect(() => getEnv()).toThrow(/EMAIL_PROVIDER/);
  });

  it("báo lỗi khởi động ở production nếu chọn EMAIL_PROVIDER=smtp (chưa cài, sẽ rơi về console và lộ link xác nhận)", () => {
    setValidProdEnv();
    process.env.EMAIL_PROVIDER = "smtp";
    resetEnvCache();
    expect(() => getEnv()).toThrow(/EMAIL_PROVIDER=smtp/);
  });

  it("verifyTurnstileToken không cho qua ở production nếu token rỗng", async () => {
    setValidProdEnv();
    expect(await verifyTurnstileToken("")).toBe(false);
  });

  it("bỏ qua chuỗi rỗng từ biến môi trường chưa điền ở chế độ development/test", () => {
    process.env.NODE_ENV = "development";
    process.env.DATABASE_URL = "";
    process.env.ADMIN_INITIAL_PASSWORD = "";
    process.env.RESEND_API_KEY = "";
    process.env.TURNSTILE_SECRET_KEY = "";
    resetEnvCache();
    const env = getEnv();
    expect(env.DATABASE_URL).toBeUndefined();
    expect(env.ADMIN_INITIAL_PASSWORD).toBeUndefined();
  });

  it("verifyTurnstileToken cho qua ở test khi chưa đặt secret", async () => {
    process.env.NODE_ENV = "test";
    delete process.env.TURNSTILE_SECRET_KEY;
    resetEnvCache();
    expect(await verifyTurnstileToken("")).toBe(true);
  });

  it("sendEmail không fallback sang console khi NODE_ENV=production", async () => {
    setValidProdEnv();
    process.env.EMAIL_PROVIDER = "smtp";
    delete process.env.RESEND_API_KEY;
    resetEnvCache();
    // Cấu hình này giờ bị chặn ngay ở getEnv(), nên sendEmail không bao giờ chạy tới nhánh console.
    await expect(
      sendEmail({
        to: "user@example.com",
        subject: "Test",
        html: "<p>Test</p>",
        text: "Test",
      }),
    ).rejects.toThrow(/EMAIL_PROVIDER=smtp/);
  });
});

describe("Auth crypto & fallback AI", () => {
  it("argon2id băm và xác minh mật khẩu đúng", async () => {
    const h = await hashPassword("MatKhauTest@2026");
    expect(h).not.toContain("MatKhauTest@2026");
    expect(await verifyPassword(h, "MatKhauTest@2026")).toBe(true);
    expect(await verifyPassword(h, "SaiMatKhau")).toBe(false);
  });

  it("session cookie ký HMAC kiểm tra hợp lệ và từ chối giả mạo", () => {
    const secret = "test-secret-key-at-least-32-chars-long";
    const token = signSessionCookie(
      { adminId: "adm_1", email: "admin@ta.vn", exp: Date.now() + 60_000 },
      secret,
    );
    expect(verifySessionCookie(token, secret)?.adminId).toBe("adm_1");
    expect(verifySessionCookie(token + "x", secret)).toBeNull();
  });

  it("chế độ câu hỏi cố định đi đủ 6 mục rồi chuyển done=true (T11)", () => {
    const t1 = getFixedNextTurn(1, "TEACHER");
    expect(t1.done).toBe(false);
    expect(t1.topic).toBe(3);

    const tDone = getFixedNextTurn(5, "TEACHER");
    expect(tDone.done).toBe(true);
  });

  it("fallback summary và analysis phát hiện outOfScope và ra source='manual'", () => {
    const summary = buildFallbackSummary(
      ["Làm hoá đơn điện tử cho cả trường", "Quản lý toàn trường", "Có đăng nhập và báo cáo"],
      "TEACHER",
    );
    expect(summary.outOfScope).toBe(true);
    const { analysis, source } = buildFallbackAnalysis(summary);
    expect(source).toBe("manual");
    expect(analysis.hasLogin).toBe(true);
    expect(analysis.hasReport).toBe(true);
    expect(analysis.suggestedPackage).toBe("MINI_APP");
  });
});
