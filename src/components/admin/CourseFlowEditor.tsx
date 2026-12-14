"use client";
/**
 * Course-flow editor (the Lessons section) — outline with screen sub-sections.
 *
 * Left  = the course OUTLINE. Lessons list top to bottom; the open lesson shows
 *         its SCREENS as indented sub-sections (Read: 2–4 cards, Spot the phish…),
 *         plus the quiz. Everything is navigation.
 * Right = ONE page for whatever is selected: a single screen's editor, a
 *         lesson's details, or a note for the quiz. No cards open inside cards.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ClipboardCheck, Copy, Eye, EyeOff, FileText, Plus, Trash2 } from "lucide-react";
import type { CourseContent, Lesson } from "@/lib/content";
import { contentSchema, sanitize } from "@/lib/content-schema";
import { FieldEditor } from "./FieldEditor";
import { ScreenPreview } from "./ScreenPreview";
import { UndoToast } from "./UndoToast";
import { Eye as EyeIcon, Pencil } from "lucide-react";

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
const screenName = (b: any) => blockUnion.variants[b?.type]?.label ?? "Screen";

/** True on large screens, where the two panes sit side by side (and resize). */
function useIsWide() {
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const m = window.matchMedia("(min-width: 1024px)");
    const sync = () => setWide(m.matches);
    sync();
    m.addEventListener("change", sync);
    return () => m.removeEventListener("change", sync);
  }, []);
  return wide;
}

type Sel = { kind: "lesson"; slug: string } | { kind: "screen"; slug: string; i: number } | { kind: "quiz" };

export function CourseFlowEditor({ content, onChange, quizHref }: { content: CourseContent; onChange: (c: CourseContent) => void; quizHref: string }) {
  const lessons = content.lessons;
  const bySlug = useMemo(() => new Map(lessons.map((l) => [l.slug, l] as const)), [lessons]);
  const [sel, setSel] = useState<Sel>(() => (lessons[0] ? { kind: "lesson", slug: lessons[0].slug } : { kind: "quiz" }));
  const [pending, setPending] = useState<{ lesson: Lesson; lessonIndex: number; flowIndex: number; title: string } | null>(null);
  const [picking, setPicking] = useState(false);
  const [mode, setMode] = useState<"edit" | "preview">("edit");

  // Resizable split: drag the divider to grow the outline and shrink the detail.
  const wide = useIsWide();
  const rowRef = useRef<HTMLDivElement>(null);
  const [leftW, setLeftW] = useState(300);
  const startDrag = (e: React.PointerEvent) => {
    e.preventDefault();
    const rect = rowRef.current?.getBoundingClientRect();
    if (!rect) return;
    const onMove = (ev: PointerEvent) => setLeftW(Math.max(220, Math.min(rect.width - 320, ev.clientX - rect.left)));
    const onUp = () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    };
    document.body.style.userSelect = "none";
    document.body.style.cursor = "col-resize";
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
  };

  // Flow keys = every lesson (hidden included) + the quiz, in flow order.
  const slugs = lessons.map((l) => l.slug);
  const allowed = new Set<string>([...slugs, "quiz"]);
  const keys: string[] = [];
  for (const k of content.flow ?? []) if (allowed.has(k) && !keys.includes(k)) keys.push(k);
  for (const s of slugs) if (!keys.includes(s)) keys.push(s);
  if (!keys.includes("quiz")) keys.push("quiz");

  const reorder = (from: number, to: number) => { if (to < 0 || to >= keys.length) return; onChange({ ...content, flow: moveArr(keys, from, to) }); };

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
  const addScreen = (slug: string, type?: string) => {
    const l = bySlug.get(slug)! as any; const nb = type ? sanitize({ type }, blockUnion) : blocksNode.make();
    const blocks = [...l.blocks, nb]; setBlocks(slug, blocks); setSel({ kind: "screen", slug, i: blocks.length - 1 }); setPicking(false);
  };
  const moveScreen = (slug: string, from: number, to: number) => {
    const l = bySlug.get(slug)! as any; if (to < 0 || to >= l.blocks.length) return;
    setBlocks(slug, moveArr(l.blocks, from, to));
    setSel((s) => (s.kind === "screen" && s.slug === slug && s.i === from ? { ...s, i: to } : s));
  };
  const delScreen = (slug: string, i: number) => {
    const l = bySlug.get(slug)! as any; if (l.blocks.length <= (blocksNode.min ?? 1)) return;
    setBlocks(slug, l.blocks.filter((_: any, n: number) => n !== i)); setSel({ kind: "lesson", slug });
  };
  const toggleScreenHidden = (slug: string, i: number) => {
    const l = bySlug.get(slug)! as any; setBlocks(slug, l.blocks.map((b: any, n: number) => (n === i ? { ...b, hidden: !b.hidden } : b)));
  };
  const updateScreen = (slug: string, i: number, v: any) => {
    const l = bySlug.get(slug)! as any; setBlocks(slug, l.blocks.map((b: any, n: number) => (n === i ? v : b)));
  };

  const lessonCount = lessons.length;
  const activeSlug = sel.kind === "quiz" ? null : sel.slug;
  const iconBtn = "grid h-7 w-7 shrink-0 place-items-center rounded-md text-ink-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent";

  /* ---------------------------------------------------------------- outline */
  const outline = (
    <div className="rounded-xl border border-line bg-surface lg:sticky lg:top-4 lg:self-start">
      <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2.5">
        <div>
          <h3 className="text-[13px] font-semibold">Course outline</h3>
          <p className="text-[11px] text-ink-muted">{lessonCount} lesson{lessonCount === 1 ? "" : "s"} + quiz</p>
        </div>
        <button type="button" className="btn-ghost !h-7 !px-2 !text-[12px]" onClick={addLesson} disabled={lessonCount >= lessonsNode.max}>
          <Plus aria-hidden /> Lesson
        </button>
      </div>

      <ul className="max-h-[70vh] overflow-y-auto p-1.5">
        {keys.map((key, i) => {
          if (key === "quiz") {
            const on = sel.kind === "quiz";
            return (
              <li key="quiz" className="mt-1">
                <button type="button" onClick={() => setSel({ kind: "quiz" })} className={`flex w-full items-center gap-2 rounded-lg border border-dashed px-2 py-2 text-left ${on ? "border-brand/50 bg-brand-soft/50" : "border-brand/30 hover:bg-brand-soft/20"}`}>
                  <ClipboardCheck size={15} className="shrink-0 text-brand" aria-hidden />
                  <span className="truncate text-[13px] font-medium">Quiz</span>
                </button>
              </li>
            );
          }
          const lesson = bySlug.get(key) as any; if (!lesson) return null;
          const activeLesson = activeSlug === key;
          return (
            <li key={key} className="mt-0.5">
              <div className={`flex items-center gap-1 rounded-lg ${activeLesson ? "bg-canvas ring-1 ring-line" : "hover:bg-canvas/60"} ${lesson.hidden ? "opacity-70" : ""}`}>
                <button type="button" onClick={() => setSel({ kind: "lesson", slug: key })} className="flex min-w-0 flex-1 items-center gap-2 py-1.5 pl-2 text-left" aria-current={sel.kind === "lesson" && activeLesson ? "true" : undefined}>
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-ink/5 text-[11px] font-semibold tabular-nums text-ink-muted">{i + 1}</span>
                  <span className="truncate text-[13px] font-medium">{lesson.title || "Untitled lesson"}</span>
                  {lesson.hidden && <EyeOff size={12} className="shrink-0 text-ink-muted" aria-label="Hidden" />}
                </button>
                <button type="button" className={iconBtn} disabled={i === 0} onClick={() => reorder(i, i - 1)} aria-label="Move lesson up"><ArrowUp size={13} /></button>
                <button type="button" className={`${iconBtn} mr-0.5`} disabled={i >= keys.length - 1} onClick={() => reorder(i, i + 1)} aria-label="Move lesson down"><ArrowDown size={13} /></button>
              </div>

              {activeLesson && (
                <ul className="mb-1.5 ml-3.5 mt-0.5 space-y-0.5 border-l border-line pl-2">
                  {(lesson.blocks as any[]).map((b, bi) => {
                    const on = sel.kind === "screen" && sel.i === bi;
                    return (
                      <li key={bi} className={`group flex items-center gap-1 rounded-md px-1 py-0.5 ${on ? "bg-brand-soft/60 ring-1 ring-brand/20" : "hover:bg-canvas/70"} ${b.hidden ? "opacity-70" : ""}`}>
                        <button type="button" onClick={() => setSel({ kind: "screen", slug: key, i: bi })} className="flex min-w-0 flex-1 items-center gap-1.5 py-0.5 text-left" aria-current={on ? "true" : undefined}>
                          <FileText size={12} className="shrink-0 text-ink-muted" aria-hidden />
                          <span className="truncate text-[12px]">{screenName(b)}</span>
                          {b.hidden && <EyeOff size={11} className="shrink-0 text-ink-muted" aria-label="Hidden" />}
                        </button>
                        <button type="button" className={`${iconBtn} !h-6 !w-6`} disabled={bi === 0} onClick={() => moveScreen(key, bi, bi - 1)} aria-label="Move screen up"><ArrowUp size={12} /></button>
                        <button type="button" className={`${iconBtn} !h-6 !w-6`} disabled={bi === lesson.blocks.length - 1} onClick={() => moveScreen(key, bi, bi + 1)} aria-label="Move screen down"><ArrowDown size={12} /></button>
                      </li>
                    );
                  })}
                  <li className="relative">
                    <button type="button" aria-haspopup="menu" aria-expanded={picking} className="mt-0.5 flex items-center gap-1 px-1 py-1 text-[12px] font-medium text-brand-dark hover:underline disabled:opacity-40" onClick={() => setPicking((p) => !p)} disabled={lesson.blocks.length >= blocksNode.max}>
                      <Plus size={12} aria-hidden /> Add screen
                    </button>
                    {picking && (
                      <>
                        <div className="fixed inset-0 z-20" aria-hidden onClick={() => setPicking(false)} />
                        <div role="menu" className="absolute left-0 z-30 mt-1 w-64 overflow-hidden rounded-xl border border-line bg-surface p-1 shadow-lg">
                          <p className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Choose a screen type</p>
                          {Object.entries(blockUnion.variants).map(([vk, v]: [string, any]) => (
                            <button key={vk} type="button" role="menuitem" className="block w-full rounded-lg px-2.5 py-1.5 text-left text-[12.5px] font-medium hover:bg-canvas" onClick={() => addScreen(key, vk)}>
                              {v.label}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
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
  let page: React.ReactNode;
  if (sel.kind === "quiz") {
    page = (
      <div className="rounded-xl border border-line bg-surface p-5 text-[13px]">
        <h3 className="text-[16px] font-semibold">Quiz</h3>
        <p className="mt-2 text-ink-muted">The quiz questions live in their own section — edit them in the <Link href={quizHref} className="font-medium text-brand-dark hover:underline">Quiz</Link> section. Use the arrows in the outline to choose where the quiz sits in the order.</p>
      </div>
    );
  } else {
    const lesson = bySlug.get(sel.slug) as any;
    const lessonIndex = lessons.findIndex((l) => l.slug === sel.slug);
    if (!lesson) {
      page = <div className="rounded-xl border border-line bg-surface p-5 text-[13px] text-ink-muted">Pick a lesson or screen on the left.</div>;
    } else if (sel.kind === "screen") {
      const i = sel.i;
      const block = lesson.blocks[i];
      page = block ? (
        <div className="rounded-xl border border-line bg-surface p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">{lesson.title || "Lesson"} · Screen {i + 1}</p>
              <h3 className="mt-0.5 text-[16px] font-semibold">{screenName(block)}</h3>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="inline-flex rounded-md border border-line bg-canvas p-0.5" role="radiogroup" aria-label="Edit or preview">
                <button type="button" role="radio" aria-checked={mode === "edit"} onClick={() => setMode("edit")} className={`flex h-6 items-center gap-1 rounded-[5px] px-2 text-[12px] font-medium transition-colors ${mode === "edit" ? "bg-surface text-ink shadow-sm ring-1 ring-line" : "text-ink-muted hover:text-ink"}`}><Pencil size={12} aria-hidden /> Edit</button>
                <button type="button" role="radio" aria-checked={mode === "preview"} onClick={() => setMode("preview")} className={`flex h-6 items-center gap-1 rounded-[5px] px-2 text-[12px] font-medium transition-colors ${mode === "preview" ? "bg-surface text-ink shadow-sm ring-1 ring-line" : "text-ink-muted hover:text-ink"}`}><EyeIcon size={12} aria-hidden /> Preview</button>
              </div>
              <button type="button" className="btn-ghost !h-7 !px-2 !text-[12px]" onClick={() => toggleScreenHidden(lesson.slug, i)}>{block.hidden ? <><Eye aria-hidden /> Show</> : <><EyeOff aria-hidden /> Hide</>}</button>
              <button type="button" className="btn-ghost !h-7 !px-2 !text-[12px] !text-wrong" onClick={() => delScreen(lesson.slug, i)} disabled={lesson.blocks.length <= (blocksNode.min ?? 1)}><Trash2 aria-hidden /> Delete</button>
            </div>
          </div>
          {mode === "preview" ? (
            <div>
              <p className="mb-2 text-[11.5px] text-ink-muted">This is how the screen looks to a trainee.</p>
              <ScreenPreview block={block} />
            </div>
          ) : (
            <FieldEditor node={blockUnion} value={block} onChange={(v) => updateScreen(lesson.slug, i, v)} />
          )}
        </div>
      ) : null;
    } else {
      page = (
        <div className="rounded-xl border border-line bg-surface p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Lesson {lessonIndex + 1}</p>
              <h3 className="mt-0.5 text-[16px] font-semibold">{lesson.title || "Untitled lesson"}</h3>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" className="btn-ghost !h-7 !px-2 !text-[12px]" onClick={() => toggleHidden(lesson.slug)}>{lesson.hidden ? <><Eye aria-hidden /> Show</> : <><EyeOff aria-hidden /> Hide</>}</button>
              <button type="button" className="btn-ghost !h-7 !px-2 !text-[12px]" onClick={() => duplicate(lesson.slug)}><Copy aria-hidden /> Duplicate</button>
              <button type="button" className="btn-ghost !h-7 !px-2 !text-[12px] !text-wrong" onClick={() => remove(lesson.slug)} disabled={lessonCount <= 1}><Trash2 aria-hidden /> Delete</button>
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
              <p className="mt-0.5 text-[11.5px] text-ink-muted">This lesson has {lesson.blocks.length} screen{lesson.blocks.length === 1 ? "" : "s"}. Pick one in the outline to edit it, or add a new one there.</p>
            </div>
          </div>
        </div>
      );
    }
  }

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[14px] font-semibold">Course flow</h2>
        <span className="text-[11px] text-ink-muted">Pick a lesson or screen on the left, edit it on the right</span>
      </div>

      <div ref={rowRef} className="mt-3 flex flex-col gap-4 lg:flex-row lg:gap-0">
        <div style={wide ? { width: leftW } : undefined} className="lg:shrink-0">{outline}</div>
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize panels"
          onPointerDown={startDrag}
          className="group hidden shrink-0 cursor-col-resize items-stretch justify-center px-1.5 lg:flex"
          title="Drag to resize"
        >
          <span className="w-px bg-line transition-colors group-hover:w-0.5 group-hover:bg-brand/50" />
        </div>
        <div className="min-w-0 flex-1">{page}</div>
      </div>

      {pending && <UndoToast message={`Deleted “${String(pending.title).slice(0, 40)}”.`} onUndo={undo} onDismiss={() => setPending(null)} />}
    </div>
  );
}
