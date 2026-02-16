import { createHmac, timingSafeEqual } from "crypto";

const COOKIE_MAX_AGE_SEC = 24 * 60 * 60; // 24 hours

function base64urlEncode(buf: Buffer): string {
  return buf.toString("base64url");
}

function base64urlDecode(str: string): Buffer | null {
  try {
    return Buffer.from(str, "base64url");
  } catch {
    return null;
  }
}

export function createSessionToken(email: string): string {
  const secret = process.env.ADMIN_PASSWORD;
  if (!secret) throw new Error("ADMIN_PASSWORD is not set");

  const exp = Date.now() + COOKIE_MAX_AGE_SEC * 1000;
  const payload = JSON.stringify({ exp, email });
  const payloadB64 = base64urlEncode(Buffer.from(payload, "utf8"));
  const signature = createHmac("sha256", secret).update(payloadB64).digest();
  const sigB64 = base64urlEncode(signature);
  return `${payloadB64}.${sigB64}`;
}

export function verifySessionToken(token: string): { email: string } | null {
  const secret = process.env.ADMIN_PASSWORD;
  if (!secret || !token) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  const signature = base64urlDecode(sigB64);
  const expectedSig = createHmac("sha256", secret).update(payloadB64).digest();
  if (!signature || signature.length !== expectedSig.length || !timingSafeEqual(signature, expectedSig)) {
    return null;
  }

  const payloadBuf = base64urlDecode(payloadB64);
  if (!payloadBuf) return null;
  let payload: { exp?: number; email?: string };
  try {
    payload = JSON.parse(payloadBuf.toString("utf8"));
  } catch {
    return null;
  }
  if (typeof payload.exp !== "number" || payload.exp <= Date.now()) {
    return null;
  }
  if (typeof payload.email !== "string" || !payload.email.trim()) {
    return null;
  }
  return { email: payload.email.trim() };
}
