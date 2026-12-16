import { useEffect, useRef, useState } from "react";

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      callback: (token: string) => void;
      "error-callback"?: () => void;
      "expired-callback"?: () => void;
    },
  ) => string;
  remove?: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

interface TurnstileWidgetProps {
  siteKey: string;
  onVerify: (token: string) => void;
}

const SCRIPT_ID = "cf-turnstile-script";

export function TurnstileWidget({ siteKey, onVerify }: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onVerifyRef = useRef(onVerify);
  onVerifyRef.current = onVerify;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let widgetId: string | null = null;
    let cancelled = false;

    function mountWidget() {
      if (cancelled || !containerRef.current || !window.turnstile) return;
      containerRef.current.innerHTML = "";
      widgetId = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        callback: (token) => {
          if (!cancelled) onVerifyRef.current(token);
        },
        "error-callback": () => {
          if (!cancelled) setFailed(true);
        },
        "expired-callback": () => {
          if (!cancelled) setFailed(true);
        },
      });
    }

    if (window.turnstile) {
      mountWidget();
    } else {
      let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement("script");
        script.id = SCRIPT_ID;
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", mountWidget);
      script.addEventListener("error", () => {
        if (!cancelled) setFailed(true);
      });
    }

    return () => {
      cancelled = true;
      if (widgetId && window.turnstile?.remove) {
        try {
          window.turnstile.remove(widgetId);
        } catch {
          // ignore cleanup errors
        }
      }
    };
  }, [siteKey]);

  return (
    <div className="space-y-2 py-2">
      <p className="text-sm m-0" style={{ color: "var(--ta-ink-sub)" }}>
        Đang xác minh chống spam tự động trước khi bắt đầu trò chuyện…
      </p>
      <div ref={containerRef} />
      {failed && (
        <p className="text-sm font-semibold m-0" style={{ color: "var(--ta-danger)" }}>
          Không thể tải khung xác minh chống spam. Vui lòng tải lại trang hoặc tắt trình chặn quảng cáo.
        </p>
      )}
    </div>
  );
}
