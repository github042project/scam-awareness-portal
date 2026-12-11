import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { db } from "@/lib/db";
import { getContent } from "@/lib/content-store";
import type { CourseContent } from "@/lib/content";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Opus by default; set ASSISTANT_MODEL=claude-haiku-5-5 in Vercel to cut cost ~40x.
const MODEL = process.env.ASSISTANT_MODEL || "claude-opus-5-5";
const MAX_TURNS = 12; // keep requests small

type ChatMsg = { role: "user" | "assistant"; content: string };

/** Everything the assistant is allowed to know, drawn from the approved course. */
function courseKnowledge(c: CourseContent): string {
  const lessons = c.lessons
    .filter((l) => !l.hidden)
    .map((l, i) => {
      const facts = l.blocks
        .filter((b) => !b.hidden)
        .flatMap((b) =>
          b.type === "cards" ? b.cards.map((cd) => `${cd.title}: ${cd.text}`) : b.type === "video" ? b.transcript : [],
        );
      return [`Lesson ${i + 1}: ${l.title}`, `Summary: ${l.summary}`, `Key takeaway: ${l.takeaway}`, ...facts.map((f) => `- ${f}`)].join("\n");
    })
    .join("\n\n");
  const flags = Object.values(c.quizEmail.flags).map((f) => `- ${f.title}: ${f.explain}`).join("\n");
  return `${lessons}\n\nCommon phishing red flags:\n${flags}\n\nReporting: use the "${c.org.reportButtonName}" button or email ${c.org.reportEmail}. Never share a password, OTP, or personal detail.`;
}

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "The assistant isn't configured yet." }, { status: 503 });
  }

  let body: { token?: string; messages?: ChatMsg[]; lesson?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }

  const token = typeof body.token === "string" ? body.token : "";
  const lessonTitle = typeof body.lesson === "string" ? body.lesson.slice(0, 120) : "";
  const messages = Array.isArray(body.messages) ? body.messages : [];
  if (!token || messages.length === 0) return NextResponse.json({ error: "Bad request." }, { status: 400 });

  // Only real trainees can use the assistant.
  const employee = await db.employee.findUnique({ where: { token }, select: { token: true } });
  if (!employee) return NextResponse.json({ error: "Unknown course link." }, { status: 403 });

  // Sanitise and clamp the conversation.
  const clean: ChatMsg[] = messages
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-MAX_TURNS)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
  if (clean.length === 0 || clean[clean.length - 1].role !== "user") {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }

  const content = await getContent();
  const system = [
    `You are the Cyber Learning Assistant for ${content.org.companyName}'s phishing-awareness course.`,
    "Answer the learner's questions ONLY using the course material below.",
    "Explain in plain, simple language — a few sentences, or short numbered steps for 'how do I' questions.",
    "If a question is not covered by the course, say you can only help with this course and suggest they contact their security team.",
    "Never ask for, accept, or repeat passwords, OTPs, card numbers, or any personal data. Do not invent facts beyond the material.",
    lessonTitle ? `The learner is currently on the lesson: "${lessonTitle}". If they say "this lesson", they mean that one.` : "",
    "",
    "COURSE MATERIAL:",
    courseKnowledge(content),
  ]
    .filter(Boolean)
    .join("\n");

  const client = new Anthropic();
  try {
    const resp = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      output_config: { effort: "low" },
      system,
      messages: clean,
    });
    if (resp.stop_reason === "refusal") {
      return NextResponse.json({ reply: "I can't help with that one. I can answer questions about this phishing-awareness course — try asking about spotting or reporting phishing." });
    }
    const reply = resp.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("")
      .trim();
    return NextResponse.json({ reply: reply || "Sorry, I didn't catch that — could you rephrase?" });
  } catch {
    return NextResponse.json({ error: "The assistant is unavailable right now. Please try again." }, { status: 502 });
  }
}
