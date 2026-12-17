import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  CUSTOMER_GROUP_LABELS,
  estimatePrice,
  formatVnd,
  PACKAGE_LABELS,
  STATUS_LABELS,
  type CustomerGroup,
  type IdeaSummary,
  type PackageType,
  type RequestStatus,
} from "@ta-studio/shared";
import { Layout } from "../components/Layout";
import { AdminFlowPanel } from "../components/AdminFlowPanel";
import { ApiError, apiFetch } from "../lib/api";

interface AdminRequestListItem {
  id: string;
  code: string;
  status: RequestStatus;
  group: CustomerGroup;
  outOfScope: boolean;
  customer: { name: string; email: string; zalo: string | null };
  summary: IdeaSummary;
  confirmedAt: string | null;
  reviewDueAt: string | null;
  createdAt: string;
  latestAnalysis: {
    suggestedPackage: PackageType;
    screenCount: number;
    estimatedPrice: number;
    source: string;
  } | null;
}

interface AdminRequestDetail {
  id: string;
  code: string;
  status: RequestStatus;
  group: CustomerGroup;
  outOfScope: boolean;
  summary: IdeaSummary;
  customer: { name: string; email: string; zalo: string | null };
  analyses: Array<{
    id: string;
    suggestedPackage: PackageType;
    screens: Array<{ name: string; purpose: string }>;
    features: string[];
    hasLogin: boolean;
    hasReport: boolean;
    difficulty: number;
    risks: string[];
    followUpQuestions: string[];
    estimatedPrice: number;
    priceBreakdown: Array<{ label: string; amount: number }>;
    source: string;
  }>;
  quotes: Array<{
    id: string;
    package: PackageType;
    price: number;
    deliveryDays: number;
    createdAt: string;
  }>;
}

interface AiUsageResponse {
  month: string;
  spentUsd: number;
  capUsd: number;
  capped: boolean;
}

const FILTER_TABS: Array<{ key: string; label: string }> = [
  { key: "CONFIRMED", label: "Mới (Chờ duyệt)" },
  { key: "NEED_INFO", label: "Hỏi thêm" },
  { key: "QUOTED", label: "Đã báo giá" },
  { key: "QUOTE_ACCEPTED", label: "Đã đồng ý" },
  { key: "IN_PROGRESS", label: "Đang làm" },
  { key: "DEMO", label: "Đang góp ý" },
  { key: "ACCEPTED_UNPAID", label: "Chờ tiền" },
  { key: "PENDING_EMAIL", label: "Chưa xác nhận" },
  { key: "ALL", label: "Tất cả" },
];

export function AdminDashboardPage() {
  const { id: paramId } = useParams<{ id?: string }>();
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState("CONFIRMED");
  const [items, setItems] = useState<AdminRequestListItem[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [usage, setUsage] = useState<AiUsageResponse | null>(null);
  const [selected, setSelected] = useState<AdminRequestDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [zaloText, setZaloText] = useState<string | null>(null);

  // Quote & manual calculator state
  const [quotePkg, setQuotePkg] = useState<PackageType>("SMALL_TOOL");
  const [screenCount, setScreenCount] = useState(3);
  const [hasLogin, setHasLogin] = useState(false);
  const [hasReport, setHasReport] = useState(false);
  const [quotePrice, setQuotePrice] = useState(1_100_000);
  const [deliveryDays, setDeliveryDays] = useState(5);
  const [askText, setAskText] = useState("");
  const [rejectReason, setRejectReason] = useState("");

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [listRes, usageRes] = await Promise.all([
        apiFetch<{
          items: AdminRequestListItem[];
          counts: Record<string, number>;
        }>(`/api/v1/admin/requests?status=${encodeURIComponent(statusFilter)}`),
        apiFetch<AiUsageResponse>("/api/v1/admin/ai-usage"),
      ]);
      setItems(listRes.items);
      setCounts(listRes.counts);
      setUsage(usageRes);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        navigate("/admin/dang-nhap", { replace: true });
        return;
      }
      setError(
        err instanceof ApiError ? err.message : "Không thể tải danh sách yêu cầu.",
      );
    } finally {
      setLoading(false);
    }
  }, [navigate, statusFilter]);

  const loadDetail = useCallback(
    async (reqId: string) => {
      try {
        const res = await apiFetch<{ request: AdminRequestDetail }>(
          `/api/v1/admin/requests/${encodeURIComponent(reqId)}`,
        );
        setSelected(res.request);
        const latest = res.request.analyses[0];
        if (latest) {
          setQuotePkg(latest.suggestedPackage);
          setScreenCount(Math.max(1, latest.screens.length));
          setHasLogin(latest.hasLogin);
          setHasReport(latest.hasReport);
          setQuotePrice(latest.estimatedPrice);
        }
      } catch (err) {
        setError(
          err instanceof ApiError ? err.message : "Không thể tải chi tiết yêu cầu.",
        );
      }
    },
    [],
  );

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    if (paramId) {
      void loadDetail(paramId);
    }
  }, [loadDetail, paramId]);

  const liveEstimate = estimatePrice({
    packageType: quotePkg,
    screenCount,
    hasLogin,
    hasReport,
  });

  async function handleLogout() {
    await apiFetch("/api/v1/admin/logout", { method: "POST" });
    navigate("/admin/dang-nhap");
  }

  async function handleCreateQuote() {
    if (!selected) return;
    setError(null);
    try {
      const res = await apiFetch<{ zaloText: string }>(
        `/api/v1/admin/requests/${selected.id}/quotes`,
        {
          method: "POST",
          body: JSON.stringify({
            package: quotePkg,
            price: Number(quotePrice),
            deliveryDays: Number(deliveryDays),
          }),
        },
      );
      setZaloText(res.zaloText);
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(res.zaloText).catch(() => {});
      }
      setToast("Đã lưu báo giá và chép mẫu tin Zalo!");
      await loadList();
      await loadDetail(selected.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không thể tạo báo giá.");
    }
  }

  async function handleAskMore() {
    if (!selected || !askText.trim()) return;
    const questions = askText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      const res = await apiFetch<{ zaloText: string }>(
        `/api/v1/admin/requests/${selected.id}/ask`,
        {
          method: "POST",
          body: JSON.stringify({ questions }),
        },
      );
      setZaloText(res.zaloText);
      setAskText("");
      setToast("Đã chuyển sang Hỏi thêm và tạo mẫu tin Zalo.");
      await loadList();
      await loadDetail(selected.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không thể gửi yêu cầu hỏi thêm.");
    }
  }

  async function handleReject() {
    if (!selected) return;
    if (rejectReason.trim().length < 5) {
      setError("Vui lòng nhập lý do từ chối (tối thiểu 5 ký tự).");
      return;
    }
    try {
      await apiFetch(`/api/v1/admin/requests/${selected.id}/reject`, {
        method: "POST",
        body: JSON.stringify({ reason: rejectReason.trim() }),
      });
      setRejectReason("");
      setToast("Đã từ chối và gửi email thông báo cho khách.");
      await loadList();
      await loadDetail(selected.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không thể từ chối yêu cầu.");
    }
  }

  async function handleReanalyze() {
    if (!selected) return;
    try {
      await apiFetch(`/api/v1/admin/requests/${selected.id}/reanalyze`, {
        method: "POST",
      });
      setToast("Đã phân tích lại.");
      await loadDetail(selected.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không thể phân tích lại.");
    }
  }

  return (
    <Layout hideFooter>
      <div className="max-w-[1180px] mx-auto px-4 py-6 space-y-5">
        {/* Top bar + AI usage */}
        <div className="ta-card p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold m-0">Quản trị yêu cầu</h1>
            {usage && (
              <p className="text-sm m-0 mt-1" style={{ color: "var(--ta-ink-sub)" }}>
                AI tháng {usage.month}:{" "}
                <strong>
                  ${usage.spentUsd.toFixed(3)} / ${usage.capUsd.toFixed(2)} USD
                </strong>{" "}
                {usage.capped && "(đã chạm trần – đang chạy câu hỏi cố định)"}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="ta-btn-outline px-4 text-sm cursor-pointer"
          >
            Đăng xuất
          </button>
        </div>

        {/* Status Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {FILTER_TABS.map((t) => {
            const active = statusFilter === t.key;
            const count = t.key === "ALL" ? undefined : (counts[t.key] ?? 0);
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setStatusFilter(t.key)}
                className="min-h-[44px] px-4 rounded-full text-sm font-semibold whitespace-nowrap cursor-pointer border"
                style={
                  active
                    ? {
                        backgroundColor: "var(--ta-primary)",
                        color: "#FFFFFF",
                        borderColor: "var(--ta-primary)",
                      }
                    : {
                        backgroundColor: "var(--ta-surface)",
                        color: "var(--ta-ink)",
                        borderColor: "var(--ta-border)",
                      }
                }
              >
                {t.label}
                {count !== undefined ? ` · ${count}` : ""}
              </button>
            );
          })}
        </div>

        {error && (
          <div
            className="ta-card p-4 text-sm font-semibold"
            style={{ backgroundColor: "var(--ta-danger-bg)", color: "var(--ta-danger)" }}
          >
            {error}
          </div>
        )}

        {toast && (
          <div
            className="ta-card p-4 text-sm font-semibold"
            style={{ backgroundColor: "var(--ta-surface-tint)", color: "var(--ta-primary)" }}
          >
            {toast}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Request List */}
          <div className="lg:col-span-5 space-y-2.5">
            {loading && <div className="ta-card p-5">Đang tải…</div>}
            {!loading && items.length === 0 && (
              <div className="ta-card p-6 text-sm" style={{ color: "var(--ta-ink-sub)" }}>
                Chưa có yêu cầu nào ở trạng thái này. Khi khách gửi ý tưởng và bấm xác nhận email, yêu cầu sẽ tự hiện tại đây.
              </div>
            )}
            {items.map((item) => {
              const overdue =
                item.status === "CONFIRMED" &&
                item.reviewDueAt &&
                new Date(item.reviewDueAt).getTime() < Date.now();
              const isSelected = selected?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    navigate(`/admin/yeu-cau/${item.id}`);
                    void loadDetail(item.id);
                  }}
                  className="ta-card w-full text-left p-4 space-y-1 cursor-pointer"
                  style={
                    isSelected
                      ? { borderWidth: "2px", borderColor: "var(--ta-primary)" }
                      : undefined
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-base truncate">
                      {item.code} · {item.customer.name}
                    </strong>
                    {overdue && (
                      <span
                        className="text-xs font-bold px-2 py-0.5 rounded shrink-0"
                        style={{
                          backgroundColor: "var(--ta-danger-bg)",
                          color: "var(--ta-danger)",
                        }}
                      >
                        Quá 48h
                      </span>
                    )}
                    {item.outOfScope && (
                      <span
                        className="text-xs font-bold px-2 py-0.5 rounded shrink-0"
                        style={{
                          backgroundColor: "var(--ta-warn-bg)",
                          color: "var(--ta-warn)",
                        }}
                      >
                        Vượt phạm vi
                      </span>
                    )}
                  </div>
                  <div className="text-sm truncate" style={{ color: "var(--ta-ink-sub)" }}>
                    {item.summary.desiredTool}
                  </div>
                  <div className="flex justify-between text-xs pt-1" style={{ color: "var(--ta-ink-sub)" }}>
                    <span>
                      {CUSTOMER_GROUP_LABELS[item.group]} · {STATUS_LABELS[item.status]}
                    </span>
                    {item.latestAnalysis && (
                      <strong style={{ color: "var(--ta-primary)" }}>
                        {formatVnd(item.latestAnalysis.estimatedPrice)}
                      </strong>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Detail Panel */}
          <div className="lg:col-span-7">
            {!selected ? (
              <div className="ta-card p-6 text-sm" style={{ color: "var(--ta-ink-sub)" }}>
                Chọn một yêu cầu ở cột bên trái để xem phân tích AI, cách tính giá và gửi báo giá.
              </div>
            ) : (
              <div className="ta-card p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-xl font-extrabold m-0">
                      {selected.code} – {selected.customer.name}
                    </h2>
                    <p className="text-sm m-0 mt-1" style={{ color: "var(--ta-ink-sub)" }}>
                      {selected.customer.email}
                      {selected.customer.zalo ? ` · Zalo ${selected.customer.zalo}` : ""} ·{" "}
                      {STATUS_LABELS[selected.status]}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleReanalyze()}
                    className="ta-btn-outline px-3 text-xs cursor-pointer"
                  >
                    Phân tích AI lại
                  </button>
                </div>

                {/* Tóm tắt khách gửi */}
                <div
                  className="rounded-xl p-4 space-y-1 text-sm"
                  style={{ backgroundColor: "var(--ta-surface-soft)" }}
                >
                  <div>
                    <strong>Lĩnh vực:</strong> {selected.summary.roleAndDomain}
                  </div>
                  <div>
                    <strong>Vấn đề:</strong> {selected.summary.painPoint}
                  </div>
                  <div>
                    <strong>Công cụ:</strong> {selected.summary.desiredTool}
                  </div>
                  <div>
                    <strong>Người dùng:</strong> {selected.summary.usersAndDevices}
                  </div>
                  <div>
                    <strong>Hạn & ngân sách:</strong> {selected.summary.deadlineAndBudget}
                  </div>
                </div>

                {/* Phân tích AI mới nhất */}
                {selected.analyses[0] && (
                  <div className="ta-card p-4 space-y-2 text-sm">
                    <div className="font-bold" style={{ color: "var(--ta-primary)" }}>
                      Phân tích ({selected.analyses[0].source === "ai" ? "Claude AI" : "Tự điền / dự phòng"}) · Gói đề xuất:{" "}
                      {PACKAGE_LABELS[selected.analyses[0].suggestedPackage]} · Độ khó{" "}
                      {selected.analyses[0].difficulty}/5
                    </div>
                    <div>
                      <strong>Màn hình ({selected.analyses[0].screens.length}):</strong>{" "}
                      {selected.analyses[0].screens.map((s) => s.name).join(" · ")}
                    </div>
                    {selected.analyses[0].risks.length > 0 && (
                      <div>
                        <strong>Rủi ro:</strong> {selected.analyses[0].risks.join("; ")}
                      </div>
                    )}
                    {selected.analyses[0].followUpQuestions.length > 0 && (
                      <div>
                        <strong>Câu nên hỏi:</strong>{" "}
                        {selected.analyses[0].followUpQuestions.join(" | ")}
                      </div>
                    )}
                  </div>
                )}

                {["CONFIRMED", "NEED_INFO", "QUOTED"].includes(selected.status) && (<>
                {/* Công thức ước giá & chốt báo giá */}
                <div
                  className="rounded-xl p-4 space-y-3 text-sm"
                  style={{ backgroundColor: "var(--ta-surface-soft)" }}
                >
                  <div className="font-bold">Ước giá theo công thức & chốt giá gửi khách</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="font-semibold">Gói</span>
                      <select
                        value={quotePkg}
                        onChange={(e) => {
                          const nextPkg = e.target.value as PackageType;
                          setQuotePkg(nextPkg);
                          setQuotePrice(
                            estimatePrice({
                              packageType: nextPkg,
                              screenCount,
                              hasLogin,
                              hasReport,
                            }).estimatedPrice,
                          );
                        }}
                        className="w-full min-h-[44px] px-3 rounded-[10px] border"
                        style={{
                          borderColor: "var(--ta-border)",
                          backgroundColor: "var(--ta-surface)",
                        }}
                      >
                        <option value="SKETCH">Phác thảo (0 đ)</option>
                        <option value="SMALL_TOOL">Công cụ nhỏ (50%)</option>
                        <option value="MINI_APP">Mini app (100%)</option>
                      </select>
                    </label>
                    <label className="block space-y-1">
                      <span className="font-semibold">Số màn hình: {screenCount}</span>
                      <input
                        type="range"
                        min={1}
                        max={8}
                        value={screenCount}
                        onChange={(e) => {
                          const n = Number(e.target.value);
                          setScreenCount(n);
                          setQuotePrice(
                            estimatePrice({
                              packageType: quotePkg,
                              screenCount: n,
                              hasLogin,
                              hasReport,
                            }).estimatedPrice,
                          );
                        }}
                        className="w-full accent-[#126352] mt-2"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hasLogin}
                        onChange={(e) => {
                          const v = e.target.checked;
                          setHasLogin(v);
                          setQuotePrice(
                            estimatePrice({
                              packageType: quotePkg,
                              screenCount,
                              hasLogin: v,
                              hasReport,
                            }).estimatedPrice,
                          );
                        }}
                        className="w-4 h-4 accent-[#126352]"
                      />
                      <span>Đăng nhập (+800k)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hasReport}
                        onChange={(e) => {
                          const v = e.target.checked;
                          setHasReport(v);
                          setQuotePrice(
                            estimatePrice({
                              packageType: quotePkg,
                              screenCount,
                              hasLogin,
                              hasReport: v,
                            }).estimatedPrice,
                          );
                        }}
                        className="w-4 h-4 accent-[#126352]"
                      />
                      <span>Báo cáo (+500k)</span>
                    </label>
                  </div>

                  <div className="text-xs" style={{ color: "var(--ta-ink-sub)" }}>
                    Giá theo công thức:{" "}
                    <strong style={{ color: "var(--ta-primary)" }}>
                      {formatVnd(liveEstimate.estimatedPrice)}
                    </strong>{" "}
                    (gồm {liveEstimate.includedRounds} vòng góp ý)
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="font-semibold">Giá thầy chốt (VND)</span>
                      <input
                        type="number"
                        step={50000}
                        min={0}
                        value={quotePrice}
                        onChange={(e) => setQuotePrice(Number(e.target.value))}
                        className="w-full min-h-[44px] px-3 rounded-[10px] border font-bold"
                        style={{
                          borderColor: "var(--ta-border)",
                          backgroundColor: "var(--ta-surface)",
                        }}
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="font-semibold">Số ngày làm</span>
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={deliveryDays}
                        onChange={(e) => setDeliveryDays(Number(e.target.value))}
                        className="w-full min-h-[44px] px-3 rounded-[10px] border"
                        style={{
                          borderColor: "var(--ta-border)",
                          backgroundColor: "var(--ta-surface)",
                        }}
                      />
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleCreateQuote()}
                    className="ta-btn-primary w-full cursor-pointer"
                  >
                    Tạo báo giá & chép tin Zalo
                  </button>

                  {selected.quotes.length > 0 && (
                    <div className="space-y-1 pt-2">
                      <div className="font-bold">Lịch sử báo giá (mới nhất trên cùng, bản mới không xoá bản cũ)</div>
                      <ol className="m-0 pl-5 space-y-1">
                        {selected.quotes.map((q, idx) => (
                          <li key={q.id}>
                            {new Date(q.createdAt).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })} ·{" "}
                            {PACKAGE_LABELS[q.package]} · {formatVnd(q.price)} · {q.deliveryDays} ngày
                            {idx === 0 ? " (đang dùng)" : ""}
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>

                {zaloText && (
                  <div className="ta-card p-4 space-y-2">
                    <div className="text-xs font-bold uppercase" style={{ color: "var(--ta-primary)" }}>
                      Mẫu tin gửi Zalo (đã chép sẵn)
                    </div>
                    <pre className="whitespace-pre-wrap font-sans text-sm m-0">
                      {zaloText}
                    </pre>
                  </div>
                )}

                {/* Hỏi thêm / Từ chối */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t" style={{ borderColor: "var(--ta-border)" }}>
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold">
                      Hỏi thêm (mỗi dòng 1 câu)
                    </label>
                    <textarea
                      rows={2}
                      value={askText}
                      onChange={(e) => setAskText(e.target.value)}
                      placeholder="Câu hỏi có hình ảnh không?"
                      className="w-full p-2.5 rounded-[10px] border text-sm"
                      style={{
                        borderColor: "var(--ta-border)",
                        backgroundColor: "var(--ta-surface)",
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => void handleAskMore()}
                      className="ta-btn-outline w-full text-sm cursor-pointer"
                    >
                      Chuyển Hỏi thêm
                    </button>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-semibold">
                      Lý do từ chối (bắt buộc)
                    </label>
                    <textarea
                      rows={2}
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Ghi lý do rõ ràng để gửi email…"
                      className="w-full p-2.5 rounded-[10px] border text-sm"
                      style={{
                        borderColor: "var(--ta-border)",
                        backgroundColor: "var(--ta-surface)",
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => void handleReject()}
                      className="ta-btn-outline w-full text-sm cursor-pointer"
                      style={{ color: "var(--ta-danger)" }}
                    >
                      Từ chối & báo email
                    </button>
                  </div>
                </div>
                </>)}

                <AdminFlowPanel
                  requestId={selected.id}
                  status={selected.status}
                  latestQuoteId={selected.quotes[0]?.id ?? null}
                  onStatusChanged={() => loadDetail(selected.id)}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
