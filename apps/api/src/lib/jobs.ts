import {
  DEMO_DISABLE_AFTER_DAYS,
  MAX_PAYMENT_REMINDERS,
  PAUSED_PURGE_AFTER_DAYS,
  PAYMENT_REMINDER_INTERVAL_DAYS,
  SILENT_PAUSE_DAYS,
  transition,
  type RequestStatus,
} from "@ta-studio/shared";
import { prisma } from "../db.js";
import { getEnv } from "../env.js";
import { decryptTrackToken } from "./crypto.js";
import { sendPausedEmail, sendPaymentReminderEmail } from "./email-flow.js";

/**
 * Job định kỳ đợt 2 (U13). Mỗi job nhận `now` để test bằng đồng hồ giả, và idempotent:
 * chạy lại cùng thời điểm không đổi gì thêm, không gửi trùng email (claim bằng updateMany có điều kiện).
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (now: Date, days: number) => new Date(now.getTime() - days * DAY_MS);

/** Link theo dõi cho email job. Không có token mã hoá (yêu cầu rất cũ) thì trả link trang chủ. */
function trackUrl(trackTokenEnc: string | null): string {
  const env = getEnv();
  const base = env.PUBLIC_BASE_URL.replace(/\/$/, "");
  const token = trackTokenEnc ? decryptTrackToken(trackTokenEnc, env.SESSION_SECRET) : null;
  return token ? `${base}/du-an/${token}` : base;
}

/** J2: vòng OPEN quá hạn 3 ngày → AUTO_CLOSED (coi như đồng ý). */
export async function closeFeedbackRounds(now: Date): Promise<number> {
  const res = await prisma.feedbackRound.updateMany({
    where: { status: "OPEN", dueAt: { lt: now } },
    data: { status: "AUTO_CLOSED" },
  });
  return res.count;
}

/** J3: nhắc thanh toán mỗi 7 ngày, tối đa 2 lần. */
export async function sendPaymentReminders(now: Date): Promise<number> {
  const due = daysAgo(now, PAYMENT_REMINDER_INTERVAL_DAYS);
  const candidates = await prisma.payment.findMany({
    where: {
      status: { in: ["PENDING", "REMINDED"] },
      reminderCount: { lt: MAX_PAYMENT_REMINDERS },
      amount: { gt: 0 },
      request: { status: "ACCEPTED_UNPAID" },
      OR: [
        { lastRemindedAt: null, createdAt: { lte: due } },
        { lastRemindedAt: { lte: due } },
      ],
    },
    include: { request: { include: { customer: true } } },
  });

  let sent = 0;
  for (const p of candidates) {
    // Claim trước khi gửi: lần chạy song song thứ hai sẽ thấy reminderCount đã đổi.
    const claimed = await prisma.payment.updateMany({
      where: { id: p.id, reminderCount: p.reminderCount, status: { in: ["PENDING", "REMINDED"] } },
      data: { reminderCount: p.reminderCount + 1, lastRemindedAt: now, status: "REMINDED" },
    });
    if (claimed.count === 0) continue;
    await sendPaymentReminderEmail({
      to: p.request.customer.email,
      customerName: p.request.customer.name,
      projectCode: p.request.code,
      trackUrl: trackUrl(p.request.trackTokenEnc),
      amount: p.amount,
      transferNote: p.transferNote,
    });
    sent += 1;
  }
  return sent;
}

// IN_PROGRESS không tạm dừng: lúc đó thầy đang làm, khách không có việc phải phản hồi (spec 01: sau khi đồng ý báo giá hoặc sau demo).
const PAUSABLE: RequestStatus[] = ["QUOTE_ACCEPTED", "DEMO"];

/** J4: khách im lặng > 14 ngày → PAUSED, nhớ trạng thái cũ để khách quay lại đúng chỗ. */
export async function pauseSilentProjects(now: Date): Promise<number> {
  const stale = await prisma.projectRequest.findMany({
    where: {
      status: { in: PAUSABLE },
      lastCustomerActivityAt: { lt: daysAgo(now, SILENT_PAUSE_DAYS) },
      // Đếm 14 ngày từ lần cuối chờ khách: demo vừa công bố thì chưa tính là im lặng.
      NOT: { demos: { some: { publishedAt: { gte: daysAgo(now, SILENT_PAUSE_DAYS) } } } },
    },
    include: { customer: true },
  });

  let paused = 0;
  for (const r of stale) {
    const to = transition(r.status, "PAUSED", "system");
    const moved = await prisma.$transaction(async (tx) => {
      const upd = await tx.projectRequest.updateMany({
        where: { id: r.id, status: r.status },
        data: { status: to, pausedFromStatus: r.status },
      });
      if (upd.count === 0) return false;
      await tx.projectEvent.create({
        data: {
          requestId: r.id,
          fromStatus: r.status,
          toStatus: to,
          actor: "system",
          note: `Tạm dừng: khách không phản hồi hơn ${SILENT_PAUSE_DAYS} ngày.`,
        },
      });
      return true;
    });
    if (!moved) continue;
    await sendPausedEmail({
      to: r.customer.email,
      customerName: r.customer.name,
      projectCode: r.code,
      trackUrl: trackUrl(r.trackTokenEnc),
    });
    paused += 1;
  }
  return paused;
}

/** J5: tắt demo của dự án chờ tiền quá 30 ngày; dự án tạm dừng quá 30 ngày → EXPIRED, xoá mềm khách. */
export async function disableStaleDemosAndPurge(now: Date): Promise<{ demosDisabled: number; expired: number }> {
  const cutoff = daysAgo(now, DEMO_DISABLE_AFTER_DAYS);
  const unpaid = await prisma.payment.findMany({
    where: { status: { in: ["PENDING", "REMINDED"] }, createdAt: { lt: cutoff }, request: { status: "ACCEPTED_UNPAID" } },
    select: { requestId: true },
  });
  const demos = await prisma.demo.updateMany({
    where: { requestId: { in: unpaid.map((p) => p.requestId) }, disabledAt: null },
    data: { disabledAt: now },
  });

  const purgeCutoff = daysAgo(now, PAUSED_PURGE_AFTER_DAYS);
  const pausedLong = await prisma.projectRequest.findMany({
    where: {
      status: "PAUSED",
      events: { some: { toStatus: "PAUSED", createdAt: { lt: purgeCutoff } } },
      NOT: { events: { some: { toStatus: "PAUSED", createdAt: { gte: purgeCutoff } } } },
    },
    select: { id: true, customerId: true },
  });

  let expired = 0;
  for (const r of pausedLong) {
    const to = transition("PAUSED", "EXPIRED", "system");
    const done = await prisma.$transaction(async (tx) => {
      const upd = await tx.projectRequest.updateMany({ where: { id: r.id, status: "PAUSED" }, data: { status: to } });
      if (upd.count === 0) return false;
      await tx.customer.update({ where: { id: r.customerId }, data: { deletedAt: now } });
      await tx.projectEvent.create({
        data: {
          requestId: r.id,
          fromStatus: "PAUSED",
          toStatus: to,
          actor: "system",
          note: `Tạm dừng quá ${PAUSED_PURGE_AFTER_DAYS} ngày: hết hạn, xoá mềm dữ liệu khách.`,
        },
      });
      return true;
    });
    if (done) expired += 1;
  }
  return { demosDisabled: demos.count, expired };
}

export async function runDailyJobs(now: Date) {
  return {
    closedRounds: await closeFeedbackRounds(now),
    paymentReminders: await sendPaymentReminders(now),
    paused: await pauseSilentProjects(now),
    ...(await disableStaleDemosAndPurge(now)),
  };
}
