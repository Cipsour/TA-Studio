import { useState } from "react";
import {
  FEEDBACK_KIND_LABELS,
  FeedbackKindSchema,
  formatVnd,
  type RequestStatus,
} from "@ta-studio/shared";
import { useAdminFlow } from "../hooks/useAdminFlow";

interface Props {
  requestId: string;
  status: RequestStatus;
  latestQuoteId: string | null;
  onStatusChanged: () => Promise<void>;
}

const INPUT = "w-full min-h-[44px] px-3 rounded-[10px] border text-base";
const INPUT_STYLE = { borderColor: "var(--ta-border)", backgroundColor: "var(--ta-surface)" } as const;
const BOX = "rounded-xl p-4 space-y-3 text-[15px]";
const BOX_STYLE = { backgroundColor: "var(--ta-surface-soft)" } as const;

/** Bảng điều khiển đợt 2 trong trang chi tiết admin. */
export function AdminFlowPanel({ requestId, status, latestQuoteId, onStatusChanged }: Props) {
  const a = useAdminFlow(requestId, onStatusChanged);
  const [demoUrl, setDemoUrl] = useState("");
  const [checkedDemo, setCheckedDemo] = useState<string | null>(null);
  const [delivery, setDelivery] = useState({ deliveryUrl: "", sourceCodeUrl: "", guideUrl: "" });
  const flow = a.flow;
  const pendingPayment = flow?.payments.find((p) => p.status === "PENDING" || p.status === "REMINDED") ?? null;
  const canAddDemo = ["IN_PROGRESS", "DEMO", "ACCEPTED_UNPAID"].includes(status);

  async function copyTrackUrl() {
    if (!flow?.trackUrl) return;
    await navigator.clipboard.writeText(flow.trackUrl).catch(() => undefined);
    a.setMessage({ kind: "ok", text: "Đã chép link theo dõi của khách." });
  }

  return (
    <div className="space-y-4 pt-3 border-t" style={{ borderColor: "var(--ta-border)" }}>
      <h3 className="text-lg font-extrabold m-0">Đợt 2 · Làm và bàn giao</h3>

      {a.message && (
        <div
          role="status"
          className="p-3 rounded-[10px] font-semibold text-[15px]"
          style={
            a.message.kind === "error"
              ? { backgroundColor: "var(--ta-danger-bg)", color: "var(--ta-danger)" }
              : { backgroundColor: "var(--ta-surface-tint)", color: "var(--ta-primary)" }
          }
        >
          {a.message.text}
        </div>
      )}

      {!flow ? (
        <p className="m-0" style={{ color: "var(--ta-ink-sub)" }}>Đang tải…</p>
      ) : (
        <>
          <div className={BOX} style={BOX_STYLE}>
            <div className="font-bold">Link theo dõi của khách</div>
            {flow.trackUrl ? (
              <>
                <div className="break-all text-sm">{flow.trackUrl}</div>
                <button type="button" onClick={() => void copyTrackUrl()} className="ta-btn-outline px-4 cursor-pointer">
                  Chép link để gửi Zalo
                </button>
              </>
            ) : (
              <p className="m-0">Yêu cầu tạo trước đợt 2: link mới sẽ được cấp và gửi kèm email kế tiếp (link cũ hết hiệu lực).</p>
            )}
          </div>

          {status === "QUOTED" && latestQuoteId && (
            <div className={BOX} style={BOX_STYLE}>
              <div className="font-bold">Báo giá đang chờ khách</div>
              <p className="m-0">Gửi email có nút Đồng ý / Không đồng ý. Khách cũng bấm được từ link theo dõi.</p>
              <button
                type="button"
                disabled={a.busy}
                onClick={() => void a.sendQuote(latestQuoteId)}
                className="ta-btn-primary px-5 cursor-pointer"
              >
                Gửi email báo giá
              </button>
            </div>
          )}

          {(status === "QUOTE_ACCEPTED" || status === "PAUSED") && (
            <div className={BOX} style={BOX_STYLE}>
              <div className="font-bold">
                {status === "PAUSED" ? "Dự án tạm dừng" : "Khách đã đồng ý, SPEC v1 đã khoá"}
              </div>
              <button type="button" disabled={a.busy} onClick={() => void a.start()} className="ta-btn-primary px-5 cursor-pointer">
                Bắt đầu làm
              </button>
            </div>
          )}

          {flow.acceptedQuote && flow.usage && (
            <div className={BOX} style={BOX_STYLE}>
              <div className="font-bold">
                {flow.acceptedQuote.packageLabel} · {formatVnd(flow.acceptedQuote.price)} · Vòng đã dùng{" "}
                {flow.usage.countedRounds}/{flow.usage.includedRounds}
                {flow.usage.extraRounds > 0 &&
                  ` · ${flow.usage.extraRounds} vòng vượt (${formatVnd(flow.usage.extraRounds * flow.acceptedQuote.extraRoundPrice)})`}
              </div>
            </div>
          )}

          {canAddDemo && (
            <form
              className={BOX}
              style={BOX_STYLE}
              onSubmit={(e) => {
                e.preventDefault();
                void a.addDemo(demoUrl.trim()).then((ok) => ok && setDemoUrl(""));
              }}
            >
              <label className="block space-y-1">
                <span className="font-bold">Thêm bản chạy thử (https)</span>
                <input
                  type="url"
                  required
                  value={demoUrl}
                  onChange={(e) => setDemoUrl(e.target.value)}
                  placeholder="https://ten-app.vercel.app"
                  className={INPUT}
                  style={INPUT_STYLE}
                />
              </label>
              <button type="submit" disabled={a.busy} className="ta-btn-outline px-5 cursor-pointer">
                Thêm (khách chưa thấy)
              </button>
            </form>
          )}

          {flow.demos.length > 0 && (
            <div className={BOX} style={BOX_STYLE}>
              <div className="font-bold">Bản chạy thử</div>
              <ul className="list-none p-0 m-0 space-y-3">
                {flow.demos.map((d) => (
                  <li key={d.id} className="space-y-2">
                    <a href={d.url} target="_blank" rel="noreferrer" className="break-all underline" style={{ color: "var(--ta-primary)" }}>
                      {d.url}
                    </a>
                    <div className="text-sm" style={{ color: "var(--ta-ink-sub)" }}>
                      {d.publishedAt
                        ? `Đã công bố ${new Date(d.publishedAt).toLocaleString("vi-VN")}${d.disabledAt ? " · đã tắt" : ""}`
                        : "Chưa công bố"}
                    </div>
                    {!d.publishedAt && canAddDemo && (
                      <div className="space-y-2">
                        <label className="flex items-center gap-2 min-h-[44px]">
                          <input
                            type="checkbox"
                            className="w-5 h-5"
                            checked={checkedDemo === d.id}
                            onChange={(e) => setCheckedDemo(e.target.checked ? d.id : null)}
                          />
                          <span>Tôi đã mở và kiểm tra bản này</span>
                        </label>
                        <button
                          type="button"
                          disabled={a.busy || checkedDemo !== d.id}
                          onClick={() => void a.publishDemo(d.id)}
                          className="ta-btn-primary px-5 cursor-pointer disabled:opacity-50"
                        >
                          Công bố + mở vòng góp ý + email khách
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {flow.rounds.some((r) => r.items.length > 0) && (
            <div className={BOX} style={BOX_STYLE}>
              <div className="font-bold">Duyệt loại góp ý (lỗi không tính vòng)</div>
              {flow.rounds
                .filter((r) => r.items.length > 0)
                .map((r) => (
                  <div key={r.id} className="space-y-2">
                    <div className="font-semibold">
                      Vòng {r.number}
                      {r.isPaidExtra ? " · vượt gói" : ""}
                    </div>
                    {r.items.map((item) => (
                      <div key={item.id} className="space-y-1 pb-2 border-b last:border-b-0" style={{ borderColor: "var(--ta-border)" }}>
                        <div>{item.content}</div>
                        <label className="flex flex-col sm:flex-row sm:items-center gap-2">
                          <span className="text-sm" style={{ color: "var(--ta-ink-sub)" }}>
                            AI: {item.aiKind ? FEEDBACK_KIND_LABELS[item.aiKind] : "chưa phân loại"} · Thầy chốt:
                          </span>
                          <select
                            value={item.finalKind ?? ""}
                            disabled={a.busy}
                            onChange={(e) => {
                              const parsed = FeedbackKindSchema.safeParse(e.target.value);
                              if (parsed.success) void a.setKind(item.id, parsed.data);
                            }}
                            className={INPUT}
                            style={INPUT_STYLE}
                          >
                            <option value="" disabled>
                              Chọn loại…
                            </option>
                            {FeedbackKindSchema.options.map((k) => (
                              <option key={k} value={k}>
                                {FEEDBACK_KIND_LABELS[k]}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                    ))}
                  </div>
                ))}
            </div>
          )}

          {status === "ACCEPTED_UNPAID" && pendingPayment && (
            <form
              className={BOX}
              style={BOX_STYLE}
              onSubmit={(e) => {
                e.preventDefault();
                void a.confirmPayment(pendingPayment.id, {
                  deliveryUrl: delivery.deliveryUrl.trim(),
                  ...(delivery.sourceCodeUrl.trim() ? { sourceCodeUrl: delivery.sourceCodeUrl.trim() } : {}),
                  ...(delivery.guideUrl.trim() ? { guideUrl: delivery.guideUrl.trim() } : {}),
                });
              }}
            >
              <div className="font-bold">
                Chờ chuyển khoản {formatVnd(pendingPayment.amount)} · nội dung {flow.payment?.transferNote}
              </div>
              <p className="m-0">Chỉ bấm khi đã thấy tiền vào tài khoản. Khách nhận link chính thức ngay sau đó.</p>
              {(
                [
                  ["deliveryUrl", "Link chính thức (bắt buộc)", true],
                  ["sourceCodeUrl", "Link mã nguồn", false],
                  ["guideUrl", "Link hướng dẫn 1 trang", false],
                ] as const
              ).map(([key, label, required]) => (
                <label key={key} className="block space-y-1">
                  <span className="font-semibold">{label}</span>
                  <input
                    type="url"
                    required={required}
                    value={delivery[key]}
                    onChange={(e) => setDelivery((d) => ({ ...d, [key]: e.target.value }))}
                    placeholder="https://"
                    className={INPUT}
                    style={INPUT_STYLE}
                  />
                </label>
              ))}
              <button type="submit" disabled={a.busy} className="ta-btn-primary px-5 cursor-pointer">
                Đã nhận tiền → bàn giao
              </button>
            </form>
          )}

          {status === "DELIVERED" && flow.delivery?.deliveryUrl && (
            <div className={BOX} style={BOX_STYLE}>
              <div className="font-bold">Đã bàn giao</div>
              <a href={flow.delivery.deliveryUrl} target="_blank" rel="noreferrer" className="break-all underline" style={{ color: "var(--ta-primary)" }}>
                {flow.delivery.deliveryUrl}
              </a>
            </div>
          )}

          {flow.spec && (
            <details className={BOX} style={BOX_STYLE}>
              <summary className="font-bold cursor-pointer min-h-[44px] flex items-center">SPEC v1 (đã khoá)</summary>
              <pre className="whitespace-pre-wrap font-sans text-sm m-0">{flow.spec.markdown}</pre>
            </details>
          )}
        </>
      )}
    </div>
  );
}
