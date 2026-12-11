/**
 * POST /api/events  { token, type, value? }
 *
 * The only write endpoint the employee-facing site uses. It accepts a small
 * allow-list of event types and a short, structured `value` — there is
 * deliberately no way to send free text, so nothing personal can be stored.
 *
 * Order is enforced here too, not just in the browser: a lesson only counts
 * as completed once every lesson before it is, and the quiz only once all
 * lessons are. Out-of-order posts are refused with 409.
 */
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getContent } from "@/lib/content-store";
import { CLIENT_EVENT_TYPES, DEDUPED_TYPES, isEventType } from "@/lib/events";

const VALUE_RE = /^[a-z0-9.-]{1,40}$/i; // lesson slugs, quiz score "90"

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const { token, type, value } = (body ?? {}) as Record<string, unknown>;

  if (typeof token !== "string" || token.length > 64) return NextResponse.json({ error: "bad token" }, { status: 400 });
  if (!isEventType(type) || !CLIENT_EVENT_TYPES.includes(type)) return NextResponse.json({ error: "bad type" }, { status: 400 });
  if (value !== undefined && (typeof value !== "string" || !VALUE_RE.test(value))) {
    return NextResponse.json({ error: "bad value" }, { status: 400 });
  }
  if (type === "quiz_passed" && !(Number(value) >= 0 && Number(value) <= 100)) {
    return NextResponse.json({ error: "bad score" }, { status: 400 });
  }

  const employee = await db.employee.findUnique({ where: { token }, select: { token: true } });
  if (!employee) return NextResponse.json({ error: "unknown token" }, { status: 404 });

  if (type === "lesson_completed" || type === "quiz_passed") {
    const slugs = (await getContent()).lessons.filter((l) => !l.hidden).map((l) => l.slug);
    const done = new Set(
      (await db.event.findMany({ where: { token, type: "lesson_completed" }, select: { value: true } })).map((e) => e.value),
    );
    const idx = type === "lesson_completed" ? slugs.indexOf(value as string) : slugs.length;
    if (idx < 0) return NextResponse.json({ error: "unknown lesson" }, { status: 400 });
    if (slugs.slice(0, idx).some((s) => !done.has(s))) {
      return NextResponse.json({ error: "finish the earlier lessons first" }, { status: 409 });
    }
  }

  if (DEDUPED_TYPES.includes(type)) {
    const dupe = await db.event.findFirst({
      where: { token, type, ...(type === "lesson_completed" ? { value: value as string } : {}) },
      select: { id: true },
    });
    if (dupe) return NextResponse.json({ ok: true, deduped: true });
  }

  await db.event.create({ data: { token, type, value: (value as string | undefined) ?? null } });
  return NextResponse.json({ ok: true });
}
