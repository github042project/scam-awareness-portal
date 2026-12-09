"use client";
/** Step 2 — the simulated email, with interactive red-flag hotspots. */
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCourse } from "@/lib/progress";
import { useContent } from "@/lib/content-context";
import { PageHeader } from "@/components/shell/PageHeader";
import { Slide } from "@/components/shell/Slide";
import { EmailMock, type SegRenderer } from "@/components/EmailMock";
import { STEP_ICONS, StepNav } from "@/components/CourseShell";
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
        className={`relative rounded px-0.5 text-left underline decoration-2 underline-offset-4 transition-colors hover:bg-brand-soft ${
          isActive ? "bg-brand-soft decoration-brand" : seen.has(id) ? "decoration-brand/50" : "decoration-dashed decoration-brand"
        }`}
      >
        <span
          aria-hidden
          className={`absolute -left-2 -top-3 grid h-4 w-4 place-items-center rounded-full text-[10px] font-semibold text-white ${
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
        icon={STEP_ICONS.anatomy}
        aside={
          <div className="rounded-md border border-line bg-surface px-3 py-1.5 text-center">
            <p className="text-[15px] font-semibold leading-tight tabular-nums">{seen.size}/{flagIds.length}</p>
            <p className="text-[11px] text-ink-muted">red flags found</p>
          </div>
        }
      />

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_320px]">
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
                  className="inline-block rounded-md bg-[#1a73e8] px-4 py-2 text-[13px] font-medium text-white no-underline"
                >
                  {cta.label}
                </span>
                <span className="mt-1 block text-[11.5px] text-ink-muted no-underline">Text says: {cta.shownUrl}</span>
                </>
              );
              return cta.flag ? hotspot(cta.flag, button) : button;
            }}
          />
          {/* Fake browser status bar — shows the REAL link destination on hover */}
          <div aria-live="polite" className="pointer-events-none absolute bottom-2 left-2 max-w-[90%]">
            {email.cta && (hoverUrl || active === email.cta.flag) && (
              <span className="rounded bg-ink px-2 py-1 font-mono text-[11px] text-white shadow">
                ↳ real link: {email.cta.realUrl}
              </span>
            )}
          </div>
        </div>

        <aside className="space-y-3 lg:sticky lg:top-16 lg:self-start" aria-label="Red flag explanation">
          {flag && (
          <Slide index={idx} id={active} className="card overflow-hidden">
          <div className="h-1 bg-line"><div className="h-full bg-brand transition-all duration-500" style={{ width: `${found}%` }} /></div>
          <div className="p-4" aria-live="polite">
            <div className="flex items-center gap-2.5">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand text-[12px] font-semibold text-white">
                {idx + 1}
              </span>
              <h2 className="text-[14px] font-semibold">{flag.title}</h2>
            </div>
            <p className="mt-2 text-ink-muted">{flag.explain}</p>
            <div className="mt-3 flex gap-2">
              <button
                className="btn-ghost"
                onClick={() => open(flagIds[(idx - 1 + flagIds.length) % flagIds.length])}
              >
                <ChevronLeft aria-hidden /> Prev
              </button>
              <button className="btn-ghost" onClick={() => open(flagIds[(idx + 1) % flagIds.length])}>
                Next flag <ChevronRight aria-hidden />
              </button>
            </div>
          </div>
          </Slide>
          )}
          <div className="card flex items-center gap-3 px-4 py-3">
            <Mascot mood={allSeen ? "cheer" : "thinking"} size={36} />
            <p>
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
