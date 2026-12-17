import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import type { Express } from "express";

/**
 * Test tích hợp đợt 2 (U03–U12) với PostgreSQL thật.
 * Chạy khi có TEST_DATABASE_URL (database riêng cho test, bị ghi dữ liệu). Không có thì bỏ qua.
 */
const DB_URL = process.env.TEST_DATABASE_URL;

describe.skipIf(!DB_URL)("Đợt 2: báo giá → SPEC → demo → góp ý → nghiệm thu → bàn giao", () => {
  let app: Express;
  let prisma: typeof import("../db.js").prisma;
  let adminCookie = "";
  let requestId = "";
  let projectToken = "";
  const H = { "X-Requested-With": "XMLHttpRequest" };

  beforeAll(async () => {
    process.env.DATABASE_URL = DB_URL;
    process.env.EMAIL_PROVIDER = "console";
    process.env.ANTHROPIC_API_KEY = "";
    process.env.VIETQR_BANK_BIN = "970436";
    process.env.VIETQR_ACCOUNT_NO = "0123456789";
    process.env.VIETQR_ACCOUNT_NAME = "NGUYEN TUAN ANH";
    const envMod = await import("../env.js");
    envMod.resetEnvCache();
    const env = envMod.getEnv();
    ({ prisma } = await import("../db.js"));
    const { createApp } = await import("../app.js");
    const crypto = await import("../lib/crypto.js");
    app = createApp();

    const admin = await prisma.adminUser.upsert({
      where: { email: "flow-test@tastudio.test" },
      update: {},
      create: { email: "flow-test@tastudio.test", passwordHash: "x" },
    });
    adminCookie = `ta_admin=${crypto.signSessionCookie(
      { adminId: admin.id, email: admin.email, exp: Date.now() + 3_600_000 },
      env.SESSION_SECRET,
    )}`;

    projectToken = crypto.generateSecretToken(16);
    const suffix = Math.random().toString(36).slice(2, 8);
    const customer = await prisma.customer.create({
      data: { name: "Chị Lan", email: `lan-${suffix}@example.com`, consentAt: new Date() },
    });
    const session = await prisma.chatSession.create({
      data: { tokenHash: crypto.sha256Hex(`s-${suffix}`), ipHash: "x", missing: [], expiresAt: new Date(Date.now() + 86_400_000) },
    });
    const req = await prisma.projectRequest.create({
      data: {
        code: `TAS-TEST-${suffix}`.toUpperCase(),
        trackTokenHash: crypto.sha256Hex(projectToken),
        trackTokenEnc: crypto.encryptTrackToken(projectToken, env.SESSION_SECRET),
        status: "CONFIRMED",
        group: "SHOP",
        customerId: customer.id,
        chatSessionId: session.id,
        summary: {
          roleAndDomain: "Chủ tạp hoá",
          painPoint: "Sổ nợ ghi giấy",
          desiredTool: "Sổ nợ trên điện thoại",
          usersAndDevices: "1 người, Android",
          referenceSample: "Chưa có",
          deadlineAndBudget: "Trước Tết",
          missing: [],
          outOfScope: false,
        },
      },
    });
    requestId = req.id;
  });

  afterAll(async () => {
    if (requestId) await prisma.projectRequest.delete({ where: { id: requestId } }).catch(() => undefined);
    await prisma?.$disconnect();
  });

  const pub = (path: string) => `/api/v1/projects/${projectToken}${path}`;

  it("A10 tạo báo giá, A11 gửi email báo giá", async () => {
    const created = await request(app)
      .post(`/api/v1/admin/requests/${requestId}/quotes`)
      .set(H)
      .set("Cookie", adminCookie)
      .send({ package: "SMALL_TOOL", price: 1_100_000, deliveryDays: 5 });
    expect(created.status).toBe(201);
    const sent = await request(app)
      .post(`/api/v1/admin/quotes/${created.body.quote.id}/send`)
      .set(H)
      .set("Cookie", adminCookie);
    expect(sent.status).toBe(200);
    expect(sent.body.delivered).toBe(true);
  });

  it("C11 đồng ý 2 lần chỉ ghi 1 lần, SPEC v1 khoá", async () => {
    const [a, b] = await Promise.all([
      request(app).post(pub("/quote/accept")),
      request(app).post(pub("/quote/accept")),
    ]);
    expect([a.status, b.status]).toEqual([200, 200]);
    const specs = await prisma.specVersion.findMany({ where: { requestId } });
    expect(specs).toHaveLength(1);
    const events = await prisma.projectEvent.count({ where: { requestId, toStatus: "QUOTE_ACCEPTED" } });
    expect(events).toBe(1);
    const view = await request(app).get(`/api/v1/projects/${projectToken}`);
    expect(view.body.flow.spec.markdown).toContain("SPEC");
    expect(view.body.flow.acceptedQuote.price).toBe(1_100_000);
  });

  it("A10 không cho tạo báo giá sau khi khách đã đồng ý", async () => {
    const res = await request(app)
      .post(`/api/v1/admin/requests/${requestId}/quotes`)
      .set(H)
      .set("Cookie", adminCookie)
      .send({ package: "MINI_APP", price: 9_000_000, deliveryDays: 5 });
    expect(res.status).toBe(409);
  });

  it("A14 demo chưa công bố thì khách không thấy; A15 công bố mở vòng 1", async () => {
    await request(app).post(`/api/v1/admin/requests/${requestId}/start`).set(H).set("Cookie", adminCookie).expect(200);
    const demo = await request(app)
      .post(`/api/v1/admin/requests/${requestId}/demos`)
      .set(H)
      .set("Cookie", adminCookie)
      .send({ url: "https://demo-so-no.vercel.app" });
    expect(demo.status).toBe(201);
    const hidden = await request(app).get(`/api/v1/projects/${projectToken}`);
    expect(hidden.body.flow.demos).toHaveLength(0);

    const publish = () =>
      request(app).post(`/api/v1/admin/demos/${demo.body.demo.id}/publish`).set(H).set("Cookie", adminCookie);
    const [p1, p2] = await Promise.all([publish(), publish()]);
    expect([p1.status, p2.status].sort()).toEqual([200, 409]);
    const pubRes = p1.status === 200 ? p1 : p2;
    expect(pubRes.body.roundNumber).toBe(1);
    expect(await prisma.feedbackRound.count({ where: { requestId } })).toBe(1);
    const shown = await request(app).get(`/api/v1/projects/${projectToken}`);
    expect(shown.body.flow.demos).toHaveLength(1);
    expect(shown.body.flow.actions.canSubmitFeedback).toBe(true);
  });

  it("C13 chặn mục thứ 11; gửi 2 mục được; gửi lần 2 trong cùng vòng bị chặn", async () => {
    const eleven = Array.from({ length: 11 }, (_, i) => `Mục ${i + 1}`);
    await request(app).post(pub("/feedback")).send({ items: eleven }).expect(400);
    const ok = await request(app).post(pub("/feedback")).send({ items: ["Chữ to hơn", "Nút gửi nhắc bị lỗi"] });
    expect(ok.status).toBe(201);
    await request(app).post(pub("/feedback")).send({ items: ["Thêm nữa"] }).expect(409);
  });

  it("A16 vòng chỉ có lỗi thì không tính vòng", async () => {
    const flow = await request(app).get(`/api/v1/admin/requests/${requestId}/flow`).set("Cookie", adminCookie);
    expect(flow.status).toBe(200);
    expect(flow.body.trackUrl).toContain(`/du-an/${projectToken}`);
    const items = flow.body.rounds[0].items as { id: string }[];
    for (const item of items) {
      await request(app)
        .put(`/api/v1/admin/feedback-items/${item.id}`)
        .set(H)
        .set("Cookie", adminCookie)
        .send({ finalKind: "BUG" })
        .expect(200);
    }
    const after = await request(app).get(`/api/v1/admin/requests/${requestId}/flow`).set("Cookie", adminCookie);
    expect(after.body.usage.countedRounds).toBe(0);
  });

  it("vòng 1 chỉ lỗi; vòng 2, 3, 4 trong phạm vi: gói 2 vòng → vòng 4 tính phí, nghiệm thu cộng phí", async () => {
    for (const n of [2, 3, 4]) {
      const demo = await request(app)
        .post(`/api/v1/admin/requests/${requestId}/demos`)
        .set(H)
        .set("Cookie", adminCookie)
        .send({ url: `https://demo-so-no-v${n}.vercel.app` });
      await request(app).post(`/api/v1/admin/demos/${demo.body.demo.id}/publish`).set(H).set("Cookie", adminCookie).expect(200);
      await request(app).post(pub("/feedback")).send({ items: [`Đổi màu nút vòng ${n}`] }).expect(201);
      const flow = await request(app).get(`/api/v1/admin/requests/${requestId}/flow`).set("Cookie", adminCookie);
      const round = (flow.body.rounds as { number: number; items: { id: string }[] }[]).find((r) => r.number === n);
      await request(app)
        .put(`/api/v1/admin/feedback-items/${round?.items[0]?.id}`)
        .set(H)
        .set("Cookie", adminCookie)
        .send({ finalKind: "IN_SCOPE" })
        .expect(200);
    }
    const demo = await request(app)
      .post(`/api/v1/admin/requests/${requestId}/demos`)
      .set(H)
      .set("Cookie", adminCookie)
      .send({ url: "https://demo-so-no-final.vercel.app" });
    await request(app).post(`/api/v1/admin/demos/${demo.body.demo.id}/publish`).set(H).set("Cookie", adminCookie).expect(200);

    // Vòng phát sinh còn mục thầy chưa phân loại → chưa cho nghiệm thu, tránh tính dư tiền.
    const round4Item = await prisma.feedbackItem.findFirstOrThrow({ where: { round: { requestId, number: 4 } } });
    await prisma.feedbackItem.update({ where: { id: round4Item.id }, data: { finalKind: null, aiKind: null } });
    const blocked = await request(app).post(pub("/accept"));
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe("FEEDBACK_UNDER_REVIEW");
    await request(app)
      .put(`/api/v1/admin/feedback-items/${round4Item.id}`)
      .set(H)
      .set("Cookie", adminCookie)
      .send({ finalKind: "IN_SCOPE" })
      .expect(200);

    const accept = await request(app).post(pub("/accept"));
    expect(accept.status).toBe(200);
    // 1.100.000 + 1 vòng vượt × 220.000
    expect(accept.body.amount).toBe(1_320_000);
    expect(accept.body.qrImageUrl).toContain("amount=1320000");
    const again = await request(app).post(pub("/accept"));
    expect(again.body.alreadyAccepted).toBe(true);
    expect(await prisma.payment.count({ where: { requestId, status: "PENDING" } })).toBe(1);
  });

  it("A17 chưa xác nhận tiền thì không lộ link chính thức; xác nhận xong thì DELIVERED", async () => {
    const before = await request(app).get(`/api/v1/projects/${projectToken}`);
    expect(before.body.flow.delivery).toBeNull();
    const payment = await prisma.payment.findFirstOrThrow({ where: { requestId, status: "PENDING" } });
    await request(app)
      .post(`/api/v1/admin/payments/${payment.id}/confirm`)
      .set(H)
      .set("Cookie", adminCookie)
      .send({ deliveryUrl: "http://khong-https.example.com" })
      .expect(400);
    const done = await request(app)
      .post(`/api/v1/admin/payments/${payment.id}/confirm`)
      .set(H)
      .set("Cookie", adminCookie)
      .send({ deliveryUrl: "https://so-no.tuananhtinhoc.info.vn", sourceCodeUrl: "https://github.com/example/so-no" });
    expect(done.status).toBe(200);
    const after = await request(app).get(`/api/v1/projects/${projectToken}`);
    expect(after.body.status).toBe("DELIVERED");
    expect(after.body.flow.delivery.deliveryUrl).toBe("https://so-no.tuananhtinhoc.info.vn");
    await request(app)
      .post(`/api/v1/admin/payments/${payment.id}/confirm`)
      .set(H)
      .set("Cookie", adminCookie)
      .send({ deliveryUrl: "https://so-no.tuananhtinhoc.info.vn" })
      .expect(409);
  });

  it("admin mở trang flow của yêu cầu cũ (chưa có token mã hoá) không làm hỏng link của khách", async () => {
    const before = await prisma.projectRequest.update({ where: { id: requestId }, data: { trackTokenEnc: null } });
    const res = await request(app).get(`/api/v1/admin/requests/${requestId}/flow`).set("Cookie", adminCookie);
    expect(res.status).toBe(200);
    expect(res.body.trackUrl).toBeNull();
    const after = await prisma.projectRequest.findUniqueOrThrow({ where: { id: requestId } });
    expect(after.trackTokenHash).toBe(before.trackTokenHash);
    await request(app).get(`/api/v1/projects/${projectToken}`).expect(200);
    // Khách gọi route đợt 2 bằng link cũ → lưu bản mã hoá của chính token đó, không cấp link mới.
    await request(app).post(pub("/resume"));
    const backfilled = await prisma.projectRequest.findUniqueOrThrow({ where: { id: requestId } });
    expect(backfilled.trackTokenHash).toBe(before.trackTokenHash);
    const { decryptTrackToken } = await import("../lib/crypto.js");
    const { getEnv } = await import("../env.js");
    expect(decryptTrackToken(backfilled.trackTokenEnc ?? "", getEnv().SESSION_SECRET)).toBe(projectToken);
  });

  it("route admin đợt 2 cần đăng nhập", async () => {
    await request(app).get(`/api/v1/admin/requests/${requestId}/flow`).expect(401);
  });
});
