import type { FeedbackKind, PackageType, RequestStatus } from "@ta-studio/shared";

/** Kiểu dữ liệu `flow` trong GET /api/v1/projects/:projectToken (apps/api/src/routes/delivery.ts → buildFlowView). */
export interface ProjectFlow {
  acceptedQuote: {
    id: string;
    package: PackageType;
    packageLabel: string;
    price: number;
    includedRounds: number;
    extraRoundPrice: number;
    deliveryDays: number;
    acceptedAt: string | null;
  } | null;
  spec: { version: number; markdown: string; lockedAt: string } | null;
  demos: Array<{
    id: string;
    url: string;
    label: string;
    publishedAt: string | null;
    reviewedByAdminAt?: string | null;
    disabledAt?: string | null;
  }>;
  rounds: Array<{
    id: string;
    number: number;
    status: "OPEN" | "SUBMITTED" | "AUTO_CLOSED" | "DONE";
    dueAt: string;
    submittedAt: string | null;
    isPaidExtra: boolean;
    items: Array<{
      id: string;
      content: string;
      kind: FeedbackKind | null;
      aiKind?: FeedbackKind | null;
      finalKind?: FeedbackKind | null;
    }>;
  }>;
  usage: {
    includedRounds: number;
    countedRounds: number;
    extraRounds: number;
    paidRoundNumbers: number[];
  } | null;
  openRound: { number: number; dueAt: string } | null;
  payment: {
    id: string;
    amount: number;
    transferNote: string;
    status: "PENDING" | "REMINDED" | "PAID" | "CANCELLED";
    paidAt: string | null;
    qrImageUrl: string | null;
    bankAccountName: string | null;
  } | null;
  delivery: {
    deliveryUrl: string | null;
    sourceCodeUrl: string | null;
    guideUrl: string | null;
    deliveredAt: string | null;
  } | null;
  actions: {
    canRespondQuote: boolean;
    canSubmitFeedback: boolean;
    canAccept: boolean;
    canResume: boolean;
  };
}

export interface AdminProjectFlow extends ProjectFlow {
  /** null: yêu cầu cũ chưa lưu token mã hoá; link mới được cấp khi gửi email kế tiếp. */
  trackUrl: string | null;
  payments: Array<{ id: string; amount: number; status: string; createdAt: string; paidAt: string | null }>;
}

export type { RequestStatus };
