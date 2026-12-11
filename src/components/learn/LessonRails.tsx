"use client";
/**
 * Side panels for lesson screens on wide displays (see LearnShell `rails`).
 *
 *   LessonOutline  left   the screens in this lesson; finished ones reopen
 *   CourseRail     right  progress across the whole course + a quick check
 *   PathProgressRail / PathHelpRail   the same idea for the Learning Path page
 *
 * All are hidden below 1140px, where the single column is enough.
 */
import Link from "next/link";
import {
  ArrowRight, BookOpen, Check, ClipboardCheck, Layers, Lightbulb, ListOrdered, Lock, PlayCircle, Search, ShieldCheck, Shuffle, ThumbsUp,
  type LucideIcon,
} from "lucide-react";
import type { Block, Lesson } from "@/lib/content";
import { useCourse } from "@/lib/progress";
import { useContent } from "@/lib/content-context";
import { buildPath } from "@/lib/path";
import { BLOCK_LABELS } from "./blocks";

const ICONS: Record<Block["type"], LucideIcon> = {
  cards: BookOpen,
  video: PlayCircle,
  matching: Shuffle,
  sort: ListOrdered,
  spot: Search,
  realOrFake: ThumbsUp,
  flip: Layers,
};

const card = "rounded-xl border border-line bg-surface/80 p-4 backdrop-blur-sm";

export function LessonOutline({ lesson, step, reached, onGo }: {
  lesson: Lesson;
  step: number;
  /** Furthest screen the learner may open */
  reached: number;
  onGo: (n: number) => void;
}) {
  const items = [
    ...lesson.blocks.map((b) => ({ label: BLOCK_LABELS[b.type], Icon: ICONS[b.type] })),
    { label: "Takeaway", Icon: Lightbulb },
  ];
  return (
    <nav className={card}>
      <p className="text-[12px] font-medium text-ink-muted">In this lesson</p>
      <p className="mt-1 text-[14px] font-semibold leading-snug">{lesson.title}</p>
      <p className="mt-0.5 text-[12px] text-ink-muted">{lesson.minutes} min · {items.length} screens</p>
      <ol className="mt-3 space-y-0.5">
        {items.map(({ label, Icon }, i) => {
          const here = i === step;
          const done = i < Math.max(reached, step);
          const open = i <= reached && !here;
          return (
            <li key={i}>
              <button
                type="button"
                disabled={!open}
                onClick={() => onGo(i)}
                aria-current={here ? "step" : undefined}
                className={`flex w-full items-center gap-2.5 rounded-lg border-l-2 px-2.5 py-1.5 text-left text-[13px] transition-colors ${
                  here
                    ? "border-brand bg-brand/[.05] font-medium text-ink"
                    : open
                      ? "border-transparent text-ink hover:bg-canvas"
                      : "cursor-default border-transparent text-ink-muted/80"
                }`}
              >
                <Icon size={14} aria-hidden className={here ? "text-brand" : "text-ink-muted"} />
                <span className="flex-1">{label}</span>
                {done && !here && <Check size={13} strokeWidth={2.5} aria-label="done" className="text-correct" />}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function CourseRail({ active }: { active: string }) {
  const { token, progress } = useCourse();
  const content = useContent();
  const path = buildPath(content.lessons, progress, `/t/${token}`, { title: content.quizPage.title, summary: "" }, content.flow);
  const pct = Math.round((path.doneCount / path.total) * 100);

  return (
    <div className="space-y-3">
      <div className={card}>
        <div className="flex items-baseline justify-between">
          <p className="text-[12px] font-medium text-ink-muted">Your course</p>
          <p className="text-[12px] tabular-nums text-ink-muted">{pct}%</p>
        </div>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-ink/[.07]" aria-hidden>
          <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
        </div>
        <ol className="mt-3 space-y-0.5">
          {path.steps.map((s) => {
            const here = s.key === active;
            const Marker = s.status === "done" ? Check : s.status === "locked" ? Lock : s.kind === "quiz" ? ClipboardCheck : null;
            const row = (
              <>
                <span
                  aria-hidden
                  className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10.5px] font-semibold ${
                    s.status === "done" ? "bg-brand text-white" : here || s.status === "current" ? "border-[1.5px] border-brand text-brand" : "border border-line text-ink-muted"
                  }`}
                >
                  {Marker ? <Marker size={11} strokeWidth={s.status === "done" ? 3 : 2} /> : s.number}
                </span>
                <span className={`flex-1 leading-snug ${s.status === "locked" ? "text-ink-muted" : "text-ink"} ${here ? "font-medium" : ""}`}>{s.title}</span>
              </>
            );
            const cls = `flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] ${here ? "bg-brand/[.05]" : ""}`;
            return (
              <li key={s.key}>
                {s.status !== "locked" && !here ? (
                  <Link href={s.href} className={`${cls} transition-colors hover:bg-canvas`}>{row}</Link>
                ) : (
                  <div className={cls} aria-current={here ? "step" : undefined}>{row}</div>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      <AskCard />
    </div>
  );
}

/** The three questions to ask of any message, plus where to report. */
export function AskCard() {
  const content = useContent();
  return (
    <div className={card}>
      <p className="text-[12px] font-medium text-ink-muted">Before you click, ask</p>
      <ol className="mt-2.5 space-y-2 text-[13px] leading-snug">
        {["Who really sent it?", "What does it want from me?", "Where does the link really go?"].map((q, i) => (
          <li key={q} className="flex gap-2.5">
            <span aria-hidden className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand/[.08] text-[10.5px] font-semibold text-brand">{i + 1}</span>
            <span className="pt-px">{q}</span>
          </li>
        ))}
      </ol>
      <p className="mt-3 border-t border-line pt-3 text-[12px] leading-snug text-ink-muted">
        Unsure? Use the <span className="font-medium text-ink">{content.org.reportButtonName}</span> button or ask {content.org.securityTeam}.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Learning Path page                                                */
/* ------------------------------------------------------------------ */

const OUTCOMES = [
  "Spot a phishing email in seconds",
  "Check where a link really goes",
  "Protect your accounts with MFA",
  "Know exactly what to do if you click",
];

/** Left of the path: a progress ring, time left, what's next and outcomes. */
export function PathProgressRail() {
  const { token, progress } = useCourse();
  const content = useContent();
  const path = buildPath(content.lessons, progress, `/t/${token}`, { title: content.quizPage.title, summary: "" }, content.flow);
  const pct = Math.round((path.doneCount / path.total) * 100);
  const minutesLeft = path.steps.filter((s) => s.status !== "done").reduce((m, s) => m + s.minutes, 0);
  const R = 30;
  const C = 2 * Math.PI * R;

  return (
    <div className="space-y-3">
      <div className={card}>
        <p className="text-[12px] font-medium text-ink-muted">Your progress</p>
        <div className="mt-3 flex items-center gap-4">
          <svg width="76" height="76" viewBox="0 0 76 76" className="shrink-0 -rotate-90" aria-hidden>
            <circle cx="38" cy="38" r={R} fill="none" stroke="currentColor" strokeWidth="6" className="text-ink/[.07]" />
            <circle
              cx="38" cy="38" r={R} fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round"
              className="text-brand transition-[stroke-dashoffset] duration-700"
              strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)}
            />
          </svg>
          <div>
            <p className="text-[22px] font-semibold leading-none tabular-nums">{pct}%</p>
            <p className="mt-1.5 text-[12.5px] text-ink-muted">{path.doneCount} of {path.total} steps</p>
            <p className="text-[12.5px] text-ink-muted">{minutesLeft ? `${minutesLeft} min left` : "All done"}</p>
          </div>
        </div>
        {path.next && (
          <Link href={path.next.href} className="mt-4 flex items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-2.5 text-[13px] transition-colors hover:border-brand/40">
            <span className="min-w-0">
              <span className="block text-[11.5px] text-ink-muted">Up next</span>
              <span className="block truncate font-medium">{path.next.title}</span>
            </span>
            <ArrowRight size={15} aria-hidden className="shrink-0 text-brand" />
          </Link>
        )}
      </div>

      <div className={card}>
        <p className="text-[12px] font-medium text-ink-muted">By the end you'll</p>
        <ul className="mt-2.5 space-y-2 text-[13px] leading-snug">
          {OUTCOMES.map((o) => (
            <li key={o} className="flex gap-2.5">
              <Check size={14} strokeWidth={2.5} aria-hidden className="mt-0.5 shrink-0 text-brand" />
              <span>{o}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Right of the path: the three questions and a short privacy promise. */
export function PathHelpRail() {
  return (
    <div className="space-y-3">
      <AskCard />
      <div className={card}>
        <div className="flex items-center gap-2">
          <ShieldCheck size={15} aria-hidden className="text-correct" />
          <p className="text-[12px] font-medium text-ink-muted">Your privacy</p>
        </div>
        <ul className="mt-2.5 space-y-1.5 text-[13px] leading-snug">
          <li>Nothing was collected from the test email.</li>
          <li>Your email address is never stored.</li>
          <li>This site never asks for a password or OTP.</li>
        </ul>
      </div>
    </div>
  );
}
