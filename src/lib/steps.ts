import type { Progress } from "./progress";

export type StepKey = "welcome" | "anatomy" | "video" | "lessons" | "games" | "quiz" | "certificate";

export const STEPS: { key: StepKey; label: string; path: string }[] = [
  { key: "welcome", label: "Welcome", path: "" },
  { key: "anatomy", label: "Email anatomy", path: "/anatomy" },
  { key: "video", label: "Video", path: "/video" },
  { key: "lessons", label: "Lessons", path: "/lessons" },
  { key: "games", label: "Games", path: "/games" },
  { key: "quiz", label: "Quiz", path: "/quiz" },
  { key: "certificate", label: "Certificate", path: "/certificate" },
];

/** Gating: everything after the video needs it watched; the certificate needs a pass. */
export function isLocked(key: StepKey, p: Progress) {
  if (key === "certificate") return !p.quizPassed;
  if (key === "lessons" || key === "games" || key === "quiz") return !p.videoDone;
  return false;
}

export function isDone(key: StepKey, p: Progress, totalLessons: number) {
  switch (key) {
    case "welcome": return true;
    case "anatomy": return p.anatomyDone;
    case "video": return p.videoDone;
    case "lessons": return p.lessons.length >= totalLessons;
    case "games": return Object.keys(p.games).length >= 2;
    case "quiz": return p.quizPassed;
    case "certificate": return false;
  }
}
