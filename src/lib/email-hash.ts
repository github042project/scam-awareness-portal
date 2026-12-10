/**
 * Email → one-way code
 * ==========================================================================
 * Learners sign in with their work email, but the address is never stored.
 * We keep HMAC-SHA256(EMAIL_HASH_SECRET, email) instead, so the database
 * can't be turned back into a list of addresses without the secret.
 *
 * Keep EMAIL_HASH_SECRET the same forever: changing it means nobody's email
 * matches any more and recipients must be imported again. Use the same value
 * wherever you run scripts/import-employees.ts.
 */
import { createHmac } from "node:crypto";

const DEV_SECRET = "dev-only-email-hash-secret";

export function normaliseEmail(email: string) {
  return email.trim().toLowerCase();
}

export function looksLikeEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normaliseEmail(email)) && email.length <= 254;
}

/** Returns null when no secret is configured in production (sign-in is then off). */
export function emailHash(email: string): string | null {
  const secret = process.env.EMAIL_HASH_SECRET || (process.env.NODE_ENV === "production" ? "" : DEV_SECRET);
  if (!secret) return null;
  return createHmac("sha256", secret).update(normaliseEmail(email)).digest("hex");
}

/** Demo addresses created by the seed so the sign-in page can be tried. */
export const DEMO_EMAILS: Record<string, string> = {
  "demo@company.example": "demo2",
  "done@company.example": "demo-done",
};

/** httpOnly cookie that remembers which token signed in on this browser. */
export const LEARNER_COOKIE = "pa_learner";
