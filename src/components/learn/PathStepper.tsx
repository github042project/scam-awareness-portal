"use client";
/**
 * PathStepper — the compact course map in the top bar of lesson and quiz
 * screens. One node per step on the Learning Path (lessons, then the quiz):
 *
 *   ●──●──◉──○──○     Lesson 3 of 4
 *                     3 steps left
 *
 *   ● done (tap to review)   ◉ the screen you're on   ○ still to come
 */
import Link from "next/link";
import { Check, ClipboardCheck } from "lucide-react";
import { useCourse } from "@/lib/progress";
import { useContent } from "@/lib/content-context";
import { buildPath } from "@/lib/path";

export function PathStepper({ active }: { active: string }) {
  const { token, progress } = useCourse();
  const content = useContent();
  const path = buildPath(content.lessons, progress, `/t/${token}`, { title: content.quizPage.title, summary: "" }, content.flow);
  const here = path.steps.find((s) => s.key === active);
  const left = path.total - path.doneCount;
  const lessonCount = path.total - 1; // steps minus the quiz (hidden lessons excluded)

  const where = here?.kind === "quiz" ? "Quiz" : `Lesson ${here?.number ?? 1} of ${lessonCount}`;
  const remaining = left === 0 ? "All steps done" : `${left} step${left === 1 ? "" : "s"} left`;

  return (
    <nav aria-label={`Course progress: ${where}, ${remaining}`} className="flex items-center gap-3.5">
      <ol className="flex items-center">
        {path.steps.map((s, i) => {
          const isHere = s.key === active;
          const done = s.status === "done";
          const label = `${s.kind === "quiz" ? "Quiz" : `Lesson ${s.number}: ${s.title}`} · ${isHere ? "You are here" : done ? "Done" : s.status === "current" ? "Up next" : "Locked"}`;
          const node = `grid h-6 w-6 place-items-center rounded-full text-[11px] font-semibold tabular-nums transition-colors ${
            isHere
              ? done
                ? "bg-brand text-white ring-[3px] ring-brand/20"
                : "bg-surface text-brand ring-2 ring-brand"
              : done
                ? "bg-brand text-white hover:bg-brand-dark"
                : "border border-line bg-surface text-ink-muted"
          }`;
          const inner =
            done && !isHere ? <Check size={12} strokeWidth={3} aria-hidden /> : s.kind === "quiz" ? <ClipboardCheck size={12} strokeWidth={2.25} aria-hidden /> : s.number;
          return (
            <li key={s.key} className="flex items-center">
              {i > 0 && (
                <span aria-hidden className={`h-px w-2.5 sm:w-4 ${path.steps[i - 1].status === "done" ? "bg-brand/45" : "bg-line"}`} />
              )}
              {s.status !== "locked" && !isHere ? (
                <Link href={s.href} className={node} title={label} aria-label={label}>{inner}</Link>
              ) : (
                <span className={node} title={label} aria-label={label} aria-current={isHere ? "step" : undefined}>{inner}</span>
              )}
            </li>
          );
        })}
      </ol>
      <div className="hidden text-right leading-tight sm:block" aria-hidden>
        <p className="text-[12.5px] font-medium text-ink">{where}</p>
        <p className="mt-0.5 text-[11.5px] text-ink-muted">{remaining}</p>
      </div>
    </nav>
  );
}
