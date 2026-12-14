"use client";
/**
 * Course-flow editor (the Lessons section) — LMS master–detail layout.
 *
 * Left  = a course OUTLINE: every lesson plus the quiz, in the order trainees
 *         follow. Selecting a lesson reveals its SCREENS indented beneath it.
 * Right = a DETAIL panel that edits whatever is selected (lesson fields, one
 *         screen, or a note about the quiz).
 *
 * This replaces the old nested accordions (a card opening inside a card), which
 * were confusing: now only ONE thing edits at a time, in a dedicated panel.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ClipboardCheck, Copy, EyeOff, Eye, GripVertical, Plus, Trash2 } from "lucide-react";
import type { CourseContent, Lesson } from "@/lib/content";
import { contentSchema } from "@/lib/content-schema";
import { FieldEditor } from "./FieldEditor";
import { UndoToast } from "./UndoToast";

/* eslint-disable @typescript-eslint/no-explicit-any */

const lessonsNode = contentSchema.fields.lessons as any;
const lessonNode = lessonsNode.of;
const blocksNode = lessonNode.fields.blocks as any;
const blockUnion = blocksNode.of as any;
const uid = () => `lesson-${Math.random().toString(36).slice(2, 8)}`;
const moveArr = <T,>(a: T[], from: number, to: number) => {
  const c = [...a];
  const [x] = c.splice(from, 1);
  c.splice(to, 0, x);
  return c;
};
const screenTitle = (b: any, i: number) => blocksNode.itemTitle?.(b, i) ?? `Screen ${i + 1}`;

type Sel = { kind: "lesson"; slug: string } | { kind: "screen"; slug: string; i: number } | { kind: "quiz" };

export function CourseFlowEditor({ content, onChange, quizHref }: { content: CourseContent; onChange: (c: CourseContent) => void; quizHref: string }) {
  const lessons = content.lessons;
  const bySlug = useMemo(() => new Map(lessons.map((l) => [l.slug, l] as const)), [lessons]);
  const [sel, setSel] = useState<Sel>(() => (lessons[0] ? { kind: "lesson", slug: lessons[0].slug } : { kind: "quiz" }));
  const [pending, setPending] = useState<{ lesson: Lesson; lessonIndex: number; flowIndex: number; title: string } | null>(null);

  // Flow keys = every lesson (hidden included) + the quiz, in flow order.
  const slugs = lessons.map((l) => l.slug);
  const allowed = new Set<string>([...slugs, "quiz"]);
  const keys: string[] = [];
  for (const k of content.flow ?? []) if (allowed.has(k) && !keys.includes(k)) keys.push(k);
  for (const s of slugs) if (!keys.includes(s)) keys.push(s);
  if (!keys.includes("quiz")) keys.push("quiz");

  const commitKeys = (nextKeys: string[]) => onChange({ ...content, flow: nextKeys });
  const reorder = (from: number, to: number) => { if (to < 0 || to >= keys.length) return; commitKeys(moveArr(keys, from, to)); };

  /* ---- lesson ops ---- */
  const updateLesson = (slug: string, v: Lesson) => onChange({ ...content, lessons: lessons.map((l) => (l.slug === slug ? v : l)) });
  const toggleHidden = (slug: string) => updateLesson(slug, { ...bySlug.get(slug)!, hidden: !bySlug.get(slug)!.hidden });
  const duplicate = (slug: string) => {
    const orig = bySlug.get(slug)!;
    const copy: Lesson = { ...structuredClone(orig), slug: uid() };
    const li = lessons.findIndex((l) => l.slug === slug);
    const nextLessons = [...lessons]; nextLessons.splice(li + 1, 0, copy);
    const ki = keys.indexOf(slug); const nextKeys = [...keys]; nextKeys.splice(ki + 1, 0, copy.slug);
    onChange({ ...content, lessons: nextLessons, flow: nextKeys });
    setSel({ kind: "lesson", slug: copy.slug });
  };
  const remove = (slug: string) => {
    const li = lessons.findIndex((l) => l.slug === slug);
    const ki = keys.indexOf(slug);
    setPending({ lesson: lessons[li], lessonIndex: li, flowIndex: ki, title: lessons[li].title || "this lesson" });
    onChange({ ...content, lessons: lessons.filter((l) => l.slug !== slug), flow: keys.filter((k) => k !== slug) });
    const next = lessons.find((l) => l.slug !== slug);
    setSel(next ? { kind: "lesson", slug: next.slug } : { kind: "quiz" });
  };
  const undo = () => {
    if (!pending) return;
    const nextLessons = [...lessons]; nextLessons.splice(Math.min(pending.lessonIndex, lessons.length), 0, pending.lesson);
    const nextKeys = [...keys]; nextKeys.splice(Math.min(pending.flowIndex, keys.length), 0, pending.lesson.slug);
    onChange({ ...content, lessons: nextLessons, flow: nextKeys });
    setPending(null);
  };
  const addLesson = () => {
    const lesson = lessonsNode.make() as Lesson;
    const qi = keys.indexOf("quiz"); const nextKeys = [...keys];
    nextKeys.splice(qi < 0 ? nextKeys.length : qi, 0, lesson.slug);
    onChange({ ...content, lessons: [...lessons, lesson], flow: nextKeys });
    setSel({ kind: "lesson", slug: lesson.slug });
  };

  /* ---- screen ops ---- */
  const setBlocks = (slug: string, blocks: any[]) => updateLesson(slug, { ...bySlug.get(slug)!, blocks } as Lesson);
  const addScreen = (slug: string) => {
    const l = bySlug.get(slug)!; const blocks = [...(l as any).blocks, blocksNode.make()];
    setBlocks(slug, blocks); setSel({ kind: "screen", slug, i: blocks.length - 1 });
  };
  const moveScreen = (slug: string, from: number, to: number) => {
    const l = bySlug.get(slug)! as any; if (to < 0 || to >= l.blocks.length) return;
    setBlocks(slug, moveArr(l.blocks, from, to));
    setSel((s) => (s.kind === "screen" && s.slug === slug && s.i === from ? { ...s, i: to } : s));
  };
  const delScreen = (slug: string, i: number) => {
    const l = bySlug.get(slug)! as any; if (l.blocks.length <= (blocksNode.min ?? 1)) return;
    setBlocks(slug, l.blocks.filter((_: any, n: number) => n !== i));
    setSel({ kind: "lesson", slug });
  };
  const toggleScreenHidden = (slug: string, i: number) => {
    const l = bySlug.get(slug)! as any;
    setBlocks(slug, l.blocks.map((b: any, n: number) => (n === i ? { ...b, hidden: !b.hidden } : b)));
  };
  const updateScreen = (slug: string, i: number, v: any) => {
    const l = bySlug.get(slug)! as any;
    setBlocks(slug, l.blocks.map((b: any, n: number) => (n === i ? v : b)));
  };

  const lessonCount = lessons.length;
  const selLesson = sel.kind !== "quiz" ? bySlug.get(sel.slug) : undefined;

  /* ---------------------------------------------------------------- outline */
  const iconBtn = "grid h-7 w-7 shrink-0 place-items-center rounded-md text-ink-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent";
  const outline = (
    <div className="rounded-xl border border-line bg-surface">
      <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2.5">
        <div>
          <h3 className="text-[13px] font-semibold">Course outline</h3>
          <p className="text-[11px] text-ink-muted">{lessonCount} lesson{lessonCount === 1 ? "" : "s"} + quiz</p>
        </div>
        <button type="button" className="btn-ghost !h-7 !px-2 !text-[12px]" onClick={addLesson} disabled={lessonCount >= lessonsNode.max}>
          <Plus aria-hidden /> Lesson
        </button>
      </div>

      <ul className="p-1.5">
        {keys.map((key, i) => {
          if (key === "quiz") {
            const on = sel.kind === "quiz";
            return (
              <li key="quiz" className="mt-1">
                <div className={`flex items-center gap-1 rounded-lg border border-dashed px-1.5 py-1.5 ${on ? "border-brand/50 bg-brand-soft/50" : "border-brand/30 bg-brand-soft/20"}`}>
                  <button type="button" onClick={() => setSel({ kind: "quiz" })} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                    <ClipboardCheck size={15} className="shrink-0 text-brand" aria-hidden />
                    <span className="truncate text-[13px] font-medium">Quiz</span>
                  </button>
                  <button type="button" className={iconBtn} disabled={i === 0} onClick={() => reorder(i, i - 1)} aria-label="Move quiz up"><ArrowUp size={14} /></button>
                  <button type="button" className={iconBtn} disabled={i === keys.length - 1} onClick={() => reorder(i, i + 1)} aria-label="Move quiz down"><ArrowDown size={14} /></button>
                </div>
              </li>
            );
          }
          const lesson = bySlug.get(key) as any; if (!lesson) return null;
          const activeLesson = sel.kind !== "quiz" && sel.slug === key;
          const hidden = Boolean(lesson.hidden);
          return (
            <li key={key} className="mt-0.5">
              <div className={`group flex items-center gap-1 rounded-lg px-1 py-1 ${activeLesson ? "bg-canvas ring-1 ring-line" : "hover:bg-canvas/60"} ${hidden ? "opacity-70" : ""}`}>
                <button
                  type="button"
                  onClick={() => setSel({ kind: "lesson", slug: key })}
                  className="flex min-w-0 flex-1 items-center gap-2 py-0.5 pl-1 text-left"
                  aria-current={activeLesson && sel.kind === "lesson" ? "true" : undefined}
                >
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-ink/5 text-[11px] font-semibold tabular-nums text-ink-muted">{i + 1}</span>
                  <span className="truncate text-[13px] font-medium">{lesson.title || "Untitled lesson"}</span>
                  {hidden && <EyeOff size={12} className="shrink-0 text-ink-muted" aria-label="Hidden" />}
                </button>
                <button type="button" className={iconBtn} disabled={i === 0} onClick={() => reorder(i, i - 1)} aria-label="Move lesson up"><ArrowUp size={14} /></button>
                <button type="button" className={iconBtn} disabled={i >= keys.length - 1} onClick={() => reorder(i, i + 1)} aria-label="Move lesson down"><ArrowDown size={14} /></button>
              </div>

              {activeLesson && (
                <ul className="mb-1.5 ml-3.5 mt-0.5 space-y-0.5 border-l border-line pl-2">
                  {(lesson.blocks as any[]).map((b, bi) => {
                    const on = sel.kind === "screen" && sel.i === bi;
                    const sHidden = Boolean(b.hidden);
                    return (
                      <li key={bi} className={`group flex items-center gap-1 rounded-md px-1 py-0.5 ${on ? "bg-brand-soft/60 ring-1 ring-brand/20" : "hover:bg-canvas/70"} ${sHidden ? "opacity-70" : ""}`}>
                        <button type="button" onClick={() => setSel({ kind: "screen", slug: key, i: bi })} className="flex min-w-0 flex-1 items-center gap-1.5 py-0.5 text-left">
                          <GripVertical size={12} className="shrink-0 text-ink-muted/50" aria-hidden />
                          <span className="truncate text-[12px]">{screenTitle(b, bi)}</span>
                          {sHidden && <EyeOff size={11} className="shrink-0 text-ink-muted" aria-label="Hidden" />}
                        </button>
                        <button type="button" className={`${iconBtn} !h-6 !w-6`} disabled={bi === 0} onClick={() => moveScreen(key, bi, bi - 1)} aria-label="Move screen up"><ArrowUp size={12} /></button>
                        <button type="button" className={`${iconBtn} !h-6 !w-6`} disabled={bi === lesson.blocks.length - 1} onClick={() => moveScreen(key, bi, bi + 1)} aria-label="Move screen down"><ArrowDown size={12} /></button>
                      </li>
                    );
                  })}
                  <li>
                    <button type="button" className="mt-0.5 flex items-center gap-1 px-1 py-1 text-[12px] font-medium text-brand-dark hover:underline" onClick={() => addScreen(key)} disabled={lesson.blocks.length >= blocksNode.max}>
                      <Plus size={12} aria-hidden /> Add screen
                    </button>
                  </li>
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );

  /* ---------------------------------------------------------------- detail */
  let detail: React.ReactNode;
  if (sel.kind === "quiz") {
    detail = (
      <div className="text-[13px]">
        <h3 className="text-[15px] font-semibold">Quiz</h3>
        <p className="mt-2 text-ink-muted">
          The quiz questions live in their own section. Edit them in the{" "}
          <Link href={quizHref} className="font-medium text-brand-dark hover:underline">Quiz</Link> section. Here you only choose where the quiz sits in the order (use the arrows in the outline).
        </p>
      </div>
    );
  } else if (selLesson) {
    const lesson = selLesson as any;
    const lessonIndex = lessons.findIndex((l) => l.slug === lesson.slug);
    if (sel.kind === "screen") {
      const i = sel.i;
      const block = lesson.blocks[i];
      detail = block ? (
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Lesson {lessonIndex + 1} · Screen {i + 1}</p>
              <h3 className="mt-0.5 text-[15px] font-semibold">{screenTitle(block, i)}</h3>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" className="btn-ghost !h-7 !px-2 !text-[12px]" onClick={() => toggleScreenHidden(lesson.slug, i)}>
                {block.hidden ? <><Eye aria-hidden /> Show</> : <><EyeOff aria-hidden /> Hide</>}
              </button>
              <button type="button" className="btn-ghost !h-7 !px-2 !text-[12px] !text-wrong" onClick={() => delScreen(lesson.slug, i)} disabled={lesson.blocks.length <= (blocksNode.min ?? 1)}>
                <Trash2 aria-hidden /> Delete
              </button>
            </div>
          </div>
          <FieldEditor node={blockUnion} value={block} onChange={(v) => updateScreen(lesson.slug, i, v)} />
        </div>
      ) : null;
    } else {
      detail = (
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Lesson {lessonIndex + 1}</p>
              <h3 className="mt-0.5 text-[15px] font-semibold">{lesson.title || "Untitled lesson"}</h3>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" className="btn-ghost !h-7 !px-2 !text-[12px]" onClick={() => toggleHidden(lesson.slug)}>
                {lesson.hidden ? <><Eye aria-hidden /> Show</> : <><EyeOff aria-hidden /> Hide</>}
              </button>
              <button type="button" className="btn-ghost !h-7 !px-2 !text-[12px]" onClick={() => duplicate(lesson.slug)}>
                <Copy aria-hidden /> Duplicate
              </button>
              <button type="button" className="btn-ghost !h-7 !px-2 !text-[12px] !text-wrong" onClick={() => remove(lesson.slug)} disabled={lessonCount <= 1}>
                <Trash2 aria-hidden /> Delete
              </button>
            </div>
          </div>
          <div className="space-y-5">
            {Object.entries(lessonNode.fields).map(([k, child]) =>
              k === "slug" || k === "blocks" ? null : (
                <FieldEditor key={k} node={child as any} value={lesson[k]} onChange={(v) => updateLesson(lesson.slug, { ...lesson, [k]: v })} />
              ),
            )}
            <div className="rounded-lg border border-line bg-canvas/50 p-3">
              <p className="text-[12.5px] font-medium">Screens</p>
              <p className="mt-0.5 text-[11.5px] text-ink-muted">Add and edit this lesson&apos;s screens from the outline on the left. {lesson.blocks.length} screen{lesson.blocks.length === 1 ? "" : "s"}.</p>
              <button type="button" className="mt-2 flex items-center gap-1 text-[12px] font-medium text-brand-dark hover:underline" onClick={() => addScreen(lesson.slug)} disabled={lesson.blocks.length >= blocksNode.max}>
                <Plus size={13} aria-hidden /> Add a screen
              </button>
            </div>
          </div>
        </div>
      );
    }
  } else {
    detail = <p className="text-[13px] text-ink-muted">Select a lesson or screen from the outline to edit it.</p>;
  }

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[14px] font-semibold">Course flow</h2>
        <span className="text-[11px] text-ink-muted">Pick an item on the left, edit it on the right</span>
      </div>

      <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        {outline}
        <div className="rounded-xl border border-line bg-surface p-4">{detail}</div>
      </div>

      {pending && <UndoToast message={`Deleted “${String(pending.title).slice(0, 40)}”.`} onUndo={undo} onDismiss={() => setPending(null)} />}
    </div>
  );
}
