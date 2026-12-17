import type { IdeaSummary, PackageType } from "./schemas/index.js";
import { formatVnd } from "./pricing.js";

/**
 * Quy tắc đợt 2 (giao hàng, góp ý, thanh toán). Hàm pure, có test.
 * Số liệu chính sách lấy từ docs/00-quyet-dinh.md, không tự đổi:
 * - Một vòng góp ý: tối đa 10 mục, hạn 3 ngày sau khi công bố bản chạy thử.
 * - Vòng chỉ có lỗi (BUG) không tính vòng.
 * - Vượt số vòng của gói: phí extraRoundPrice mỗi vòng (20% giá gói, tối thiểu 200.000 đ).
 * - Thanh toán 100% một lần khi khách bấm Nghiệm thu.
 */

export const MAX_FEEDBACK_ITEMS = 10;
export const FEEDBACK_WINDOW_DAYS = 3;
export const SILENT_PAUSE_DAYS = 14;
export const PAYMENT_REMINDER_INTERVAL_DAYS = 7;
export const MAX_PAYMENT_REMINDERS = 2;
export const DEMO_DISABLE_AFTER_DAYS = 30;
export const PAUSED_PURGE_AFTER_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

export type FeedbackKindValue = "BUG" | "IN_SCOPE" | "OUT_OF_SCOPE";

export interface RoundUsageInput {
  number: number;
  /** Loại cuối cùng của từng mục: finalKind nếu thầy đã duyệt, không thì aiKind, chưa có thì null. */
  itemKinds: readonly (FeedbackKindValue | null)[];
}

export interface RoundUsage {
  includedRounds: number;
  /** Số vòng đã tính (có ít nhất 1 mục IN_SCOPE hoặc chưa phân loại). */
  countedRounds: number;
  /** Số vòng vượt gói, mỗi vòng tính phí extraRoundPrice. */
  extraRounds: number;
  /** Số thứ tự các vòng bị tính phí. */
  paidRoundNumbers: number[];
}

/**
 * Một vòng được tính khi có ít nhất 1 mục trong phạm vi.
 * Mục chưa phân loại (null) được coi là trong phạm vi cho tới khi thầy duyệt, để bộ đếm không báo thiếu.
 * Vòng toàn lỗi (BUG) hoặc toàn yêu cầu mới (OUT_OF_SCOPE) không tính vòng.
 */
export function isRoundCounted(itemKinds: readonly (FeedbackKindValue | null)[]): boolean {
  return itemKinds.some((k) => k === null || k === "IN_SCOPE");
}

export function computeRoundUsage(
  includedRounds: number,
  rounds: readonly RoundUsageInput[],
): RoundUsage {
  const sorted = [...rounds].sort((a, b) => a.number - b.number);
  let counted = 0;
  const paidRoundNumbers: number[] = [];
  for (const round of sorted) {
    if (round.itemKinds.length === 0 || !isRoundCounted(round.itemKinds)) continue;
    counted += 1;
    if (counted > includedRounds) paidRoundNumbers.push(round.number);
  }
  return {
    includedRounds,
    countedRounds: counted,
    extraRounds: paidRoundNumbers.length,
    paidRoundNumbers,
  };
}

export function feedbackDueAt(publishedAt: Date): Date {
  return new Date(publishedAt.getTime() + FEEDBACK_WINDOW_DAYS * DAY_MS);
}

export function isPastDue(dueAt: Date, now: Date): boolean {
  return now.getTime() > dueAt.getTime();
}

/** Tổng tiền thanh toán khi nghiệm thu = giá báo giá đã đồng ý + phí các vòng vượt gói. */
export function computeAcceptanceAmount(params: {
  quotePrice: number;
  extraRoundPrice: number;
  extraRounds: number;
}): { total: number; lines: { label: string; amount: number }[] } {
  const lines = [{ label: "Giá theo báo giá đã đồng ý", amount: params.quotePrice }];
  if (params.extraRounds > 0) {
    lines.push({
      label: `${params.extraRounds} vòng góp ý vượt gói × ${formatVnd(params.extraRoundPrice)}`,
      amount: params.extraRounds * params.extraRoundPrice,
    });
  }
  return { total: lines.reduce((s, l) => s + l.amount, 0), lines };
}

/** Nội dung chuyển khoản: mã dự án bỏ dấu gạch, chỉ chữ và số (ngân hàng hay cắt ký tự đặc biệt). */
export function buildTransferNote(projectCode: string): string {
  return projectCode.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 25);
}

export interface BankAccountConfig {
  /** Mã BIN 6 số của ngân hàng theo NAPAS, vd 970436 (Vietcombank). */
  bankBin: string;
  accountNo: string;
  accountName: string;
}

/**
 * Link ảnh VietQR (img.vietqr.io). App ngân hàng quét sẽ điền sẵn số tiền và nội dung.
 * Trả null nếu thiếu cấu hình hoặc số tiền ≤ 0.
 */
export function buildVietQrImageUrl(
  bank: BankAccountConfig | null,
  amount: number,
  transferNote: string,
): string | null {
  if (!bank || amount <= 0) return null;
  if (!/^\d{6}$/.test(bank.bankBin) || !/^[0-9A-Za-z]{4,20}$/.test(bank.accountNo)) return null;
  const params = new URLSearchParams({
    amount: String(Math.round(amount)),
    addInfo: transferNote,
    accountName: bank.accountName,
  });
  return `https://img.vietqr.io/image/${bank.bankBin}-${bank.accountNo}-compact2.png?${params.toString()}`;
}

export interface SpecInput {
  projectCode: string;
  customerName: string;
  summary: IdeaSummary;
  analysis: {
    screens: { name: string; purpose: string }[];
    features: string[];
    hasLogin: boolean;
    hasReport: boolean;
  } | null;
  quote: {
    packageLabel: string;
    package: PackageType;
    price: number;
    includedRounds: number;
    extraRoundPrice: number;
    deliveryDays: number;
    note: string | null;
  };
  lockedAt: Date;
}

function mdLine(text: string): string {
  return text.replace(/\r?\n+/g, " ").trim();
}

/** Nội dung SPEC.md v1, khoá khi khách đồng ý báo giá. Là căn cứ phân loại góp ý (lỗi / trong / ngoài phạm vi). */
export function buildSpecMarkdown(input: SpecInput): string {
  const { summary, analysis, quote } = input;
  const lines: string[] = [
    `# SPEC ${input.projectCode} · v1`,
    "",
    `Khách: ${mdLine(input.customerName)} · Khoá ngày ${input.lockedAt.toISOString().slice(0, 10)}`,
    "",
    "## Bài toán",
    "",
    `- Lĩnh vực: ${mdLine(summary.roleAndDomain)}`,
    `- Việc đang mất thời gian: ${mdLine(summary.painPoint)}`,
    `- Công cụ mong muốn: ${mdLine(summary.desiredTool)}`,
    `- Người dùng và thiết bị: ${mdLine(summary.usersAndDevices)}`,
    `- Mẫu tham khảo: ${mdLine(summary.referenceSample)}`,
    `- Hạn và ngân sách khách nêu: ${mdLine(summary.deadlineAndBudget)}`,
    "",
  ];

  if (analysis) {
    lines.push("## Màn hình", "");
    analysis.screens.forEach((s, i) => {
      lines.push(`${i + 1}. **${mdLine(s.name)}**: ${mdLine(s.purpose)}`);
    });
    lines.push("", "## Tính năng", "");
    analysis.features.forEach((f) => lines.push(`- ${mdLine(f)}`));
    lines.push(
      `- Đăng nhập: ${analysis.hasLogin ? "có" : "không"}`,
      `- Báo cáo tổng hợp: ${analysis.hasReport ? "có" : "không"}`,
      "",
    );
  }

  lines.push(
    "## Phạm vi và giá",
    "",
    `- Gói: ${quote.packageLabel}`,
    `- Giá: ${formatVnd(quote.price)}, thanh toán 1 lần khi nghiệm thu, không đặt cọc`,
    `- Thời gian làm: khoảng ${quote.deliveryDays} ngày`,
    `- Góp ý: ${quote.includedRounds} vòng, mỗi vòng tối đa ${MAX_FEEDBACK_ITEMS} mục trong ${FEEDBACK_WINDOW_DAYS} ngày; vượt gói ${formatVnd(quote.extraRoundPrice)}/vòng`,
    "- Lỗi làm sai so với SPEC này: sửa miễn phí, bảo hành 30 ngày, không tính vòng",
    "- Việc ngoài SPEC này: yêu cầu mới, báo giá riêng",
  );
  if (quote.note) lines.push(`- Ghi chú: ${mdLine(quote.note)}`);
  lines.push("");
  return lines.join("\n");
}
