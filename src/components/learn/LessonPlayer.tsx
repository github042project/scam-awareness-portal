"use client";
/**
 * LessonPlayer
 * ==========================================================================
 * Steps through one lesson, one screen at a time:
 *   block 1 → block 2 → … → takeaway
 * Each screen has a single primary button. On activity screens "Continue"
 * unlocks once the activity is complete. The screen reached is saved, so
 * leaving and coming back resumes in the same place.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Lightbulb, Lock } from "lucide-react";
import type { Lesson } from "@/lib/content";
import { useCourse } from "@/lib/progress";
import { useContent } from "@/lib/content-context";
import { buildPath } from "@/lib/path";
import { BlockView, BLOCK_LABELS, PASSIVE } from "./blocks";
import { LearnShell } from "./LearnShell";
import { PathStepper } from "./PathStepper";
import { CourseRail, LessonOutline } from "./LessonRails";

export function LessonPlayer({ lesson }: { lesson: Lesson }) {
  const { token, progress, ready, update, track } = useCourse();
  const content = useContent();
  const router = useRouter();
  const base = `/t/${token}`;
  const path = buildPath(content.lessons, progress, base, { title: content.quizPage.title, summary: "" }, content.flow);
  const me = path.steps.find((s) => s.key === lesson.slug)!;
  const reviewing = progress.lessons.includes(lesson.slug);

  // Hidden screens are kept in the editor but never shown to the trainee.
  const blocks = lesson.blocks.filter((b) => !b.hidden);
  const screens = blocks.length + 1; // + takeaway
  const saved = progress.lessonStep[lesson.slug] ?? 0;
  const [step, setStep] = useState(0);
  const [resumed, setResumed] = useState(false);
  const [solved, setSolved] = useState<Set<number>>(new Set());
  const topRef = useRef<HTMLDivElement>(null);

  // Resume where the learner left off (once the stored progress is loaded)
  useEffect(() => {
    if (ready && !resumed) {
      setStep(reviewing ? 0 : Math.min(saved, screens - 1));
      setResumed(true);
    }
  }, [ready, resumed, saved, screens, reviewing]);

  const go = (n: number) => {
    setStep(n);
    update((p) => ({ lessonStep: { ...p.lessonStep, [lesson.slug]: Math.max(n, p.lessonStep[lesson.slug] ?? 0) } }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Move keyboard / screen-reader focus to the new screen's heading
  useEffect(() => {
    if (!resumed) return;
    const h = topRef.current?.querySelector<HTMLElement>("[data-step-heading]");
    h?.focus({ preventScroll: true });
  }, [step, resumed]);

  const markSolved = useCallback(() => {
    setSolved((s) => (s.has(step) ? s : new Set(s).add(step)));
  }, [step]);

  if (me.status === "locked") {
    return (
      <LearnShell back>
        <div className="panel mx-auto max-w-md px-6 py-10 text-center">
          <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-canvas text-ink-muted"><Lock size={18} aria-hidden /></span>
          <h1 className="mt-4 text-[18px] font-semibold">This lesson isn&apos;t open yet</h1>
          <p className="mt-2 text-ink-muted">Lessons open in order. Finish the one before it first.</p>
          {path.next && <Link href={path.next.href} className="btn-cta mt-6">Go to {path.next.title}</Link>}
        </div>
      </LearnShell>
    );
  }

  const onTakeaway = step === blocks.length;
  const block = blocks[step];
  const canContinue = onTakeaway || reviewing || solved.has(step) || (block && PASSIVE.has(block.type));
  const nextStep = path.steps[path.steps.findIndex((s) => s.key === lesson.slug) + 1];

  const finish = () => {
    if (!progress.lessons.includes(lesson.slug)) {
      update((p) => ({ lessons: [...p.lessons, lesson.slug] }));
      track("lesson_completed", lesson.slug);
    }
    router.push(nextStep ? nextStep.href : base);
  };

  return (
    <LearnShell
      back
      label={<PathStepper active={lesson.slug} />}
      rails={{
        left: <LessonOutline lesson={{ ...lesson, blocks }} step={step} reached={reviewing ? screens - 1 : Math.max(saved, step)} onGo={go} />,
        right: <CourseRail active={lesson.slug} />,
      }}
    >
      <div ref={topRef} className={resumed ? "" : "opacity-0"}>
        {/* Lesson title + step indicator */}
        <p className="text-[14px] font-semibold">{lesson.title}</p>
        <div className="mt-3 flex gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={screens} aria-valuenow={step + 1} aria-label={`Step ${step + 1} of ${screens}`}>
          {Array.from({ length: screens }, (_, i) => (
            <span
              key={i}
              title={i < blocks.length ? BLOCK_LABELS[blocks[i].type] : "Takeaway"}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${i < step ? "bg-brand" : i === step ? "bg-brand/50" : "bg-ink/[.07]"}`}
            />
          ))}
        </div>
        <p className="mt-2 text-[12.5px] text-ink-muted">Step {step + 1} of {screens}</p>

        {/* The screen */}
        <div key={step} className="animate-rise mt-10">
          {onTakeaway ? (
            <div className="py-6 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-brand"><Lightbulb size={26} aria-hidden /></span>
              <p className="mt-6 text-[12px] font-medium text-ink-muted">Remember this</p>
              <h2 data-step-heading tabIndex={-1} className="mx-auto mt-3 max-w-lg text-[20px] font-semibold leading-snug tracking-tight outline-none">
                {lesson.takeaway}
              </h2>
              {nextStep && (
                <p className="mt-6 text-[14px] text-ink-muted">
                  Next: {nextStep.kind === "quiz" ? "the quiz" : `Lesson ${nextStep.number}, ${nextStep.title}`}
                </p>
              )}
            </div>
          ) : (
            <BlockView key={`${lesson.slug}-${step}`} block={block} onDone={markSolved} review={reviewing} />
          )}
        </div>

        {/* One primary action */}
        <div className="mt-10 flex items-center justify-between gap-3 border-t border-line pt-6">
          {step > 0 ? (
            <button type="button" className="btn-quiet" onClick={() => go(step - 1)}>
              <ArrowLeft size={16} aria-hidden /> Back
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-3">
            {!canContinue && (
              <span className="hidden text-[13px] text-ink-muted sm:inline">
                {block?.type === "video" ? (block.check ? "Watch to the end and answer the check" : "Watch to the end to continue") : "Finish the activity to continue"}
              </span>
            )}
            {onTakeaway ? (
              <button type="button" className="btn-cta group" onClick={finish}>
                {nextStep ? (nextStep.kind === "quiz" ? "Go to the quiz" : "Next lesson") : "Back to your path"}
                <ArrowRight size={18} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
              </button>
            ) : (
              <button type="button" className="btn-cta group" disabled={!canContinue} onClick={() => go(step + 1)}>
                Continue <ArrowRight size={18} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </LearnShell>
  );
}
