import type { IdeaSummary } from "@ta-studio/shared";
import { getEnv } from "../env.js";

export interface SendEmailPayload {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export async function sendEmail(
  payload: SendEmailPayload,
): Promise<{ delivered: boolean; provider: string }> {
  const env = getEnv();

  if (env.EMAIL_PROVIDER === "resend" && env.RESEND_API_KEY) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: env.EMAIL_FROM,
          to: [payload.to],
          subject: payload.subject,
          html: payload.html,
          text: payload.text,
        }),
      });
      return { delivered: res.ok, provider: "resend" };
    } catch {
      return { delivered: false, provider: "resend" };
    }
  }

  if (env.NODE_ENV === "production") {
    return { delivered: false, provider: env.EMAIL_PROVIDER };
  }

  if (env.NODE_ENV !== "test") {
    console.info(
      `[email:${env.EMAIL_PROVIDER}] to=${payload.to} subject="${payload.subject}"`,
    );
  }
  return { delivered: true, provider: "console" };
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function sendConfirmationEmail(params: {
  to: string;
  customerName: string;
  projectCode: string;
  confirmUrl: string;
  trackUrl: string;
  summary: IdeaSummary;
}): Promise<{ delivered: boolean; provider: string }> {
  const { customerName, projectCode, confirmUrl, trackUrl, summary } = params;
  const subject = `Xác nhận yêu cầu ${projectCode} – TA Studio`;

  const html = `
    <div style="font-family:Inter,system-ui,sans-serif;max-width:580px;margin:0 auto;color:#193E38;line-height:1.6">
      <div style="background:#173E35;color:#FFFFFF;padding:20px 24px;border-radius:12px 12px 0 0">
        <div style="font-size:13px;color:#D8F6AD;font-weight:700">TA STUDIO · TA TECH ACADEMY</div>
        <h1 style="margin:6px 0 0;font-size:20px">Xác nhận yêu cầu của bạn (${escapeHtml(projectCode)})</h1>
      </div>
      <div style="border:1px solid #D5DFD6;border-top:none;padding:24px;border-radius:0 0 12px 12px;background:#FFFFFF">
        <p>Chào <strong>${escapeHtml(customerName)}</strong>,</p>
        <p>TA Studio đã ghi nhận ý tưởng của bạn. Bấm nút bên dưới để xác nhận yêu cầu (liên kết có hiệu lực 7 ngày):</p>
        <p style="margin:24px 0">
          <a href="${escapeHtml(confirmUrl)}" style="display:inline-block;background:#126352;color:#FFFFFF;text-decoration:none;padding:13px 22px;border-radius:10px;font-weight:700">Xác nhận yêu cầu</a>
        </p>
        <div style="background:#F1F6F2;padding:16px;border-radius:10px;font-size:14px">
          <div><strong>Lĩnh vực:</strong> ${escapeHtml(summary.roleAndDomain)}</div>
          <div><strong>Vấn đề:</strong> ${escapeHtml(summary.painPoint)}</div>
          <div><strong>Công cụ mong muốn:</strong> ${escapeHtml(summary.desiredTool)}</div>
          <div><strong>Người dùng & thiết bị:</strong> ${escapeHtml(summary.usersAndDevices)}</div>
          <div><strong>Hạn & ngân sách:</strong> ${escapeHtml(summary.deadlineAndBudget)}</div>
        </div>
        <p style="margin-top:18px;font-size:14px;color:#425E56">
          <strong>Chính sách rõ ràng:</strong> Không cần đặt cọc. Đồng ý báo giá là bắt đầu làm, dùng thử ưng ý rồi mới thanh toán 1 lần khi nghiệm thu.
        </p>
        <p style="font-size:14px;color:#425E56">
          Link theo dõi tiến độ riêng của bạn: <a href="${escapeHtml(trackUrl)}" style="color:#126352">${escapeHtml(trackUrl)}</a>
        </p>
      </div>
    </div>
  `;

  const text = [
    `Chào ${customerName},`,
    `TA Studio đã ghi nhận yêu cầu ${projectCode}.`,
    `Mở link sau và bấm nút Xác nhận (hiệu lực 7 ngày): ${confirmUrl}`,
    `Link theo dõi dự án: ${trackUrl}`,
    `Không cần đặt cọc — dùng thử ưng ý mới thanh toán khi nghiệm thu.`,
  ].join("\n\n");

  return sendEmail({ to: params.to, subject, html, text });
}

export async function sendAdminNewConfirmedEmail(params: {
  projectCode: string;
  customerName: string;
  groupLabel: string;
  adminUrl: string;
}): Promise<void> {
  const env = getEnv();
  if (!env.ADMIN_NOTIFY_EMAIL) return;

  await sendEmail({
    to: env.ADMIN_NOTIFY_EMAIL,
    subject: `[TA Studio] Yêu cầu mới đã xác nhận: ${params.projectCode}`,
    html: `<p>Khách <strong>${escapeHtml(params.customerName)}</strong> (${escapeHtml(params.groupLabel)}) vừa xác nhận yêu cầu <strong>${escapeHtml(params.projectCode)}</strong>.</p><p><a href="${escapeHtml(params.adminUrl)}">Mở trang duyệt Admin</a> (hạn duyệt 48 giờ).</p>`,
    text: `Khách ${params.customerName} (${params.groupLabel}) vừa xác nhận yêu cầu ${params.projectCode}. Xem tại: ${params.adminUrl}`,
  });
}

export async function sendRejectEmail(params: {
  to: string;
  customerName: string;
  projectCode: string;
  reason: string;
}): Promise<void> {
  await sendEmail({
    to: params.to,
    subject: `Phản hồi yêu cầu ${params.projectCode} – TA Studio`,
    html: `<p>Chào <strong>${escapeHtml(params.customerName)}</strong>,</p><p>Cảm ơn bạn đã gửi ý tưởng <strong>${escapeHtml(params.projectCode)}</strong> cho TA Studio. Rất tiếc hiện tại TA Studio chưa thể nhận yêu cầu này vì lý do sau:</p><blockquote style="border-left:3px solid #126352;padding-left:12px;color:#425E56">${escapeHtml(params.reason)}</blockquote><p>Nếu bạn muốn thu gọn phạm vi còn 2–3 màn hình nhỏ, hãy nhắn Zalo cho thầy Tuấn Anh nhé.</p>`,
    text: `Chào ${params.customerName}, TA Studio hiện chưa thể nhận yêu cầu ${params.projectCode}. Lý do: ${params.reason}`,
  });
}
