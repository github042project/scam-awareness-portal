/**
 * POST /api/progress  { token, lessonSlug, reachedScreen?, addTimeMs? }
 *
 * Server-side resume point and time-on-lesson, so progress survives a device
 * switch. reachedScreen only ever moves forward; addTimeMs accumulates.
 * Degrades gracefully (200) if the LessonState table isn't present yet.
 */
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { resolveToken } from "@/lib/resolve-token";
import { rateLimit, sameOrigin } from "@/lib/api-guard";

export const runtime = "nodejs";
const SLUG_RE = /^[a-z0-9-]{1,60}$/i;

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "bad origin" }, { status: 403 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const { token, lessonSlug, reachedScreen, addTimeMs } = (body ?? {}) as Record<string, unknown>;

  if (typeof token !== "string" || token.length > 400) return NextResponse.json({ error: "bad token" }, { status: 400 });
  if (typeof lessonSlug !== "string" || !SLUG_RE.test(lessonSlug)) return NextResponse.json({ error: "bad lesson" }, { status: 400 });
  const screen = typeof reachedScreen === "number" && Number.isInteger(reachedScreen) ? Math.max(0, Math.min(200, reachedScreen)) : 0;
  const addMs = typeof addTimeMs === "number" && Number.isInteger(addTimeMs) ? Math.max(0, Math.min(3_600_000, addTimeMs)) : 0;

  const realToken = await resolveToken(token);
  if (!realToken) return NextResponse.json({ error: "unknown token" }, { status: 404 });
  if (!rateLimit(`progress:${realToken}`, 180, 60_000)) return NextResponse.json({ error: "slow down" }, { status: 429 });

  try {
    const existing = await db.lessonState.findUnique({
      where: { token_lessonSlug: { token: realToken, lessonSlug } },
      select: { reachedScreen: true, timeMs: true },
    });
    const reached = Math.max(existing?.reachedScreen ?? 0, screen);
    const timeMs = (existing?.timeMs ?? 0) + addMs;
    await db.lessonState.upsert({
      where: { token_lessonSlug: { token: realToken, lessonSlug } },
      create: { token: realToken, lessonSlug, reachedScreen: reached, timeMs },
      update: { reachedScreen: reached, timeMs },
    });
  } catch {
    // Table may not exist yet (migration not applied in this environment) — no-op.
    return NextResponse.json({ ok: true, stored: false });
  }
  return NextResponse.json({ ok: true });
}
