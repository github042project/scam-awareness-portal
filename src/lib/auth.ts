/**
 * Minimal env-based admin auth (placeholder until SSO).
 * The session cookie holds HMAC-SHA256(ADMIN_SESSION_SECRET, ADMIN_USER),
 * computed with Web Crypto so it works in both middleware (edge) and Node.
 */
export const ADMIN_COOKIE = "pa_admin";

async function hmac(secret: string, msg: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Only ADMIN_PASSWORD is required. ADMIN_USER defaults to "admin".
 * ADMIN_SESSION_SECRET is optional: without it the cookie is keyed on the
 * password, so changing the password also signs everyone out.
 * With no password set, admin login is disabled entirely.
 */
function config() {
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass) return null;
  const user = process.env.ADMIN_USER || "admin";
  const secret = process.env.ADMIN_SESSION_SECRET || `pw:${pass}`;
  return { user, pass, secret };
}

/** Constant-time-ish string compare */
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function checkCredentials(user: string, pass: string): Promise<string | null> {
  const c = config();
  if (!c) return null;
  if (!safeEqual(user, c.user) || !safeEqual(pass, c.pass)) return null;
  return hmac(c.secret, c.user);
}

export async function isValidSession(cookie: string | undefined) {
  const c = config();
  if (!c || !cookie) return false;
  return safeEqual(cookie, await hmac(c.secret, c.user));
}
