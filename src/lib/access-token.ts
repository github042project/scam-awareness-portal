/**
 * Signed, expiring access tokens for /t/[token]
 * ==========================================================================
 * The link in a simulated email can carry a SIGNED token instead of the bare
 * employee token:  "<empToken>.<exp>.<sig>"  where
 *   empToken  the opaque Employee.token (a cuid — no dots)
 *   exp       unix seconds when the link stops working
 *   sig       HMAC-SHA256(TOKEN_SECRET, "<empToken>.<exp>") as base64url
 *
 * Signing needs TOKEN_SECRET. Without it (and not in production) a dev secret
 * is used so local runs still work; in production with no secret, signing is
 * off and only legacy bare tokens resolve (see resolve-token.ts).
 *
 * No personal data is ever encoded — only the opaque token + an expiry.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

const DEV_SECRET = "dev-only-access-token-secret";

function secret(): string {
  return process.env.TOKEN_SECRET || (process.env.NODE_ENV === "production" ? "" : DEV_SECRET);
}

/** True when a raw token is in signed "<empToken>.<exp>.<sig>" form. */
export function isSignedForm(raw: string): boolean {
  const parts = raw.split(".");
  return parts.length === 3 && /^\d+$/.test(parts[1]);
}

/** Make a signed, expiring token for an employee. Returns null if no secret. */
export function signToken(empToken: string, ttlDays = 30): string | null {
  const s = secret();
  if (!s || !empToken || empToken.includes(".")) return null;
  const exp = Math.floor(Date.now() / 1000) + Math.round(ttlDays * 86400);
  const body = `${empToken}.${exp}`;
  const sig = createHmac("sha256", s).update(body).digest("base64url");
  return `${body}.${sig}`;
}

/**
 * Verify a signed token's signature and expiry. Returns the inner employee
 * token, or null if the form, signature or expiry is invalid.
 */
export function verifyToken(raw: string): string | null {
  const s = secret();
  if (!s || !isSignedForm(raw)) return null;
  const [empToken, expStr, sig] = raw.split(".");
  const expect = createHmac("sha256", s).update(`${empToken}.${expStr}`).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expect);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  if (Number(expStr) * 1000 < Date.now()) return null; // expired
  return empToken;
}
