"use client";
/**
 * Course frame: every step lives in the LEFT sidebar (with progress, locks and
 * sub-items for lessons / games); the RIGHT side shows the current step, which
 * slides in like a window when you move between steps.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Award, BookOpen, ChevronLeft, ChevronRight, CirclePlay, ClipboardCheck, Gamepad2, House, Lightbulb, MailSearch, ShieldCheck } from "lucide-react";
import { useCourse } from "@/lib/progress";
import { useContent } from "@/lib/content-context";
import { STEPS, isDone, isLocked, type StepKey } from "@/lib/steps";
import { AppShell } from "./shell/AppShell";
import { SideNav, type NavItem } from "./shell/SideNav";
import { Slide } from "./shell/Slide";
import { BrandLogo } from "./BrandLogo";
import { Mascot } from "./Mascot";

export const STEP_ICONS: Record<StepKey, typeof House> = {
  welcome: House,
  anatomy: MailSearch,
  video: CirclePlay,
  lessons: BookOpen,
  games: Gamepad2,
  quiz: ClipboardCheck,
  certificate: Award,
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
  const items: NavItem[] = STEPS.map((s, i) => {
    const active = i === currentIndex;
    const item: NavItem = {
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
        label: `${l.emoji} ${l.title}`,
        href: `${base}/lessons?l=${l.slug}`,
        active: active && search.get("l") === l.slug,
        done: progress.lessons.includes(l.slug),
      }));
    }
    if (s.key === "games") {
      item.children = [
        { key: GAME_IDS[0], label: `🃏 ${content.gamesPage.phishOrLegit.title}`, href: `${base}/games?g=${GAME_IDS[0]}`, active: active && activeGame === GAME_IDS[0], done: Boolean(progress.games[GAME_IDS[0]]) },
        { key: GAME_IDS[1], label: `🚩 ${content.gamesPage.spotTheFlags.title}`, href: `${base}/games?g=${GAME_IDS[1]}`, active: active && activeGame === GAME_IDS[1], done: Boolean(progress.games[GAME_IDS[1]]) },
      ];
    }
    return item;
  });

  const sidebar = (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className="flex h-16 shrink-0 items-center px-5">
        <Link href={base} aria-label="Course home">
          <BrandLogo name={content.org.companyName} tone="light" />
        </Link>
      </div>

      <div className="mx-4 mt-2 flex items-center gap-4 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
        <ProgressRing pct={pct} />
        <div>
          <p className="text-sm font-semibold text-white">Your progress</p>
          <p className="text-xs text-white/65">
            {doneCount} of {counted.length} steps complete
          </p>
        </div>
      </div>

      <p className="mt-6 px-6 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/50">Course</p>
      <div className="mt-2 px-3">
        <SideNav items={items} label="Course steps" />
      </div>

      <div className="mt-auto p-4">
        <TipCard tips={content.video.takeaways} />
        <p className="mt-3 flex items-start gap-2 px-1 text-[11px] leading-relaxed text-white/55">
          <ShieldCheck size={14} className="mt-0.5 shrink-0" aria-hidden />
          Never asks for passwords, OTPs or personal data.
        </p>
      </div>
    </div>
  );

  const prev = STEPS[currentIndex - 1];
  const next = STEPS[currentIndex + 1];
  const topbar = (
    <div className="flex min-w-0 flex-1 items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-xs font-medium text-ink-muted">
          {current.key === "welcome" ? "Phishing awareness course" : `Step ${currentIndex} of ${STEPS.length - 1}`}
        </p>
        <p className="truncate font-semibold">{current.label}</p>
      </div>
      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-2 sm:flex" aria-hidden>
          <div className="h-2 w-32 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-gradient-to-r from-brand to-brand-dark transition-all duration-700" style={{ width: `${pct}%` }} />
          </div>
          <span className="w-10 text-sm font-semibold tabular-nums">{pct}%</span>
        </div>
        <div className="flex gap-1">
          {prev ? (
            <Link href={base + prev.path} className="grid h-9 w-9 place-items-center rounded-full border border-line hover:bg-canvas" aria-label={`Previous: ${prev.label}`}>
              <ChevronLeft size={18} />
            </Link>
          ) : null}
          {next && !isLocked(next.key, progress) ? (
            <Link href={base + next.path} className="grid h-9 w-9 place-items-center rounded-full bg-brand text-white hover:bg-brand-dark" aria-label={`Next: ${next.label}`}>
              <ChevronRight size={18} />
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );

  const footer = (
    <footer className="no-print border-t border-line px-4 py-4 text-center text-xs text-ink-muted sm:px-8">{content.footer}</footer>
  );

  return (
    <AppShell sidebar={sidebar} topbar={topbar} footer={footer}>
      <Slide index={currentIndex} id={current.key}>
        {blocked ? (
          <div className="card mx-auto max-w-md p-10 text-center">
            <Mascot mood="thinking" size={110} className="mx-auto" />
            <h1 className="mt-4 text-2xl font-bold">Not so fast, detective 🕵️</h1>
            <p className="mt-2 text-ink-muted">
              {current.key === "certificate" ? "Pass the quiz to unlock your certificate." : "Finish the video first to unlock this step."}
            </p>
            <Link href={base + (current.key === "certificate" ? "/quiz" : "/video")} className="btn-primary mt-6">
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

function ProgressRing({ pct }: { pct: number }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-14 w-14 shrink-0" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Course progress">
      <svg viewBox="0 0 56 56" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="28" cy="28" r={r} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="5" />
        <circle
          cx="28" cy="28" r={r} fill="none" stroke="var(--brand-primary)" strokeWidth="5" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (pct / 100) * c}
          style={{ transition: "stroke-dashoffset .8s cubic-bezier(.22,1,.36,1)" }}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-sm font-bold text-white tabular-nums">{pct}%</span>
    </div>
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
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand to-brand-dark p-4 text-white">
      <div aria-hidden className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-white/10" />
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
        <Lightbulb size={14} aria-hidden /> Quick tip
      </p>
      <p key={i} className="animate-fade mt-2 min-h-[3.75rem] text-[13px] leading-snug">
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
    <div className="no-print mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
      {prev !== undefined ? (
        <Link href={base + prev} className="btn-ghost">
          <ChevronLeft size={18} aria-hidden /> Back
        </Link>
      ) : (
        <span />
      )}
      <div className="flex items-center gap-3">
        {hint && <span className="text-sm text-ink-muted">{hint}</span>}
        {next !== undefined &&
          (nextDisabled ? (
            <button className="btn-primary" disabled aria-disabled="true">
              {nextLabel} <ChevronRight size={18} aria-hidden />
            </button>
          ) : (
            <Link href={base + next} className="btn-primary group">
              {nextLabel} <ChevronRight size={18} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          ))}
      </div>
    </div>
  );
}
