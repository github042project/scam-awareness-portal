"use client";
/**
 * Course-flow editor (the Lessons section).
 *
 * One draggable list of every lesson plus a single Quiz card, so the quiz can
 * sit anywhere in the sequence. Reordering writes BOTH the lesson order and the
 * `flow` (the step order trainees follow). Lessons keep inline rename, expand
 * to edit, duplicate, hide and delete-with-undo; the quiz can only be moved.
 */
import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ChevronDown, ClipboardCheck, EyeOff, Plus } from "lucide-react";
import type { CourseContent, Lesson } from "@/lib/content";
import { contentSchema } from "@/lib/content-schema";
import { FieldEditor } from "./FieldEditor";
import { SortableItem, SortableList } from "./SortableList";
import { CardMenu } from "./CardMenu";
import { UndoToast } from "./UndoToast";

const lessonsNode = contentSchema.fields.lessons as Extract<typeof contentSchema.fields.lessons, { t: "list" }>;
const lessonNode = lessonsNode.of;
const uid = () => `lesson-${Math.random().toString(36).slice(2, 8)}`;
const moveArr = <T,>(a: T[], from: number, to: number) => {
  const c = [...a];
  const [x] = c.splice(from, 1);
  c.splice(to, 0, x);
  return c;
};

export function CourseFlowEditor({ content, onChange, quizHref }: { content: CourseContent; onChange: (c: CourseContent) => void; quizHref: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const [pending, setPending] = useState<{ lesson: Lesson; lessonIndex: number; flowIndex: number; title: string } | null>(null);

  const lessons = content.lessons;
  const bySlug = new Map(lessons.map((l) => [l.slug, l] as const));

  // Editor flow keys: every lesson (hidden included) + the quiz, in flow order
  const slugs = lessons.map((l) => l.slug);
  const allowed = new Set<string>([...slugs, "quiz"]);
  const keys: string[] = [];
  for (const k of content.flow ?? []) if (allowed.has(k) && !keys.includes(k)) keys.push(k);
  for (const s of slugs) if (!keys.includes(s)) keys.push(s);
  if (!keys.includes("quiz")) keys.push("quiz");

  const commit = (nextKeys: string[], nextLessons?: Lesson[]) => {
    const lessonsOut = nextLessons ?? (nextKeys.filter((k) => k !== "quiz").map((s) => bySlug.get(s)!).filter(Boolean) as Lesson[]);
    onChange({ ...content, flow: nextKeys, lessons: lessonsOut });
  };

  const reorder = (from: number, to: number) => {
    const nextKeys = moveArr(keys, from, to);
    commit(nextKeys);
  };
  const moveQuiz = (dir: -1 | 1) => {
    const i = keys.indexOf("quiz");
    const to = i + dir;
    if (to < 0 || to >= keys.length) return;
    commit(moveArr(keys, i, to));
  };
  const updateLesson = (slug: string, v: Lesson) => onChange({ ...content, lessons: lessons.map((l) => (l.slug === slug ? v : l)) });
  const toggleHidden = (slug: string) => onChange({ ...content, lessons: lessons.map((l) => (l.slug === slug ? { ...l, hidden: !l.hidden } : l)) });
  const duplicate = (slug: string) => {
    const orig = bySlug.get(slug)!;
    const copy: Lesson = { ...structuredClone(orig), slug: uid() };
    const li = lessons.findIndex((l) => l.slug === slug);
    const nextLessons = [...lessons];
    nextLessons.splice(li + 1, 0, copy);
    const ki = keys.indexOf(slug);
    const nextKeys = [...keys];
    nextKeys.splice(ki + 1, 0, copy.slug);
    onChange({ ...content, lessons: nextLessons, flow: nextKeys });
    setOpen(copy.slug);
  };
  const remove = (slug: string) => {
    const li = lessons.findIndex((l) => l.slug === slug);
    const ki = keys.indexOf(slug);
    setPending({ lesson: lessons[li], lessonIndex: li, flowIndex: ki, title: lessons[li].title || "this lesson" });
    onChange({ ...content, lessons: lessons.filter((l) => l.slug !== slug), flow: keys.filter((k) => k !== slug) });
    setOpen(null);
  };
  const undo = () => {
    if (!pending) return;
    const nextLessons = [...lessons];
    nextLessons.splice(Math.min(pending.lessonIndex, lessons.length), 0, pending.lesson);
    const nextKeys = [...keys];
    nextKeys.splice(Math.min(pending.flowIndex, keys.length), 0, pending.lesson.slug);
    onChange({ ...content, lessons: nextLessons, flow: nextKeys });
    setPending(null);
  };
  const addLesson = () => {
    const lesson = lessonsNode.make() as Lesson;
    const nextLessons = [...lessons, lesson];
    const qi = keys.indexOf("quiz");
    const nextKeys = [...keys];
    nextKeys.splice(qi < 0 ? nextKeys.length : qi, 0, lesson.slug); // new lesson just before the quiz
    onChange({ ...content, lessons: nextLessons, flow: nextKeys });
    setOpen(lesson.slug);
  };

  const ids = keys.map((_, i) => String(i));
  const lessonCount = lessons.length;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[14px] font-semibold">Course flow</h2>
        <span className="text-[11px] text-ink-muted">{lessonCount} lesson{lessonCount === 1 ? "" : "s"} + quiz</span>
      </div>
      <p className="mt-0.5 text-[11.5px] text-ink-muted">Drag to set the order trainees follow. The quiz can sit anywhere.</p>

      <SortableList ids={ids} onReorder={reorder}>
        <ul className="mt-2 space-y-2">
          {keys.map((key, i) => {
            if (key === "quiz") {
              return (
                <SortableItem key="quiz" id={String(i)}>
                  {({ handle }) => (
                    <li className="flex items-center gap-1 rounded-xl border border-dashed border-brand/40 bg-brand-soft/40 py-1.5 pl-1 pr-1.5">
                      {handle}
                      <span className="grid h-7 w-6 shrink-0 place-items-center text-brand"><ClipboardCheck size={15} aria-hidden /></span>
                      <span className="w-5 shrink-0 text-right text-[11px] font-medium tabular-nums text-ink-muted">{i + 1}</span>
                      <div className="min-w-0 flex-1 px-1.5 py-1">
                        <p className="text-[13px] font-medium">Quiz</p>
                        <p className="text-[11.5px] text-ink-muted">
                          Edit the questions in the <Link href={quizHref} className="font-medium text-brand-dark hover:underline">Quiz</Link> section.
                        </p>
                      </div>
                      <span className="flex shrink-0 items-center">
                        <button type="button" className="grid h-7 w-7 place-items-center rounded-md text-ink-muted hover:bg-canvas hover:text-ink disabled:opacity-30" disabled={i === 0} onClick={() => moveQuiz(-1)} aria-label="Move quiz up"><ArrowUp size={14} /></button>
                        <button type="button" className="grid h-7 w-7 place-items-center rounded-md text-ink-muted hover:bg-canvas hover:text-ink disabled:opacity-30" disabled={i === keys.length - 1} onClick={() => moveQuiz(1)} aria-label="Move quiz down"><ArrowDown size={14} /></button>
                      </span>
                    </li>
                  )}
                </SortableItem>
              );
            }
            const lesson = bySlug.get(key);
            if (!lesson) return null;
            const expanded = open === key;
            const hidden = Boolean(lesson.hidden);
            return (
              <SortableItem key={key} id={String(i)}>
                {({ handle }) => (
                  <li className={`overflow-hidden rounded-xl border bg-surface transition-shadow ${expanded ? "border-l-4 border-l-brand border-y-line border-r-line shadow-sm" : "border-line"} ${hidden ? "opacity-70" : ""}`}>
                    <div className="flex items-center gap-1 py-1 pl-1 pr-1.5">
                      {handle}
                      <button type="button" onClick={() => setOpen(expanded ? null : key)} aria-expanded={expanded} aria-label={expanded ? "Collapse" : "Expand"} className="grid h-7 w-6 shrink-0 place-items-center text-ink-muted">
                        <ChevronDown size={14} className={`transition-transform duration-300 ${expanded ? "rotate-180" : ""}`} aria-hidden />
                      </button>
                      <span className="w-5 shrink-0 text-right text-[11px] font-medium tabular-nums text-ink-muted">{i + 1}</span>
                      <input
                        value={lesson.title}
                        placeholder="Untitled lesson"
                        aria-label="Lesson title"
                        onChange={(e) => updateLesson(key, { ...lesson, title: e.target.value })}
                        onKeyDown={(e) => { if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur(); }}
                        className="min-w-0 flex-1 rounded bg-transparent px-1.5 py-1 text-[13px] font-medium outline-none focus:bg-canvas"
                      />
                      {hidden && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-canvas px-2 py-0.5 text-[10.5px] font-medium text-ink-muted" title="Hidden from trainees">
                          <EyeOff size={11} aria-hidden /> Hidden
                        </span>
                      )}
                      <CardMenu
                        canUp={i > 0}
                        canDown={i < keys.length - 1}
                        hidden={hidden}
                        canDelete={lessonCount > 1}
                        onUp={() => reorder(i, i - 1)}
                        onDown={() => reorder(i, i + 1)}
                        onDuplicate={() => duplicate(key)}
                        onToggleHidden={() => toggleHidden(key)}
                        onDelete={() => remove(key)}
                      />
                    </div>
                    <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                      <div className="overflow-hidden">
                        {expanded && (
                          <div className="border-t border-line bg-canvas/40 p-3">
                            <FieldEditor node={lessonNode} value={lesson} onChange={(v) => updateLesson(key, v)} />
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                )}
              </SortableItem>
            );
          })}
        </ul>
      </SortableList>

      {lessonCount < lessonsNode.max && (
        <button type="button" className="mt-2 flex items-center gap-1 text-[12px] font-medium text-brand-dark hover:underline" onClick={addLesson}>
          <Plus size={13} aria-hidden /> Add lesson
        </button>
      )}

      {pending && <UndoToast message={`Deleted “${String(pending.title).slice(0, 40)}”.`} onUndo={undo} onDismiss={() => setPending(null)} />}
    </div>
  );
}
