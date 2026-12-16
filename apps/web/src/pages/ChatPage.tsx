import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AlertTriangle, Check, Mic, MicOff, RotateCcw, Send } from "lucide-react";
import {
  CustomerGroupSchema,
  type CustomerGroup,
  type IdeaSummary,
} from "@ta-studio/shared";
import { Layout } from "../components/Layout";
import { TurnstileWidget } from "../components/TurnstileWidget";
import { useSpeechInput } from "../hooks/useSpeechInput";
import { ApiError, apiFetch } from "../lib/api";

interface HealthResponse {
  ok: boolean;
  turnstileSiteKey?: string;
}

interface ChatMessageItem {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  suggestions?: string[];
  topic?: number | null;
  redacted?: boolean;
}

interface SessionResponse {
  sessionToken?: string;
  group: CustomerGroup | null;
  turnCount: number;
  maxTurns: number;
  summary: IdeaSummary | null;
  submitted?: boolean;
  projectCode?: string | null;
  messages: ChatMessageItem[];
}

interface MessageResponse {
  userMessage: ChatMessageItem;
  assistantMessage: ChatMessageItem;
  redactedCategories: string[];
  turnCount: number;
  maxTurns: number;
  done: boolean;
  summary: IdeaSummary | null;
}

interface SubmitResponse {
  projectCode: string;
  projectToken: string;
  trackUrl: string;
  emailDelivered: boolean;
  previewConfirmUrl?: string;
}

const TOPIC_LABELS = [
  "1. Lĩnh vực",
  "2. Vấn đề",
  "3. Công cụ",
  "4. Người dùng",
  "5. Mẫu",
  "6. Hạn & giá",
];

export function ChatPage() {
  const { sessionToken: urlToken } = useParams<{ sessionToken?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [sessionToken, setSessionToken] = useState<string>(urlToken ?? "");
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [turnCount, setTurnCount] = useState(0);
  const [maxTurns, setMaxTurns] = useState(10);
  const [summary, setSummary] = useState<IdeaSummary | null>(null);
  const [editingSummary, setEditingSummary] = useState(false);
  const [summaryDraft, setSummaryDraft] = useState<IdeaSummary | null>(null);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [turnstileSiteKey, setTurnstileSiteKey] = useState<string>("");
  const [awaitingTurnstile, setAwaitingTurnstile] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [redactedWarn, setRedactedWarn] = useState(false);

  // Contact form
  const [showContactForm, setShowContactForm] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [zalo, setZalo] = useState("");
  const [consent, setConsent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<SubmitResponse | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const onTranscript = useCallback((transcript: string) => {
    setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
  }, []);
  const speech = useSpeechInput(onTranscript);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, summary, showContactForm, submitted]);

  const createNewSession = useCallback(
    async (turnstileToken: string) => {
      setLoading(true);
      setAwaitingTurnstile(false);
      setError(null);
      try {
        const rawGroup = searchParams.get("nhom")?.toUpperCase();
        const parsedGroup = CustomerGroupSchema.safeParse(rawGroup);
        const data = await apiFetch<SessionResponse>("/api/v1/chat/sessions", {
          method: "POST",
          body: JSON.stringify({
            group: parsedGroup.success ? parsedGroup.data : undefined,
            turnstileToken,
          }),
        });
        if (data.sessionToken) {
          setSessionToken(data.sessionToken);
          navigate(`/chat/${data.sessionToken}`, { replace: true });
        }
        setMessages(data.messages);
        setTurnCount(data.turnCount);
        setMaxTurns(data.maxTurns);
        setSummary(data.summary);
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : "Không thể khởi tạo cuộc trò chuyện. Vui lòng thử lại.",
        );
      } finally {
        setLoading(false);
      }
    },
    [navigate, searchParams],
  );

  const initSession = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (urlToken) {
        const data = await apiFetch<SessionResponse>(
          `/api/v1/chat/sessions/${encodeURIComponent(urlToken)}`,
        );
        setSessionToken(urlToken);
        setMessages(data.messages);
        setTurnCount(data.turnCount);
        setMaxTurns(data.maxTurns);
        setSummary(data.summary);
        setSummaryDraft(data.summary);
        setLoading(false);
        return;
      }

      const health = await apiFetch<HealthResponse>("/api/v1/health");
      if (health.turnstileSiteKey) {
        setTurnstileSiteKey(health.turnstileSiteKey);
        setAwaitingTurnstile(true);
        setLoading(false);
        return;
      }

      await createNewSession("");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Không thể khởi tạo cuộc trò chuyện. Vui lòng thử lại.",
      );
      setLoading(false);
    }
  }, [createNewSession, urlToken]);

  useEffect(() => {
    void initSession();
  }, [initSession]);

  async function handleSend(textOverride?: string) {
    const content = (textOverride ?? input).trim();
    if (!content || !sessionToken || sending || summary) return;

    setSending(true);
    setError(null);
    setInput("");

    try {
      const data = await apiFetch<MessageResponse>(
        `/api/v1/chat/sessions/${encodeURIComponent(sessionToken)}/messages`,
        {
          method: "POST",
          body: JSON.stringify({ text: content }),
        },
      );
      setMessages((prev) => [...prev, data.userMessage, data.assistantMessage]);
      setTurnCount(data.turnCount);
      setMaxTurns(data.maxTurns);
      if (data.redactedCategories.length > 0) {
        setRedactedWarn(true);
      }
      if (data.summary) {
        setSummary(data.summary);
        setSummaryDraft(data.summary);
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Mạng gặp sự cố khi gửi tin. Vui lòng bấm gửi lại.",
      );
      setInput(content);
    } finally {
      setSending(false);
    }
  }

  async function handleSaveSummary() {
    if (!summaryDraft || !sessionToken) return;
    setError(null);
    try {
      const res = await apiFetch<{ summary: IdeaSummary }>(
        `/api/v1/chat/sessions/${encodeURIComponent(sessionToken)}/summary`,
        {
          method: "PUT",
          body: JSON.stringify(summaryDraft),
        },
      );
      setSummary(res.summary);
      setSummaryDraft(res.summary);
      setEditingSummary(false);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Không thể lưu bản chỉnh sửa.",
      );
    }
  }

  async function handleSubmitContact(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (name.trim().length < 2) {
      setFormError("Vui lòng nhập tên hoặc cách xưng hô (tối thiểu 2 ký tự).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError("Email chưa đúng định dạng. Vui lòng kiểm tra lại.");
      return;
    }
    if (!consent) {
      setFormError(
        "Vui lòng đánh dấu đồng ý cho TA Studio dùng thông tin để liên hệ.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<SubmitResponse>(
        `/api/v1/chat/sessions/${encodeURIComponent(sessionToken)}/submit`,
        {
          method: "POST",
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            zalo: zalo.trim(),
            consent: true,
          }),
        },
      );
      setSubmitted(res);
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.message
          : "Không thể gửi yêu cầu. Vui lòng thử lại.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const lastAssistant = [...messages]
    .reverse()
    .find((m) => m.role === "ASSISTANT");
  const currentTopic = summary ? 6 : Math.min(6, lastAssistant?.topic ?? 1);
  const suggestions = !summary ? (lastAssistant?.suggestions ?? []) : [];

  return (
    <Layout hideFooter>
      <div className="max-w-[680px] mx-auto px-3 sm:px-4 py-4 sm:py-6">
        <div className="ta-card overflow-hidden flex flex-col">
          {/* Header trạng thái chat */}
          <div
            className="p-4 border-b space-y-3"
            style={{ borderColor: "var(--ta-border)" }}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h1 className="text-lg font-extrabold m-0">Trợ lý TA Studio</h1>
                <p className="text-sm m-0" style={{ color: "var(--ta-ink-sub)" }}>
                  Mục {currentTopic}/6 · Lượt {turnCount}/{maxTurns}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/chat")}
                className="ta-btn-outline px-3 text-sm inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Phiên mới</span>
              </button>
            </div>

            {/* Thanh 6 mục */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 text-xs">
              {TOPIC_LABELS.map((label, idx) => {
                const stepNum = idx + 1;
                const done = Boolean(summary) || stepNum < currentTopic;
                const active = !summary && stepNum === currentTopic;
                return (
                  <div
                    key={label}
                    className="px-2 py-1.5 rounded-lg text-center font-semibold truncate"
                    style={{
                      backgroundColor: done
                        ? "var(--ta-primary)"
                        : active
                          ? "var(--ta-accent)"
                          : "var(--ta-surface-soft)",
                      color: done
                        ? "#FFFFFF"
                        : active
                          ? "#193E38"
                          : "var(--ta-ink-sub)",
                    }}
                  >
                    {done ? `✓ ${label.slice(3)}` : label}
                  </div>
                );
              })}
            </div>
          </div>

          {redactedWarn && (
            <div
              className="px-4 py-3 text-sm border-b flex items-start gap-2.5"
              style={{
                backgroundColor: "var(--ta-warn-bg)",
                borderColor: "var(--ta-border)",
                color: "var(--ta-warn)",
              }}
            >
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>
                Hệ thống đã tự động che chuỗi giống CCCD / số tài khoản / điểm
                học sinh trước khi lưu để bảo vệ dữ liệu của bạn.
              </span>
            </div>
          )}

          {error && (
            <div
              className="px-4 py-3 text-sm border-b flex items-center justify-between gap-3"
              style={{
                backgroundColor: "var(--ta-danger-bg)",
                borderColor: "var(--ta-border)",
                color: "var(--ta-danger)",
              }}
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={() => void initSession()}
                className="underline font-semibold shrink-0 cursor-pointer"
              >
                Thử lại
              </button>
            </div>
          )}

          {/* Danh sách tin nhắn */}
          <div className="p-4 space-y-3 min-h-[320px] max-h-[55vh] overflow-y-auto">
            {loading ? (
              <p className="text-base" style={{ color: "var(--ta-ink-sub)" }}>
                Đang mở cuộc trò chuyện…
              </p>
            ) : awaitingTurnstile && turnstileSiteKey ? (
              <TurnstileWidget
                siteKey={turnstileSiteKey}
                onVerify={(token) => void createNewSession(token)}
              />
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === "USER" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className="max-w-[86%] px-4 py-3 text-base leading-relaxed"
                    style={
                      m.role === "USER"
                        ? {
                            backgroundColor: "var(--ta-primary)",
                            color: "#FFFFFF",
                            borderRadius: "16px 4px 16px 16px",
                          }
                        : {
                            backgroundColor: "var(--ta-surface-soft)",
                            color: "var(--ta-ink)",
                            borderRadius: "4px 16px 16px 16px",
                          }
                    }
                  >
                    {m.content}
                  </div>
                </div>
              ))
            )}

            {sending && (
              <div className="flex justify-start">
                <div
                  className="px-4 py-3 rounded-2xl text-sm"
                  style={{
                    backgroundColor: "var(--ta-surface-soft)",
                    color: "var(--ta-ink-sub)",
                  }}
                >
                  Trợ lý đang suy nghĩ…
                </div>
              </div>
            )}

            {/* Thẻ tóm tắt 6 mục */}
            {summary && !submitted && (
              <div
                className="ta-card p-5 space-y-4"
                style={{ borderWidth: "2px", borderColor: "var(--ta-primary)" }}
              >
                <p
                  className="text-xs font-bold uppercase tracking-wider m-0"
                  style={{ color: "var(--ta-primary)" }}
                >
                  Bản yêu cầu · bạn xem đúng ý chưa
                </p>

                {editingSummary && summaryDraft ? (
                  <div className="space-y-3 text-sm">
                    {(
                      [
                        ["roleAndDomain", "Lĩnh vực / vai trò"],
                        ["painPoint", "Việc cần giải quyết"],
                        ["desiredTool", "Công cụ mong muốn"],
                        ["usersAndDevices", "Người dùng & thiết bị"],
                        ["referenceSample", "Mẫu tham khảo"],
                        ["deadlineAndBudget", "Hạn & ngân sách"],
                      ] as const
                    ).map(([key, label]) => (
                      <label key={key} className="block space-y-1">
                        <span className="font-semibold">{label}</span>
                        <input
                          type="text"
                          value={summaryDraft[key]}
                          onChange={(e) =>
                            setSummaryDraft({
                              ...summaryDraft,
                              [key]: e.target.value,
                            })
                          }
                          className="w-full min-h-[44px] px-3 rounded-[10px] border text-base"
                          style={{
                            borderColor: "var(--ta-border)",
                            backgroundColor: "var(--ta-surface)",
                          }}
                        />
                      </label>
                    ))}
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setEditingSummary(false)}
                        className="ta-btn-outline flex-1 cursor-pointer"
                      >
                        Huỷ
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveSummary()}
                        className="ta-btn-primary flex-1 cursor-pointer"
                      >
                        Lưu bản sửa
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2 text-[15px]">
                      <div>
                        <strong>Lĩnh vực:</strong> {summary.roleAndDomain}
                      </div>
                      <div>
                        <strong>Việc cần giải quyết:</strong> {summary.painPoint}
                      </div>
                      <div>
                        <strong>Công cụ:</strong> {summary.desiredTool}
                      </div>
                      <div>
                        <strong>Người dùng & thiết bị:</strong>{" "}
                        {summary.usersAndDevices}
                      </div>
                      <div>
                        <strong>Mẫu tham khảo:</strong> {summary.referenceSample}
                      </div>
                      <div>
                        <strong>Hạn & ngân sách:</strong>{" "}
                        {summary.deadlineAndBudget}
                      </div>
                    </div>

                    {!showContactForm && (
                      <div className="flex gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditingSummary(true)}
                          className="ta-btn-outline flex-1 cursor-pointer"
                        >
                          Sửa lại
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowContactForm(true)}
                          className="ta-btn-primary flex-[2] cursor-pointer inline-flex items-center justify-center gap-1.5"
                        >
                          <Check className="w-5 h-5" />
                          <span>Đúng ý</span>
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Form liên hệ cuối cùng */}
            {showContactForm && !submitted && (
              <form
                onSubmit={(e) => void handleSubmitContact(e)}
                className="ta-card p-5 space-y-3.5"
              >
                <p className="font-bold text-base m-0">
                  Cho TA Studio tên và email để gửi bản xác nhận (không cần tạo tài khoản):
                </p>

                <label className="block space-y-1">
                  <span className="text-sm font-semibold">Cách xưng hô (tên) *</span>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="Ví dụ: Cô Hạnh, Anh Tuấn"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 rounded-[10px] border text-base"
                    style={{
                      borderColor: "var(--ta-border)",
                      backgroundColor: "var(--ta-surface)",
                    }}
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-sm font-semibold">
                    Email nhận bản xác nhận *
                  </span>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="ten@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 rounded-[10px] border text-base"
                    style={{
                      borderColor: "var(--ta-border)",
                      backgroundColor: "var(--ta-surface)",
                    }}
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-sm font-semibold">
                    Số Zalo{" "}
                    <span className="font-normal" style={{ color: "var(--ta-ink-sub)" }}>
                      (không bắt buộc)
                    </span>
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    placeholder="0912 345 678"
                    value={zalo}
                    onChange={(e) => setZalo(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 rounded-[10px] border text-base"
                    style={{
                      borderColor: "var(--ta-border)",
                      backgroundColor: "var(--ta-surface)",
                    }}
                  />
                </label>

                <label className="flex items-start gap-3 text-sm pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="w-5 h-5 mt-0.5 shrink-0 accent-[#126352]"
                  />
                  <span style={{ color: "var(--ta-ink-sub)" }}>
                    Tôi đồng ý cho TA Studio dùng thông tin này để liên hệ về ý tưởng.{" "}
                    <Link to="/chinh-sach" className="underline" style={{ color: "var(--ta-primary)" }}>
                      Xem chính sách dữ liệu
                    </Link>
                  </span>
                </label>

                {formError && (
                  <p className="text-sm font-semibold m-0" style={{ color: "var(--ta-danger)" }}>
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="ta-btn-primary w-full text-base cursor-pointer disabled:opacity-60"
                >
                  {submitting ? "Đang gửi yêu cầu…" : "Gửi yêu cầu & nhận email xác nhận"}
                </button>
              </form>
            )}

            {/* Đã gửi xong */}
            {submitted && (
              <div
                className="ta-card p-5 space-y-3"
                style={{
                  borderWidth: "2px",
                  borderColor: "var(--ta-primary)",
                  backgroundColor: "var(--ta-surface-tint)",
                }}
              >
                <h2 className="text-xl font-extrabold m-0">
                  Đã nhận yêu cầu {submitted.projectCode}!
                </h2>
                <p className="text-base m-0" style={{ color: "var(--ta-ink-sub)" }}>
                  Hãy kiểm tra hộp thư email và bấm nút <strong>Xác nhận yêu cầu</strong> (có hiệu lực 7 ngày). Lưu lại đường dẫn theo dõi dự án riêng của bạn:
                </p>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  <Link
                    to={`/du-an/${submitted.projectToken}`}
                    className="ta-btn-primary px-5 inline-flex items-center no-underline"
                  >
                    Mở trang theo dõi dự án
                  </Link>
                  {submitted.previewConfirmUrl && (
                    <a
                      href={submitted.previewConfirmUrl}
                      className="ta-btn-outline px-4 inline-flex items-center no-underline text-sm"
                    >
                      Mở trang xác nhận (chế độ thử)
                    </a>
                  )}
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Gợi ý bấm nhanh */}
          {suggestions.length > 0 && !sending && !submitted && (
            <div className="px-4 pb-3 flex flex-wrap gap-2">
              {suggestions.map((sug) => (
                <button
                  key={sug}
                  type="button"
                  onClick={() => void handleSend(sug)}
                  className="min-h-[44px] px-4 rounded-full border-2 text-[15px] font-medium cursor-pointer transition-colors"
                  style={{
                    borderColor: "var(--ta-border)",
                    backgroundColor: "var(--ta-surface)",
                    color: "var(--ta-ink)",
                  }}
                >
                  {sug}
                </button>
              ))}
            </div>
          )}

          {/* Ô nhập + Micro + Gửi */}
          {!summary && !submitted && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
              className="p-3 border-t flex items-center gap-2"
              style={{ borderColor: "var(--ta-border)" }}
            >
              <label htmlFor="chat-input" className="sr-only">
                Nhập câu trả lời
              </label>
              <input
                id="chat-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={loading || sending}
                placeholder="Nhập câu trả lời…"
                className="flex-1 min-w-0 min-h-[46px] px-4 rounded-full border text-base"
                style={{
                  borderColor: "var(--ta-border)",
                  backgroundColor: "var(--ta-surface)",
                }}
              />

              {speech.supported && (
                <button
                  type="button"
                  onClick={speech.toggle}
                  aria-label={speech.listening ? "Dừng ghi âm" : "Nói thay vì gõ"}
                  className="w-12 h-12 rounded-full border-2 flex items-center justify-center shrink-0 cursor-pointer"
                  style={{
                    borderColor: "var(--ta-primary)",
                    backgroundColor: speech.listening
                      ? "var(--ta-primary)"
                      : "var(--ta-surface-tint)",
                    color: speech.listening ? "#FFFFFF" : "var(--ta-primary)",
                  }}
                >
                  {speech.listening ? (
                    <MicOff className="w-5 h-5" />
                  ) : (
                    <Mic className="w-5 h-5" />
                  )}
                </button>
              )}

              <button
                type="submit"
                disabled={loading || sending || !input.trim()}
                aria-label="Gửi tin nhắn"
                className="w-12 h-12 rounded-full flex items-center justify-center shrink-0 text-white cursor-pointer disabled:opacity-50"
                style={{ backgroundColor: "var(--ta-primary)" }}
              >
                <Send className="w-5 h-5" />
              </button>
            </form>
          )}
        </div>
      </div>
    </Layout>
  );
}
