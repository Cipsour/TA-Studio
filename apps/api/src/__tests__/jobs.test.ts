import { afterAll, beforeAll, describe, expect, it } from "vitest";

/** U13: job J2–J5 với đồng hồ giả. Cần TEST_DATABASE_URL (database test riêng). */
const DB_URL = process.env.TEST_DATABASE_URL;
const DAY = 24 * 60 * 60 * 1000;

describe.skipIf(!DB_URL)("Job J2–J5 (đồng hồ giả, chạy lại không làm trùng)", () => {
  let prisma: typeof import("../db.js").prisma;
  let jobs: typeof import("../lib/jobs.js");
  const created: string[] = [];
  const t0 = new Date("2027-02-01T01:30:00Z");

  async function makeRequest(status: "DEMO" | "ACCEPTED_UNPAID" | "IN_PROGRESS", lastActivity: Date) {
    const suffix = Math.random().toString(36).slice(2, 10);
    const customer = await prisma.customer.create({
      data: { name: "Khách test", email: `job-${suffix}@example.com`, consentAt: t0 },
    });
    const session = await prisma.chatSession.create({
      data: { tokenHash: `job-s-${suffix}`, ipHash: "x", missing: [], expiresAt: t0 },
    });
    const req = await prisma.projectRequest.create({
      data: {
        code: `TAS-JOB-${suffix}`.toUpperCase(),
        trackTokenHash: `job-t-${suffix}`,
        status,
        group: "SHOP",
        customerId: customer.id,
        chatSessionId: session.id,
        summary: {},
        lastCustomerActivityAt: lastActivity,
      },
    });
    created.push(req.id);
    return req;
  }

  beforeAll(async () => {
    process.env.DATABASE_URL = DB_URL;
    process.env.EMAIL_PROVIDER = "console";
    (await import("../env.js")).resetEnvCache();
    ({ prisma } = await import("../db.js"));
    jobs = await import("../lib/jobs.js");
  });

  afterAll(async () => {
    await prisma.projectRequest.deleteMany({ where: { id: { in: created } } });
    await prisma.$disconnect();
  });

  it("J2 đóng vòng quá hạn đúng 1 lần", async () => {
    const r = await makeRequest("DEMO", t0);
    const demo = await prisma.demo.create({ data: { requestId: r.id, url: "https://d.example.com", publishedAt: t0 } });
    const round = await prisma.feedbackRound.create({
      data: { requestId: r.id, demoId: demo.id, number: 1, dueAt: new Date(t0.getTime() + 3 * DAY) },
    });
    await jobs.closeFeedbackRounds(new Date(t0.getTime() + 2 * DAY));
    expect((await prisma.feedbackRound.findUniqueOrThrow({ where: { id: round.id } })).status).toBe("OPEN");
    await jobs.closeFeedbackRounds(new Date(t0.getTime() + 4 * DAY));
    await jobs.closeFeedbackRounds(new Date(t0.getTime() + 4 * DAY));
    expect((await prisma.feedbackRound.findUniqueOrThrow({ where: { id: round.id } })).status).toBe("AUTO_CLOSED");
  });

  it("J3 nhắc sau 7 ngày, không nhắc trùng, tối đa 2 lần", async () => {
    const r = await makeRequest("ACCEPTED_UNPAID", t0);
    const p = await prisma.payment.create({
      data: { requestId: r.id, amount: 1_100_000, transferNote: "TASJOB", createdAt: t0 },
    });
    const count = async () => (await prisma.payment.findUniqueOrThrow({ where: { id: p.id } })).reminderCount;

    await jobs.sendPaymentReminders(new Date(t0.getTime() + 6 * DAY));
    expect(await count()).toBe(0);
    const day8 = new Date(t0.getTime() + 8 * DAY);
    await Promise.all([jobs.sendPaymentReminders(day8), jobs.sendPaymentReminders(day8)]);
    expect(await count()).toBe(1);
    await jobs.sendPaymentReminders(new Date(t0.getTime() + 10 * DAY));
    expect(await count()).toBe(1);
    await jobs.sendPaymentReminders(new Date(t0.getTime() + 16 * DAY));
    await jobs.sendPaymentReminders(new Date(t0.getTime() + 40 * DAY));
    expect(await count()).toBe(2);
  });

  it("J4 không tạm dừng dự án đang làm (IN_PROGRESS) hoặc demo mới công bố", async () => {
    const building = await makeRequest("IN_PROGRESS", t0);
    const fresh = await makeRequest("DEMO", t0);
    await prisma.demo.create({
      data: { requestId: fresh.id, url: "https://demo.example.com", publishedAt: new Date(t0.getTime() + 10 * DAY) },
    });
    await jobs.pauseSilentProjects(new Date(t0.getTime() + 20 * DAY));
    expect((await prisma.projectRequest.findUniqueOrThrow({ where: { id: building.id } })).status).toBe("IN_PROGRESS");
    expect((await prisma.projectRequest.findUniqueOrThrow({ where: { id: fresh.id } })).status).toBe("DEMO");
    await jobs.pauseSilentProjects(new Date(t0.getTime() + 25 * DAY));
    expect((await prisma.projectRequest.findUniqueOrThrow({ where: { id: fresh.id } })).status).toBe("PAUSED");
  });

  it("J4 tạm dừng sau 14 ngày im lặng, nhớ trạng thái cũ; J5 hết hạn sau 30 ngày tạm dừng", async () => {
    const r = await makeRequest("DEMO", t0);
    await jobs.pauseSilentProjects(new Date(t0.getTime() + 13 * DAY));
    expect((await prisma.projectRequest.findUniqueOrThrow({ where: { id: r.id } })).status).toBe("DEMO");

    const day15 = new Date(t0.getTime() + 15 * DAY);
    await jobs.pauseSilentProjects(day15);
    await jobs.pauseSilentProjects(day15);
    const paused = await prisma.projectRequest.findUniqueOrThrow({ where: { id: r.id } });
    expect(paused.status).toBe("PAUSED");
    expect(paused.pausedFromStatus).toBe("DEMO");
    expect(await prisma.projectEvent.count({ where: { requestId: r.id, toStatus: "PAUSED" } })).toBe(1);

    // Sự kiện PAUSED ghi theo giờ thật của máy; dời về day15 để mô phỏng.
    await prisma.projectEvent.updateMany({ where: { requestId: r.id, toStatus: "PAUSED" }, data: { createdAt: day15 } });
    await jobs.disableStaleDemosAndPurge(new Date(day15.getTime() + 29 * DAY));
    expect((await prisma.projectRequest.findUniqueOrThrow({ where: { id: r.id } })).status).toBe("PAUSED");
    await jobs.disableStaleDemosAndPurge(new Date(day15.getTime() + 31 * DAY));
    const expired = await prisma.projectRequest.findUniqueOrThrow({ where: { id: r.id }, include: { customer: true } });
    expect(expired.status).toBe("EXPIRED");
    expect(expired.customer.deletedAt).not.toBeNull();
  });

  it("J5 tắt demo khi chờ tiền quá 30 ngày", async () => {
    const r = await makeRequest("ACCEPTED_UNPAID", t0);
    const demo = await prisma.demo.create({ data: { requestId: r.id, url: "https://d2.example.com", publishedAt: t0 } });
    await prisma.payment.create({ data: { requestId: r.id, amount: 500_000, transferNote: "X", createdAt: t0 } });
    await jobs.disableStaleDemosAndPurge(new Date(t0.getTime() + 20 * DAY));
    expect((await prisma.demo.findUniqueOrThrow({ where: { id: demo.id } })).disabledAt).toBeNull();
    await jobs.disableStaleDemosAndPurge(new Date(t0.getTime() + 31 * DAY));
    expect((await prisma.demo.findUniqueOrThrow({ where: { id: demo.id } })).disabledAt).not.toBeNull();
  });
});
