import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { IdeaSummary } from "@ta-studio/shared";
import { Layout } from "../components/Layout";
import { ApiError, apiFetch } from "../lib/api";

interface ConfirmStateResponse {
  state: "valid" | "used" | "expired";
  projectCode: string;
  customerName: string;
  summary: IdeaSummary;
  status: string;
}

export function ConfirmPage() {
  const { emailToken } = useParams<{ emailToken: string }>();
  const [data, setData] = useState<ConfirmStateResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!emailToken) return;
    setLoading(true);
    apiFetch<ConfirmStateResponse>(
      `/api/v1/confirm/${encodeURIComponent(emailToken)}`,
    )
      .then((res) => setData(res))
      .catch((err) =>
        setError(
          err instanceof ApiError
            ? err.message
            : "Liên kết xác nhận không hợp lệ.",
        ),
      )
      .finally(() => setLoading(false));
  }, [emailToken]);

  async function handleConfirm() {
    if (!emailToken || confirming) return;
    setConfirming(true);
    setError(null);
    try {
      await apiFetch(`/api/v1/confirm/${encodeURIComponent(emailToken)}`, {
        method: "POST",
      });
      setDone(true);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Không thể xác nhận yêu cầu.",
      );
    } finally {
      setConfirming(false);
    }
  }

  return (
    <Layout>
      <div className="max-w-[640px] mx-auto px-4 py-12">
        <div className="ta-card p-6 sm:p-8 space-y-5">
          <h1 className="text-2xl font-extrabold m-0">Xác nhận yêu cầu</h1>

          {loading && <p>Đang kiểm tra liên kết…</p>}

          {!loading && error && (
            <div className="space-y-4">
              <p className="font-semibold" style={{ color: "var(--ta-danger)" }}>
                {error}
              </p>
              <Link to="/" className="ta-btn-outline px-5 inline-flex items-center no-underline">
                Về trang chủ
              </Link>
            </div>
          )}

          {!loading && data && (done || data.state === "used") && (
            <div className="space-y-4">
              <div
                className="p-4 rounded-xl font-semibold"
                style={{
                  backgroundColor: "var(--ta-surface-tint)",
                  color: "var(--ta-primary)",
                }}
              >
                ✓ Yêu cầu {data.projectCode} đã được xác nhận thành công! Thầy Tuấn Anh sẽ xem và phản hồi trong vòng 48 giờ.
              </div>
              <Link to="/" className="ta-btn-outline px-5 inline-flex items-center no-underline">
                Về trang chủ TA Studio
              </Link>
            </div>
          )}

          {!loading && data && !done && data.state === "expired" && (
            <div className="space-y-3">
              <p className="font-semibold" style={{ color: "var(--ta-warn)" }}>
                Liên kết xác nhận của yêu cầu {data.projectCode} đã hết hạn 7 ngày. Hãy mở link theo dõi dự án của bạn để bấm “Gửi lại email xác nhận”.
              </p>
            </div>
          )}

          {!loading && data && !done && data.state === "valid" && (
            <div className="space-y-5">
              <p className="m-0" style={{ color: "var(--ta-ink-sub)" }}>
                Chào <strong>{data.customerName}</strong>, vui lòng xem lại tóm tắt yêu cầu{" "}
                <strong>{data.projectCode}</strong> rồi bấm nút bên dưới để xác nhận:
              </p>

              <div
                className="rounded-xl p-4 space-y-1.5 text-[15px]"
                style={{ backgroundColor: "var(--ta-surface-soft)" }}
              >
                <div>
                  <strong>Lĩnh vực:</strong> {data.summary.roleAndDomain}
                </div>
                <div>
                  <strong>Vấn đề:</strong> {data.summary.painPoint}
                </div>
                <div>
                  <strong>Công cụ:</strong> {data.summary.desiredTool}
                </div>
                <div>
                  <strong>Người dùng & thiết bị:</strong>{" "}
                  {data.summary.usersAndDevices}
                </div>
                <div>
                  <strong>Hạn & ngân sách:</strong>{" "}
                  {data.summary.deadlineAndBudget}
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleConfirm()}
                disabled={confirming}
                className="ta-btn-primary w-full text-base cursor-pointer disabled:opacity-60"
              >
                {confirming ? "Đang xác nhận…" : "Bấm để xác nhận yêu cầu"}
              </button>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
