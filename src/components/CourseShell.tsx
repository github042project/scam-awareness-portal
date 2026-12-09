"use client";
/**
 * Course frame: every step lives in the LEFT sidebar (with progress, locks and
 * sub-items for lessons / games); the RIGHT side shows the current step, which
 * slides in like a window when you move between steps.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { BadgeCheck, ChevronLeft, ChevronRight, FileText, Info, Lightbulb, ListChecks, Mail, MonitorPlay, ShieldCheck, Target, type LucideIcon } from "lucide-react";
import { useCourse } from "@/lib/progress";
import { useContent } from "@/lib/content-context";
import { STEPS, isDone, isLocked, type StepKey } from "@/lib/steps";
import { AppShell } from "./shell/AppShell";
import { CompactNav, type CompactNavItem } from "./shell/CompactNav";
import { Slide } from "./shell/Slide";
import { BrandLogo } from "./BrandLogo";
import { Mascot } from "./Mascot";

/** One neutral, line-style icon per step — used in the sidebar and page headers. */
export const STEP_ICONS: Record<StepKey, LucideIcon> = {
  welcome: Info,
  anatomy: Mail,
  video: MonitorPlay,
  lessons: FileText,
  games: Target,
  quiz: ListChecks,
  certificate: BadgeCheck,
};

export const GAME_IDS = ["phish-or-legit", "spot-the-flags"] as const;

export function CourseShell({ children }: { children: React.ReactNode }) {
  const { token, progress, ready } = useCourse();
  const content = useContent();
  const pathname = usePathname();
  const search = useSearchParams();
  const base = `/t/${token}`;
  const lessons = content.lessons;

  const currentIndex = Math.max(0, STEPS.findLastIndex((s) => (s.path ? pathname.startsWith(base + s.path) : pathname === base)));
  const current = STEPS[currentIndex];
  const blocked = ready && isLocked(current.key, progress);

  const counted = STEPS.filter((s) => s.key !== "welcome" && s.key !== "certificate");
  const doneCount = counted.filter((s) => isDone(s.key, progress, lessons.length)).length;
  const pct = Math.round((doneCount / counted.length) * 100);

  const meta: Partial<Record<StepKey, string>> = {
    welcome: "Start here",
    anatomy: "Find the red flags",
    video: progress.videoDone ? "Watched" : "Watch to unlock the rest",
    lessons: `${progress.lessons.filter((s) => lessons.some((l) => l.slug === s)).length}/${lessons.length} complete`,
    games: `${Object.keys(progress.games).length}/2 played`,
    quiz: progress.quizPassed ? `Passed · best ${progress.quizBest}%` : `Pass mark ${content.quizPage.passMark}%`,
    certificate: progress.quizPassed ? "Ready to download" : "Pass the quiz first",
  };

  const activeGame = search.get("g") ?? GAME_IDS[0];
  const items: CompactNavItem[] = STEPS.map((s, i) => {
    const active = i === currentIndex;
    const item: CompactNavItem = {
      key: s.key,
      label: s.key === "welcome" ? "Welcome" : `${i}. ${s.label}`,
      href: base + s.path,
      icon: STEP_ICONS[s.key],
      meta: meta[s.key],
      active,
      locked: isLocked(s.key, progress),
      lockedHint: s.key === "certificate" ? "Pass the quiz first" : "Finish the video first",
      done: s.key !== "welcome" && isDone(s.key, progress, lessons.length),
    };
    if (s.key === "lessons") {
      item.children = lessons.map((l) => ({
        key: l.slug,
        label: l.title,
        href: `${base}/lessons?l=${l.slug}`,
        active: active && search.get("l") === l.slug,
        done: progress.lessons.includes(l.slug),
      }));
    }
    if (s.key === "games") {
      item.children = [
        { key: GAME_IDS[0], label: content.gamesPage.phishOrLegit.title, href: `${base}/games?g=${GAME_IDS[0]}`, active: active && activeGame === GAME_IDS[0], done: Boolean(progress.games[GAME_IDS[0]]) },
        { key: GAME_IDS[1], label: content.gamesPage.spotTheFlags.title, href: `${base}/games?g=${GAME_IDS[1]}`, active: active && activeGame === GAME_IDS[1], done: Boolean(progress.games[GAME_IDS[1]]) },
      ];
    }
    return item;
  });

  const sidebar = (
    <div className="flex h-full flex-col overflow-y-auto px-3 pb-3">
      <div className="flex h-12 shrink-0 items-center px-1.5">
        <Link href={base} aria-label="Course home">
          <BrandLogo name={content.org.companyName} />
        </Link>
      </div>

      {/* Progress summary */}
      <div className="mt-2 rounded-lg border border-line bg-canvas px-3 py-2.5" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Course progress">
        <div className="flex items-baseline justify-between text-[12px]">
          <span className="font-semibold">Your progress</span>
          <span className="font-semibold tabular-nums">{pct}%</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
          <div className="h-full rounded-full bg-brand transition-all duration-700" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-1.5 text-[11px] text-ink-muted">{doneCount} of {counted.length} steps complete</p>
      </div>

      <p className="mt-4 px-2.5 text-[11px] font-medium uppercase tracking-wider text-ink-muted">Course</p>
      <div className="mt-1">
        <CompactNav items={items} label="Course steps" />
      </div>

      <div className="mt-auto space-y-2 pt-4">
        <TipCard tips={content.video.takeaways} />
        <p className="flex items-start gap-1.5 px-1 text-[11px] leading-snug text-ink-muted">
          <ShieldCheck size={13} className="mt-px shrink-0 text-correct" aria-hidden />
          Never asks for passwords, OTPs or personal data.
        </p>
      </div>
    </div>
  );

  const prev = STEPS[currentIndex - 1];
  const next = STEPS[currentIndex + 1];
  const topbar = (
    <div className="flex min-w-0 flex-1 items-center justify-between gap-4">
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
        <span className="hidden text-ink-muted sm:inline">Phishing awareness</span>
        <ChevronRight size={13} className="hidden text-ink-muted sm:block" aria-hidden />
        <span className="truncate font-medium" aria-current="page">
          {current.key === "welcome" ? "Welcome" : `Step ${currentIndex} of ${STEPS.length - 1} · ${current.label}`}
        </span>
      </nav>
      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-2 sm:flex" aria-hidden>
          <div className="h-1.5 w-28 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-brand transition-all duration-700" style={{ width: `${pct}%` }} />
          </div>
          <span className="w-8 text-[12px] font-medium tabular-nums text-ink-muted">{pct}%</span>
        </div>
        <div className="flex gap-1">
          {prev ? (
            <Link href={base + prev.path} className="grid h-7 w-7 place-items-center rounded-md border border-line text-ink-muted transition-colors hover:border-ink/25 hover:bg-canvas hover:text-ink" aria-label={`Previous: ${prev.label}`}>
              <ChevronLeft size={15} />
            </Link>
          ) : null}
          {next && !isLocked(next.key, progress) ? (
            <Link href={base + next.path} className="inline-flex h-7 items-center gap-1 rounded-md bg-ink px-2.5 text-[12px] font-medium text-white transition-colors hover:bg-black" aria-label={`Next: ${next.label}`}>
              Next <ChevronRight size={14} aria-hidden />
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );

  const footer = (
    <footer className="no-print border-t border-line bg-surface px-4 py-3 text-center text-[11.5px] text-ink-muted sm:px-6">{content.footer}</footer>
  );

  return (
    <AppShell sidebar={sidebar} topbar={topbar} footer={footer}>
      <Slide index={currentIndex} id={current.key}>
        {blocked ? (
          <div className="card mx-auto max-w-sm p-6 text-center">
            <Mascot mood="thinking" size={72} className="mx-auto" />
            <h1 className="mt-3 text-[17px] font-semibold">This step is locked</h1>
            <p className="mt-1 text-ink-muted">
              {current.key === "certificate" ? "Pass the quiz to unlock your certificate." : "Finish the video first to unlock this step."}
            </p>
            <Link href={base + (current.key === "certificate" ? "/quiz" : "/video")} className="btn-primary mt-4">
              {current.key === "certificate" ? "Go to the quiz" : "Go to the video"}
            </Link>
          </div>
        ) : (
          children
        )}
      </Slide>
    </AppShell>
  );
}

/** Rotating security tips in the sidebar (cross-fade every 7 s). */
function TipCard({ tips }: { tips: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (tips.length < 2) return;
    const id = setInterval(() => setI((n) => (n + 1) % tips.length), 7000);
    return () => clearInterval(id);
  }, [tips.length]);
  if (!tips.length) return null;
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2.5">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
        <Lightbulb size={12} className="text-brand" aria-hidden /> Quick tip
      </p>
      <p key={i} className="animate-fade mt-1 min-h-[3rem] text-[12px] leading-snug">
        {tips[i % tips.length]}
      </p>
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
    <div className="no-print mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
      {prev !== undefined ? (
        <Link href={base + prev} className="btn-ghost">
          <ChevronLeft aria-hidden /> Back
        </Link>
      ) : (
        <span />
      )}
      <div className="flex items-center gap-3">
        {hint && <span className="text-[12px] text-ink-muted">{hint}</span>}
        {next !== undefined &&
          (nextDisabled ? (
            <button className="btn-primary" disabled aria-disabled="true">
              {nextLabel} <ChevronRight aria-hidden />
            </button>
          ) : (
            <Link href={base + next} className="btn-primary group">
              {nextLabel} <ChevronRight aria-hidden className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          ))}
      </div>
    </div>
  );
}
