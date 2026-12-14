"use client";
/**
 * Per-token course progress.
 *  • UI state lives in localStorage (key `pa:<token>`) so refreshes resume.
 *  • Server-known milestones (lessons done, quiz passed) are merged in on
 *    load, so progress survives switching devices.
 *  • `track()` writes analytics events to /api/events — the dashboard's
 *    single source of truth.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { EventType } from "./events";

export type Progress = {
  /** Slugs of finished lessons */
  lessons: string[];
  /** Screen the learner reached inside each lesson, so "Continue" resumes there */
  lessonStep: Record<string, number>;
  quizBest: number | null;
  quizPassed: boolean;
  /** Main-quiz attempts used so far (for the retake limit) */
  quizAttempts: number;
  /** Before/after knowledge tests (optional feature) */
  preDone: boolean;
  postDone: boolean;
  preScore: number | null;
  postScore: number | null;
};

export type ServerProgress = Pick<Progress, "lessons" | "quizPassed" | "quizBest"> & {
  /** Server has a link_clicked event for this token, i.e. the course was started */
  started: boolean;
  /** Resume point per lesson, from the server (merged with the local copy) */
  lessonStep?: Record<string, number>;
  /** Quiz attempts already recorded server-side */
  quizAttempts?: number;
  preDone?: boolean;
  postDone?: boolean;
  preScore?: number | null;
  postScore?: number | null;
};

const EMPTY: Progress = { lessons: [], lessonStep: {}, quizBest: null, quizPassed: false, quizAttempts: 0, preDone: false, postDone: false, preScore: null, postScore: null };

type Ctx = {
  token: string;
  progress: Progress;
  ready: boolean;
  update: (patch: Partial<Progress> | ((p: Progress) => Partial<Progress>)) => void;
  /** Resolves once the server has the event (never rejects) */
  track: (type: EventType, value?: string) => Promise<void>;
  /** Persist a lesson resume point + elapsed time to the server (never rejects) */
  saveProgress: (lessonSlug: string, reachedScreen: number, addTimeMs?: number) => void;
};

const CourseCtx = createContext<Ctx | null>(null);

export const storageKey = (token: string) => `pa:${token}`;

export function CourseProvider({ token, server, children }: { token: string; server: ServerProgress; children: React.ReactNode }) {
  const [progress, setProgress] = useState<Progress>({
    ...EMPTY,
    lessons: server.lessons,
    quizPassed: server.quizPassed,
    quizBest: server.quizBest,
    quizAttempts: server.quizAttempts ?? 0,
    preDone: server.preDone ?? false,
    postDone: server.postDone ?? false,
    preScore: server.preScore ?? null,
    postScore: server.postScore ?? null,
  });
  const [ready, setReady] = useState(false);

  // Hydrate from localStorage, merged with what the server already knows.
  useEffect(() => {
    // The server is the source of truth. If it has no record of this token
    // starting the course (fresh link, or the data was reset), anything saved
    // in this browser is stale, so drop it.
    if (!server.started) {
      try {
        localStorage.removeItem(storageKey(token));
      } catch {}
    }
    let local: Partial<Progress> = {};
    try {
      local = JSON.parse(localStorage.getItem(storageKey(token)) || "{}");
    } catch {}
    // Merge resume points: the furthest screen wins per lesson (local vs server).
    const localStep = local.lessonStep && typeof local.lessonStep === "object" ? local.lessonStep : {};
    const mergedStep: Record<string, number> = { ...(server.lessonStep ?? {}) };
    for (const [slug, n] of Object.entries(localStep)) {
      mergedStep[slug] = Math.max(mergedStep[slug] ?? 0, Number(n) || 0);
    }
    setProgress({
      lessonStep: mergedStep,
      quizPassed: Boolean(local.quizPassed || server.quizPassed),
      quizBest: Math.max(local.quizBest ?? -1, server.quizBest ?? -1) >= 0 ? Math.max(local.quizBest ?? 0, server.quizBest ?? 0) : null,
      lessons: Array.from(new Set([...(Array.isArray(local.lessons) ? local.lessons : []), ...server.lessons])),
      // Server is authoritative for attempts; fall back to the local copy.
      quizAttempts: server.quizAttempts ?? (typeof local.quizAttempts === "number" ? local.quizAttempts : 0),
      // Before/after tests — server authoritative.
      preDone: server.preDone ?? Boolean(local.preDone),
      postDone: server.postDone ?? Boolean(local.postDone),
      preScore: server.preScore ?? (typeof local.preScore === "number" ? local.preScore : null),
      postScore: server.postScore ?? (typeof local.postScore === "number" ? local.postScore : null),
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

  const saveProgress = useCallback<Ctx["saveProgress"]>(
    (lessonSlug, reachedScreen, addTimeMs = 0) => {
      try {
        void fetch("/api/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, lessonSlug, reachedScreen, addTimeMs }),
          keepalive: true,
        }).catch(() => undefined);
      } catch {}
    },
    [token],
  );

  const value = useMemo(() => ({ token, progress, ready, update, track, saveProgress }), [token, progress, ready, update, track, saveProgress]);
  return <CourseCtx.Provider value={value}>{children}</CourseCtx.Provider>;
}

export function useCourse() {
  const ctx = useContext(CourseCtx);
  if (!ctx) throw new Error("useCourse must be used inside <CourseProvider>");
  return ctx;
}

/**
 * A static, no-op course context for the admin "preview as a learner" pane.
 * It records nothing and touches no network/localStorage, so learner block
 * components (e.g. the video player) can render outside a real course.
 */
export function PreviewProvider({ children }: { children: React.ReactNode }) {
  const value: Ctx = useMemo(
    () => ({
      token: "preview",
      progress: EMPTY,
      ready: true,
      update: () => {},
      track: async () => {},
      saveProgress: () => {},
    }),
    [],
  );
  return <CourseCtx.Provider value={value}>{children}</CourseCtx.Provider>;
}
