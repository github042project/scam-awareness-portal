"use client";
import { useCallback, useRef, useState } from "react";
import { CheckCircle2, Lightbulb } from "lucide-react";
import { useCourse, videoStorageKey } from "@/lib/progress";
import { useContent } from "@/lib/content-context";
import { SeekLockedPlayer } from "@/components/SeekLockedPlayer";
import { STEP_ICONS, StepNav } from "@/components/CourseShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { Mascot } from "@/components/Mascot";
import { Confetti } from "@/components/Confetti";

const MILESTONES = [25, 50, 75];

export default function VideoPage() {
  const { token, progress, ready, update, track } = useCourse();
  const { video } = useContent();
  const sent = useRef(new Set<number>());
  const [celebrate, setCelebrate] = useState(false);

  // Report 25/50/75% milestones once each (server also dedupes)
  const onProgress = useCallback(
    (pct: number) => {
      for (const m of MILESTONES) {
        if (pct >= m && !sent.current.has(m)) {
          sent.current.add(m);
          track("video_progress", String(m));
        }
      }
    },
    [track],
  );

  const onComplete = useCallback(() => {
    update({ videoDone: true });
    setCelebrate(true);
    track("video_completed");
  }, [track, update]);

  return (
    <div>
      <PageHeader
        eyebrow="Step 2 · Video"
        title={video.title}
        intro={video.intro}
        icon={STEP_ICONS.video}
        aside={
          progress.videoDone ? (
            <span className="inline-flex h-7 items-center gap-1.5 rounded-md border border-correct/25 bg-correct-soft px-2.5 text-[12px] font-medium text-correct">
              <CheckCircle2 size={13} aria-hidden /> Watched
            </span>
          ) : null
        }
      />
      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_300px]">
        <section>
          <div>
            {ready && (
              <SeekLockedPlayer
                // Remount (and reset resume data) if the admin swaps the video
                key={video.src}
                src={video.src}
                poster={video.poster || null}
                title={video.title}
                storageKey={videoStorageKey(token, video.src)}
                initiallyCompleted={progress.videoDone}
                onProgress={onProgress}
                onComplete={onComplete}
              />
            )}
          </div>
        </section>

        <aside className="card h-fit p-4">
          <div className="flex items-center gap-2.5">
            <Mascot mood={progress.videoDone ? "cheer" : "thinking"} size={36} />
            <h2 className="text-[14px] font-semibold">{progress.videoDone ? "Nice work!" : video.takeawaysTitle}</h2>
          </div>
          {/* Text alternative for the video content (accessibility) */}
          <ul className="mt-3 divide-y divide-line">
            {video.takeaways.map((t, i) => (
              <li key={i} className="-mx-2 flex gap-2.5 rounded-md px-2 py-2 transition-colors hover:bg-canvas">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-brand-soft text-brand-dark" aria-hidden>
                  <Lightbulb size={11} />
                </span>
                <span className="text-ink-muted">{t}</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
      <StepNav
        prev="/anatomy"
        next="/lessons"
        nextLabel="Go to lessons"
        nextDisabled={!progress.videoDone}
        hint={progress.videoDone ? undefined : "Unlocks when the video reaches 100%"}
      />
      {celebrate && <Confetti pieces={30} />}
    </div>
  );
}
