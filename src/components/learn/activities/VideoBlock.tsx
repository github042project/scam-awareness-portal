"use client";
/**
 * VideoBlock — one short clip inside a lesson, plus two ways to engage with it.
 *
 *  1. The video, with our own control bar: play / pause, back 10 s, a
 *     progress bar, captions, mute and full screen. There is deliberately
 *     no way to skip ahead: the progress bar only jumps back to parts
 *     already watched, forward seeks (keyboard, media keys, dev tools)
 *     snap back, and speed is fixed at 1×. Rewinding is always allowed.
 *     Works for uploaded MP4/WebM files and for YouTube links (IFrame API,
 *     privacy-enhanced domain, YouTube's own controls hidden).
 *  2. Key points. The transcript as a follow-along list that highlights the
 *     current point. Tap a point you've already reached to replay it.
 *  3. Exercise. When the clip ends, the player is replaced by a dedicated
 *     exercise step: a random few of the block's checks, asked one at a time
 *     in a sliding format (never overlaid on the video), with a "watch the
 *     clip again" option. This keeps watching and answering clearly separate,
 *     which is easier for non-technical learners.
 *
 * Continue unlocks when the video has played to the end and, if there is an
 * exercise, every asked question has been answered correctly. "Watched" is
 * remembered per browser so a learner who comes back isn't made to watch again.
 *
 * Captions: the block's WebVTT file if set; otherwise built from the
 * transcript lines spread evenly over the clip. A UX control, not DRM.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Captions, CaptionsOff, Check, Info, Languages, Maximize, Minimize, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import type { Block, VideoCheck } from "@/lib/content";
import { useCourse } from "@/lib/progress";
import { ActivityHeader, Feedback, type BlockProps } from "../Feedback";

type VideoB = Extract<Block, { type: "video" }>;

const YT_RE = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/;
const SLACK = 1; // seconds of tolerance before a jump counts as skipping ahead

/** Subtitle languages. We render our own captions from the transcript, so these
 *  are exactly the languages the content is translated into — reliable, offline,
 *  no dependency on YouTube's (unreliable) auto-translate. */
const SUBTITLE_LANGS: { code: string; label: string }[] = [
  { code: "off", label: "Subtitles off" },
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी · Hindi" },
];

const clock = (s: number) => {
  const t = Math.max(0, Math.floor(s || 0));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
};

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

/* ---------- minimal YouTube IFrame API typing + loader ---------- */
type YTPlayer = {
  getCurrentTime(): number;
  getDuration(): number;
  getPlaybackRate(): number;
  setPlaybackRate(r: number): void;
  seekTo(s: number, allowSeekAhead: boolean): void;
  playVideo(): void;
  pauseVideo(): void;
  mute(): void;
  unMute(): void;
  destroy(): void;
  loadModule?(name: string): void;
  unloadModule?(name: string): void;
  setOption?(module: string, option: string, value: unknown): void;
};
type YTNamespace = { Player: new (el: HTMLElement, opts: object) => YTPlayer };
declare global {
  interface Window { YT?: YTNamespace; onYouTubeIframeAPIReady?: () => void }
}
let ytReady: Promise<YTNamespace> | null = null;
function loadYouTube(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  ytReady ??= new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT!); };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(s);
  });
  return ytReady;
}

export function VideoBlock({ block, onDone }: BlockProps<VideoB>) {
  const { token } = useCourse();
  const storeKey = `pa-video:${token}:${block.title}`;
  const yt = block.src.match(YT_RE)?.[1];

  const [watched, setWatched] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [maxSeen, setMaxSeen] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [cc, setCc] = useState(true);
  const [full, setFull] = useState(false);
  const [notice, setNotice] = useState(false);
  const [autoCaptions, setAutoCaptions] = useState<string | null>(null);
  const [revisit, setRevisit] = useState(false); // watching the clip again from the exercise
  const [lang, setLang] = useState("en"); // subtitle language (YouTube clips)

  // Quick checks: after the video, a random few are asked one at a time.
  const allChecks = useMemo(() => block.checks ?? [], [block.checks]);
  const [quizSet, setQuizSet] = useState<VideoCheck[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const advanceTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const ytHost = useRef<HTMLDivElement>(null);
  const ytPlayer = useRef<YTPlayer | null>(null);
  const maxRef = useRef(0);
  const noticeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Watched on this browser before? Then Continue is already unlocked.
  useEffect(() => {
    if (localStorage.getItem(storeKey) === "1") setWatched(true);
  }, [storeKey]);

  // Once the video is watched, pick a random number of the checks (random order).
  useEffect(() => {
    if (!watched || allChecks.length === 0 || quizSet.length > 0) return;
    const shuffled = [...allChecks].sort(() => Math.random() - 0.5);
    const count = 1 + Math.floor(Math.random() * allChecks.length);
    setQuizSet(shuffled.slice(0, count));
    setQIdx(0);
    setPicked(null);
  }, [watched, allChecks, quizSet.length]);

  const currentCheck: VideoCheck | undefined = quizSet[qIdx];
  const currentOk = picked !== null && picked === currentCheck?.answer;
  const answeredAll = allChecks.length === 0 || (quizSet.length > 0 && qIdx >= quizSet.length);

  // Continue unlocks once the video is watched and every asked question is answered.
  useEffect(() => {
    if (watched && answeredAll) onDone();
  }, [watched, answeredAll, onDone]);

  // A correct answer slides on to the next question after a short beat.
  useEffect(() => {
    if (!currentOk) return;
    advanceTimer.current = setTimeout(() => { setQIdx((n) => n + 1); setPicked(null); }, 1100);
    return () => clearTimeout(advanceTimer.current);
  }, [currentOk]);
  useEffect(() => () => clearTimeout(advanceTimer.current), []);

  // Watch the clip again from the exercise (brings the player back, from the start).
  const watchAgain = () => { setRevisit(true); seek(0); play(); };
  // Redo the exercise without replaying the clip.
  const redoExercise = () => { setQuizSet([]); setQIdx(0); setPicked(null); };

  const markWatched = useCallback(() => {
    setWatched(true);
    setPlaying(false);
    setRevisit(false);
    try { localStorage.setItem(storeKey, "1"); } catch { /* storage blocked */ }
  }, [storeKey]);

  const flashNotice = useCallback(() => {
    setNotice(true);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(false), 3000);
  }, []);
  useEffect(() => () => clearTimeout(noticeTimer.current), []);

  const reach = (t: number) => {
    if (t > maxRef.current) {
      maxRef.current = t;
      setMaxSeen(t);
    }
  };

  /* ---------- one small API over both players ---------- */
  const getTime = () => (videoRef.current ? videoRef.current.currentTime : ytPlayer.current?.getCurrentTime?.() ?? 0);
  const seek = (t: number) => {
    const to = Math.max(0, Math.min(t, maxRef.current)); // never past what's been watched
    if (videoRef.current) videoRef.current.currentTime = to;
    else ytPlayer.current?.seekTo(to, true);
    setTime(to);
  };
  const play = () => {
    if (videoRef.current) void videoRef.current.play().catch(() => {});
    else ytPlayer.current?.playVideo();
  };
  const pause = () => {
    if (videoRef.current) videoRef.current.pause();
    else ytPlayer.current?.pauseVideo();
  };
  const togglePlay = () => (playing ? pause() : play());
  const toggleMute = () => {
    const m = !muted;
    if (videoRef.current) videoRef.current.muted = m;
    else if (m) ytPlayer.current?.mute();
    else ytPlayer.current?.unMute();
    setMuted(m);
  };
  const toggleCc = () => {
    const on = !cc;
    const track = videoRef.current?.textTracks[0];
    if (track) track.mode = on ? "showing" : "hidden";
    setCc(on);
  };
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void frameRef.current?.requestFullscreen?.();
  };
  useEffect(() => {
    const onFs = () => setFull(document.fullscreenElement === frameRef.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  /* ---------- native <video> events ---------- */
  const onTimeUpdate = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.currentTime > maxRef.current + SLACK) {
      v.currentTime = maxRef.current; // a jump we didn't make: snap back
      flashNotice();
      return;
    }
    reach(v.currentTime);
    setTime(v.currentTime);
  };
  const onSeeking = () => {
    const v = videoRef.current;
    if (v && v.currentTime > maxRef.current + SLACK) {
      v.currentTime = maxRef.current;
      flashNotice();
    }
  };
  const onRateChange = () => {
    const v = videoRef.current;
    if (v && v.playbackRate !== 1) v.playbackRate = 1;
  };
  const onMeta = () => {
    const d = videoRef.current?.duration;
    if (!d || !Number.isFinite(d)) return;
    setDuration(d);
    if (!block.captions && block.transcript.length) setAutoCaptions(vttFromTranscript(block.transcript, d));
  };
  useEffect(() => () => { if (autoCaptions) URL.revokeObjectURL(autoCaptions); }, [autoCaptions]);

  /* ---------- YouTube ---------- */
  useEffect(() => {
    if (!yt || !ytHost.current) return;
    let alive = true;
    let poll: ReturnType<typeof setInterval> | undefined;
    const mount = ytHost.current;
    const host = document.createElement("div");
    mount.appendChild(host);
    loadYouTube().then((YT) => {
      if (!alive) return;
      ytPlayer.current = new YT.Player(host, {
        videoId: yt,
        host: "https://www.youtube-nocookie.com",
        width: "100%",
        height: "100%",
        // controls: 0 hides YouTube's scrubber; disablekb: 1 turns off its arrow-key seeking
        // cc_load_policy: 0 — we render our own subtitles from the transcript, so YouTube's own captions stay off.
        playerVars: { controls: 0, disablekb: 1, rel: 0, cc_load_policy: 0, modestbranding: 1, playsinline: 1, iv_load_policy: 3, fs: 0 },
        events: {
          // Kill YouTube's own captions — we draw our own. cc_load_policy:0 isn't
          // enough because YouTube restores the viewer's past caption preference.
          onReady: () => { try { ytPlayer.current?.unloadModule?.("captions"); } catch {} },
          onStateChange: (e: { data: number }) => {
            if (e.data === 1) { setPlaying(true); try { ytPlayer.current?.unloadModule?.("captions"); } catch {} }
            if (e.data === 2) setPlaying(false);
            if (e.data === 0) markWatched();
          },
        },
      });
      poll = setInterval(() => {
        const p = ytPlayer.current;
        if (!p?.getCurrentTime) return;
        const t = p.getCurrentTime();
        const d = p.getDuration();
        if (d) setDuration(d);
        if (t > maxRef.current + SLACK) {
          p.seekTo(maxRef.current, true);
          flashNotice();
          return;
        }
        if (p.getPlaybackRate() !== 1) p.setPlaybackRate(1);
        reach(t);
        setTime(t);
      }, 250);
    });
    return () => {
      alive = false;
      clearInterval(poll);
      ytPlayer.current?.destroy();
      ytPlayer.current = null;
      mount.replaceChildren();
    };
  }, [yt, markWatched, flashNotice]);

  /* ---------- progress bar: click to go back, never forward ---------- */
  const onBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!duration) return;
    const r = e.currentTarget.getBoundingClientRect();
    const t = ((e.clientX - r.left) / r.width) * duration;
    if (t > maxRef.current + 0.25) {
      flashNotice();
      return;
    }
    seek(t);
  };
  const onFrameKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); seek(getTime() - 5); }
    if (e.key === "ArrowRight") { e.preventDefault(); flashNotice(); }
    if (e.key === "k" || (e.key === " " && e.target === e.currentTarget)) { e.preventDefault(); togglePlay(); }
  };

  /* ---------- key points (transcript) ---------- */
  const lines = block.transcript;
  const per = duration && lines.length ? duration / lines.length : 0;
  const current = per && time > 0 ? Math.min(lines.length - 1, Math.floor(time / per)) : -1;
  const reached = (i: number) => per > 0 && i * per <= maxSeen + 0.25;

  /* ---------- subtitles: our own track, rendered from the transcript ---------- */
  const subLines = lang === "hi" && block.transcriptHi?.length === lines.length ? block.transcriptHi : lines;
  const subText = lang !== "off" && current >= 0 ? subLines[current] ?? "" : "";
  const jumpTo = (i: number) => {
    if (!reached(i)) return;
    seek(i * per + 0.05);
    play();
  };

  const pct = watched ? 100 : duration ? Math.min(100, Math.round((maxSeen / duration) * 100)) : 0;
  const posPct = duration ? (time / duration) * 100 : 0;
  const seenPct = duration ? (maxSeen / duration) * 100 : 0;
  const captions = block.captions || autoCaptions;
  const ctrl = "grid h-8 w-8 place-items-center rounded-md text-white/90 transition-colors hover:bg-white/15 hover:text-white";

  const needExercise = allChecks.length > 0;
  const phase: "watch" | "exercise" | "done" =
    revisit || !watched ? "watch" : needExercise && !answeredAll ? "exercise" : needExercise ? "done" : "watch";

  return (
    <div>
      {/* ---- WATCH: the clip, its controls and key points ---- */}
      <div className={phase === "watch" ? "" : "hidden"}>
      <ActivityHeader kind="Watch" prompt={block.title} />

      {/* Player */}
      <div
        ref={frameRef}
        tabIndex={0}
        onKeyDown={onFrameKey}
        aria-label={`Video player: ${block.title}. Space to play or pause, left arrow to rewind.`}
        className="group/player mt-6 overflow-hidden rounded-xl border border-line bg-black outline-none focus-visible:ring-2 focus-visible:ring-brand [&:fullscreen]:flex [&:fullscreen]:flex-col [&:fullscreen]:rounded-none [&:fullscreen]:border-0"
      >
        <div className="relative flex-1">
          {yt ? (
            <div ref={ytHost} className="pointer-events-none aspect-video w-full [&>div]:h-full [&_iframe]:h-full [&_iframe]:w-full" />
          ) : (
            <video
              ref={videoRef}
              className="aspect-video h-full w-full bg-black object-contain"
              src={block.src}
              playsInline
              preload="metadata"
              disablePictureInPicture
              disableRemotePlayback
              controlsList="nodownload noplaybackrate"
              onContextMenu={(e) => e.preventDefault()}
              onLoadedMetadata={onMeta}
              onTimeUpdate={onTimeUpdate}
              onSeeking={onSeeking}
              onRateChange={onRateChange}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onEnded={markWatched}
              aria-label={block.title}
            >
              {captions && <track key={captions} kind="captions" src={captions} srcLang="en" label="English" default />}
            </video>
          )}
          {/* Click anywhere on the picture to play / pause */}
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? "Pause" : "Play"}
            className="absolute inset-0 grid place-items-center"
            data-no-sound
          >
            {!playing && (
              <span className="grid h-14 w-14 place-items-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-transform group-hover/player:scale-105">
                <Play size={22} className="ml-0.5" fill="currentColor" aria-hidden />
              </span>
            )}
          </button>

          {/* Our own subtitles (English / Hindi), drawn from the transcript */}
          {yt && subText && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center px-3 pb-4 sm:pb-5">
              <span lang={lang} className="max-w-[92%] rounded-md bg-black/75 px-3 py-1.5 text-center text-[14px] font-medium leading-snug text-white sm:text-[16px]">
                {subText}
              </span>
            </div>
          )}
        </div>

        {/* Control bar */}
        <div className="flex items-center gap-1.5 bg-[#141416] px-2.5 py-2 text-white">
          <button type="button" onClick={togglePlay} className={ctrl} aria-label={playing ? "Pause" : "Play"}>
            {playing ? <Pause size={16} fill="currentColor" aria-hidden /> : <Play size={16} fill="currentColor" aria-hidden />}
          </button>
          <button type="button" onClick={() => seek(getTime() - 10)} className={ctrl} aria-label="Back 10 seconds" title="Back 10 seconds">
            <RotateCcw size={15} aria-hidden />
          </button>

          <div
            className="relative mx-1.5 h-6 flex-1 cursor-pointer"
            onClick={onBarClick}
            role="progressbar"
            aria-label="Playback position"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(time)}
            aria-valuetext={`${clock(time)} of ${clock(duration)}`}
            title="Click to go back to a part you've watched"
          >
            <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white/20">
              <div className="absolute inset-y-0 left-0 rounded-full bg-white/35" style={{ width: `${seenPct}%` }} />
              <div className="absolute inset-y-0 left-0 rounded-full bg-brand" style={{ width: `${posPct}%` }} />
            </div>
            <div className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow" style={{ left: `${posPct}%` }} />
          </div>

          <span className="w-[76px] shrink-0 text-center text-[12px] tabular-nums text-white/80">
            {clock(time)} / {clock(duration)}
          </span>
          {yt && (
            <div className="relative inline-flex items-center" title="Subtitles / language">
              <Languages size={15} className="pointer-events-none absolute left-1.5 text-white/85" aria-hidden />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                aria-label="Subtitle language"
                className="h-7 max-w-[7.5rem] cursor-pointer appearance-none rounded-md bg-white/10 py-0 pl-6 pr-2 text-[11.5px] text-white outline-none transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/40"
              >
                {SUBTITLE_LANGS.map((l) => (
                  <option key={l.code} value={l.code} className="text-ink">{l.label}</option>
                ))}
              </select>
            </div>
          )}
          {!yt && (
            <button type="button" onClick={toggleCc} className={ctrl} aria-pressed={cc} aria-label={cc ? "Hide captions" : "Show captions"} title="Captions">
              {cc ? <Captions size={16} aria-hidden /> : <CaptionsOff size={16} aria-hidden />}
            </button>
          )}
          <button type="button" onClick={toggleMute} className={ctrl} aria-pressed={muted} aria-label={muted ? "Unmute" : "Mute"} title={muted ? "Unmute" : "Mute"}>
            {muted ? <VolumeX size={16} aria-hidden /> : <Volume2 size={16} aria-hidden />}
          </button>
          <button type="button" onClick={toggleFull} className={ctrl} aria-label={full ? "Exit full screen" : "Full screen"} title="Full screen">
            {full ? <Minimize size={15} aria-hidden /> : <Maximize size={15} aria-hidden />}
          </button>
        </div>
      </div>

      {/* Watch progress */}
      <div className="mt-3 flex items-center gap-3">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-ink/[.07]" aria-hidden>
          <div className={`h-full rounded-full transition-[width] duration-300 ${watched ? "bg-correct" : "bg-brand"}`} style={{ width: `${pct}%` }} />
        </div>
        <p className="shrink-0 text-[12.5px] tabular-nums text-ink-muted" aria-live="polite">
          {watched ? (
            <span className="inline-flex items-center gap-1 text-correct"><Check size={13} strokeWidth={2.5} aria-hidden /> Watched</span>
          ) : (
            `Watched ${pct}%`
          )}
        </p>
      </div>
      <p className={`mt-1.5 flex items-center gap-1.5 text-[12.5px] text-ink-muted transition-opacity ${notice ? "opacity-100" : "opacity-0"}`} role="status">
        <Info size={13} aria-hidden /> Skipping ahead is turned off. You can go back at any time.
      </p>

      {needExercise && (
        <p className="mt-2 flex items-center gap-1.5 rounded-lg bg-canvas px-3 py-2 text-[12.5px] text-ink-muted">
          <Info size={13} aria-hidden /> When the clip finishes, a short exercise appears here.
        </p>
      )}

      {/* Key points: follow along, tap to replay */}
      {lines.length > 0 && (
        <section className="panel mt-3 p-4 sm:p-5" aria-labelledby="kp-title">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h3 id="kp-title" className="text-[14px] font-semibold">Key points</h3>
            <p className="text-[12px] text-ink-muted">Follows the video · tap one you&apos;ve reached to replay it</p>
          </div>
          <ol className="mt-3 space-y-0.5">
            {lines.map((l, i) => {
              const isNow = i === current;
              const ok = reached(i);
              const past = ok && current >= 0 && i < current;
              return (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => jumpTo(i)}
                    disabled={!ok}
                    aria-current={isNow ? "true" : undefined}
                    className={`flex w-full gap-3 rounded-lg border-l-2 px-3 py-2 text-left text-[14px] leading-snug transition-colors ${
                      isNow
                        ? "border-brand bg-brand/[.04] text-ink"
                        : ok
                          ? "border-transparent text-ink hover:bg-canvas"
                          : "cursor-default border-transparent text-ink-muted/80"
                    }`}
                  >
                    <span aria-hidden className={`mt-px grid w-4 shrink-0 justify-center text-[12px] tabular-nums ${isNow ? "font-semibold text-brand" : "text-ink-muted"}`}>
                      {past ? <Check size={13} className="mt-0.5" strokeWidth={2.5} /> : i + 1}
                    </span>
                    <span>{l}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      )}
      </div>

      {/* ---- EXERCISE: one question at a time, after the clip ---- */}
      {phase === "exercise" && currentCheck && (
        <div>
          <p className="text-[12px] font-medium text-ink-muted">Exercise</p>
          <h2 className="mt-2 text-[18px] font-semibold leading-snug tracking-tight">Your turn — a quick check</h2>

          <div className="mt-5 flex items-center justify-between gap-3">
            <p className="text-[12.5px] font-medium text-ink-muted">Question {qIdx + 1} of {quizSet.length}</p>
            <button type="button" onClick={watchAgain} className="inline-flex items-center gap-1 text-[12.5px] font-medium text-ink-muted transition-colors hover:text-ink">
              <RotateCcw size={13} aria-hidden /> Watch the clip again
            </button>
          </div>
          <div className="mt-2 flex gap-1.5" aria-hidden>
            {quizSet.map((_, i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full ${i < qIdx ? "bg-correct" : i === qIdx ? "bg-brand" : "bg-line"}`} />
            ))}
          </div>

          <div key={qIdx} className="lms-reveal mt-5">
            <p className="text-[16px] font-semibold leading-snug">{currentCheck.q}</p>
            <div className="mt-4 space-y-2.5" role="radiogroup" aria-label="Exercise question">
              {currentCheck.options.map((opt, n) => {
                const chosen = picked === n;
                const right = n === currentCheck.answer;
                const style = chosen ? (right ? "!border-correct/40 !bg-correct-soft" : "!border-wrong/40 !bg-wrong-soft") : "";
                return (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={chosen}
                    disabled={currentOk}
                    onClick={() => setPicked(n)}
                    className={`option flex items-center gap-3 ${style}`}
                  >
                    <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-line text-[12px] font-semibold text-ink-muted">
                      {String.fromCharCode(65 + n)}
                    </span>
                    <span className="flex-1">{opt}</span>
                    {chosen && right && <Check size={16} aria-hidden className="text-correct" strokeWidth={2.5} />}
                    {chosen && !right && <RotateCcw size={15} aria-hidden className="text-wrong" />}
                  </button>
                );
              })}
            </div>
            {picked !== null && (
              <div className="mt-4">
                <Feedback tone={currentOk ? "right" : "wrong"} title={currentOk ? (qIdx + 1 < quizSet.length ? "Correct — next one…" : "That's right") : "Not quite — here's why"}>
                  {currentCheck.explain}
                </Feedback>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ---- DONE: exercise finished ---- */}
      {phase === "done" && needExercise && (
        <div className="flex flex-col items-center py-6 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-correct-soft text-correct"><Check size={22} strokeWidth={2.5} aria-hidden /></span>
          <h2 className="mt-4 text-[18px] font-semibold">Exercise complete</h2>
          <p className="mt-1 text-[13.5px] text-ink-muted">Nice work — press Continue when you&apos;re ready.</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button type="button" onClick={watchAgain} className="btn-quiet"><RotateCcw size={14} aria-hidden /> Watch the clip again</button>
            <button type="button" onClick={redoExercise} className="btn-quiet">Redo the exercise</button>
          </div>
        </div>
      )}
    </div>
  );
}
