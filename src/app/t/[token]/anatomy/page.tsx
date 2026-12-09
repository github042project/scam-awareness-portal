"use client";
/** Step 2 — the simulated email, with interactive red-flag hotspots. */
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, MailSearch } from "lucide-react";
import { useCourse } from "@/lib/progress";
import { useContent } from "@/lib/content-context";
import { PageHeader } from "@/components/shell/PageHeader";
import { Slide } from "@/components/shell/Slide";
import { EmailMock, type SegRenderer } from "@/components/EmailMock";
import { StepNav } from "@/components/CourseShell";
import { Mascot } from "@/components/Mascot";

export default function AnatomyPage() {
  const { progress, update } = useCourse();
  const { anatomyEmail: email, anatomy } = useContent();
  const flagIds = Object.keys(email.flags);
  const [active, setActive] = useState<string>(flagIds[0] ?? "");
  const [seen, setSeen] = useState<Set<string>>(new Set(flagIds.slice(0, 1)));
  const [hoverUrl, setHoverUrl] = useState<string | null>(null);

  const open = (id: string) => {
    setActive(id);
    setSeen((s) => new Set(s).add(id));
  };
  const allSeen = seen.size >= flagIds.length;

  useEffect(() => {
    if (allSeen && !progress.anatomyDone) update({ anatomyDone: true });
  }, [allSeen, progress.anatomyDone, update]);

  // Plain render function (not a component) so re-renders keep keyboard focus
  const hotspot = (id: string, children: React.ReactNode) => {
    const n = flagIds.indexOf(id) + 1;
    const isActive = active === id;
    return (
      <button
        type="button"
        onClick={() => open(id)}
        aria-pressed={isActive}
        aria-label={`Red flag ${n}: ${email.flags[id].title}`}
        className={`relative rounded px-0.5 text-left underline decoration-2 underline-offset-4 transition-colors ${
          isActive ? "bg-brand-soft decoration-brand" : seen.has(id) ? "decoration-brand/50" : "decoration-dashed decoration-brand"
        }`}
      >
        <span
          aria-hidden
          className={`absolute -left-2 -top-3 grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold text-white ${
            isActive ? "bg-brand" : seen.has(id) ? "bg-ink-muted" : "animate-pulse bg-brand"
          }`}
        >
          {n}
        </span>
        {children}
      </button>
    );
  };

  const renderSeg: SegRenderer = (seg) => (seg.flag ? hotspot(seg.flag, seg.text) : seg.text);

  const flag = email.flags[active];
  const idx = flagIds.indexOf(active);
  const found = Math.round((seen.size / Math.max(1, flagIds.length)) * 100);
  return (
    <div>
      <PageHeader
        eyebrow="Step 1 · Email anatomy"
        title={anatomy.title}
        intro={anatomy.intro}
        icon={MailSearch}
        aside={
          <div className="rounded-2xl bg-white/15 px-4 py-3 text-center ring-1 ring-white/25 backdrop-blur">
            <p className="text-2xl font-bold tabular-nums">{seen.size}/{flagIds.length}</p>
            <p className="text-xs">red flags found</p>
          </div>
        }
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="relative">
          <EmailMock
            email={email}
            renderSeg={renderSeg}
            label="Simulated phishing email with red-flag hotspots"
            renderCta={(cta) => {
              const button = (
                <>
                <span
                  onMouseEnter={() => setHoverUrl(cta.realUrl)}
                  onMouseLeave={() => setHoverUrl(null)}
                  onFocus={() => setHoverUrl(cta.realUrl)}
                  onBlur={() => setHoverUrl(null)}
                  className="inline-block rounded-md bg-[#1a73e8] px-5 py-2.5 font-semibold text-white no-underline"
                >
                  {cta.label}
                </span>
                <span className="mt-1 block text-xs text-ink-muted no-underline">Text says: {cta.shownUrl}</span>
                </>
              );
              return cta.flag ? hotspot(cta.flag, button) : button;
            }}
          />
          {/* Fake browser status bar — shows the REAL link destination on hover */}
          <div aria-live="polite" className="pointer-events-none absolute bottom-2 left-2 max-w-[90%]">
            {email.cta && (hoverUrl || active === email.cta.flag) && (
              <span className="rounded bg-ink px-2 py-1 font-mono text-xs text-white shadow">
                ↳ real link: {email.cta.realUrl}
              </span>
            )}
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start" aria-label="Red flag explanation">
          {flag && (
          <Slide index={idx} id={active} className="card overflow-hidden">
          <div className="h-1.5 bg-line"><div className="h-full bg-brand transition-all duration-500" style={{ width: `${found}%` }} /></div>
          <div className="p-5" aria-live="polite">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand font-bold text-white">
                {idx + 1}
              </span>
              <h2 className="text-lg font-semibold">{flag.title}</h2>
            </div>
            <p className="mt-3 text-ink-muted">{flag.explain}</p>
            <div className="mt-4 flex gap-2">
              <button
                className="btn-ghost px-3 py-1.5 text-sm"
                onClick={() => open(flagIds[(idx - 1 + flagIds.length) % flagIds.length])}
              >
                <ChevronLeft size={16} aria-hidden /> Prev
              </button>
              <button className="btn-ghost px-3 py-1.5 text-sm" onClick={() => open(flagIds[(idx + 1) % flagIds.length])}>
                Next flag <ChevronRight size={16} aria-hidden />
              </button>
            </div>
          </div>
          </Slide>
          )}
          <div className="card flex items-center gap-3 p-4">
            <Mascot mood={allSeen ? "cheer" : "thinking"} size={52} />
            <p className="text-sm">
              {allSeen ? (
                <strong className="text-correct">All {flagIds.length} flags found — great eye!</strong>
              ) : (
                <>
                  <strong>{seen.size}</strong> of {flagIds.length} red flags explored
                </>
              )}
            </p>
          </div>
        </aside>
      </div>

      <StepNav prev="" next="/video" nextLabel="Watch the video" />
    </div>
  );
}
