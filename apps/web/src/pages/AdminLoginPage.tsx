import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "../components/Layout";
import { ApiError, apiFetch } from "../lib/api";

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiFetch("/api/v1/admin/login", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
      });
      navigate("/admin");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Đăng nhập không thành công.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Layout hideFooter>
      <div className="max-w-[440px] mx-auto px-4 py-14">
        <form onSubmit={(e) => void handleSubmit(e)} className="ta-card p-6 sm:p-8 space-y-4">
          <h1 className="text-2xl font-extrabold m-0">Đăng nhập quản trị</h1>
          <p className="text-sm m-0" style={{ color: "var(--ta-ink-sub)" }}>
            Dành riêng cho thầy Tuấn Anh duyệt yêu cầu TA Studio.
          </p>

          <label className="block space-y-1">
            <span className="text-sm font-semibold">Email quản trị</span>
            <input
              type="email"
              required
              autoComplete="username"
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
            <span className="text-sm font-semibold">Mật khẩu</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-[10px] border text-base"
              style={{
                borderColor: "var(--ta-border)",
                backgroundColor: "var(--ta-surface)",
              }}
            />
          </label>

          {error && (
            <p className="text-sm font-semibold m-0" style={{ color: "var(--ta-danger)" }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="ta-btn-primary w-full text-base cursor-pointer disabled:opacity-60"
          >
            {loading ? "Đang đăng nhập…" : "Đăng nhập"}
          </button>
        </form>
      </div>
    </Layout>
  );
}
