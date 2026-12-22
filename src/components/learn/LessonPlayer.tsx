"use client";
/**
 * LessonPlayer — the LMS course player's center column.
 *
 * Keeps the screen-by-screen flow (one block at a time → takeaway) inside the
 * LMS shell: breadcrumb, title, meta row, the screen content, a Back / Continue
 * bar, and Overview | Notes | Transcript tabs. Gating is unchanged — Continue
 * unlocks only when the screen is done (video watched, activity solved). The
 * right Course Content panel and the resume-on-open flow live in LmsShell and
 * the route.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, Check, CircleHelp, Clock, Hand, Home, Layers, Lightbulb, ListOrdered, Lock, Play, ScanSearch, Shuffle, ThumbsDown, ThumbsUp, TrendingUp, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Lesson } from "@/lib/content";
import { useCourse } from "@/lib/progress";
import { useContent } from "@/lib/content-context";
import { buildPath, courseFlow } from "@/lib/path";
import { BlockView, PASSIVE } from "./blocks";
import { LmsShell } from "./LmsShell";
import { LessonTabs } from "./LessonTabs";
import { LessonBanner } from "./LessonArt";
import { HeroDoodles, Underline, CompleteDoodles } from "./Doodles";

/** Plain-language "what kind of screen + what to do" for each activity type. */
const SCREEN_GUIDE: Record<string, { label: string; how: string; icon: LucideIcon }> = {
  cards: { label: "Read", how: "Read the short cards below, then press Continue.", icon: BookOpen },
  video: { label: "Watch", how: "Watch the short clip to the end, then press Continue.", icon: Play },
  matching: { label: "Match", how: "Tap an item on the left, then its match on the right.", icon: Shuffle },
  sort: { label: "Put in order", how: "Drag the items into the right order.", icon: ListOrdered },
  spot: { label: "Spot the phish", how: "Tap the parts of the message that look suspicious.", icon: ScanSearch },
  realOrFake: { label: "Real or fake", how: "Decide if each message is real or fake.", icon: CircleHelp },
  flip: { label: "Key terms", how: "Tap each card to flip it and learn the term.", icon: Layers },
};

export function LessonPlayer({ lesson }: { lesson: Lesson }) {
  const { token, progress, ready, update, track, saveProgress } = useCourse();
  const content = useContent();
  const router = useRouter();
  const params = useSearchParams();
  const base = `/t/${token}`;
  const path = buildPath(content.lessons, progress, base, { title: content.quizPage.title, summary: "" }, content.flow);
  const me = path.steps.find((s) => s.key === lesson.slug);
  const reviewing = progress.lessons.includes(lesson.slug);

  const blocks = lesson.blocks.filter((b) => !b.hidden);
  const screens = blocks.length + 1; // + takeaway
  const saved = progress.lessonStep[lesson.slug] ?? 0;
  const [step, setStep] = useState(0);
  const [resumed, setResumed] = useState(false);
  const [solved, setSolved] = useState<Set<number>>(new Set());
  const topRef = useRef<HTMLDivElement>(null);
  const stepStartedAt = useRef(Date.now());
  const stepRef = useRef(0);
  const qs = params.get("s");

  // Resume where the learner left off; honour an explicit ?s= from the panel.
  useEffect(() => {
    if (!ready || resumed) return;
    const asked = qs !== null ? Number(qs) : null;
    const start = asked !== null && Number.isFinite(asked) ? Math.max(0, Math.min(asked, screens - 1)) : reviewing ? 0 : Math.min(saved, screens - 1);
    setStep(start);
    setResumed(true);
  }, [ready, resumed, saved, screens, reviewing, qs]);

  // Panel clicks change ?s= while already on this lesson → jump (only to reached screens)
  useEffect(() => {
    if (!resumed || qs === null) return;
    const n = Number(qs);
    if (!Number.isFinite(n)) return;
    const reached = reviewing ? screens - 1 : Math.max(saved, step);
    if (n >= 0 && n <= Math.min(reached, screens - 1)) setStep(n);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qs]);

  const go = (n: number) => {
    const addMs = Math.max(0, Date.now() - stepStartedAt.current);
    stepStartedAt.current = Date.now();
    setStep(n);
    update((p) => ({ lessonStep: { ...p.lessonStep, [lesson.slug]: Math.max(n, p.lessonStep[lesson.slug] ?? 0) } }));
    saveProgress(lesson.slug, n, addMs);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Keep the latest step in a ref so the flush-on-leave effect reads it without re-subscribing.
  useEffect(() => { stepRef.current = step; }, [step]);

  // Flush time spent on the current screen when the tab is hidden or the lesson unmounts.
  useEffect(() => {
    const flush = () => {
      const addMs = Math.max(0, Date.now() - stepStartedAt.current);
      stepStartedAt.current = Date.now();
      if (addMs > 0) saveProgress(lesson.slug, stepRef.current, addMs);
    };
    const onHide = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      flush();
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [lesson.slug, saveProgress]);

  useEffect(() => {
    if (!resumed) return;
    topRef.current?.querySelector<HTMLElement>("[data-step-heading]")?.focus({ preventScroll: true });
  }, [step, resumed]);

  const markSolved = useCallback(() => setSolved((s) => (s.has(step) ? s : new Set(s).add(step))), [step]);

  const lessonCount = path.steps.filter((s) => s.kind === "lesson").length;
  const firstLesson = courseFlow(content.lessons, content.flow).find((k) => k !== "quiz");
  const overallPct = path.total ? Math.round((path.doneCount / path.total) * 100) : 0;

  if (me?.status === "locked") {
    return (
      <LmsShell active={{ key: lesson.slug }}>
        <div className="mx-auto max-w-3xl px-5 py-16 text-center sm:px-8">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-canvas text-ink-muted"><Lock size={20} aria-hidden /></span>
          <h1 className="mt-4 text-[20px] font-semibold">This lesson isn&apos;t open yet</h1>
          <p className="mt-2 text-ink-muted">Steps open in order. Finish the one before it first.</p>
          {path.next && <Link href={path.next.href} className="btn-cta mt-6">Go to {path.next.title}</Link>}
        </div>
      </LmsShell>
    );
  }

  const onTakeaway = step === blocks.length;
  const block = blocks[step];
  const canContinue = onTakeaway || reviewing || solved.has(step) || (block && PASSIVE.has(block.type));
  const nextStep = path.steps[path.steps.findIndex((s) => s.key === lesson.slug) + 1];

  const finish = () => {
    if (!progress.lessons.includes(lesson.slug)) {
      update((p) => ({ lessons: [...p.lessons, lesson.slug] }));
      track("lesson_completed", lesson.slug);
    }
    router.push(nextStep ? nextStep.href : base);
  };

  return (
    <LmsShell active={{ key: lesson.slug, screen: step }}>
      <div ref={topRef} className={`mx-auto w-full max-w-[1400px] px-5 py-7 sm:px-10 sm:py-9 lg:px-16 ${resumed ? "" : "opacity-0"}`}>
        {/* Illustrated lesson banner */}
        <LessonBanner lesson={lesson} index={Math.max(0, content.lessons.filter((l) => !l.hidden).findIndex((l) => l.slug === lesson.slug))} />

        {/* Lesson header — hero */}
        <section className="learn-hero px-5 py-5 sm:px-7 sm:py-6">
          <HeroDoodles />
          <nav aria-label="Breadcrumb" className="relative flex items-center gap-1.5 text-[12.5px] text-ink-muted">
            <Link href={base} className="inline-flex items-center gap-1 hover:text-ink"><Home size={13} aria-hidden /> Home</Link>
            <span aria-hidden>›</span><Link href={base} className="hover:text-ink">Training</Link>
            <span aria-hidden>›</span><span className="truncate font-medium text-ink">{lesson.title}</span>
          </nav>

          <div className="relative mt-3 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="eyebrow">Lesson {me?.number ?? 1} of {lessonCount}</p>
              <h1 className="display mt-1.5 text-[28px] font-bold leading-[1.1] sm:text-[34px]">{lesson.title}</h1>
              <Underline className="mt-1 h-3 w-40 text-ink/70" />
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="pill"><Clock size={13} aria-hidden /> {lesson.minutes} min</span>
                <span className="pill"><Layers size={13} aria-hidden /> {screens} screens</span>
                <span className="pill"><TrendingUp size={13} aria-hidden /> {overallPct}% of course</span>
              </div>
            </div>
            <ProgressRing pct={overallPct} />
          </div>

          {/* Step indicator */}
          <div className="relative mt-5 flex items-center gap-3">
            <div className="flex flex-1 gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={screens} aria-valuenow={step + 1} aria-label={`Step ${step + 1} of ${screens}`}>
              {Array.from({ length: screens }, (_, i) => (
                <span key={i} className="lms-seg flex-1" data-done={i < step ? "done" : i === step ? "current" : "todo"} />
              ))}
            </div>
            <span className="shrink-0 text-[12px] font-medium tabular-nums text-ink-muted">Step {step + 1}/{screens}</span>
          </div>
        </section>

        {/* First-timer coach tip — only on the very first screen of the course. */}
        {!onTakeaway && lesson.slug === firstLesson && step === 0 && <CoachTip />}

        {/* Screen content */}
        <div key={step} className="lms-reveal mt-6">
          {!onTakeaway && block && (() => {
            const g = SCREEN_GUIDE[block.type];
            if (!g) return null;
            const Icon = g.icon;
            return (
              <div className="mb-3 flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-[12px] font-semibold text-white">
                  <Icon size={13} aria-hidden /> {g.label}
                </span>
                <span className="text-[13px] text-ink-muted">{g.how}</span>
              </div>
            );
          })()}
          {onTakeaway ? (
            <div className="card relative overflow-hidden p-8">
              <CompleteDoodles />
              <div className="relative flex flex-col items-center text-center">
                <span className="grid h-14 w-14 place-items-center rounded-full bg-ink text-white"><Check size={26} strokeWidth={2.5} aria-hidden /></span>
                <p className="mt-5 text-[12px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Lesson complete</p>
                <h2 data-step-heading tabIndex={-1} className="mt-2 max-w-lg text-[21px] font-semibold leading-snug tracking-tight outline-none">{lesson.title}</h2>
              </div>
              <div className="mt-6 flex gap-2.5 rounded-xl border border-line bg-canvas/60 p-4 text-left">
                <Lightbulb size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden />
                <p className="text-[14.5px]"><span className="font-semibold">Key takeaway. </span>{lesson.takeaway}</p>
              </div>
              {nextStep && (
                <div className="mt-3 rounded-xl border border-line p-4 text-left">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Up next</p>
                  <div className="mt-1 flex items-center justify-between gap-3">
                    <p className="font-medium">{nextStep.kind === "quiz" ? nextStep.title : `Lesson ${nextStep.number}: ${nextStep.title}`}</p>
                    <span className="shrink-0 text-[12.5px] text-ink-muted">{nextStep.minutes} min</span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="card p-5 sm:p-7">
              <BlockView key={`${lesson.slug}-${step}`} block={block} onDone={markSolved} review={reviewing} />
            </div>
          )}
        </div>

        {/* Action bar */}
        {!onTakeaway && <ActionBar token={token} slug={lesson.slug} />}

        {/* Back / Continue */}
        <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-5">
          {step > 0 ? (
            <button type="button" className="btn-quiet" onClick={() => go(step - 1)}><ArrowLeft size={16} aria-hidden /> Previous</button>
          ) : (
            <Link href={base} className="btn-quiet"><ArrowLeft size={16} aria-hidden /> Course home</Link>
          )}
          <div className="flex items-center gap-3">
            {!onTakeaway && (
              canContinue ? (
                <span className="hidden items-center gap-1.5 rounded-full border border-correct/30 bg-correct-soft px-3 py-1 text-[12.5px] font-medium text-ink sm:inline-flex">
                  <Check size={13} aria-hidden className="text-correct" strokeWidth={2.5} /> Nice — you can continue
                </span>
              ) : (
                <span className="hidden items-center gap-1.5 rounded-full bg-canvas px-3 py-1 text-[12.5px] font-medium text-ink-muted sm:inline-flex">
                  {block?.type === "video" ? (block.checks?.length ? "Watch to the end, then answer the check" : "Watch to the end to continue") : "Finish this to continue"}
                </span>
              )
            )}
            {onTakeaway ? (
              <button type="button" className="btn-cta group" onClick={finish}>
                {nextStep ? (nextStep.kind === "quiz" ? "Go to the quiz" : "Next lesson") : "Back to your course"}
                <ArrowRight size={18} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
              </button>
            ) : (
              <button type="button" className="btn-cta group" disabled={!canContinue} onClick={() => go(step + 1)}>
                Continue <ArrowRight size={18} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
              </button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <LessonTabs
          token={token}
          lesson={lesson}
          currentBlock={!onTakeaway && block?.type === "video" ? block : null}
          welcome={lesson.slug === firstLesson ? { title: content.home.title, intro: content.home.intro } : null}
        />
      </div>
    </LmsShell>
  );
}

/** A one-time friendly "how this works" tip, shown on the first screen only. */
function CoachTip() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try { setShow(localStorage.getItem("pa-coach-seen") !== "1"); } catch { setShow(true); }
  }, []);
  if (!show) return null;
  const dismiss = () => {
    setShow(false);
    try { localStorage.setItem("pa-coach-seen", "1"); } catch {}
  };
  return (
    <div className="mt-6 flex items-start gap-3 rounded-2xl border border-line bg-surface/80 p-4 shadow-sm sm:p-5">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-ink text-white"><Hand size={18} aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">New here? It&apos;s simple.</p>
        <p className="mt-0.5 text-[13.5px] text-ink-muted">
          Go through each screen — read, watch or tap — then press <span className="font-medium text-ink">Continue</span>. We&apos;ll keep your place, so you can stop any time. That&apos;s it!
        </p>
      </div>
      <button type="button" onClick={dismiss} className="shrink-0 rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-canvas hover:text-ink" aria-label="Dismiss tip">
        <X size={16} aria-hidden />
      </button>
    </div>
  );
}

/** Save-note shortcut + helpful 👍 / 👎 (local UI + server analytics). */
function ActionBar({ token, slug }: { token: string; slug: string }) {
  const { track } = useCourse();
  const [vote, setVote] = useState<"up" | "down" | null>(null);
  useEffect(() => {
    try { setVote((localStorage.getItem(`pa-helpful:${token}:${slug}`) as "up" | "down") || null); } catch {}
  }, [token, slug]);
  const cast = (v: "up" | "down") => {
    const next = vote === v ? null : v;
    setVote(next);
    try { next ? localStorage.setItem(`pa-helpful:${token}:${slug}`, next) : localStorage.removeItem(`pa-helpful:${token}:${slug}`); } catch {}
    // Record the vote for the dashboard (no-op on failure). Only when setting one.
    if (next) void track("feedback", `${next}.${slug}`);
  };
  const btn = "inline-flex h-8 w-8 items-center justify-center rounded-md border border-line text-ink-muted transition-colors hover:bg-canvas hover:text-ink";
  return (
    <div className="mt-4 flex items-center justify-between gap-3">
      <a href="#lesson-notes" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-muted hover:text-ink">Save a note</a>
      <div className="flex items-center gap-2">
        <span className="text-[12.5px] text-ink-muted">Helpful?</span>
        <button type="button" onClick={() => cast("up")} aria-pressed={vote === "up"} aria-label="Helpful" className={`${btn} ${vote === "up" ? "!border-brand/40 !text-brand" : ""}`}><ThumbsUp size={15} aria-hidden /></button>
        <button type="button" onClick={() => cast("down")} aria-pressed={vote === "down"} aria-label="Not helpful" className={`${btn} ${vote === "down" ? "!border-wrong/40 !text-wrong" : ""}`}><ThumbsDown size={15} aria-hidden /></button>
      </div>
    </div>
  );
}

/** A small circular meter showing overall course completion. */
function ProgressRing({ pct }: { pct: number }) {
  const r = 20;
  const c = 2 * Math.PI * r;
  const off = c - (Math.max(0, Math.min(100, pct)) / 100) * c;
  return (
    <div className="relative hidden shrink-0 sm:block" title={`${pct}% of the course complete`} aria-hidden>
      <svg width="58" height="58" viewBox="0 0 58 58" className="-rotate-90">
        <circle cx="29" cy="29" r={r} fill="none" strokeWidth="5" className="stroke-ink/10" />
        <circle cx="29" cy="29" r={r} fill="none" strokeWidth="5" strokeLinecap="round" className="stroke-ink" strokeDasharray={c} strokeDashoffset={off} style={{ transition: "stroke-dashoffset .6s cubic-bezier(.22,1,.36,1)" }} />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-[13px] font-semibold tabular-nums">{pct}%</span>
    </div>
  );
}
