import { CLOUDFLARE_TEST_SECRET, getEnv } from "../env.js";

export async function verifyTurnstileToken(
  token: string,
  remoteIp?: string,
): Promise<boolean> {
  const env = getEnv();
  const secret = env.TURNSTILE_SECRET_KEY?.trim();

  // Ở production tuyệt đối không bỏ qua kiểm tra chống spam
  if (env.NODE_ENV === "production") {
    if (!secret || secret === CLOUDFLARE_TEST_SECRET || !token) {
      return false;
    }
  } else if (!secret || secret === CLOUDFLARE_TEST_SECRET) {
    // Chỉ cho phép bỏ qua ở môi trường development / test
    return true;
  }

  if (!token) {
    return false;
  }

  try {
    const body = new URLSearchParams({
      secret,
      response: token,
    });
    if (remoteIp) {
      body.set("remoteip", remoteIp);
    }
    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body,
      },
    );
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    return false;
  }
}
