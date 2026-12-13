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
import { courseFlow } from "@/lib/path";
import { CLIENT_EVENT_TYPES, DEDUPED_TYPES, isEventType } from "@/lib/events";
import { resolveToken } from "@/lib/resolve-token";

const VALUE_RE = /^[a-z0-9.-]{1,40}$/i; // lesson slugs, quiz score "90"

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const { token, type, value } = (body ?? {}) as Record<string, unknown>;

  if (typeof token !== "string" || token.length > 400) return NextResponse.json({ error: "bad token" }, { status: 400 });
  if (!isEventType(type) || !CLIENT_EVENT_TYPES.includes(type)) return NextResponse.json({ error: "bad type" }, { status: 400 });
  if (value !== undefined && (typeof value !== "string" || !VALUE_RE.test(value))) {
    return NextResponse.json({ error: "bad value" }, { status: 400 });
  }
  if (type === "quiz_passed" && !(Number(value) >= 0 && Number(value) <= 100)) {
    return NextResponse.json({ error: "bad score" }, { status: 400 });
  }

  // Signed+expiring or legacy bare token → the real employee token rows are keyed by.
  const realToken = await resolveToken(token);
  if (!realToken) return NextResponse.json({ error: "unknown token" }, { status: 404 });

  if (type === "lesson_completed" || type === "quiz_passed") {
    const content = await getContent();
    // The trainee's step order (visible lessons + the quiz, quiz placeable anywhere)
    const steps = courseFlow(content.lessons, content.flow);
    const done = new Set(
      (await db.event.findMany({ where: { token: realToken, type: "lesson_completed" }, select: { value: true } })).map((e) => e.value),
    );
    const quizPassed = (await db.event.count({ where: { token: realToken, type: "quiz_passed" } })) > 0;
    const key = type === "lesson_completed" ? (value as string) : "quiz";
    const pos = steps.indexOf(key);
    if (pos < 0) return NextResponse.json({ error: "unknown lesson" }, { status: 400 });
    // Every step before this one in the flow must already be done
    const blocked = steps.slice(0, pos).some((s) => (s === "quiz" ? !quizPassed : !done.has(s)));
    if (blocked) return NextResponse.json({ error: "finish the earlier steps first" }, { status: 409 });
  }

  if (DEDUPED_TYPES.includes(type)) {
    const dupe = await db.event.findFirst({
      where: { token: realToken, type, ...(type === "lesson_completed" ? { value: value as string } : {}) },
      select: { id: true },
    });
    if (dupe) return NextResponse.json({ ok: true, deduped: true });
  }

  await db.event.create({ data: { token: realToken, type, value: (value as string | undefined) ?? null } });
  return NextResponse.json({ ok: true });
}
