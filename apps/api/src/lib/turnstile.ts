import { getEnv } from "../env.js";

const CLOUDFLARE_TEST_SECRET = "1x0000000000000000000000000000000AA";

export async function verifyTurnstileToken(
  token: string,
  remoteIp?: string,
): Promise<boolean> {
  const env = getEnv();

  // Môi trường dev/test chưa cấu hình Turnstile hoặc dùng test secret của Cloudflare
  if (!env.TURNSTILE_SECRET_KEY || env.TURNSTILE_SECRET_KEY === CLOUDFLARE_TEST_SECRET) {
    return true;
  }

  if (!token) {
    return false;
  }

  try {
    const body = new URLSearchParams({
      secret: env.TURNSTILE_SECRET_KEY,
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
