"use client";
/** Overview | Notes | Transcript tabs under the lesson content. */
import { useEffect, useRef, useState } from "react";
import { Lightbulb } from "lucide-react";
import type { Block, Lesson } from "@/lib/content";

type Tab = "overview" | "notes" | "transcript";

export function LessonTabs({ token, lesson, currentBlock, welcome }: {
  token: string;
  lesson: Lesson;
  currentBlock: Extract<Block, { type: "video" }> | null;
  welcome: { title: string; intro: string } | null;
}) {
  const [tab, setTab] = useState<Tab>("overview");

  // The "Save a note" shortcut links to #lesson-notes → open the Notes tab.
  useEffect(() => {
    const toNotes = () => { if (location.hash === "#lesson-notes") setTab("notes"); };
    toNotes();
    window.addEventListener("hashchange", toNotes);
    return () => window.removeEventListener("hashchange", toNotes);
  }, []);

  const tabs: { key: Tab; label: string; show: boolean }[] = [
    { key: "overview", label: "Overview", show: true },
    { key: "notes", label: "Notes", show: true },
    { key: "transcript", label: "Transcript", show: Boolean(currentBlock && currentBlock.transcript.length) },
  ];

  return (
    <section id="lesson-notes" className="mt-10 scroll-mt-6">
      <div role="tablist" aria-label="Lesson details" className="flex items-center gap-1 border-b border-line">
        {tabs.filter((t) => t.show).map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`-mb-px border-b-2 px-3 py-2 text-[13.5px] font-medium transition-colors ${tab === t.key ? "border-brand text-ink" : "border-transparent text-ink-muted hover:text-ink"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="py-5 text-[14.5px] leading-relaxed">
        {tab === "overview" && (
          <div className="space-y-4">
            {welcome && (
              <div className="rounded-xl border border-brand/20 bg-brand-soft/50 p-4">
                <p className="font-semibold text-ink">{welcome.title}</p>
                <p className="mt-1 text-ink-muted">{welcome.intro}</p>
              </div>
            )}
            {lesson.summary && <p className="text-ink">{lesson.summary}</p>}
            <div className="flex gap-2.5 rounded-xl border border-line bg-canvas/60 p-4">
              <Lightbulb size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden />
              <p><span className="font-medium">Key takeaway. </span>{lesson.takeaway}</p>
            </div>
          </div>
        )}
        {tab === "notes" && <Notes token={token} slug={lesson.slug} />}
        {tab === "transcript" && currentBlock && (
          <ol className="space-y-2">
            {currentBlock.transcript.map((line, i) => (
              <li key={i} className="flex gap-3">
                <span className="w-6 shrink-0 text-right text-[12px] tabular-nums text-ink-muted">{i + 1}</span>
                <span>{line}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

function Notes({ token, slug }: { token: string; slug: string }) {
  const key = `pa-notes:${token}:${slug}`;
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(true);
  const first = useRef(true);

  // Seed from the local copy immediately, then let the server copy (which
  // follows the learner across devices) win if it has one.
  useEffect(() => {
    first.current = true;
    try { setText(localStorage.getItem(key) || ""); } catch {}
    let live = true;
    fetch(`/api/notes?token=${encodeURIComponent(token)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const serverBody = d?.notes?.[slug];
        if (live && typeof serverBody === "string" && serverBody) {
          first.current = true; // don't treat the server seed as an edit
          setText(serverBody);
          try { localStorage.setItem(key, serverBody); } catch {}
        }
      })
      .catch(() => undefined);
    return () => { live = false; };
  }, [key, token, slug]);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setSaved(false);
    const t = setTimeout(() => {
      try { localStorage.setItem(key, text); } catch {}
      void fetch("/api/notes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, lessonSlug: slug, body: text }),
        keepalive: true,
      }).catch(() => undefined);
      setSaved(true);
    }, 600);
    return () => clearTimeout(t);
  }, [text, key, token, slug]);

  return (
    <div>
      <label htmlFor="notes-area" className="sr-only">Your notes for this lesson</label>
      <textarea
        id="notes-area"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Write anything you want to remember from this lesson…"
        className="field min-h-[140px] resize-y"
      />
      <p className="mt-1.5 text-[12px] text-ink-muted">{saved ? "Saved — synced to your account." : "Saving…"}</p>
    </div>
  );
}
