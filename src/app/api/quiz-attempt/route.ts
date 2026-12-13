/**
 * POST /api/quiz-attempt  { token, kind?, score, passed?, durationMs? }
 *
 * Stores one assessment attempt (pre-test, post-test, or the main quiz) and
 * returns how many quiz attempts remain under the configured limit. The retake
 * limit is enforced here, not just in the browser: once used up, further quiz
 * attempts are refused with 403.
 *
 * Degrades gracefully if the QuizAttempt table isn't present yet.
 */
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getContent } from "@/lib/content-store";
import { resolveToken } from "@/lib/resolve-token";
import { rateLimit, sameOrigin } from "@/lib/api-guard";

export const runtime = "nodejs";
const KINDS = new Set(["pre", "post", "quiz"]);

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "bad origin" }, { status: 403 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const { token, kind: rawKind, score, passed, durationMs } = (body ?? {}) as Record<string, unknown>;

  if (typeof token !== "string" || token.length > 400) return NextResponse.json({ error: "bad token" }, { status: 400 });
  const kind = typeof rawKind === "string" && KINDS.has(rawKind) ? rawKind : "quiz";
  if (typeof score !== "number" || !(score >= 0 && score <= 100)) return NextResponse.json({ error: "bad score" }, { status: 400 });
  const didPass = Boolean(passed);
  const dur = typeof durationMs === "number" && Number.isInteger(durationMs) ? Math.max(0, Math.min(86_400_000, durationMs)) : 0;

  const realToken = await resolveToken(token);
  if (!realToken) return NextResponse.json({ error: "unknown token" }, { status: 404 });
  if (!rateLimit(`attempt:${realToken}`, 30, 60_000)) return NextResponse.json({ error: "slow down" }, { status: 429 });

  const maxAttempts = Number((await getContent()).quizPage.maxAttempts) || 0;

  try {
    const used = await db.quizAttempt.count({ where: { token: realToken, kind } });
    // Enforce the retake limit for the main quiz only (pre/post are one-shot by design).
    if (kind === "quiz" && maxAttempts > 0 && used >= maxAttempts) {
      return NextResponse.json({ error: "no attempts left", remaining: 0 }, { status: 403 });
    }
    await db.quizAttempt.create({
      data: { token: realToken, kind, attemptNo: used + 1, score: Math.round(score), passed: didPass, durationMs: dur },
    });
    const remaining = kind === "quiz" && maxAttempts > 0 ? Math.max(0, maxAttempts - (used + 1)) : null;
    return NextResponse.json({ ok: true, remaining });
  } catch {
    return NextResponse.json({ ok: true, stored: false, remaining: null });
  }
}
