"use client";
/** Landing / reveal: "Relax, this was a security test." Logs link_clicked once. */
import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, CirclePlay, ClipboardCheck, Gamepad2, Lock, MailSearch, ShieldCheck, Timer } from "lucide-react";
import { useCourse } from "@/lib/progress";
import { useContent } from "@/lib/content-context";
import { Mascot } from "@/components/Mascot";

const ICONS = [MailSearch, CirclePlay, Gamepad2, ClipboardCheck, BookOpen];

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
          <svg aria-hidden viewBox="0 0 200 12" preserveAspectRatio="none" className="absolute -bottom-1 left-0 h-2.5 w-full text-brand/30">
            <path d="M2 9 Q100 -2 198 7" stroke="currentColor" strokeWidth="5" fill="none" strokeLinecap="round" />
          </svg>
        </span>
        {w.headline.slice(at + w.highlight.length)}
      </>
    ) : (
      w.headline
    );

  return (
    <div className="space-y-6">
      <section className="card relative overflow-hidden p-6 sm:p-10">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-soft blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-brand-soft/60 blur-3xl" />
        <div className="relative grid items-center gap-10 md:grid-cols-[1.3fr_1fr]">
          <div className="stagger">
            <span className="chip">
              <ShieldCheck size={14} aria-hidden /> {w.badge}
            </span>
            <h1 className="mt-5 text-3xl font-bold leading-[1.15] tracking-tight sm:text-5xl">{headline}</h1>
            <p className="mt-5 text-lg text-ink-muted">{w.intro}</p>
            <p className="mt-3 text-ink-muted">{w.body}</p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link href={`/t/${token}/anatomy`} className="btn-primary group px-7 py-3.5 text-lg">
                {w.cta} <ArrowRight size={20} aria-hidden className="transition-transform group-hover:translate-x-1" />
              </Link>
              <span className="flex items-center gap-1.5 text-sm text-ink-muted">
                <Timer size={16} aria-hidden /> About 12 minutes
              </span>
            </div>
          </div>
          <div className="relative flex justify-center">
            <div aria-hidden className="absolute inset-6 rounded-full bg-gradient-to-br from-brand/20 to-transparent blur-2xl" />
            <div aria-hidden className="absolute h-72 w-72 rounded-full border-2 border-dashed border-brand/20 [animation:spin_40s_linear_infinite]" />
            <Mascot mood="happy" size={240} className="animate-float relative" title="Kavach, the shield-detective mascot, waving hello" />
            <div className="animate-rise absolute left-0 top-6 hidden rounded-2xl bg-surface px-3 py-2 text-sm font-semibold shadow-lg ring-1 ring-line sm:block [animation-delay:.4s]">
              🎣 You got hooked!
            </div>
            <div className="animate-rise absolute bottom-6 right-0 hidden rounded-2xl bg-surface px-3 py-2 text-sm font-semibold shadow-lg ring-1 ring-line sm:block [animation-delay:.6s]">
              🛡️ Nothing was collected
            </div>
          </div>
        </div>
      </section>

      <section aria-label="What you'll do" className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {w.bullets.map((t, i) => {
          const Icon = ICONS[i % ICONS.length];
          return (
            <div key={i} className="card card-hover flex items-start gap-3 p-5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-dark" aria-hidden>
                <Icon size={20} />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Step {i + 1}</p>
                <p className="mt-0.5 font-semibold leading-snug">{t}</p>
              </div>
            </div>
          );
        })}
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { n: lessons.length, l: "bite-size lessons" },
          { n: 2, l: "quick games" },
          { n: `${quizPage.passMark}%`, l: "to pass the quiz" },
        ].map((s) => (
          <div key={s.l} className="rounded-2xl border border-dashed border-line bg-surface/60 p-4 text-center">
            <p className="text-2xl font-bold text-brand">{s.n}</p>
            <p className="text-sm text-ink-muted">{s.l}</p>
          </div>
        ))}
      </section>

      <p className="flex items-center gap-2 text-xs text-ink-muted">
        <Lock size={14} aria-hidden /> {w.privacyNote}
      </p>
    </div>
  );
}
