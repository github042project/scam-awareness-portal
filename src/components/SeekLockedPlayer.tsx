"use client";
/**
 * SeekLockedPlayer
 * ==========================================================================
 * A custom HTML5 video player for mandatory training videos.
 *
 *  ✔ Rewind is always allowed.
 *  ✘ Seeking FORWARD past the furthest point watched (`maxWatched`) is
 *    blocked — by the custom seek bar, the keyboard, and (as a safety net)
 *    any programmatic/native seek, which snaps back to `maxWatched`.
 *  ✔ Playback speed is capped at 1× (no 16× "watching").
 *  ✔ Pauses automatically when the tab is hidden (Page Visibility API).
 *  ✔ Saves { currentTime, maxWatched } to localStorage, so a refresh resumes.
 *  ✔ Fires onProgress(furthest %) and onComplete() once 100% is watched.
 *  ✔ Once completed, the lock is lifted so people can re-watch freely.
 *
 * Native controls are disabled on purpose: they always include a draggable
 * timeline. Fullscreen is applied to our wrapper (not the <video>) so the
 * browser doesn't swap in its own controls.
 *
 * Note: this is a UX control, not DRM. A determined user with dev tools can
 * defeat any client-side check — that's acceptable for awareness training.
 */
import { useCallback, useEffect, useRef, useState } from "react";

type Saved = { t: number; max: number; done: boolean };

export type SeekLockedPlayerProps = {
  src: string;
  title: string;
  poster?: string | null;
  /** localStorage key for resume data (make it unique per user + video) */
  storageKey: string;
  /** Start unlocked (e.g. server already knows the user finished) */
  initiallyCompleted?: boolean;
  /** Called (throttled) with the furthest percentage watched, 0–100 */
  onProgress?: (pct: number) => void;
  /** Called once when the video has been watched to the end */
  onComplete?: () => void;
};

/** How far ahead of maxWatched normal playback may drift between timeupdates (s). */
const DRIFT = 1.25;
const fmt = (s: number) => {
  if (!Number.isFinite(s)) return "0:00";
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};

export function SeekLockedPlayer({ src, title, poster, storageKey, initiallyCompleted = false, onProgress, onComplete }: SeekLockedPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  // Refs hold the authoritative values (event handlers read them synchronously);
  // state mirrors them for rendering.
  const maxRef = useRef(0);
  const doneRef = useRef(initiallyCompleted);
  const lastSaveRef = useRef(0);

  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [maxWatched, setMaxWatched] = useState(0);
  const [completed, setCompleted] = useState(initiallyCompleted);
  const [muted, setMuted] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const noticeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const flash = useCallback((msg: string) => {
    setNotice(msg);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 2600);
  }, []);

  // ---- persistence -------------------------------------------------------
  const save = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    const data: Saved = { t: v.currentTime, max: maxRef.current, done: doneRef.current };
    try {
      localStorage.setItem(storageKey, JSON.stringify(data));
    } catch {}
  }, [storageKey]);

  const markComplete = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setCompleted(true);
    save();
    onProgress?.(100);
    onComplete?.();
  }, [onComplete, onProgress, save]);

  // ---- video element events ---------------------------------------------
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;

    const onMeta = () => {
      setDuration(v.duration);
      // Resume from saved position (never beyond what was actually watched)
      try {
        const s: Saved | null = JSON.parse(localStorage.getItem(storageKey) || "null");
        if (s) {
          maxRef.current = Math.min(s.max || 0, v.duration);
          if (s.done) {
            doneRef.current = true;
            setCompleted(true);
          }
          const resumeAt = Math.min(s.t || 0, maxRef.current);
          if (resumeAt > 0 && resumeAt < v.duration - 0.5) v.currentTime = resumeAt;
          setMaxWatched(maxRef.current);
        }
      } catch {}
      if (doneRef.current) {
        maxRef.current = v.duration;
        setMaxWatched(v.duration);
      }
    };

    const onTime = () => {
      const t = v.currentTime;
      // Only extend maxWatched through natural playback (small forward steps)
      if (!v.seeking && t > maxRef.current && t <= maxRef.current + DRIFT) {
        maxRef.current = t;
        setMaxWatched(t);
      }
      setTime(t);
      const now = Date.now();
      if (now - lastSaveRef.current > 1000) {
        lastSaveRef.current = now;
        save();
        if (v.duration) onProgress?.(Math.min(100, (maxRef.current / v.duration) * 100));
      }
    };

    // Safety net: catches ANY forward seek (keyboard media keys, dev-tools,
    // browser gestures) and snaps back to the furthest watched point.
    const onSeeking = () => {
      if (doneRef.current) return;
      if (v.currentTime > maxRef.current + 0.5) {
        v.currentTime = maxRef.current;
        flash("No skipping ahead 🙂 — you can rewind any time.");
      }
    };

    const onRate = () => {
      if (v.playbackRate > 1) {
        v.playbackRate = 1;
        flash("Playback speed is fixed at 1× for this module.");
      }
    };

    const onEnded = () => {
      setPlaying(false);
      // Guard against "ended" reached by an illegal jump
      if (maxRef.current >= v.duration - DRIFT - 0.5) {
        maxRef.current = v.duration;
        setMaxWatched(v.duration);
        markComplete();
      }
    };

    const onPlay = () => setPlaying(true);
    const onPause = () => {
      setPlaying(false);
      save();
    };
    const onErr = () => setError(true);

    v.addEventListener("loadedmetadata", onMeta);
    v.addEventListener("timeupdate", onTime);
    v.addEventListener("seeking", onSeeking);
    v.addEventListener("ratechange", onRate);
    v.addEventListener("ended", onEnded);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.addEventListener("error", onErr);
    if (v.readyState >= 1) onMeta(); // metadata already loaded before effect ran
    return () => {
      v.removeEventListener("loadedmetadata", onMeta);
      v.removeEventListener("timeupdate", onTime);
      v.removeEventListener("seeking", onSeeking);
      v.removeEventListener("ratechange", onRate);
      v.removeEventListener("ended", onEnded);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("error", onErr);
    };
  }, [storageKey, save, flash, markComplete, onProgress]);

  // ---- auto-pause on tab switch (Page Visibility API) --------------------
  useEffect(() => {
    const onVis = () => {
      const v = videoRef.current;
      if (document.hidden && v && !v.paused) {
        v.pause();
        flash("Paused while you were away — press play to continue.");
      }
    };
    const onLeave = () => save();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", onLeave);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", onLeave);
    };
  }, [flash, save]);

  useEffect(() => {
    const onFs = () => setFullscreen(document.fullscreenElement === wrapRef.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // ---- controls ----------------------------------------------------------
  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => setError(true));
    else v.pause();
  };

  /** The single gate for every user-initiated seek. */
  const seekTo = (target: number) => {
    const v = videoRef.current;
    if (!v || !duration) return;
    let t = Math.max(0, Math.min(target, duration));
    if (!doneRef.current && t > maxRef.current) {
      t = maxRef.current;
      flash("You can only skip back to parts you've already watched.");
    }
    v.currentTime = t;
    setTime(t);
  };

  const seekFromPointer = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    seekTo(((clientX - r.left) / r.width) * duration);
  };

  const onTrackKey = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, PageDown: -15, PageUp: 15 }[e.key];
    if (step !== undefined) {
      e.preventDefault();
      seekTo(time + step);
    } else if (e.key === "Home") {
      e.preventDefault();
      seekTo(0);
    } else if (e.key === "End") {
      e.preventDefault();
      seekTo(maxRef.current);
    }
  };

  const onWrapKey = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget) return; // let buttons/slider handle their own keys
    if (e.key === " " || e.key === "k") {
      e.preventDefault();
      togglePlay();
    }
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else wrapRef.current?.requestFullscreen?.().catch(() => {});
  };

  const pct = (n: number) => (duration ? `${(n / duration) * 100}%` : "0%");
  const watchedPct = duration ? Math.round((maxWatched / duration) * 100) : 0;

  return (
    <div className="space-y-3">
      <div
        ref={wrapRef}
        tabIndex={0}
        onKeyDown={onWrapKey}
        aria-label={`Video player: ${title}. Press space to play or pause.`}
        className={`group relative overflow-hidden rounded-[10px] bg-black ${fullscreen ? "flex h-full flex-col justify-center" : ""}`}
      >
        <video
          ref={videoRef}
          src={src}
          poster={poster ?? undefined}
          className="aspect-video w-full cursor-pointer bg-black"
          playsInline
          preload="metadata"
          controls={false}
          disablePictureInPicture
          disableRemotePlayback
          controlsList="nodownload noplaybackrate noremoteplayback"
          onContextMenu={(e) => e.preventDefault()}
          onClick={togglePlay}
          muted={muted}
          aria-label={title}
        />

        {/* Big play overlay */}
        {!playing && !error && (
          <button
            onClick={togglePlay}
            className="absolute inset-0 m-auto grid h-14 w-14 place-items-center rounded-full bg-brand text-xl text-white shadow-lg transition-transform hover:scale-105"
            aria-label={time > 0 ? "Resume video" : "Play video"}
          >
            ▶
          </button>
        )}

        {error && (
          <div className="absolute inset-0 grid place-items-center bg-black/80 p-6 text-center text-white">
            <p>
              We couldn&apos;t load the video. Check your connection and refresh — your progress is saved.
            </p>
          </div>
        )}

        {/* Toast notice (snap-back, tab-switch pause, ...) */}
        <div aria-live="polite" className="pointer-events-none absolute inset-x-0 top-3 flex justify-center">
          {notice && <span className="animate-pop rounded-md bg-white/95 px-3 py-1.5 text-[12px] font-medium text-ink shadow">{notice}</span>}
        </div>

        {/* Control bar */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-3 pb-3 pt-8 text-white">
          {/* Seek bar: grey = total, light = watched (reachable), brand = current */}
          <div
            ref={trackRef}
            role="slider"
            tabIndex={0}
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(time)}
            aria-valuetext={`${fmt(time)} of ${fmt(duration)}${completed ? "" : `, watched up to ${fmt(maxWatched)}`}`}
            onKeyDown={onTrackKey}
            onPointerDown={(e) => {
              (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
              seekFromPointer(e.clientX);
            }}
            onPointerMove={(e) => {
              if (e.buttons === 1) seekFromPointer(e.clientX);
            }}
            className="relative mb-2 h-4 cursor-pointer touch-none"
          >
            <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-white/25" />
            <div className="absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-white/55" style={{ width: pct(maxWatched) }} />
            <div className="absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-brand" style={{ width: pct(time) }} />
            <div className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-brand" style={{ left: pct(time) }} />
          </div>

          <div className="flex items-center gap-1 text-[12px] sm:gap-2">
            <button onClick={togglePlay} className="rounded-full px-2 py-1 hover:bg-white/15" aria-label={playing ? "Pause" : "Play"}>
              {playing ? "❚❚" : "▶"}
            </button>
            <button onClick={() => seekTo(time - 10)} className="rounded-full px-2 py-1 hover:bg-white/15" aria-label="Rewind 10 seconds">
              ↺ 10
            </button>
            <span className="tabular-nums" aria-hidden>
              {fmt(time)} / {fmt(duration)}
            </span>
            <span className="ml-auto" />
            {!completed && <span className="hidden rounded bg-white/15 px-1.5 py-0.5 text-[11px] sm:inline">🔒 Forward skip locked</span>}
            <button onClick={() => setMuted((m) => !m)} className="rounded-full px-2 py-1 hover:bg-white/15" aria-label={muted ? "Unmute" : "Mute"} aria-pressed={muted}>
              {muted ? "🔇" : "🔊"}
            </button>
            <button onClick={toggleFullscreen} className="rounded-full px-2 py-1 hover:bg-white/15" aria-label={fullscreen ? "Exit full screen" : "Full screen"}>
              ⛶
            </button>
          </div>
        </div>
      </div>

      {/* Progress summary under the player */}
      <div className="flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line" role="progressbar" aria-label="Video watched" aria-valuenow={watchedPct} aria-valuemin={0} aria-valuemax={100}>
          <div className={`h-full rounded-full transition-all ${completed ? "bg-correct" : "bg-brand"}`} style={{ width: `${completed ? 100 : watchedPct}%` }} />
        </div>
        <span className={`text-[12px] font-medium tabular-nums ${completed ? "text-correct" : "text-ink-muted"}`}>{completed ? "✓ Watched" : `${watchedPct}% watched`}</span>
      </div>
    </div>
  );
}
