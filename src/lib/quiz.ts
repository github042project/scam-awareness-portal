/**
 * Pure quiz helpers (shared by the player and unit-tested).
 */
import type { QuizQ } from "./content";

/** Fisher–Yates shuffle (returns a new array). */
export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** For a choice question, shuffle its options and move the answer index with them. */
export function shuffleOptions(q: QuizQ): QuizQ {
  if (q.kind !== "choice") return q;
  const order = shuffle(q.options.map((_, i) => i));
  return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
}

/**
 * Build one attempt from the question bank: a random `poolSize` subset (or all
 * when poolSize is 0), shuffled, with each choice question's options shuffled.
 */
export function buildAttempt(bank: QuizQ[], poolSize: number): QuizQ[] {
  const n = poolSize > 0 ? Math.min(poolSize, bank.length) : bank.length;
  return shuffle(bank).slice(0, n).map(shuffleOptions);
}

/** Score as a whole-number percentage. */
export function scorePercent(correct: number, total: number): number {
  return total ? Math.round((correct / total) * 100) : 0;
}
