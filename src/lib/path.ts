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

/**
 * The trainee's step order: visible lesson slugs and the literal "quiz", in the
 * admin-defined `flow` order (quiz can sit anywhere). Falls back to lessons in
 * array order then the quiz, and always ends up with every visible lesson and
 * exactly one quiz.
 */
export function courseFlow(lessons: Lesson[], flow?: string[]): string[] {
  const visible = lessons.filter((l) => !l.hidden).map((l) => l.slug);
  const allowed = new Set([...visible, "quiz"]);
  const base = flow && flow.length ? flow : [...visible, "quiz"];
  const ordered: string[] = [];
  for (const k of base) if (allowed.has(k) && !ordered.includes(k)) ordered.push(k);
  for (const s of visible) if (!ordered.includes(s)) ordered.push(s);
  if (!ordered.includes("quiz")) ordered.push("quiz");
  return ordered;
}

export function buildPath(lessons: Lesson[], progress: Progress, base: string, quiz: { title: string; summary: string }, flow?: string[]) {
  const bySlug = new Map(lessons.map((l) => [l.slug, l]));
  const raw = courseFlow(lessons, flow).map((key) => {
    if (key === "quiz") {
      return { key: "quiz", kind: "quiz" as const, title: quiz.title, summary: quiz.summary, minutes: QUIZ_MINUTES, href: `${base}/quiz`, done: progress.quizPassed };
    }
    const l = bySlug.get(key)!;
    return {
      key: l.slug,
      kind: "lesson" as const,
      title: l.title,
      summary: l.summary,
      minutes: l.minutes,
      href: `${base}/lesson/${l.slug}`,
      done: progress.lessons.includes(l.slug),
    };
  });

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
