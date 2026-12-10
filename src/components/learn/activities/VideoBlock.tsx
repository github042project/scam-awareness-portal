"use client";
/**
 * VideoBlock — one short clip (under 2 minutes) inside a lesson.
 *
 *  • Plays an uploaded MP4/WebM with the browser's own accessible controls,
 *    or embeds a YouTube link (privacy-enhanced domain, captions on).
 *  • Captions: uses the block's WebVTT file if one is set; otherwise builds
 *    captions from the transcript lines, spread evenly over the clip.
 *  • The transcript is always available as the text alternative.
 *  • Watching is encouraged, not enforced: Continue is never blocked.
 */
import { useEffect, useRef, useState } from "react";
import { FileText } from "lucide-react";
import type { Block } from "@/lib/content";
import { ActivityHeader, type BlockProps } from "../Feedback";

const YT = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/;

const vttTime = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = (s % 60).toFixed(3).padStart(6, "0");
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${sec}`;
};

/** Evenly timed WebVTT built from transcript lines. */
function vttFromTranscript(lines: string[], duration: number) {
  const step = duration / Math.max(1, lines.length);
  const cues = lines.map((l, i) => `${i + 1}\n${vttTime(i * step)} --> ${vttTime((i + 1) * step)}\n${l}`);
  return URL.createObjectURL(new Blob([`WEBVTT\n\n${cues.join("\n\n")}\n`], { type: "text/vtt" }));
}

export function VideoBlock({ block, onDone }: BlockProps<Extract<Block, { type: "video" }>>) {
  useEffect(onDone, [onDone]);
  const yt = block.src.match(YT)?.[1];
  const [autoCaptions, setAutoCaptions] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => () => {
    if (autoCaptions) URL.revokeObjectURL(autoCaptions);
  }, [autoCaptions]);

  const onMeta = () => {
    const d = videoRef.current?.duration;
    if (!block.captions && block.transcript.length && d && Number.isFinite(d)) setAutoCaptions(vttFromTranscript(block.transcript, d));
  };

  const captions = block.captions || autoCaptions;

  return (
    <div>
      <ActivityHeader kind="Watch" prompt={block.title} />
      <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-black">
        {yt ? (
          <iframe
            className="aspect-video w-full"
            src={`https://www.youtube-nocookie.com/embed/${yt}?rel=0&cc_load_policy=1&modestbranding=1`}
            title={block.title}
            allow="encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            loading="lazy"
          />
        ) : (
          <video
            ref={videoRef}
            className="aspect-video w-full bg-black"
            src={block.src}
            controls
            playsInline
            preload="metadata"
            onLoadedMetadata={onMeta}
            aria-label={block.title}
          >
            {captions && <track key={captions} kind="captions" src={captions} srcLang="en" label="English" default />}
          </video>
        )}
      </div>

      {block.transcript.length > 0 && (
        <details className="group mt-4 rounded-xl border border-line bg-surface px-4 py-3">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-[14px] font-medium text-ink-muted hover:text-ink">
            <FileText size={16} aria-hidden /> Read the transcript
          </summary>
          <div className="mt-3 space-y-1.5 text-[14px]">
            {block.transcript.map((l, i) => <p key={i}>{l}</p>)}
          </div>
        </details>
      )}
    </div>
  );
}
