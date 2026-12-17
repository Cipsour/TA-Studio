import { useState } from "react";
import { ApiError, apiFetch } from "../lib/api";

/** Các nút hành động của khách ở đợt 2 (C11–C15). Gọi API xong thì `onDone` tải lại trang. */
export function useProjectFlowActions(projectToken: string, onDone: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const base = `/api/v1/projects/${encodeURIComponent(projectToken)}`;

  async function run(path: string, body: unknown, successNotice: string): Promise<boolean> {
    if (busy) return false;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await apiFetch(`${base}${path}`, {
        method: "POST",
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      setNotice(successNotice);
      await onDone();
      return true;
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không gửi được. Vui lòng thử lại.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  return {
    busy,
    error,
    notice,
    acceptQuote: (msg: string) => run("/quote/accept", undefined, msg),
    declineQuote: (reason: string, msg: string) =>
      run("/quote/decline", reason.trim() ? { reason: reason.trim() } : {}, msg),
    submitFeedback: (items: string[], msg: string) => run("/feedback", { items }, msg),
    accept: (msg: string) => run("/accept", undefined, msg),
    resume: (msg: string) => run("/resume", undefined, msg),
  };
}

/** Tách ô nhập nhiều dòng thành danh sách mục góp ý: bỏ dòng trống, bỏ gạch đầu dòng. */
export function splitFeedbackLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:[-•*+]|\d+[.)])\s*/, "").trim())
    .filter((l) => l.length > 0);
}
