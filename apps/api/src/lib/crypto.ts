import crypto from "node:crypto";
import { hash as argon2Hash, verify as argon2Verify } from "@node-rs/argon2";

export function generateSecretToken(bytes = 16): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

export function hashIp(ip: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(ip, "utf8").digest("hex");
}

export async function hashPassword(plain: string): Promise<string> {
  return argon2Hash(plain, {
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
}

export async function verifyPassword(
  passwordHash: string,
  plain: string,
): Promise<boolean> {
  try {
    return await argon2Verify(passwordHash, plain);
  } catch {
    return false;
  }
}

export function signSessionCookie(
  payload: { adminId: string; email: string; exp: number },
  secret: string,
): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const sig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionCookie(
  token: string,
  secret: string,
): { adminId: string; email: string; exp: number } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const encoded = parts[0];
  const sig = parts[1];
  if (!encoded || !sig) return null;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as { adminId?: unknown; email?: unknown; exp?: unknown };
    if (
      typeof parsed.adminId !== "string" ||
      typeof parsed.email !== "string" ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    return { adminId: parsed.adminId, email: parsed.email, exp: parsed.exp };
  } catch {
    return null;
  }
}

export function generateProjectCode(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const suffix = crypto.randomInt(100, 999);
  return `TAS-${yy}${mm}-${suffix}`;
}

function trackTokenKey(secret: string): Buffer {
  return crypto.createHash("sha256").update(`ta-studio:track-token:${secret}`, "utf8").digest();
}

/** Mã hoá projectToken để gửi lại link theo dõi trong email sau này. Dạng: iv.tag.cipher (base64url). */
export function encryptTrackToken(token: string, secret: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", trackTokenKey(secret), iv);
  const enc = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv, tag, enc].map((b) => b.toString("base64url")).join(".");
}

/** Trả null nếu dữ liệu hỏng hoặc SESSION_SECRET đã đổi. */
export function decryptTrackToken(payload: string, secret: string): string | null {
  try {
    const [ivB64, tagB64, encB64] = payload.split(".");
    if (!ivB64 || !tagB64 || !encB64) return null;
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      trackTokenKey(secret),
      Buffer.from(ivB64, "base64url"),
    );
    decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
    const dec = Buffer.concat([
      decipher.update(Buffer.from(encB64, "base64url")),
      decipher.final(),
    ]);
    return dec.toString("utf8");
  } catch {
    return null;
  }
}
