/**
 * Learner notes, synced across devices.
 *   GET  /api/notes?token=…            → { notes: { [lessonSlug]: body } }
 *   PUT  /api/notes { token, lessonSlug, body }  → upsert (empty body deletes)
 *
 * The browser also keeps a local copy; this makes notes follow the learner.
 * Degrades gracefully if the Note table isn't present yet.
 */
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { resolveToken } from "@/lib/resolve-token";
import { rateLimit, sameOrigin } from "@/lib/api-guard";

export const runtime = "nodejs";
const SLUG_RE = /^[a-z0-9-]{1,60}$/i;
const MAX_BODY = 4000;

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token") ?? "";
  const realToken = await resolveToken(token);
  if (!realToken) return NextResponse.json({ error: "unknown token" }, { status: 404 });
  try {
    const rows = await db.note.findMany({ where: { token: realToken }, select: { lessonSlug: true, body: true } });
    return NextResponse.json({ notes: Object.fromEntries(rows.map((n) => [n.lessonSlug, n.body])) });
  } catch {
    return NextResponse.json({ notes: {} });
  }
}

export async function PUT(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "bad origin" }, { status: 403 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const { token, lessonSlug, body: text } = (body ?? {}) as Record<string, unknown>;

  if (typeof token !== "string" || token.length > 400) return NextResponse.json({ error: "bad token" }, { status: 400 });
  if (typeof lessonSlug !== "string" || !SLUG_RE.test(lessonSlug)) return NextResponse.json({ error: "bad lesson" }, { status: 400 });
  if (typeof text !== "string" || text.length > MAX_BODY) return NextResponse.json({ error: "bad body" }, { status: 400 });

  const realToken = await resolveToken(token);
  if (!realToken) return NextResponse.json({ error: "unknown token" }, { status: 404 });
  if (!rateLimit(`notes:${realToken}`, 120, 60_000)) return NextResponse.json({ error: "slow down" }, { status: 429 });

  const trimmed = text.trim();
  try {
    if (!trimmed) {
      await db.note.deleteMany({ where: { token: realToken, lessonSlug } });
    } else {
      await db.note.upsert({
        where: { token_lessonSlug: { token: realToken, lessonSlug } },
        create: { token: realToken, lessonSlug, body: trimmed },
        update: { body: trimmed },
      });
    }
  } catch {
    return NextResponse.json({ ok: true, stored: false });
  }
  return NextResponse.json({ ok: true });
}
