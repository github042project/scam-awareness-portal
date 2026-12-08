/**
 * Event vocabulary. Every dashboard number is an aggregation over Event rows
 * with one of these types — there are no stored counters anywhere.
 */
export const EVENT_TYPES = [
  "email_sent", //       simulation email delivered (seed / GoPhish import)
  "link_clicked", //     employee opened /t/[token]
  "video_progress", //   value = furthest % watched (25 / 50 / 75 milestones)
  "video_completed", //  watched 100% of the training video
  "lesson_completed", // value = lesson slug
  "game_played", //      value = "gameId:score/total"
  "quiz_passed", //      value = score percentage
  "phish_reported", //   employee reported the simulated email (mail plugin / GoPhish)
] as const;

export type EventType = (typeof EVENT_TYPES)[number];

/** Types the employee-facing site is allowed to log through /api/events. */
export const CLIENT_EVENT_TYPES: readonly EventType[] = [
  "link_clicked",
  "video_progress",
  "video_completed",
  "lesson_completed",
  "game_played",
  "quiz_passed",
];

/**
 * Types that should only ever be recorded once per token (or once per
 * token+value). Duplicate posts — e.g. a page refresh — are ignored.
 */
export const DEDUPED_TYPES: readonly EventType[] = [
  "link_clicked",
  "video_completed",
  "lesson_completed",
  "video_progress",
  "phish_reported",
];

export function isEventType(t: unknown): t is EventType {
  return typeof t === "string" && (EVENT_TYPES as readonly string[]).includes(t);
}
