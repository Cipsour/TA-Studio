import { formatVnd } from "@ta-studio/shared";
import { getEnv } from "../env.js";
import { escapeHtml, sendEmail } from "./email.js";

/** Mẫu email đợt 2 (U14). Mọi email cho khách đều do thầy bấm nút hoặc do job đã chốt trong docs/03. */

type SendResult = Promise<{ delivered: boolean; provider: string }>;

interface Row {
  label: string;
  value: string;
}

function layout(params: {
  title: string;
  greeting: string;
  paragraphs: string[];
  rows?: Row[];
  cta?: { label: string; url: string };
  footnote?: string;
}): string {
  const rows = params.rows?.length
    ? `<table style="width:100%;border-collapse:collapse;background:#F1F6F2;border-radius:10px;font-size:15px;margin:16px 0">${params.rows
        .map(
          (r) =>
            `<tr><td style="padding:8px 14px;color:#425E56">${escapeHtml(r.label)}</td><td style="padding:8px 14px;text-align:right;font-weight:700">${escapeHtml(r.value)}</td></tr>`,
        )
        .join("")}</table>`
    : "";
  const cta = params.cta
    ? `<p style="margin:24px 0"><a href="${escapeHtml(params.cta.url)}" style="display:inline-block;background:#126352;color:#FFFFFF;text-decoration:none;padding:14px 24px;border-radius:10px;font-weight:700;font-size:16px">${escapeHtml(params.cta.label)}</a></p>`
    : "";
  return `
    <div style="font-family:Inter,system-ui,sans-serif;max-width:580px;margin:0 auto;color:#193E38;line-height:1.65;font-size:16px">
      <div style="background:#173E35;color:#FFFFFF;padding:20px 24px;border-radius:12px 12px 0 0">
        <div style="font-size:13px;color:#D8F6AD;font-weight:700">TA STUDIO · TA TECH ACADEMY</div>
        <h1 style="margin:6px 0 0;font-size:20px">${escapeHtml(params.title)}</h1>
      </div>
      <div style="border:1px solid #D5DFD6;border-top:none;padding:24px;border-radius:0 0 12px 12px;background:#FFFFFF">
        <p>${escapeHtml(params.greeting)}</p>
        ${params.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
        ${rows}
        ${cta}
        ${params.footnote ? `<p style="font-size:14px;color:#425E56">${escapeHtml(params.footnote)}</p>` : ""}
      </div>
    </div>`;
}

function plain(params: {
  greeting: string;
  paragraphs: string[];
  rows?: Row[];
  cta?: { label: string; url: string };
  footnote?: string;
}): string {
  return [
    params.greeting,
    ...params.paragraphs,
    ...(params.rows ?? []).map((r) => `${r.label}: ${r.value}`),
    ...(params.cta ? [`${params.cta.label}: ${params.cta.url}`] : []),
    ...(params.footnote ? [params.footnote] : []),
  ].join("\n\n");
}

function send(to: string, subject: string, content: Parameters<typeof layout>[0]): SendResult {
  return sendEmail({ to, subject, html: layout(content), text: plain(content) });
}

async function notifyAdmin(subject: string, text: string, adminUrl?: string): Promise<void> {
  const env = getEnv();
  if (!env.ADMIN_NOTIFY_EMAIL) return;
  await sendEmail({
    to: env.ADMIN_NOTIFY_EMAIL,
    subject: `[TA Studio] ${subject}`,
    html: `<p>${escapeHtml(text)}</p>${adminUrl ? `<p><a href="${escapeHtml(adminUrl)}">Mở trang Admin</a></p>` : ""}`,
    text: adminUrl ? `${text}\n${adminUrl}` : text,
  });
}

export function sendQuoteEmail(p: {
  to: string;
  customerName: string;
  projectCode: string;
  trackUrl: string;
  packageLabel: string;
  price: number;
  deliveryDays: number;
  includedRounds: number;
  extraRoundPrice: number;
  note: string | null;
}): SendResult {
  return send(p.to, `Báo giá ${p.projectCode} – TA Studio`, {
    title: `Báo giá cho yêu cầu ${p.projectCode}`,
    greeting: `Chào ${p.customerName},`,
    paragraphs: [
      "Mình đã xem kỹ yêu cầu của bạn. Dưới đây là báo giá cố định, không phát sinh nếu không thêm việc ngoài phạm vi.",
      "Không cần đặt cọc. Bạn bấm Đồng ý là mình bắt đầu làm; dùng thử ưng ý rồi mới thanh toán 1 lần khi nghiệm thu.",
      ...(p.note ? [`Ghi chú: ${p.note}`] : []),
    ],
    rows: [
      { label: "Gói", value: p.packageLabel },
      { label: "Giá", value: formatVnd(p.price) },
      { label: "Thời gian làm", value: `khoảng ${p.deliveryDays} ngày` },
      { label: "Vòng góp ý", value: `${p.includedRounds} vòng, mỗi vòng ≤ 10 mục trong 3 ngày` },
      { label: "Vượt số vòng", value: `${formatVnd(p.extraRoundPrice)}/vòng` },
    ],
    cta: { label: "Xem và đồng ý báo giá", url: p.trackUrl },
    footnote: "Lỗi làm sai so với mô tả đã chốt được sửa miễn phí, bảo hành 30 ngày.",
  });
}

export function sendDemoPublishedEmail(p: {
  to: string;
  customerName: string;
  projectCode: string;
  trackUrl: string;
  roundNumber: number;
  includedRounds: number;
  dueAt: Date;
}): SendResult {
  const due = p.dueAt.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" });
  return send(p.to, `Có bản chạy thử ${p.projectCode} – TA Studio`, {
    title: "Bản chạy thử đã sẵn sàng",
    greeting: `Chào ${p.customerName},`,
    paragraphs: [
      "Bạn mở link bên dưới để dùng thử. Ghi lại những chỗ muốn chỉnh rồi gửi một lần (tối đa 10 mục).",
      "Ưng ý rồi thì bấm Nghiệm thu, mình gửi mã QR để chuyển khoản.",
    ],
    rows: [
      { label: "Vòng góp ý", value: `Vòng ${p.roundNumber} (gói gồm ${p.includedRounds} vòng)` },
      { label: "Hạn gửi góp ý", value: due },
    ],
    cta: { label: "Mở bản chạy thử", url: p.trackUrl },
    footnote: "Quá hạn mà chưa gửi góp ý thì coi như bạn đồng ý với bản này. Lỗi kỹ thuật không tính vào số vòng.",
  });
}

export function sendAcceptedEmail(p: {
  to: string;
  customerName: string;
  projectCode: string;
  trackUrl: string;
  amount: number;
  transferNote: string;
}): SendResult {
  return send(p.to, `Nghiệm thu ${p.projectCode} – hướng dẫn thanh toán`, {
    title: "Cảm ơn bạn đã nghiệm thu",
    greeting: `Chào ${p.customerName},`,
    paragraphs: [
      "Bạn mở link theo dõi để quét mã VietQR: app ngân hàng sẽ điền sẵn số tiền và nội dung chuyển khoản.",
      "Ngay khi mình xác nhận đã nhận tiền, bạn nhận link chính thức, mã nguồn và hướng dẫn sử dụng.",
    ],
    rows: [
      { label: "Số tiền", value: formatVnd(p.amount) },
      { label: "Nội dung chuyển khoản", value: p.transferNote },
    ],
    cta: { label: "Mở mã QR thanh toán", url: p.trackUrl },
  });
}

export function sendPaymentReminderEmail(p: {
  to: string;
  customerName: string;
  projectCode: string;
  trackUrl: string;
  amount: number;
  transferNote: string;
}): SendResult {
  return send(p.to, `Nhắc thanh toán ${p.projectCode} – TA Studio`, {
    title: "Nhắc nhẹ về thanh toán",
    greeting: `Chào ${p.customerName},`,
    paragraphs: [
      "Bạn đã nghiệm thu nhưng mình chưa nhận được chuyển khoản. Nếu bạn đã chuyển rồi thì bỏ qua email này, mình sẽ kiểm tra lại.",
    ],
    rows: [
      { label: "Số tiền", value: formatVnd(p.amount) },
      { label: "Nội dung chuyển khoản", value: p.transferNote },
    ],
    cta: { label: "Mở mã QR thanh toán", url: p.trackUrl },
    footnote: "Cần đổi lịch thanh toán thì nhắn Zalo cho mình nhé.",
  });
}

export function sendPausedEmail(p: {
  to: string;
  customerName: string;
  projectCode: string;
  trackUrl: string;
}): SendResult {
  return send(p.to, `Tạm dừng ${p.projectCode} – TA Studio`, {
    title: "Dự án tạm dừng",
    greeting: `Chào ${p.customerName},`,
    paragraphs: [
      "Đã hơn 14 ngày mình chưa nhận được phản hồi nên tạm dừng dự án để không làm bạn bị động.",
      "Khi nào bạn sẵn sàng, mở link bên dưới và bấm Tiếp tục. Sau 30 ngày tạm dừng, dữ liệu dự án sẽ được xoá.",
    ],
    cta: { label: "Tiếp tục dự án", url: p.trackUrl },
  });
}

export function sendDeliveredEmail(p: {
  to: string;
  customerName: string;
  projectCode: string;
  trackUrl: string;
  deliveryUrl: string;
  sourceCodeUrl: string | null;
  guideUrl: string | null;
}): SendResult {
  const rows: Row[] = [{ label: "Link chính thức", value: p.deliveryUrl }];
  if (p.sourceCodeUrl) rows.push({ label: "Mã nguồn", value: p.sourceCodeUrl });
  if (p.guideUrl) rows.push({ label: "Hướng dẫn", value: p.guideUrl });
  return send(p.to, `Bàn giao ${p.projectCode} – TA Studio`, {
    title: "Đã nhận tiền, bàn giao app",
    greeting: `Chào ${p.customerName},`,
    paragraphs: [
      "Mình đã nhận được chuyển khoản. Cảm ơn bạn đã tin tưởng TA Studio!",
      "App, dữ liệu và mã nguồn thuộc về bạn. Lỗi làm sai so với mô tả đã chốt được sửa miễn phí trong 30 ngày.",
    ],
    rows,
    cta: { label: "Mở trang bàn giao", url: p.trackUrl },
  });
}

export const adminNotify = {
  quoteAccepted: (code: string, name: string, url: string) =>
    notifyAdmin(`${code}: khách đồng ý báo giá`, `${name} đã đồng ý báo giá ${code}. SPEC v1 đã khoá, có thể bắt đầu làm.`, url),
  quoteDeclined: (code: string, name: string, reason: string | undefined, url: string) =>
    notifyAdmin(`${code}: khách từ chối báo giá`, `${name} từ chối báo giá ${code}.${reason ? ` Lý do: ${reason}` : ""}`, url),
  feedbackSubmitted: (code: string, round: number, count: number, url: string) =>
    notifyAdmin(`${code}: góp ý vòng ${round}`, `Khách gửi ${count} mục góp ý vòng ${round} cho ${code}. Vào duyệt loại góp ý.`, url),
  accepted: (code: string, amount: number, url: string) =>
    notifyAdmin(`${code}: khách nghiệm thu`, `Khách đã nghiệm thu ${code}, chờ chuyển khoản ${formatVnd(amount)}.`, url),
  resumed: (code: string, url: string) =>
    notifyAdmin(`${code}: khách tiếp tục dự án`, `Khách đã bấm tiếp tục dự án ${code} sau khi tạm dừng.`, url),
};
