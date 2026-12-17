import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { formatVnd, MAX_FEEDBACK_ITEMS, PACKAGE_LABELS, type PackageType, type RequestStatus } from "@ta-studio/shared";
import { PROJECT_FLOW_TEXT as T } from "../content/project";
import { splitFeedbackLines, useProjectFlowActions } from "../hooks/useProjectFlowActions";
import type { ProjectFlow } from "../lib/flowTypes";

interface Props {
  projectToken: string;
  status: RequestStatus;
  flow: ProjectFlow;
  latestQuote: { package: PackageType; price: number; includedRounds: number; deliveryDays: number; note: string | null } | null;
  onChanged: () => Promise<void>;
}

const MUTED = { color: "var(--ta-ink-sub)" } as const;

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 py-2 border-b last:border-b-0" style={{ borderColor: "var(--ta-border)" }}>
      <span className="min-w-0" style={MUTED}>{label}</span>
      <strong className="text-right whitespace-nowrap shrink-0">{value}</strong>
    </div>
  );
}

/** Các khối đợt 2 trên trang theo dõi: báo giá, SPEC, demo, góp ý, nghiệm thu, thanh toán, bàn giao, tạm dừng. */
export function ProjectFlowSections({ projectToken, status, flow, latestQuote, onChanged }: Props) {
  const actions = useProjectFlowActions(projectToken, onChanged);
  const [declining, setDeclining] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [feedbackText, setFeedbackText] = useState("");
  const lines = splitFeedbackLines(feedbackText);
  const usage = flow.usage;
  const nextRoundIsExtra =
    usage !== null && flow.acceptedQuote !== null && usage.countedRounds >= usage.includedRounds;
  const latestDemo = flow.demos[0] ?? null;

  return (
    <>
      {(actions.notice || actions.error) && (
        <div
          role="status"
          className="ta-card p-4 font-semibold"
          style={
            actions.error
              ? { backgroundColor: "var(--ta-danger-bg)", color: "var(--ta-danger)" }
              : { backgroundColor: "var(--ta-surface-tint)", color: "var(--ta-primary)" }
          }
        >
          {actions.error ?? actions.notice}
        </div>
      )}

      {/* C11/C12: trả lời báo giá */}
      {flow.actions.canRespondQuote && latestQuote && (
        <section className="ta-card p-6 space-y-4" aria-labelledby="quote-title">
          <h2 id="quote-title" className="text-lg font-extrabold m-0">{T.quote.title}</h2>
          <div>
            <Row label="Gói" value={PACKAGE_LABELS[latestQuote.package]} />
            <Row label="Giá" value={formatVnd(latestQuote.price)} />
            <Row label="Thời gian làm" value={`khoảng ${latestQuote.deliveryDays} ngày`} />
            <Row label="Vòng góp ý" value={`${latestQuote.includedRounds} vòng`} />
          </div>
          {latestQuote.note && <p className="m-0">{latestQuote.note}</p>}
          <p className="m-0 text-[15px]" style={MUTED}>{T.quote.policy}</p>
          {!declining ? (
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                disabled={actions.busy}
                onClick={() => void actions.acceptQuote(T.quote.accepted)}
                className="ta-btn-primary px-6 py-3 text-[17px] cursor-pointer disabled:opacity-50"
              >
                {T.quote.accept}
              </button>
              <button
                type="button"
                disabled={actions.busy}
                onClick={() => setDeclining(true)}
                className="ta-btn-outline px-6 py-3 cursor-pointer"
              >
                {T.quote.decline}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-sm font-semibold">{T.quote.declineReasonLabel}</span>
                <textarea
                  rows={3}
                  value={declineReason}
                  maxLength={1000}
                  onChange={(e) => setDeclineReason(e.target.value)}
                  className="w-full p-3 rounded-[10px] border text-base"
                  style={{ borderColor: "var(--ta-border)", backgroundColor: "var(--ta-surface)" }}
                />
              </label>
              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={actions.busy}
                  onClick={() => void actions.declineQuote(declineReason, "Đã gửi phản hồi. Cảm ơn bạn đã cân nhắc.")}
                  className="ta-btn-outline px-5 cursor-pointer"
                >
                  {T.quote.declineConfirm}
                </button>
                <button type="button" onClick={() => setDeclining(false)} className="px-5 min-h-[44px] cursor-pointer bg-transparent border-0 underline">
                  Quay lại
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* C15: tạm dừng */}
      {flow.actions.canResume && (
        <section className="ta-card p-6 space-y-3" style={{ backgroundColor: "var(--ta-warn-bg)" }}>
          <h2 className="text-lg font-extrabold m-0">{T.paused.title}</h2>
          <p className="m-0">{T.paused.help}</p>
          <button
            type="button"
            disabled={actions.busy}
            onClick={() => void actions.resume("Đã tiếp tục dự án. Mình sẽ liên hệ sớm.")}
            className="ta-btn-primary px-6 cursor-pointer"
          >
            {T.paused.button}
          </button>
        </section>
      )}

      {/* Demo đã công bố */}
      {latestDemo && status !== "DELIVERED" && (
        <section className="ta-card p-6 space-y-3">
          <h2 className="text-lg font-extrabold m-0">{T.demo.title}</h2>
          <p className="m-0 text-[15px]" style={MUTED}>{T.demo.note}</p>
          <a
            href={latestDemo.url}
            target="_blank"
            rel="noreferrer"
            className="ta-btn-primary px-5 py-3 inline-flex items-center gap-2 no-underline"
          >
            {T.demo.open}
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        </section>
      )}

      {/* C13: góp ý */}
      {flow.actions.canSubmitFeedback && flow.openRound && (
        <form
          className="ta-card p-6 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void actions.submitFeedback(lines, T.feedback.sent).then((ok) => ok && setFeedbackText(""));
          }}
        >
          <h2 className="text-lg font-extrabold m-0">
            {T.feedback.title} · Vòng {flow.openRound.number}
          </h2>
          {usage && (
            <p className="m-0 font-semibold">{T.feedback.roundsUsed(usage.countedRounds, usage.includedRounds)}</p>
          )}
          <p className="m-0 text-[15px]" style={MUTED}>
            {T.feedback.help} {T.feedback.deadline}: <strong>{formatDateTime(flow.openRound.dueAt)}</strong>.
          </p>
          {nextRoundIsExtra && flow.acceptedQuote && (
            <p className="m-0 p-3 rounded-[10px]" style={{ backgroundColor: "var(--ta-warn-bg)", color: "var(--ta-warn)" }}>
              {T.feedback.extraWarning} {formatVnd(flow.acceptedQuote.extraRoundPrice)} (lỗi vẫn sửa miễn phí).
            </p>
          )}
          <label className="block space-y-1">
            <span className="text-sm font-semibold">{T.feedback.label}</span>
            <textarea
              rows={6}
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder={T.feedback.placeholder}
              className="w-full p-3 rounded-[10px] border text-base"
              style={{ borderColor: "var(--ta-border)", backgroundColor: "var(--ta-surface)" }}
              aria-describedby="feedback-count"
            />
          </label>
          <p
            id="feedback-count"
            className="m-0 text-sm font-semibold"
            style={{ color: lines.length > MAX_FEEDBACK_ITEMS ? "var(--ta-danger)" : "var(--ta-ink-sub)" }}
          >
            {lines.length}/{MAX_FEEDBACK_ITEMS} mục
          </p>
          <button
            type="submit"
            disabled={actions.busy || lines.length === 0 || lines.length > MAX_FEEDBACK_ITEMS}
            className="ta-btn-primary px-6 cursor-pointer disabled:opacity-50"
          >
            {T.feedback.submit}
          </button>
        </form>
      )}

      {/* C14: nghiệm thu */}
      {flow.actions.canAccept && (
        <section className="ta-card p-6 space-y-3" style={{ borderColor: "var(--ta-primary)", borderWidth: 2 }}>
          <h2 className="text-lg font-extrabold m-0">{T.acceptance.title}</h2>
          <p className="m-0">{T.acceptance.help}</p>
          <button
            type="button"
            disabled={actions.busy}
            onClick={() => {
              if (window.confirm(T.acceptance.confirm)) void actions.accept("Cảm ơn bạn đã nghiệm thu!");
            }}
            className="ta-btn-primary px-6 py-3 text-[17px] cursor-pointer"
          >
            {T.acceptance.button}
          </button>
        </section>
      )}

      {/* Thanh toán */}
      {flow.payment && status === "ACCEPTED_UNPAID" && (
        <section className="ta-card p-6 space-y-3">
          <h2 className="text-lg font-extrabold m-0">{T.payment.title}</h2>
          {flow.payment.amount === 0 ? (
            <p className="m-0">{T.payment.free}</p>
          ) : (
            <>
              <div>
                <Row label={T.payment.amount} value={formatVnd(flow.payment.amount)} />
                <Row label={T.payment.note} value={flow.payment.transferNote} />
                {flow.payment.bankAccountName && <Row label={T.payment.receiver} value={flow.payment.bankAccountName} />}
              </div>
              {flow.payment.qrImageUrl ? (
                <figure className="m-0 space-y-2 text-center">
                  <img
                    src={flow.payment.qrImageUrl}
                    alt={`Mã VietQR chuyển ${formatVnd(flow.payment.amount)}, nội dung ${flow.payment.transferNote}`}
                    className="w-full max-w-[300px] mx-auto rounded-xl border"
                    style={{ borderColor: "var(--ta-border)" }}
                    loading="lazy"
                  />
                  <figcaption className="text-[15px]" style={MUTED}>{T.payment.scanHint}</figcaption>
                </figure>
              ) : (
                <p className="m-0">{T.payment.noQr}</p>
              )}
              <p className="m-0 text-[15px]" style={MUTED}>{T.payment.waiting}</p>
            </>
          )}
        </section>
      )}

      {/* Bàn giao: chỉ có dữ liệu khi DELIVERED */}
      {flow.delivery?.deliveryUrl && (
        <section className="ta-card p-6 space-y-3" style={{ backgroundColor: "var(--ta-surface-tint)" }}>
          <h2 className="text-lg font-extrabold m-0">{T.delivery.title}</h2>
          <div className="flex flex-col gap-3">
            <a href={flow.delivery.deliveryUrl} target="_blank" rel="noreferrer" className="ta-btn-primary px-5 py-3 inline-flex items-center gap-2 no-underline w-fit">
              {T.delivery.app}
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
            {flow.delivery.sourceCodeUrl && (
              <a href={flow.delivery.sourceCodeUrl} target="_blank" rel="noreferrer" className="font-semibold underline" style={{ color: "var(--ta-primary)" }}>
                {T.delivery.source} ↗
              </a>
            )}
            {flow.delivery.guideUrl && (
              <a href={flow.delivery.guideUrl} target="_blank" rel="noreferrer" className="font-semibold underline" style={{ color: "var(--ta-primary)" }}>
                {T.delivery.guide} ↗
              </a>
            )}
          </div>
          <p className="m-0 text-[15px]" style={MUTED}>{T.delivery.warranty}</p>
        </section>
      )}

      {/* Lịch sử vòng góp ý */}
      {flow.rounds.some((r) => r.items.length > 0) && (
        <section className="ta-card p-6 space-y-4">
          <h2 className="text-lg font-extrabold m-0">Góp ý đã gửi</h2>
          {flow.rounds
            .filter((r) => r.items.length > 0)
            .map((r) => (
              <div key={r.id} className="space-y-2">
                <h3 className="text-base font-bold m-0">
                  Vòng {r.number}
                  {r.isPaidExtra && flow.acceptedQuote ? ` · vượt gói (${formatVnd(flow.acceptedQuote.extraRoundPrice)})` : ""}
                </h3>
                <ul className="m-0 pl-5 space-y-1">
                  {r.items.map((i) => (
                    <li key={i.id}>
                      {i.content}
                      {i.kind && (
                        <span className="ml-2 text-sm font-semibold" style={{ color: "var(--ta-primary)" }}>
                          ({T.kinds[i.kind]})
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
        </section>
      )}

      {/* SPEC v1 */}
      {flow.spec && (
        <details className="ta-card p-6">
          <summary className="cursor-pointer font-extrabold text-lg min-h-[44px] flex items-center">{T.spec.title}</summary>
          <p className="text-[15px] mt-2" style={MUTED}>{T.spec.hint}</p>
          <pre className="whitespace-pre-wrap font-sans text-[15px] p-4 rounded-xl m-0" style={{ backgroundColor: "var(--ta-surface-soft)" }}>
            {flow.spec.markdown}
          </pre>
        </details>
      )}
    </>
  );
}
