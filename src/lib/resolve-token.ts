/**
 * Resolve a URL token to the real Employee.token (server only).
 *
 *  • Signed form ("<empToken>.<exp>.<sig>")  → verify signature + expiry, then
 *    confirm the employee still exists.
 *  • Legacy bare token                        → accepted iff it exists in the DB,
 *    unless ENFORCE_SIGNED_TOKENS=1 (then signed links are the only way in).
 *
 * Returns the bare employee token (what Event rows are keyed by), or null.
 * Centralising this means access + expiry are decided in exactly one place:
 * the /t/[token] layout and every /api/* token route call it.
 */
import { db } from "./db";
import { isSignedForm, verifyToken } from "./access-token";

export async function resolveToken(raw: unknown): Promise<string | null> {
  if (typeof raw !== "string" || !raw || raw.length > 400) return null;

  if (isSignedForm(raw)) {
    const inner = verifyToken(raw);
    if (!inner) return null;
    const emp = await db.employee.findUnique({ where: { token: inner }, select: { token: true } });
    return emp ? emp.token : null;
  }

  if (process.env.ENFORCE_SIGNED_TOKENS === "1") return null;
  const emp = await db.employee.findUnique({ where: { token: raw }, select: { token: true } });
  return emp ? emp.token : null;
}
