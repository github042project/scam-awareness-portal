/**
 * Small guards shared by the learner-facing write routes.
 *
 * NOTE: the rate limiter is in-memory and per-instance — enough to blunt
 * accidental floods from one browser. Durable, distributed limiting (and full
 * CSRF tokens) are deferred to the platform-hardening phase.
 */

const hits = new Map<string, { n: number; reset: number }>();

/** Returns false when `key` has exceeded `limit` requests in `windowMs`. */
export function rateLimit(key: string, limit = 60, windowMs = 60_000): boolean {
  const now = Date.now();
  const e = hits.get(key);
  if (!e || e.reset < now) {
    hits.set(key, { n: 1, reset: now + windowMs });
    return true;
  }
  e.n += 1;
  return e.n <= limit;
}

/** Reject cross-site POSTs. Same-origin fetches may omit Origin, which we allow. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    const host = req.headers.get("host");
    return !!host && new URL(origin).host === host;
  } catch {
    return false;
  }
}
