"use client";
/**
 * Admin content editor. Holds the whole course content in state; the left
 * sidebar picks the section (?section=…), edits stay in memory across
 * sections until you press Save, which validates and stores them in the DB.
 * Employees see the change on their next page load.
 */
import { useEffect, useState, useTransition } from "react";
import { CheckCircle2, RotateCcw, Save, TriangleAlert, Undo2 } from "lucide-react";
import type { CourseContent } from "@/lib/content";
import { contentSchema, SECTIONS, type SectionKey } from "@/lib/content-schema";
import { resetContentAction, saveContentAction } from "@/app/admin/content-actions";
import { PageHeader } from "../shell/PageHeader";
import { Slide } from "../shell/Slide";
import { FieldEditor } from "./FieldEditor";

export function ContentEditor({ initial, defaults, updatedAt, section }: {
  initial: CourseContent;
  defaults: CourseContent;
  updatedAt: string | null;
  section: SectionKey;
}) {
  const [content, setContent] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [savedAt, setSavedAt] = useState(updatedAt);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const dirty = JSON.stringify(content) !== JSON.stringify(saved);
  const meta = SECTIONS.find((s) => s.key === section)!;
  const index = SECTIONS.findIndex((s) => s.key === section);

  // Warn before closing the tab with unsaved edits
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    if (!message?.ok) return;
    const t = setTimeout(() => setMessage(null), 3500);
    return () => clearTimeout(t);
  }, [message]);

  const save = () =>
    startTransition(async () => {
      const res = await saveContentAction(content);
      if (!res.ok) return setMessage({ ok: false, text: res.error });
      setContent(res.content);
      setSaved(res.content);
      setSavedAt(res.updatedAt);
      setMessage({ ok: true, text: "Saved — employees will see the changes on their next page load." });
    });

  const resetSection = () => {
    if (!confirm(`Restore the original "${meta.label}" content? You can still discard this before saving.`)) return;
    const next = { ...content };
    for (const k of meta.keys) (next as Record<string, unknown>)[k] = structuredClone(defaults[k]);
    setContent(next);
  };

  const resetAll = () => {
    if (!confirm("Restore ALL course content to the original defaults? This is saved immediately.")) return;
    startTransition(async () => {
      const res = await resetContentAction();
      if (!res.ok) return setMessage({ ok: false, text: res.error });
      setContent(res.content);
      setSaved(res.content);
      setSavedAt(null);
      setMessage({ ok: true, text: "All content restored to the defaults." });
    });
  };

  const status = dirty ? (
    <span className="inline-flex h-7 items-center gap-1.5 rounded-md border border-wrong/25 bg-wrong-soft px-2.5 text-[12px] font-medium text-wrong">
      <span className="h-1.5 w-1.5 rounded-full bg-wrong" aria-hidden /> Unsaved changes
    </span>
  ) : (
    <span className="inline-flex h-7 items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 text-[12px] font-medium text-ink-muted">
      <CheckCircle2 size={13} className="text-correct" aria-hidden />
      {savedAt ? `Saved ${new Date(savedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}` : "Using default content"}
    </span>
  );

  return (
    <div className="pb-28">
      <PageHeader eyebrow="Content editor" title={meta.label} intro={meta.blurb} aside={status} />

      <Slide index={index} id={section} className="mt-4 space-y-3">
        {meta.keys.map((k) => {
          const node = contentSchema.fields[k];
          // Groups get a card heading; lists and single fields show their own label
          const title = node.t === "object" && node.label ? node.label : null;
          return (
            <section key={k} className="card p-4">
              {title && <h2 className="mb-3 border-b border-line pb-2 text-[14px] font-semibold">{title}</h2>}
              <FieldEditor
                node={node}
                value={content[k]}
                label=""
                onChange={(v) => setContent((c) => ({ ...c, [k]: v }))}
              />
            </section>
          );
        })}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button type="button" className="btn-ghost" onClick={resetSection}>
            <RotateCcw aria-hidden /> Restore this section&apos;s defaults
          </button>
          {section === "general" && (
            <button type="button" className="btn-ghost text-wrong" onClick={resetAll} disabled={pending}>
              <TriangleAlert aria-hidden /> Reset all content
            </button>
          )}
        </div>
      </Slide>

      {/* Sticky save bar */}
      <div className="no-print fixed inset-x-0 bottom-0 z-20 lg:left-60">
        <div className="mx-auto max-w-[1280px] px-4 pb-3 sm:px-6">
          <div
            className={`flex flex-wrap items-center gap-2 rounded-lg border bg-surface px-3 py-2 shadow-lg transition-all duration-300 ${
              dirty || message ? "translate-y-0 border-line opacity-100" : "pointer-events-none translate-y-6 border-transparent opacity-0"
            }`}
          >
            <p role="status" className={`flex-1 text-[12.5px] font-medium ${message ? (message.ok ? "text-correct" : "text-wrong") : "text-ink-muted"}`}>
              {message?.text ?? "You have unsaved changes."}
            </p>
            {dirty && (
              <>
                <button type="button" className="btn-ghost" onClick={() => setContent(saved)} disabled={pending}>
                  <Undo2 aria-hidden /> Discard
                </button>
                <button type="button" className="btn-primary" onClick={save} disabled={pending}>
                  <Save aria-hidden /> {pending ? "Saving…" : "Save changes"}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
