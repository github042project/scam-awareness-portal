"use client";
import { useCallback, useRef, useState } from "react";
import { CheckCircle2, CirclePlay, Lightbulb } from "lucide-react";
import { useCourse, videoStorageKey } from "@/lib/progress";
import { useContent } from "@/lib/content-context";
import { SeekLockedPlayer } from "@/components/SeekLockedPlayer";
import { StepNav } from "@/components/CourseShell";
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
        icon={CirclePlay}
        aside={
          progress.videoDone ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-correct">
              <CheckCircle2 size={18} aria-hidden /> Watched
            </span>
          ) : null
        }
      />
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="animate-rise">
          <div className="overflow-hidden rounded-2xl shadow-2xl ring-1 ring-black/5">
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

        <aside className="card h-fit animate-rise p-5 [animation-delay:.1s]">
          <div className="flex items-center gap-3">
            <Mascot mood={progress.videoDone ? "cheer" : "thinking"} size={52} />
            <h2 className="font-semibold">{progress.videoDone ? "Nice work!" : video.takeawaysTitle}</h2>
          </div>
          {/* Text alternative for the video content (accessibility) */}
          <ul className="stagger mt-4 space-y-3 text-sm">
            {video.takeaways.map((t, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-dark" aria-hidden>
                  <Lightbulb size={13} />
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
