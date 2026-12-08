"use client";
/** Header + step navigation shared by every course page. */
import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCourse } from "@/lib/progress";
import { STEPS, isDone, isLocked } from "@/lib/steps";
import { lessons } from "@/lib/content";
import { BrandLogo } from "./BrandLogo";
import { Mascot } from "./Mascot";
import { brand } from "@/config/brand";

export function CourseShell({ children }: { children: React.ReactNode }) {
  const { token, progress, ready } = useCourse();
  const pathname = usePathname();
  const base = `/t/${token}`;
  // Current step + guard against opening a locked step by URL
  const current = [...STEPS].reverse().find((s) => (s.path ? pathname.startsWith(base + s.path) : pathname === base));
  // Keep the active step visible in the horizontally-scrolling step bar (mobile)
  useEffect(() => {
    document.querySelector('[aria-current="step"]')?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [pathname]);
  const blocked = ready && current ? isLocked(current.key, progress) : false;

  const counted = STEPS.filter((s) => s.key !== "welcome" && s.key !== "certificate");
  const doneCount = counted.filter((s) => isDone(s.key, progress, lessons.length)).length;
  const pct = Math.round((doneCount / counted.length) * 100);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="no-print sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href={base} aria-label="Course home">
            <BrandLogo />
          </Link>
          <div className="flex items-center gap-3" aria-label={`Course progress ${pct}%`}>
            <span className="hidden text-sm text-ink-muted sm:inline">Progress</span>
            <div className="h-2 w-24 overflow-hidden rounded-full bg-line sm:w-40" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Course progress">
              <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${pct}%` }} />
            </div>
            <span className="text-sm font-semibold">{pct}%</span>
          </div>
        </div>
        <nav aria-label="Course steps" className="relative mx-auto max-w-6xl overflow-x-auto px-4 pb-2">
          <ol className="flex min-w-max gap-1">
            {STEPS.map((s, i) => {
              const href = base + s.path;
              const active = s.path ? pathname.startsWith(href) : pathname === base;
              const locked = isLocked(s.key, progress);
              const done = isDone(s.key, progress, lessons.length) && s.key !== "welcome";
              const cls = `flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                active ? "bg-brand text-white" : locked ? "text-ink-muted/70" : "text-ink hover:bg-canvas"
              }`;
              const badge = (
                <span
                  aria-hidden
                  className={`grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold ${
                    active ? "bg-white text-brand" : done ? "bg-correct text-white" : "bg-line text-ink"
                  }`}
                >
                  {done ? "✓" : locked ? "🔒" : i + 1}
                </span>
              );
              return (
                <li key={s.key}>
                  {locked ? (
                    <span className={`${cls} cursor-not-allowed`} aria-disabled="true" title="Finish the video first">
                      {badge} {s.label}
                      <span className="sr-only">(locked)</span>
                    </span>
                  ) : (
                    <Link href={href} className={cls} aria-current={active ? "step" : undefined}>
                      {badge} {s.label}
                      {done && <span className="sr-only">(completed)</span>}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-10">
        {blocked ? (
          <div className="mx-auto max-w-md py-16 text-center">
            <Mascot mood="thinking" size={110} className="mx-auto" />
            <h1 className="mt-4 text-2xl font-bold">Not so fast, detective 🕵️</h1>
            <p className="mt-2 text-ink-muted">
              {current?.key === "certificate" ? "Pass the quiz to unlock your certificate." : "Finish the video first to unlock this step."}
            </p>
            <Link href={base + (current?.key === "certificate" ? "/quiz" : "/video")} className="btn-primary mt-6">
              {current?.key === "certificate" ? "Go to the quiz" : "Go to the video"}
            </Link>
          </div>
        ) : (
          children
        )}
      </main>
      <footer className="no-print border-t border-line bg-surface py-4 text-center text-xs text-ink-muted">
        Authorised security-awareness exercise by {brand.securityTeam}. This site never asks for passwords, OTPs or
        personal data.
      </footer>
    </div>
  );
}

/** Prev / Next row used at the bottom of each step. */
export function StepNav({ prev, next, nextDisabled, nextLabel = "Next", hint }: {
  prev?: string;
  next?: string;
  nextDisabled?: boolean;
  nextLabel?: string;
  hint?: string;
}) {
  const { token } = useCourse();
  const base = `/t/${token}`;
  return (
    <div className="no-print mt-8 flex flex-wrap items-center justify-between gap-3">
      {prev !== undefined ? (
        <Link href={base + prev} className="btn-ghost">
          ← Back
        </Link>
      ) : (
        <span />
      )}
      <div className="flex items-center gap-3">
        {hint && <span className="text-sm text-ink-muted">{hint}</span>}
        {next !== undefined &&
          (nextDisabled ? (
            <button className="btn-primary" disabled aria-disabled="true">
              {nextLabel} →
            </button>
          ) : (
            <Link href={base + next} className="btn-primary">
              {nextLabel} →
            </Link>
          ))}
      </div>
    </div>
  );
}
