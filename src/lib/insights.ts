/**
 * Plain-language takeaways and chart colours shared by the admin dashboard
 * and the PDF reports, so both always say the same thing.
 * Pure: imports types only, safe for client components.
 */
import type { DashboardData } from "./stats";

/** Ordinal greyscale ramp (light → dark = further along); matches the site's black/white/grey palette. */
export const RAMP = ["#B9BBC0", "#86888F", "#55575D", "#1F2024"];
/** Faint grey for "Not passed yet" — reads as empty/incomplete. */
export const NEUTRAL = "#DADBDF";

export const stageColors = (data: DashboardData) => data.stages.map((_, i) => RAMP[i]);
export const bandColors = (data: DashboardData) => {
  const ramp = RAMP.slice(RAMP.length - (data.scoreBands.length - 1));
  return data.scoreBands.map((b, i) => (b.band === "Not passed yet" ? NEUTRAL : ramp[i]));
};

export function insightLines(data: DashboardData): string[] {
  const h = data.headline;
  if (!h.trainees) return ["Nobody has opened the training yet. Results will appear here as soon as people start."];
  const lines = [`${h.completed} of the ${h.trainees} people who opened the training have finished it (${h.completionRate}%).`];
  let drop = { from: "", to: "", n: 0 };
  for (let i = 1; i < data.funnel.length; i++) {
    const n = data.funnel[i - 1].count - data.funnel[i].count;
    if (n > drop.n) drop = { from: data.funnel[i - 1].step, to: data.funnel[i].step, n };
  }
  if (drop.n > 0) lines.push(`The biggest drop-off is between "${drop.from}" and "${drop.to}": ${drop.n} ${drop.n === 1 ? "person" : "people"} stopped there.`);
  const depts = data.byDepartment.filter((d) => d.trainees >= 2);
  if (depts.length >= 2) {
    const best = depts[0];
    const worst = depts[depts.length - 1];
    if (best.rate !== worst.rate) lines.push(`${best.department} leads with ${best.rate}% completion; ${worst.department} needs a nudge at ${worst.rate}%.`);
  }
  if (h.avgScore !== null) {
    const perfect = data.scoreBands.find((b) => b.band === "100%")?.count ?? 0;
    lines.push(`People who passed scored ${h.avgScore}% on average${perfect ? `, and ${perfect} got a perfect score` : ""}.`);
  }
  if (h.inProgress) lines.push(`${h.inProgress} ${h.inProgress === 1 ? "person is" : "people are"} still part-way through. A friendly reminder email could help them finish.`);
  return lines;
}

export function fmtMinutes(m: number | null): string {
  if (m === null) return "-";
  if (m < 1) return "Under 1 min";
  if (m < 60) return `${m} min`;
  if (m < 1440) return `${(m / 60).toFixed(1).replace(/\.0$/, "")} h`;
  return `${(m / 1440).toFixed(1).replace(/\.0$/, "")} days`;
}
