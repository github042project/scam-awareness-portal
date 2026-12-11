"use client";
/**
 * LearningPath
 * ==========================================================================
 * The course home. Answers three questions at a glance:
 *   1. what to complete  → the numbered track of lessons + quiz
 *   2. in what order     → top to bottom, later steps locked
 *   3. how far along     → "2 of 5 done" and a progress bar
 * One primary button ("Continue") always opens the next step.
 */
import Link from "next/link";
import { ArrowRight, Check, Lock } from "lucide-react";
import { useCourse } from "@/lib/progress";
import { useContent } from "@/lib/content-context";
import { buildPath, type PathStep } from "@/lib/path";

export function LearningPath() {
  const { token, progress, ready } = useCourse();
  const content = useContent();
  const path = buildPath(content.lessons, progress, `/t/${token}`, { title: content.quizPage.title, summary: "Show what you've learned." }, content.flow);
  const pct = Math.round((path.doneCount / path.total) * 100);
  const finished = path.next === null;
  const started = path.doneCount > 0 || Object.keys(progress.lessonStep).length > 0;

  return (
    <div className={ready ? "animate-fade" : "opacity-0"}>
      {/* Header: why you're here + progress */}
      <p className="text-[13px] font-medium text-ink-muted">Phishing awareness · About {path.totalMinutes} minutes</p>
      <h1 className="mt-3 text-[22px] font-semibold leading-tight tracking-tight sm:text-[24px]">
        {finished ? "You've finished the course." : content.home.title}
      </h1>
      <p className="mt-3 max-w-xl text-ink-muted">
        {finished
          ? `You passed the quiz with ${progress.quizBest ?? 0}%. Thank you for taking the time. You can close this page.`
          : content.home.intro}
      </p>

      <div className="mt-8" role="group" aria-label="Your progress">
        <div className="flex items-baseline justify-between text-[14px]">
          <span className="font-medium">{path.doneCount} of {path.total} steps done</span>
          <span className="tabular-nums text-ink-muted">{pct}%</span>
        </div>
        <div
          className="mt-2 h-2 overflow-hidden rounded-full bg-ink/[.07]"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Course progress"
        >
          <div className="h-full rounded-full bg-brand transition-[width] duration-700" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {path.next && (
        <Link href={path.next.href} className="btn-cta group mt-8 w-full sm:w-auto">
          {started ? "Continue" : "Start"}: {path.next.title}
          <ArrowRight size={18} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}

      {/* The track */}
      <h2 className="mt-14 text-[13px] font-medium text-ink-muted">Your path</h2>
      <ol className="mt-4">
        {path.steps.map((s, i) => (
          <StepRow key={s.key} step={s} last={i === path.steps.length - 1} />
        ))}
      </ol>
    </div>
  );
}

function StepRow({ step, last }: { step: PathStep; last: boolean }) {
  const { status } = step;
  const label = step.kind === "quiz" ? "Quiz" : `Lesson ${step.number}`;
  const statusText = status === "done" ? "Done" : status === "current" ? "Up next" : "Locked";

  const marker = (
    <span
      aria-hidden
      className={`relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full text-[14px] font-semibold ${
        status === "done"
          ? "bg-brand text-white"
          : status === "current"
            ? "border-2 border-brand bg-surface text-brand"
            : "border border-line bg-canvas text-ink-muted"
      }`}
    >
      {status === "done" ? <Check size={17} strokeWidth={2.5} /> : status === "locked" ? <Lock size={14} /> : step.kind === "quiz" ? "Q" : step.number}
    </span>
  );

  const body = (
    <div
      className={`flex-1 rounded-xl border px-5 py-4 transition-[border-color,box-shadow,transform] duration-150 ${status !== "locked" ? "group-hover:-translate-y-px group-hover:shadow-[0_8px_24px_-14px_rgba(16,24,40,.25)] group-active:translate-y-0 group-active:scale-[.995]" : ""} ${
        status === "current"
          ? "border-brand/30 bg-surface shadow-[0_1px_0_0_rgba(228,0,0,.04),0_6px_20px_-12px_rgba(228,0,0,.35)]"
          : status === "done"
            ? "border-line bg-surface group-hover:border-ink/20"
            : "border-transparent bg-transparent"
      }`}
    >
      <div className="flex items-baseline justify-between gap-3">
        <p className={`text-[12px] font-medium ${status === "locked" ? "text-ink-muted/80" : "text-ink-muted"}`}>{label}</p>
        <p className="shrink-0 text-[12px] text-ink-muted">
          {step.minutes} min · <span className={status === "done" ? "text-ink" : ""}>{statusText}</span>
        </p>
      </div>
      <p className={`mt-1 text-[15px] font-semibold leading-snug ${status === "locked" ? "text-ink-muted" : ""}`}>{step.title}</p>
      <p className="mt-0.5 text-[14px] text-ink-muted">{step.summary}</p>
    </div>
  );

  return (
    <li className="relative flex gap-4 pb-3">
      {/* connector line */}
      {!last && <span aria-hidden className={`absolute left-[17px] top-9 bottom-0 w-0.5 ${status === "done" ? "bg-brand/40" : "bg-line"}`} />}
      <div className="pt-4">{marker}</div>
      {status === "locked" ? (
        <div className="flex-1" aria-disabled="true">
          {body}
          <span className="sr-only">Locked until you finish the step before it.</span>
        </div>
      ) : (
        <Link href={step.href} className="group flex flex-1 rounded-xl" aria-label={`${label}: ${step.title}. ${statusText}.`}>
          {body}
        </Link>
      )}
    </li>
  );
}
