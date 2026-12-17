import { useCallback, useEffect, useState } from "react";
import type { FeedbackKind } from "@ta-studio/shared";
import { ApiError, apiFetch } from "../lib/api";
import type { AdminProjectFlow } from "../lib/flowTypes";

/** Dữ liệu và hành động đợt 2 ở trang admin (A11, A13–A17, A19). */
export function useAdminFlow(requestId: string, onStatusChanged: () => Promise<void>) {
  const [flow, setFlow] = useState<AdminProjectFlow | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const reload = useCallback(async () => {
    try {
      setFlow(await apiFetch<AdminProjectFlow>(`/api/v1/admin/requests/${encodeURIComponent(requestId)}/flow`));
    } catch (err) {
      setMessage({ kind: "error", text: err instanceof ApiError ? err.message : "Không tải được dữ liệu đợt 2." });
    }
  }, [requestId]);

  useEffect(() => {
    setFlow(null);
    setMessage(null);
    void reload();
  }, [reload]);

  async function run(path: string, init: RequestInit, okText: string, statusChanges = true): Promise<boolean> {
    if (busy) return false;
    setBusy(true);
    setMessage(null);
    try {
      await apiFetch(path, init);
      setMessage({ kind: "ok", text: okText });
      await reload();
      if (statusChanges) await onStatusChanged();
      return true;
    } catch (err) {
      setMessage({ kind: "error", text: err instanceof ApiError ? err.message : "Thao tác chưa thành công." });
      return false;
    } finally {
      setBusy(false);
    }
  }

  const post = (body?: unknown): RequestInit => ({
    method: "POST",
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  return {
    flow,
    busy,
    message,
    setMessage,
    sendQuote: (quoteId: string) =>
      run(`/api/v1/admin/quotes/${quoteId}/send`, post(), "Đã gửi email báo giá cho khách.", false),
    start: () => run(`/api/v1/admin/requests/${requestId}/start`, post(), "Đã chuyển sang Đang làm."),
    addDemo: (url: string) =>
      run(`/api/v1/admin/requests/${requestId}/demos`, post({ url }), "Đã thêm bản chạy thử (khách chưa thấy).", false),
    publishDemo: (demoId: string) =>
      run(`/api/v1/admin/demos/${demoId}/publish`, post(), "Đã công bố bản chạy thử và email cho khách."),
    setKind: (itemId: string, finalKind: FeedbackKind) =>
      run(`/api/v1/admin/feedback-items/${itemId}`, { method: "PUT", body: JSON.stringify({ finalKind }) }, "Đã lưu loại góp ý.", false),
    confirmPayment: (paymentId: string, body: { deliveryUrl: string; sourceCodeUrl?: string; guideUrl?: string }) =>
      run(`/api/v1/admin/payments/${paymentId}/confirm`, post(body), "Đã xác nhận nhận tiền và gửi email bàn giao."),
  };
}
