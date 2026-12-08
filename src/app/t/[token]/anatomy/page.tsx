"use client";
/** Step 2 — the simulated email, with interactive red-flag hotspots. */
import { useEffect, useState } from "react";
import { anatomyEmail as email } from "@/lib/content";
import { useCourse } from "@/lib/progress";
import { EmailMock, type SegRenderer } from "@/components/EmailMock";
import { StepNav } from "@/components/CourseShell";
import { Mascot } from "@/components/Mascot";

const flagIds = Object.keys(email.flags);

export default function AnatomyPage() {
  const { progress, update } = useCourse();
  const [active, setActive] = useState<string>(flagIds[0]);
  const [seen, setSeen] = useState<Set<string>>(new Set([flagIds[0]]));
  const [hoverUrl, setHoverUrl] = useState<string | null>(null);

  const open = (id: string) => {
    setActive(id);
    setSeen((s) => new Set(s).add(id));
  };
  const allSeen = seen.size === flagIds.length;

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
  return (
    <div>
      <span className="chip">Step 2 · Email anatomy</span>
      <h1 className="mt-3 text-2xl font-bold sm:text-3xl">Here&apos;s the email that hooked you 🎣</h1>
      <p className="mt-2 max-w-2xl text-ink-muted">
        Looks convincing, right? It&apos;s packed with {flagIds.length} red flags. Tap each numbered hotspot to see
        what gave it away.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="relative">
          <EmailMock
            email={email}
            renderSeg={renderSeg}
            label="Simulated phishing email with red-flag hotspots"
            renderCta={(cta) => (
              hotspot(
                cta.flag!,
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
                </>,
              )
            )}
          />
          {/* Fake browser status bar — shows the REAL link destination on hover */}
          <div aria-live="polite" className="pointer-events-none absolute bottom-2 left-2 max-w-[90%]">
            {(hoverUrl || active === "link") && (
              <span className="rounded bg-ink px-2 py-1 font-mono text-xs text-white shadow">
                ↳ real link: {email.cta!.realUrl}
              </span>
            )}
          </div>
        </div>

        <aside className="space-y-4" aria-label="Red flag explanation">
          <div key={active} className="card animate-pop p-5" aria-live="polite">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand font-bold text-white">
                {flagIds.indexOf(active) + 1}
              </span>
              <h2 className="text-lg font-semibold">{flag.title}</h2>
            </div>
            <p className="mt-3 text-ink-muted">{flag.explain}</p>
            <div className="mt-4 flex gap-2">
              <button
                className="btn-ghost px-3 py-1.5 text-sm"
                onClick={() => open(flagIds[(flagIds.indexOf(active) - 1 + flagIds.length) % flagIds.length])}
              >
                ← Prev
              </button>
              <button className="btn-ghost px-3 py-1.5 text-sm" onClick={() => open(flagIds[(flagIds.indexOf(active) + 1) % flagIds.length])}>
                Next flag →
              </button>
            </div>
          </div>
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
