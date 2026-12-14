"use client";
/**
 * Admin content editor (Google-Forms style).
 *
 * Holds the whole course content in state and AUTOSAVES it as a draft as you
 * type. Trainees keep seeing the last PUBLISHED version until you press
 * Publish, which validates first. Preview opens the course as a trainee sees
 * it, showing your unpublished draft.
 */
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, CloudOff, Eye, Loader2, RotateCcw, Send, TriangleAlert } from "lucide-react";
import type { CourseContent } from "@/lib/content";
import { contentSchema, sanitizeContent, SECTIONS, CONTENT_VERSION, type ContentProblem, type SectionKey } from "@/lib/content-schema";
import { discardDraftAction, publishAction, resetContentAction, saveDraftAction } from "@/app/admin/content-actions";
import { PageHeader } from "../shell/PageHeader";
import { Slide } from "../shell/Slide";
import { FieldEditor } from "./FieldEditor";
import { CourseFlowEditor } from "./CourseFlowEditor";
import { CoursePreviewCard } from "./CoursePreviewCard";

const PREVIEW_COOKIE = "pa_preview";
type SaveState = "saved" | "saving" | "unsaved" | "error";
const canon = (c: CourseContent) => JSON.stringify(sanitizeContent({ ...c, version: CONTENT_VERSION }));

export function ContentEditor({
  initial,
  defaults,
  draftUpdatedAt,
  publishedUpdatedAt,
  section,
  previewToken,
}: {
  initial: CourseContent;
  defaults: CourseContent;
  draftUpdatedAt: string | null;
  publishedUpdatedAt: string | null;
  hasDraft: boolean;
  section: SectionKey;
  previewToken: string | null;
}) {
  const router = useRouter();
  const [content, setContent] = useState(initial);
  const [savedCanon, setSavedCanon] = useState(() => canon(initial));
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [publishedAt, setPublishedAt] = useState(publishedUpdatedAt);
  const [problems, setProblems] = useState<ContentProblem[] | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const meta = SECTIONS.find((s) => s.key === section)!;
  const index = SECTIONS.findIndex((s) => s.key === section);
  const label = content.sectionLabels?.[section]?.trim() || meta.label;
  const currentCanon = useMemo(() => canon(content), [content]);
  const dirty = currentCanon !== savedCanon;

  // Debounced autosave of the draft
  useEffect(() => {
    if (!dirty) return;
    setSaveState("unsaved");
    const t = setTimeout(async () => {
      setSaveState("saving");
      const res = await saveDraftAction(content);
      if (res.ok) {
        setSavedCanon(canon(res.content));
        setSaveState("saved");
      } else {
        setSaveState("error");
        setMessage({ ok: false, text: res.error });
      }
    }, 900);
    return () => clearTimeout(t);
  }, [content, dirty]);

  // Warn before leaving with an unsaved draft in flight
  useEffect(() => {
    if (saveState === "saved") return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [saveState]);

  useEffect(() => {
    if (!message?.ok) return;
    const t = setTimeout(() => setMessage(null), 3500);
    return () => clearTimeout(t);
  }, [message]);

  const publish = () =>
    startTransition(async () => {
      setProblems(null);
      const res = await publishAction(content);
      if (res.ok) {
        setSavedCanon(canon(res.content));
        setSaveState("saved");
        setPublishedAt(res.publishedUpdatedAt);
        setMessage({ ok: true, text: "Published — trainees will see the changes on their next page load." });
      } else if (res.problems) {
        setProblems(res.problems);
      } else {
        setMessage({ ok: false, text: res.error ?? "Couldn't publish." });
      }
    });

  const preview = () => {
    if (!previewToken) return;
    document.cookie = `${PREVIEW_COOKIE}=draft;path=/;max-age=600;samesite=lax`;
    const open = () => window.open(`/t/${previewToken}?preview=${Date.now()}`, "_blank", "noopener");
    if (dirty) saveDraftAction(content).then(open);
    else open();
  };

  const discard = () => {
    if (!confirm("Discard your unpublished draft? The editor reverts to the published course.")) return;
    startTransition(async () => {
      await discardDraftAction();
      router.refresh();
    });
  };

  const resetSection = () => {
    if (!confirm(`Restore the original “${label}” content? You can still discard this before publishing.`)) return;
    setContent((c) => {
      const next = { ...c };
      for (const k of meta.keys) (next as Record<string, unknown>)[k] = structuredClone(defaults[k]);
      return next;
    });
  };

  const resetAll = () => {
    if (!confirm("Restore ALL course content to the original defaults and publish it immediately?")) return;
    startTransition(async () => {
      const res = await resetContentAction();
      if (!res.ok) return setMessage({ ok: false, text: res.error });
      setContent(res.content);
      setSavedCanon(canon(res.content));
      setSaveState("saved");
      setPublishedAt(res.publishedUpdatedAt);
      setMessage({ ok: true, text: "All content restored to the defaults and published." });
    });
  };

  const status = (() => {
    const base = "inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[12px] font-medium";
    if (saveState === "saving") return <span className={`${base} border-line bg-surface text-ink-muted`}><Loader2 size={13} className="animate-spin" aria-hidden /> Saving…</span>;
    if (saveState === "error") return <span className={`${base} border-wrong/25 bg-wrong-soft text-wrong`}><CloudOff size={13} aria-hidden /> Couldn’t save</span>;
    if (saveState === "unsaved") return <span className={`${base} border-line bg-surface text-ink-muted`}><span className="h-1.5 w-1.5 rounded-full bg-ink-muted" aria-hidden /> Unsaved…</span>;
    return <span className={`${base} border-line bg-surface text-ink-muted`}><CheckCircle2 size={13} className="text-correct" aria-hidden /> All changes saved</span>;
  })();

  const actions = (
    <div className="flex flex-wrap items-center gap-2">
      {status}
      <button type="button" className="btn-ghost" onClick={preview} disabled={!previewToken} title={previewToken ? "Open the course as a trainee sees it (your draft)" : "Add an employee first to preview"}>
        <Eye aria-hidden /> Preview
      </button>
      <button type="button" className="btn-primary" onClick={publish} disabled={pending}>
        <Send aria-hidden /> {pending ? "Publishing…" : "Publish"}
      </button>
    </div>
  );

  return (
    <div className="pb-16">
      <PageHeader eyebrow="Content editor" title={label} intro={meta.blurb} aside={actions} />

      {publishedAt ? (
        <p className="mt-1 text-[11.5px] text-ink-muted">
          Last published {new Date(publishedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}.
          {dirty || draftUpdatedAt ? " You have unpublished edits." : ""}
        </p>
      ) : (
        <p className="mt-1 text-[11.5px] text-ink-muted">Not published yet — trainees see the built-in default course until you Publish.</p>
      )}

      {problems && (
        <div role="alert" className="mt-3 rounded-lg border border-wrong/30 bg-wrong-soft p-3">
          <p className="flex items-center gap-1.5 text-[13px] font-semibold text-wrong"><TriangleAlert size={15} aria-hidden /> Fix these before publishing</p>
          <ul className="mt-2 space-y-1 text-[12.5px] text-wrong">
            {problems.map((pr, i) => (
              <li key={i}><span className="font-medium">{pr.where}:</span> {pr.message}</li>
            ))}
          </ul>
        </div>
      )}

      {message && (
        <p role="status" className={`mt-3 text-[12.5px] font-medium ${message.ok ? "text-correct" : "text-wrong"}`}>{message.text}</p>
      )}

      <Slide index={index} id={section} className="mt-4">
        {(() => {
          const sectionCards = meta.keys.map((k) => {
            // The Lessons section is the Course-flow editor (lessons + quiz, reorderable together)
            if (k === "lessons") {
              return (
                <section key={k} className="card p-4">
                  <CourseFlowEditor content={content} onChange={setContent} quizHref="/admin/content?section=quiz" />
                </section>
              );
            }
            const node = contentSchema.fields[k];
            const title = node.t === "object" && node.label ? node.label : null;
            return (
              <section key={k} className="card p-4">
                {title && <h2 className="mb-3 border-b border-line pb-2 text-[14px] font-semibold">{title}</h2>}
                <FieldEditor node={node} value={content[k]} label="" onChange={(v) => setContent((c) => ({ ...c, [k]: v }))} />
              </section>
            );
          });
          const form = <div className="editor-form space-y-5">{sectionCards}</div>;
          // General section → two-pane: live course-card preview beside the fields (image-2 layout)
          return section === "general" ? (
            <div className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
              <div className="lg:sticky lg:top-4 self-start">
                <CoursePreviewCard content={content} />
              </div>
              {form}
            </div>
          ) : (
            form
          );
        })()}

        <div className="flex flex-wrap items-center gap-2 pt-4">
          <button type="button" className="btn-ghost" onClick={resetSection}>
            <RotateCcw aria-hidden /> Restore this section&apos;s defaults
          </button>
          {dirty || draftUpdatedAt ? (
            <button type="button" className="btn-ghost" onClick={discard} disabled={pending}>
              Discard draft
            </button>
          ) : null}
          {section === "general" && (
            <button type="button" className="btn-ghost text-wrong" onClick={resetAll} disabled={pending}>
              <TriangleAlert aria-hidden /> Reset all content
            </button>
          )}
        </div>
      </Slide>
    </div>
  );
}
