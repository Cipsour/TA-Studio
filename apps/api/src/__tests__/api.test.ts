import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../app.js";
import {
  hashPassword,
  signSessionCookie,
  verifyPassword,
  verifySessionCookie,
} from "../lib/crypto.js";
import { buildFallbackAnalysis, buildFallbackSummary, getFixedNextTurn } from "../lib/ai.js";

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
