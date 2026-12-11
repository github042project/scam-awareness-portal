/**
 * The Learning Path: lessons in order, then the quiz.
 *
 * One rule decides everything the learner sees:
 *   • a step is DONE when it's finished,
 *   • the first unfinished step is CURRENT,
 *   • everything after it is LOCKED.
 * The "Continue" button always opens the current step.
 */
import type { Lesson } from "./content";
import type { Progress } from "./progress";

export type StepStatus = "done" | "current" | "locked";

export type PathStep = {
  key: string;
  kind: "lesson" | "quiz";
  /** 1-based position on the path */
  number: number;
  title: string;
  summary: string;
  minutes: number;
  href: string;
  status: StepStatus;
};

export const QUIZ_MINUTES = 4;

export function buildPath(lessons: Lesson[], progress: Progress, base: string, quiz: { title: string; summary: string }) {
  const raw = [
    ...lessons.filter((l) => !l.hidden).map((l) => ({
      key: l.slug,
      kind: "lesson" as const,
      title: l.title,
      summary: l.summary,
      minutes: l.minutes,
      href: `${base}/lesson/${l.slug}`,
      done: progress.lessons.includes(l.slug),
    })),
    { key: "quiz", kind: "quiz" as const, title: quiz.title, summary: quiz.summary, minutes: QUIZ_MINUTES, href: `${base}/quiz`, done: progress.quizPassed },
  ];

  const currentIndex = raw.findIndex((s) => !s.done);
  const steps: PathStep[] = raw.map(({ done, ...s }, i) => ({
    ...s,
    number: i + 1,
    status: done ? "done" : i === currentIndex ? "current" : currentIndex === -1 || i < currentIndex ? "done" : "locked",
  }));

  const doneCount = raw.filter((s) => s.done).length;
  return {
    steps,
    doneCount,
    total: steps.length,
    /** The step "Continue" opens; null once everything is done */
    next: currentIndex === -1 ? null : steps[currentIndex],
    totalMinutes: steps.reduce((m, s) => m + s.minutes, 0),
  };
}
