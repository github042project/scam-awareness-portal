"use client";
/**
 * Per-token course progress.
 *  • UI state lives in localStorage (key `pa:<token>`) so refreshes resume.
 *  • Server-known milestones (video done, quiz passed, lessons) are merged in
 *    on load, so progress survives switching devices.
 *  • `track()` writes analytics events to /api/events — the dashboard's
 *    single source of truth.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { EventType } from "./events";

export type Progress = {
  anatomyDone: boolean;
  videoDone: boolean;
  lessons: string[];
  games: Record<string, string>; // gameId → "score/total"
  quizBest: number | null;
  quizPassed: boolean;
};

export type ServerProgress = Pick<Progress, "videoDone" | "lessons" | "quizPassed" | "quizBest"> & {
  /** Server has a link_clicked event for this token, i.e. the course was started */
  started: boolean;
};

const EMPTY: Progress = { anatomyDone: false, videoDone: false, lessons: [], games: {}, quizBest: null, quizPassed: false };

type Ctx = {
  token: string;
  progress: Progress;
  ready: boolean;
  update: (patch: Partial<Progress> | ((p: Progress) => Partial<Progress>)) => void;
  /** Resolves once the server has the event (never rejects) */
  track: (type: EventType, value?: string) => Promise<void>;
};

const CourseCtx = createContext<Ctx | null>(null);

const pickProgress = ({ videoDone, lessons, quizPassed, quizBest }: ServerProgress) => ({ videoDone, lessons, quizPassed, quizBest });

export const storageKey = (token: string, suffix = "") => `pa:${token}${suffix}`;

/** Resume data is per video, so swapping the video in the admin starts fresh. */
export function videoStorageKey(token: string, src: string) {
  let h = 0;
  for (let i = 0; i < src.length; i++) h = (h * 31 + src.charCodeAt(i)) | 0;
  return storageKey(token, `:video:${(h >>> 0).toString(36)}`);
}

export function CourseProvider({ token, server, children }: { token: string; server: ServerProgress; children: React.ReactNode }) {
  const [progress, setProgress] = useState<Progress>({ ...EMPTY, ...pickProgress(server) });
  const [ready, setReady] = useState(false);

  // Hydrate from localStorage, merged with what the server already knows.
  useEffect(() => {
    // The server is the source of truth. If it has no record of this token
    // starting the course (fresh link, or the data was reset), anything saved
    // in this browser is stale, so drop it, including the video resume point.
    if (!server.started) {
      try {
        localStorage.removeItem(storageKey(token));
        // every per-video resume point for this token
        Object.keys(localStorage)
          .filter((k) => k.startsWith(storageKey(token, ":video")))
          .forEach((k) => localStorage.removeItem(k));
      } catch {}
    }
    let local: Partial<Progress> = {};
    try {
      local = JSON.parse(localStorage.getItem(storageKey(token)) || "{}");
    } catch {}
    setProgress({
      ...EMPTY,
      ...local,
      videoDone: Boolean(local.videoDone || server.videoDone),
      quizPassed: Boolean(local.quizPassed || server.quizPassed),
      quizBest: Math.max(local.quizBest ?? -1, server.quizBest ?? -1) >= 0 ? Math.max(local.quizBest ?? 0, server.quizBest ?? 0) : null,
      lessons: Array.from(new Set([...(local.lessons ?? []), ...server.lessons])),
    });
    setReady(true);
  }, [token, server]);

  useEffect(() => {
    if (ready) localStorage.setItem(storageKey(token), JSON.stringify(progress));
  }, [progress, ready, token]);

  const update = useCallback<Ctx["update"]>((patch) => {
    setProgress((p) => ({ ...p, ...(typeof patch === "function" ? patch(p) : patch) }));
  }, []);

  const track = useCallback<Ctx["track"]>(
    (type, value) => {
      // keepalive lets the request finish even if the user navigates away
      return fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, type, value }),
        keepalive: true,
      })
        .then(() => undefined)
        .catch(() => undefined);
    },
    [token],
  );

  const value = useMemo(() => ({ token, progress, ready, update, track }), [token, progress, ready, update, track]);
  return <CourseCtx.Provider value={value}>{children}</CourseCtx.Provider>;
}

export function useCourse() {
  const ctx = useContext(CourseCtx);
  if (!ctx) throw new Error("useCourse must be used inside <CourseProvider>");
  return ctx;
}
