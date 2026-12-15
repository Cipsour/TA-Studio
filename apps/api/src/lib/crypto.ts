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
