import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  formatVnd,
  PACKAGE_LABELS,
  STATUS_LABELS,
  type IdeaSummary,
  type PackageType,
  type RequestStatus,
} from "@ta-studio/shared";
import { Layout } from "../components/Layout";
import { BRAND } from "../content/landing";
import { ApiError, apiFetch } from "../lib/api";

interface ProjectDetailResponse {
  code: string;
  status: RequestStatus;
  customerName: string;
  summary: IdeaSummary;
  confirmedAt: string | null;
  reviewDueAt: string | null;
  rejectReason: string | null;
  pendingQuestions: string | null;
  latestQuote: {
    package: PackageType;
    price: number;
    includedRounds: number;
    deliveryDays: number;
    note: string | null;
  } | null;
  latestDemo: {
    url: string;
    label: string;
    publishedAt: string | null;
  } | null;
  events: Array<{
    id: string;
    toStatus: RequestStatus;
    note: string | null;
    createdAt: string;
  }>;
}

const PROGRESS_STEPS: Array<{ label: string; statuses: RequestStatus[] }> = [
  { label: "Đã gửi yêu cầu", statuses: ["PENDING_EMAIL"] },
  { label: "Đã xác nhận email", statuses: ["CONFIRMED", "NEED_INFO"] },
  { label: "Đã gửi báo giá", statuses: ["QUOTED"] },
  { label: "Đã đồng ý (không cọc)", statuses: ["QUOTE_ACCEPTED", "IN_PROGRESS"] },
  { label: "Bản chạy thử", statuses: ["DEMO"] },
  { label: "Nghiệm thu & bàn giao", statuses: ["ACCEPTED_UNPAID", "DELIVERED"] },
];

function stepIndexForStatus(status: RequestStatus): number {
  const idx = PROGRESS_STEPS.findIndex((s) => s.statuses.includes(status));
  return idx === -1 ? 0 : idx;
}

export function ProjectPage() {
  const { projectToken } = useParams<{ projectToken: string }>();
  const [data, setData] = useState<ProjectDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [previewConfirmUrl, setPreviewConfirmUrl] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!projectToken) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<ProjectDetailResponse>(
        `/api/v1/projects/${encodeURIComponent(projectToken)}`,
      );
      setData(res);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Không thể tải thông tin dự án.",
      );
    } finally {
      setLoading(false);
    }
  }, [projectToken]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleResend() {
    if (!projectToken || busy) return;
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const res = await apiFetch<{ sent: boolean; previewConfirmUrl?: string }>(
        `/api/v1/projects/${encodeURIComponent(projectToken)}/resend-email`,
        { method: "POST" },
      );
      setNotice("Đã gửi lại email xác nhận. Vui lòng kiểm tra cả mục Thư rác (Spam).");
      if (res.previewConfirmUrl) {
        setPreviewConfirmUrl(res.previewConfirmUrl);
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Không thể gửi lại email.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleReply(e: React.FormEvent) {
    e.preventDefault();
    if (!projectToken || !replyText.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`/api/v1/projects/${encodeURIComponent(projectToken)}/reply`, {
        method: "POST",
        body: JSON.stringify({ message: replyText.trim() }),
      });
      setReplyText("");
      setNotice("Đã gửi câu trả lời cho thầy Tuấn Anh.");
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không thể gửi trả lời.");
    } finally {
      setBusy(false);
    }
  }

  const currentIdx = data ? stepIndexForStatus(data.status) : 0;

  return (
    <Layout>
      <div className="max-w-[720px] mx-auto px-4 py-8 space-y-5">
        {loading && <div className="ta-card p-6">Đang tải thông tin dự án…</div>}

        {!loading && error && (
          <div className="ta-card p-6" style={{ color: "var(--ta-danger)" }}>
            {error}
          </div>
        )}

        {!loading && data && (
          <>
            <div className="ta-dark-block rounded-2xl p-6 space-y-2">
              <p className="text-xs font-semibold text-white/75 m-0">
                TA Studio · Mã {data.code}
              </p>
              <h1 className="text-2xl font-extrabold m-0">
                {data.summary.desiredTool}
              </h1>
              <span
                className="inline-block px-3 py-1 rounded-full text-sm font-bold mt-1"
                style={{ backgroundColor: "var(--ta-accent)", color: "#193E38" }}
              >
                {STATUS_LABELS[data.status]}
              </span>
            </div>

            {notice && (
              <div
                className="ta-card p-4 text-sm font-semibold"
                style={{
                  backgroundColor: "var(--ta-surface-tint)",
                  color: "var(--ta-primary)",
                }}
              >
                {notice}
                {previewConfirmUrl && (
                  <div className="mt-2">
                    <a href={previewConfirmUrl} className="underline">
                      Mở trang xác nhận (chế độ thử)
                    </a>
                  </div>
                )}
              </div>
            )}

            {/* Tiến độ 6 bước */}
            <div className="ta-card p-6 space-y-4">
              <h2 className="text-lg font-extrabold m-0">Tiến độ dự án</h2>
              <ol className="space-y-3 list-none p-0 m-0">
                {PROGRESS_STEPS.map((step, idx) => {
                  const done =
                    data.status !== "REJECTED" &&
                    data.status !== "EXPIRED" &&
                    idx < currentIdx;
                  const active =
                    data.status !== "REJECTED" &&
                    data.status !== "EXPIRED" &&
                    idx === currentIdx;
                  return (
                    <li key={step.label} className="flex items-center gap-3">
                      <span
                        className="w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
                        style={
                          done
                            ? { backgroundColor: "var(--ta-primary)", color: "#FFFFFF" }
                            : active
                              ? { backgroundColor: "var(--ta-accent)", color: "#193E38" }
                              : {
                                  border: "2px solid var(--ta-border)",
                                  color: "var(--ta-ink-sub)",
                                }
                        }
                      >
                        {done ? "✓" : idx + 1}
                      </span>
                      <span
                        className={active || done ? "font-semibold" : ""}
                        style={{
                          color:
                            active || done ? "var(--ta-ink)" : "var(--ta-ink-sub)",
                        }}
                      >
                        {step.label}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Hành động theo trạng thái Đợt 1 */}
            {data.status === "PENDING_EMAIL" && (
              <div className="ta-card p-6 space-y-3">
                <h2 className="text-lg font-bold m-0">Chờ xác nhận email</h2>
                <p className="text-base m-0" style={{ color: "var(--ta-ink-sub)" }}>
                  Hãy mở email từ TA Studio và bấm nút <strong>Xác nhận yêu cầu</strong> để thầy Tuấn Anh bắt đầu xem và báo giá.
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleResend()}
                  className="ta-btn-outline px-5 cursor-pointer disabled:opacity-50"
                >
                  {busy ? "Đang gửi…" : "Gửi lại email xác nhận"}
                </button>
              </div>
            )}

            {data.status === "NEED_INFO" && (
              <form
                onSubmit={(e) => void handleReply(e)}
                className="ta-card p-6 space-y-3"
              >
                <h2 className="text-lg font-bold m-0">Thầy Tuấn Anh cần hỏi thêm</h2>
                {data.pendingQuestions && (
                  <pre
                    className="whitespace-pre-wrap font-sans text-[15px] p-4 rounded-xl m-0"
                    style={{ backgroundColor: "var(--ta-surface-soft)" }}
                  >
                    {data.pendingQuestions}
                  </pre>
                )}
                <label className="block space-y-1">
                  <span className="text-sm font-semibold">Câu trả lời của bạn</span>
                  <textarea
                    rows={4}
                    required
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Nhập thông tin bổ sung tại đây…"
                    className="w-full p-3 rounded-[10px] border text-base"
                    style={{
                      borderColor: "var(--ta-border)",
                      backgroundColor: "var(--ta-surface)",
                    }}
                  />
                </label>
                <button
                  type="submit"
                  disabled={busy}
                  className="ta-btn-primary px-6 cursor-pointer"
                >
                  Gửi câu trả lời
                </button>
              </form>
            )}

            {data.status === "REJECTED" && data.rejectReason && (
              <div
                className="ta-card p-6 space-y-2"
                style={{ backgroundColor: "var(--ta-danger-bg)" }}
              >
                <h2 className="text-lg font-bold m-0" style={{ color: "var(--ta-danger)" }}>
                  Yêu cầu chưa thể nhận
                </h2>
                <p className="m-0">{data.rejectReason}</p>
              </div>
            )}

            {data.latestQuote && (
              <div className="ta-card p-6 space-y-2">
                <h2 className="text-lg font-bold m-0">Báo giá đã gửi</h2>
                <div className="flex justify-between">
                  <span>Gói {PACKAGE_LABELS[data.latestQuote.package]}</span>
                  <strong>{formatVnd(data.latestQuote.price)}</strong>
                </div>
                <div className="text-sm" style={{ color: "var(--ta-ink-sub)" }}>
                  Thời gian làm dự kiến: {data.latestQuote.deliveryDays} ngày · Gồm{" "}
                  {data.latestQuote.includedRounds} vòng góp ý · Không đặt cọc.
                </div>
              </div>
            )}

            {data.latestDemo && (
              <div className="ta-card p-6 space-y-3">
                <span
                  className="inline-block text-xs font-bold px-2.5 py-1 rounded"
                  style={{ backgroundColor: "var(--ta-accent)", color: "#193E38" }}
                >
                  {data.latestDemo.label}
                </span>
                <div>
                  <a
                    href={data.latestDemo.url}
                    target="_blank"
                    rel="noreferrer"
                    className="ta-btn-primary px-5 inline-flex items-center no-underline"
                  >
                    Mở bản chạy thử ↗
                  </a>
                </div>
              </div>
            )}

            <p className="text-sm text-center" style={{ color: "var(--ta-ink-sub)" }}>
              Link này chỉ dành cho bạn. Cần hỗ trợ nhanh:{" "}
              <a
                href={BRAND.zaloUrl}
                target="_blank"
                rel="noreferrer"
                className="font-semibold underline"
                style={{ color: "var(--ta-primary)" }}
              >
                {BRAND.zaloLabel}
              </a>
              .
            </p>
          </>
        )}
      </div>
    </Layout>
  );
}
