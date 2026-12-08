"use client";
/** Step 4 — Udemy-style lessons hub: sidebar with checkmarks + progress. */
import { useEffect, useRef, useState } from "react";
import { lessons } from "@/lib/content";
import { useCourse } from "@/lib/progress";
import { LessonBlocks } from "@/components/LessonBlocks";
import { StepNav } from "@/components/CourseShell";
import { Mascot } from "@/components/Mascot";

export default function LessonsPage() {
  const { progress, ready, update, track } = useCourse();
  const [current, setCurrent] = useState(lessons[0].slug);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const initialised = useRef(false);

  // Open the first unfinished lesson once progress has loaded
  useEffect(() => {
    if (!ready || initialised.current) return;
    initialised.current = true;
    const next = lessons.find((l) => !progress.lessons.includes(l.slug));
    if (next) setCurrent(next.slug);
  }, [ready, progress.lessons]);

  const idx = lessons.findIndex((l) => l.slug === current);
  const lesson = lessons[idx];
  const done = new Set(progress.lessons);
  const pct = Math.round((lessons.filter((l) => done.has(l.slug)).length / lessons.length) * 100);
  const allDone = pct === 100;

  const go = (slug: string) => {
    setCurrent(slug);
    // Move focus to the new lesson heading for keyboard / screen-reader users
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const complete = () => {
    if (!done.has(lesson.slug)) {
      update((p) => ({ lessons: [...p.lessons, lesson.slug] }));
      track("lesson_completed", lesson.slug);
    }
    const next = lessons[idx + 1];
    if (next) go(next.slug);
  };

  return (
    <div>
      <span className="chip">Step 4 · Lessons</span>
      <h1 className="mt-3 text-2xl font-bold sm:text-3xl">Bite-size lessons</h1>

      <div className="mt-6 grid gap-6 lg:grid-cols-[300px_1fr]">
        <aside className="card h-fit p-4 lg:sticky lg:top-36" aria-label="Lesson list">
          <div className="mb-3">
            <div className="flex justify-between text-sm">
              <span className="font-semibold">Your progress</span>
              <span className="font-semibold text-brand">{pct}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Lessons completed">
              <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <ol className="space-y-1">
            {lessons.map((l, i) => {
              const isCur = l.slug === current;
              const isDone = done.has(l.slug);
              return (
                <li key={l.slug}>
                  <button
                    onClick={() => go(l.slug)}
                    aria-current={isCur ? "true" : undefined}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${isCur ? "bg-brand-soft" : "hover:bg-canvas"}`}
                  >
                    <span
                      aria-hidden
                      className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 text-xs font-bold ${
                        isDone ? "border-correct bg-correct text-white" : isCur ? "border-brand text-brand" : "border-line text-ink-muted"
                      }`}
                    >
                      {isDone ? "✓" : i + 1}
                    </span>
                    <span className="flex-1">
                      <span className={`block ${isCur ? "font-semibold" : ""}`}>{l.title}</span>
                      <span className="text-xs text-ink-muted">{l.emoji} {l.minutes} min{isDone ? " · completed" : ""}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </aside>

        <article className="card p-6 sm:p-8" aria-labelledby="lesson-title">
          <p className="text-sm font-medium text-ink-muted">
            Lesson {idx + 1} of {lessons.length} · {lesson.minutes} min read
          </p>
          <h2 id="lesson-title" ref={headingRef} tabIndex={-1} className="mt-1 text-2xl font-bold outline-none">
            <span aria-hidden>{lesson.emoji} </span>
            {lesson.title}
          </h2>
          <div className="mt-5">
            <LessonBlocks blocks={lesson.blocks} />
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
            <button className="btn-ghost" onClick={() => idx > 0 && go(lessons[idx - 1].slug)} disabled={idx === 0}>
              ← Previous
            </button>
            {done.has(lesson.slug) && idx === lessons.length - 1 ? (
              <span className="font-semibold text-correct">✓ Completed</span>
            ) : (
              <button className="btn-primary" onClick={complete}>
                {done.has(lesson.slug) ? "Next lesson →" : idx === lessons.length - 1 ? "Mark complete ✓" : "Mark complete & continue →"}
              </button>
            )}
          </div>
        </article>
      </div>

      {allDone && (
        <div className="card mt-6 flex animate-pop items-center gap-4 p-4">
          <Mascot mood="cheer" size={56} />
          <p>
            <strong>All lessons done!</strong> Time to put it into practice with a couple of games.
          </p>
        </div>
      )}
      <StepNav prev="/video" next="/games" nextLabel="Play the games" hint={allDone ? undefined : "Lessons are optional to skip, but you'll need them for the quiz 😉"} />
    </div>
  );
}
