"use client";
import { useCallback, useRef, useState } from "react";
import { useCourse, storageKey } from "@/lib/progress";
import { SeekLockedPlayer } from "@/components/SeekLockedPlayer";
import { StepNav } from "@/components/CourseShell";
import { Mascot } from "@/components/Mascot";
import { Confetti } from "@/components/Confetti";
import { brand } from "@/config/brand";

const MILESTONES = [25, 50, 75];

export default function VideoPage() {
  const { token, progress, ready, update, track } = useCourse();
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
    <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
      <section>
        <span className="chip">Step 3 · Video</span>
        <h1 className="mt-3 text-2xl font-bold sm:text-3xl">{brand.course.videoTitle}</h1>
        <p className="mt-2 text-ink-muted">
          Grab a chai ☕ and watch to the end. You can rewind any time, but skipping ahead is locked — and it pauses
          if you switch tabs.
        </p>
        <div className="mt-5">
          {ready && (
            <SeekLockedPlayer
              src={brand.course.videoSrc}
              poster={brand.course.videoPoster}
              title={brand.course.videoTitle}
              storageKey={storageKey(token, ":video")}
              initiallyCompleted={progress.videoDone}
              onProgress={onProgress}
              onComplete={onComplete}
            />
          )}
        </div>
        <StepNav
          prev="/anatomy"
          next="/lessons"
          nextDisabled={!progress.videoDone}
          hint={progress.videoDone ? undefined : "Next unlocks at 100%"}
        />
      </section>

      <aside className="card h-fit p-5">
        <div className="flex items-center gap-3">
          <Mascot mood={progress.videoDone ? "cheer" : "thinking"} size={56} />
          <h2 className="font-semibold">{progress.videoDone ? "Nice work!" : "Key takeaways"}</h2>
        </div>
        {/* Text alternative for the video content (accessibility) */}
        <ul className="mt-4 space-y-2 text-sm text-ink-muted">
          <li>• Attackers copy logos and names — always check the real sender address.</li>
          <li>• Urgency and threats are designed to make you rush.</li>
          <li>• Hover or long-press links to preview where they really go.</li>
          <li>• Nobody legitimate asks for OTPs or passwords by email.</li>
          <li>• Clicked something? Report it fast — no blame.</li>
        </ul>
      </aside>
      {celebrate && <Confetti pieces={30} />}
    </div>
  );
}
