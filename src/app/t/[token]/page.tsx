"use client";
/** Landing / reveal: "Relax, this was a security test." Logs link_clicked once. */
import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight, Lock, ShieldCheck, Timer } from "lucide-react";
import { useCourse } from "@/lib/progress";
import { useContent } from "@/lib/content-context";
import { Mascot } from "@/components/Mascot";

import { STEP_ICONS } from "@/components/CourseShell";

const ICONS = [STEP_ICONS.anatomy, STEP_ICONS.video, STEP_ICONS.games, STEP_ICONS.quiz, STEP_ICONS.lessons];

export default function RevealPage() {
  const { token, track } = useCourse();
  const { welcome: w, lessons, quizPage } = useContent();
  const logged = useRef(false);

  useEffect(() => {
    if (logged.current) return;
    logged.current = true;
    track("link_clicked"); // server dedupes refreshes
  }, [track]);

  // Draw the highlighted words of the headline in brand red
  const at = w.highlight ? w.headline.indexOf(w.highlight) : -1;
  const headline =
    at >= 0 ? (
      <>
        {w.headline.slice(0, at)}
        <span className="relative whitespace-nowrap text-brand">
          {w.highlight}
                  </span>
        {w.headline.slice(at + w.highlight.length)}
      </>
    ) : (
      w.headline
    );

  return (
    <div className="space-y-3">
      <section className="card relative overflow-hidden p-6 sm:p-8">
        <div className="relative grid items-center gap-8 md:grid-cols-[1.4fr_1fr]">
          <div>
            <span className="chip">
              <ShieldCheck size={14} aria-hidden /> {w.badge}
            </span>
            <h1 className="mt-3 text-2xl font-semibold leading-tight tracking-tight sm:text-[28px]">{headline}</h1>
            <p className="mt-3 text-[14px] text-ink">{w.intro}</p>
            <p className="mt-2 text-ink-muted">{w.body}</p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link href={`/t/${token}/anatomy`} className="btn-primary group">
                {w.cta} <ArrowRight aria-hidden className="transition-transform group-hover:translate-x-0.5" />
              </Link>
              <span className="flex items-center gap-1.5 text-[12px] text-ink-muted">
                <Timer size={13} aria-hidden /> About 30 minutes
              </span>
            </div>
          </div>
          <div className="relative flex justify-center">
            <div aria-hidden className="absolute h-48 w-48 rounded-full bg-canvas" />
            <Mascot mood="happy" size={170} className="relative" title="Kavach, the shield-detective mascot, waving hello" />
            <div className="absolute left-0 top-4 hidden rounded-md border border-line bg-surface px-2.5 py-1 text-[11.5px] font-medium shadow-sm sm:block">
              You got hooked
            </div>
            <div className="absolute bottom-4 right-0 hidden items-center gap-1 rounded-md border border-line bg-surface px-2.5 py-1 text-[11.5px] font-medium shadow-sm sm:flex">
              <ShieldCheck size={12} className="text-correct" aria-hidden /> Nothing was collected
            </div>
          </div>
        </div>
      </section>

      <section aria-label="What you'll do" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {w.bullets.map((t, i) => {
          const Icon = ICONS[i % ICONS.length];
          return (
            <div key={i} className="card card-hover flex items-start gap-2.5 px-4 py-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-line bg-canvas text-ink-muted" aria-hidden>
                <Icon size={14} strokeWidth={1.75} />
              </span>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">Step {i + 1}</p>
                <p className="mt-0.5 font-medium leading-snug">{t}</p>
              </div>
            </div>
          );
        })}
      </section>

      <section className="grid gap-px overflow-hidden rounded-[10px] border border-line bg-line sm:grid-cols-3">
        {[
          { n: lessons.length, l: "bite-size lessons" },
          { n: 2, l: "quick games" },
          { n: `${quizPage.passMark}%`, l: "to pass the quiz" },
        ].map((s) => (
          <div key={s.l} className="bg-surface px-4 py-3 transition-colors hover:bg-canvas">
            <p className="text-[20px] font-semibold leading-none tracking-tight tabular-nums">{s.n}</p>
            <p className="mt-1 text-[12px] text-ink-muted">{s.l}</p>
          </div>
        ))}
      </section>

      <p className="flex items-center gap-1.5 text-[11.5px] text-ink-muted">
        <Lock size={12} aria-hidden /> {w.privacyNote}
      </p>
    </div>
  );
}
