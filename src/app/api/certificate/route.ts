/**
 * POST /api/certificate  { token }
 *
 * Issues (or returns) a completion certificate for a learner who has passed the
 * quiz. Returns a public verification id, the score, and when it was issued. No
 * personal data is stored — the learner's name is only rendered into the PDF in
 * the browser, never sent here. Verify at /verify/[id].
 */
import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { resolveToken } from "@/lib/resolve-token";
import { rateLimit, sameOrigin } from "@/lib/api-guard";

export const runtime = "nodejs";

const makeId = () => `AIR-${randomBytes(5).toString("hex").toUpperCase()}`;

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "bad origin" }, { status: 403 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const { token } = (body ?? {}) as Record<string, unknown>;
  if (typeof token !== "string" || token.length > 400) return NextResponse.json({ error: "bad token" }, { status: 400 });

  const realToken = await resolveToken(token);
  if (!realToken) return NextResponse.json({ error: "unknown token" }, { status: 404 });
  if (!rateLimit(`cert:${realToken}`, 20, 60_000)) return NextResponse.json({ error: "slow down" }, { status: 429 });

  // The quiz must be passed. Score = best recorded pass.
  const passes = await db.event.findMany({ where: { token: realToken, type: "quiz_passed" }, select: { value: true } });
  if (!passes.length) return NextResponse.json({ error: "not completed" }, { status: 403 });
  const score = Math.max(...passes.map((e) => Number(e.value) || 0));

  try {
    let cert = await db.certificate.findFirst({ where: { token: realToken }, orderBy: { issuedAt: "asc" } });
    if (!cert) cert = await db.certificate.create({ data: { id: makeId(), token: realToken, score } });
    return NextResponse.json({ id: cert.id, score: cert.score, issuedAt: cert.issuedAt.toISOString() });
  } catch {
    // Certificate table not present yet — hand back a non-verifiable certificate.
    return NextResponse.json({ id: null, score, issuedAt: new Date().toISOString(), stored: false });
  }
}
