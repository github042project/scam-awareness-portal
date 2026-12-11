"use client";
/**
 * Course Content panel (right column of the LMS player).
 * Overall progress bar + an accordion of modules. Each lesson is a module;
 * its screens are the items (status icon + label). The Final Quiz is the last
 * module. Order, locking and completion come from buildPath / courseFlow, so
 * the quiz-anywhere flow and hidden items are respected.
 */
import Link from "next/link";
import { BookOpen, Check, ChevronDown, ClipboardCheck, Download, ListChecks, Lock, Play } from "lucide-react";
import type { Block, Lesson } from "@/lib/content";
import { useContent } from "@/lib/content-context";
import { useCourse } from "@/lib/progress";
import { buildPath } from "@/lib/path";
import { BLOCK_LABELS } from "./blocks";

const screenIcon = (t: Block["type"]) => (t === "video" ? Play : t === "cards" ? BookOpen : ListChecks);

export function CourseContentPanel({ activeKey, activeScreen = -1, onClose }: { activeKey: string; activeScreen?: number; onClose?: () => void }) {
  const content = useContent();
  const { token, progress } = useCourse();
  const base = `/t/${token}`;
  const path = buildPath(content.lessons, progress, base, { title: content.quizPage.title, summary: "" }, content.flow);
  const bySlug = new Map(content.lessons.map((l) => [l.slug, l] as const));
  const pct = path.total ? Math.round((path.doneCount / path.total) * 100) : 0;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 px-4 pt-4">
        <h2 className="text-[15px] font-semibold text-ink">Course Content</h2>
        {onClose && (
          <button type="button" onClick={onClose} className="text-[12.5px] font-medium text-brand hover:underline">Hide Menu</button>
        )}
      </div>

      {/* My Progress */}
      <div className="px-4 pb-3 pt-3">
        <div className="flex items-center justify-between text-[12px] text-ink-muted">
          <span className="font-medium text-ink">My Progress</span>
          <span className="tabular-nums">{pct}%</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-canvas" aria-hidden>
          <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto border-t border-line">
        <ul>
          {path.steps.map((step) => {
            if (step.kind === "quiz") {
              const active = activeKey === "quiz";
              return (
                <li key="quiz" className="border-b border-line">
                  <Link
                    href={step.status === "locked" ? "#" : `${base}/quiz`}
                    aria-disabled={step.status === "locked"}
                    onClick={(e) => step.status === "locked" && e.preventDefault()}
                    className={`flex items-center gap-3 px-4 py-3 ${active ? "border-l-2 border-brand bg-brand-soft/60" : "border-l-2 border-transparent hover:bg-canvas"} ${step.status === "locked" ? "cursor-not-allowed opacity-60" : ""}`}
                  >
                    <StatusDot status={step.status} Icon={ClipboardCheck} active={active} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium text-ink">{step.title}</span>
                      <span className="block text-[11.5px] text-ink-muted">{content.quiz.filter((q) => !q.hidden).length} questions</span>
                    </span>
                  </Link>
                </li>
              );
            }
            const lesson = bySlug.get(step.key)!;
            return (
              <Module
                key={step.key}
                lesson={lesson}
                stepNumber={step.number}
                status={step.status}
                base={base}
                isActive={activeKey === step.key}
                activeScreen={activeKey === step.key ? activeScreen : -1}
                completed={progress.lessons.includes(lesson.slug)}
                reached={progress.lessons.includes(lesson.slug) ? Infinity : progress.lessonStep[lesson.slug] ?? 0}
              />
            );
          })}
        </ul>
      </div>

      <div className="border-t border-line p-3">
        <a href={`${base}/summary`} target="_blank" rel="noopener" className="flex items-center justify-center gap-2 rounded-lg border border-line py-2 text-[13px] font-medium text-ink transition-colors hover:bg-canvas">
          <Download size={15} aria-hidden /> Download summary (PDF)
        </a>
      </div>
    </div>
  );
}

function StatusDot({ status, Icon, active }: { status: "done" | "current" | "locked"; Icon: React.ComponentType<{ size?: number; className?: string; "aria-hidden"?: boolean }>; active?: boolean }) {
  if (status === "done") return <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand text-white"><Check size={14} strokeWidth={3} aria-hidden /></span>;
  if (status === "locked") return <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-line text-ink-muted"><Lock size={12} aria-hidden /></span>;
  return <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border ${active ? "border-brand text-brand" : "border-line text-ink-muted"}`}><Icon size={13} aria-hidden /></span>;
}

function Module({ lesson, stepNumber, status, base, isActive, activeScreen, completed, reached }: {
  lesson: Lesson; stepNumber: number; status: "done" | "current" | "locked"; base: string; isActive: boolean; activeScreen: number; completed: boolean; reached: number;
}) {
  const screens = lesson.blocks.filter((b) => !b.hidden);
  const done = completed ? screens.length : Math.min(reached, screens.length);
  const locked = status === "locked";

  return (
    <li className="border-b border-line">
      <details open={isActive} className="group">
        <summary className={`flex cursor-pointer list-none items-center gap-3 px-4 py-3 ${isActive ? "bg-canvas" : "hover:bg-canvas"} ${locked ? "opacity-60" : ""}`}>
          <StatusDot status={status} Icon={Play} active={isActive} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13.5px] font-medium text-ink">{stepNumber}. {lesson.title || "Untitled lesson"}</span>
            <span className="block text-[11.5px] text-ink-muted">{done}/{screens.length} · {lesson.minutes} min</span>
          </span>
          <ChevronDown size={15} className="shrink-0 text-ink-muted transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <ul className="pb-1">
          {screens.map((b, i) => {
            const Icon = screenIcon(b.type);
            const itemDone = completed || i < reached;
            const current = isActive && i === activeScreen;
            const canOpen = !locked && (completed || i <= reached);
            const href = `${base}/lesson/${lesson.slug}?s=${i}`;
            const inner = (
              <>
                <span className="grid w-6 shrink-0 place-items-center">
                  {itemDone ? <Check size={14} className="text-brand" strokeWidth={3} aria-hidden /> : <Icon size={14} className="text-ink-muted" aria-hidden />}
                </span>
                <span className="min-w-0 flex-1 truncate text-[12.5px]">{BLOCK_LABELS[b.type]}{"title" in b && b.title ? `: ${b.title}` : "prompt" in b && b.prompt ? `: ${b.prompt}` : ""}</span>
              </>
            );
            const cls = `flex items-center gap-2 py-2 pl-11 pr-4 ${current ? "border-l-2 border-brand bg-brand-soft/60 text-ink" : "border-l-2 border-transparent text-ink-muted"} ${canOpen ? "hover:bg-canvas" : "cursor-default"}`;
            return (
              <li key={i}>
                {canOpen ? <Link href={href} className={cls}>{inner}</Link> : <span className={cls}>{inner}</span>}
              </li>
            );
          })}
        </ul>
      </details>
    </li>
  );
}
