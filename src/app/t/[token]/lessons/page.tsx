"use client";
/**
 * Step 3 — Lessons. The lesson list lives in the left sidebar (under
 * "Lessons"); the selected lesson (?l=slug) slides in here.
 */
import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BookOpen, Check, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { useCourse } from "@/lib/progress";
import { useContent } from "@/lib/content-context";
import { LessonBlocks } from "@/components/LessonBlocks";
import { StepNav } from "@/components/CourseShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { Slide } from "@/components/shell/Slide";
import { Mascot } from "@/components/Mascot";

export default function LessonsPage() {
  const { token, progress, ready, update, track } = useCourse();
  const { lessons, lessonsPage } = useContent();
  const router = useRouter();
  const search = useSearchParams();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const base = `/t/${token}/lessons`;

  const param = search.get("l");
  const idx = Math.max(0, lessons.findIndex((l) => l.slug === param));
  const lesson = lessons[idx];
  const done = new Set(progress.lessons);
  const doneCount = lessons.filter((l) => done.has(l.slug)).length;
  const pct = Math.round((doneCount / lessons.length) * 100);
  const allDone = doneCount === lessons.length;

  // No lesson picked yet → open the first unfinished one (keeps the sidebar in sync)
  useEffect(() => {
    if (!ready || lessons.some((l) => l.slug === param)) return;
    const next = lessons.find((l) => !progress.lessons.includes(l.slug)) ?? lessons[0];
    router.replace(`${base}?l=${next.slug}`, { scroll: false });
  }, [ready, param, lessons, progress.lessons, router, base]);

  // Move focus to the new lesson heading for keyboard / screen-reader users
  useEffect(() => {
    const h = headingRef.current;
    if (!param || !h) return;
    h.focus({ preventScroll: true });
    // If the reader had scrolled down, bring the new lesson's top into view
    const article = h.closest("article");
    if (article && article.getBoundingClientRect().top < 80) {
      window.scrollTo({ top: window.scrollY + article.getBoundingClientRect().top - 140, behavior: "smooth" });
    }
  }, [param]);

  const go = (i: number) => router.push(`${base}?l=${lessons[i].slug}`, { scroll: false });

  const complete = () => {
    if (!done.has(lesson.slug)) {
      update((p) => ({ lessons: [...p.lessons, lesson.slug] }));
      track("lesson_completed", lesson.slug);
    }
    if (lessons[idx + 1]) go(idx + 1);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Step 3 · Lessons"
        title={lessonsPage.title}
        intro={lessonsPage.intro}
        icon={BookOpen}
        aside={
          <div className="w-44 rounded-md border border-line bg-surface px-3 py-2">
            <div className="flex justify-between text-[11.5px] font-medium">
              <span>Completed</span>
              <span>{doneCount}/{lessons.length}</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Lessons completed">
              <div className="h-full rounded-full bg-brand transition-all duration-700" style={{ width: `${pct}%` }} />
            </div>
          </div>
        }
      />

      {/* Lesson stepper (handy on mobile, where the sidebar is tucked away) */}
      <ol className="mt-4 flex gap-1" aria-label="Lessons">
        {lessons.map((l, i) => (
          <li key={l.slug} className="flex-1">
            <Link
              href={`${base}?l=${l.slug}`}
              scroll={false}
              title={l.title}
              aria-label={`Lesson ${i + 1}: ${l.title}${done.has(l.slug) ? " (completed)" : ""}`}
              aria-current={i === idx ? "step" : undefined}
              className={`block h-1 rounded-full transition-all duration-300 hover:h-1.5 ${
                i === idx ? "bg-brand" : done.has(l.slug) ? "bg-correct" : "bg-line hover:bg-ink/20"
              }`}
            />
          </li>
        ))}
      </ol>

      {lesson && (
        <Slide index={idx} id={lesson.slug} className="mt-3">
          <article className="card overflow-hidden" aria-labelledby="lesson-title">
            <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3.5">
              <span className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-canvas text-[13px] font-semibold tabular-nums text-ink-muted" aria-hidden>
                {String(idx + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-3 text-[11.5px] font-medium text-ink-muted">
                  <span>Lesson {idx + 1} of {lessons.length}</span>
                  <span className="flex items-center gap-1"><Clock size={12} aria-hidden /> {lesson.minutes} min read</span>
                  {done.has(lesson.slug) && (
                    <span className="flex items-center gap-1 text-correct"><Check size={12} aria-hidden /> Completed</span>
                  )}
                </p>
                <h2 id="lesson-title" ref={headingRef} tabIndex={-1} className="mt-0.5 text-[17px] font-semibold tracking-tight outline-none">
                  {lesson.title}
                </h2>
              </div>
            </div>
            <div className="px-5 py-4">
              <LessonBlocks blocks={lesson.blocks} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-canvas/60 px-5 py-3">
              <button className="btn-ghost" onClick={() => go(idx - 1)} disabled={idx === 0}>
                <ChevronLeft aria-hidden /> Previous
              </button>
              {done.has(lesson.slug) && idx === lessons.length - 1 ? (
                <span className="flex items-center gap-1 text-[12.5px] font-medium text-correct"><Check size={14} aria-hidden /> All read</span>
              ) : (
                <button className="btn-primary" onClick={complete}>
                  {done.has(lesson.slug) ? "Next lesson" : idx === lessons.length - 1 ? "Mark complete" : "Mark complete & continue"}
                  {idx === lessons.length - 1 && !done.has(lesson.slug) ? <Check aria-hidden /> : <ChevronRight aria-hidden />}
                </button>
              )}
            </div>
          </article>
        </Slide>
      )}

      {allDone && (
        <div className="card mt-3 flex animate-rise items-center gap-3 border-correct/30 bg-correct-soft px-4 py-3">
          <Mascot mood="cheer" size={36} />
          <p>
            <strong>All lessons done!</strong> Time to put it into practice with a couple of games.
          </p>
        </div>
      )}
      <StepNav prev="/video" next="/games" nextLabel="Play the games" hint={allDone ? undefined : "Tip: the quiz draws on these lessons"} />
    </div>
  );
}
