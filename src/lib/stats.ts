/**
 * Dashboard aggregation. EVERY number is derived from Event rows at request
 * time — there are no stored counters. For very large campaigns, move these
 * reductions into SQL (GROUP BY token, type) — the output shape stays the same.
 *
 * To blend in GoPhish data later, see `README.md → GoPhish` — the idea is to
 * map GoPhish timeline entries onto the same {token, type, createdAt} shape
 * and feed them through `buildDashboard` alongside local events.
 */
import { db } from "./db";

export type UserStatus = "Not clicked" | "Clicked" | "Watching" | "Video done" | "Completed";

export type UserRow = {
  token: string;
  department: string;
  clickedAt: string | null;
  videoPct: number;
  lessons: number;
  score: number | null;
  reported: boolean;
  status: UserStatus;
};

export type DashboardData = {
  campaigns: { id: string; name: string; sentAt: string }[];
  campaignId: string | null;
  headline: {
    sent: number;
    clicked: number;
    clickRate: number;
    completed: number;
    completionRate: number; // of clickers
    reported: number;
    reportRate: number;
    avgScore: number | null;
  };
  funnel: { stage: string; count: number; pct: number }[];
  byDepartment: { department: string; sent: number; clicked: number; clickRate: number }[];
  clicksOverTime: { date: string; clicks: number; cumulative: number }[];
  users: UserRow[];
};

type Ev = { token: string; type: string; value: string | null; createdAt: Date };

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 1000) / 10 : 0);
const day = (d: Date) => d.toISOString().slice(0, 10);

export async function getDashboardData(campaignId?: string | null): Promise<DashboardData> {
  const campaigns = await db.campaign.findMany({ orderBy: { sentAt: "desc" } });
  const employees = await db.employee.findMany({
    where: campaignId ? { campaignId } : undefined,
    select: { token: true, department: true },
  });
  const events = await db.event.findMany({
    where: { token: { in: employees.map((e) => e.token) } },
    select: { token: true, type: true, value: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });
  const sentAt = campaignId ? campaigns.find((c) => c.id === campaignId)?.sentAt : campaigns.at(-1)?.sentAt;

  return {
    campaigns: campaigns.map((c) => ({ id: c.id, name: c.name, sentAt: c.sentAt.toISOString() })),
    campaignId: campaignId ?? null,
    ...buildDashboard(employees, events, sentAt ?? null),
  };
}

/** Pure reducer: employees + events → dashboard numbers. */
export function buildDashboard(employees: { token: string; department: string }[], events: Ev[], sentAt: Date | null) {
  const byToken = new Map<string, Ev[]>();
  for (const e of events) {
    const list = byToken.get(e.token);
    if (list) list.push(e);
    else byToken.set(e.token, [e]);
  }

  const users: UserRow[] = employees.map(({ token, department }) => {
    const evs = byToken.get(token) ?? [];
    const has = (t: string) => evs.some((e) => e.type === t);
    const click = evs.find((e) => e.type === "link_clicked");
    const videoDone = has("video_completed");
    const milestones = evs.filter((e) => e.type === "video_progress").map((e) => Number(e.value) || 0);
    const videoPct = videoDone ? 100 : milestones.length ? Math.max(...milestones) : 0;
    const scores = evs.filter((e) => e.type === "quiz_passed").map((e) => Number(e.value) || 0);
    const score = scores.length ? Math.max(...scores) : null;
    const status: UserStatus =
      score !== null ? "Completed" : videoDone ? "Video done" : videoPct > 0 ? "Watching" : click ? "Clicked" : "Not clicked";
    return {
      token,
      department,
      clickedAt: click ? click.createdAt.toISOString() : null,
      videoPct,
      lessons: new Set(evs.filter((e) => e.type === "lesson_completed").map((e) => e.value)).size,
      score,
      reported: has("phish_reported"),
      status,
    };
  });

  const count = (type: string) => new Set(events.filter((e) => e.type === type).map((e) => e.token)).size;
  const sent = count("email_sent");
  const clicked = count("link_clicked");
  const videoStarted = new Set(events.filter((e) => e.type === "video_progress" || e.type === "video_completed").map((e) => e.token)).size;
  const videoCompleted = count("video_completed");
  const completed = count("quiz_passed");
  const reported = count("phish_reported");
  const scored = users.filter((u) => u.score !== null);

  const funnel = [
    { stage: "Sent", count: sent },
    { stage: "Clicked", count: clicked },
    { stage: "Video started", count: videoStarted },
    { stage: "Video completed", count: videoCompleted },
    { stage: "Quiz passed", count: completed },
  ].map((f) => ({ ...f, pct: pct(f.count, sent) }));

  const depts = new Map<string, { sent: number; clicked: number }>();
  for (const u of users) {
    const d = depts.get(u.department) ?? { sent: 0, clicked: 0 };
    d.sent += 1;
    if (u.clickedAt) d.clicked += 1;
    depts.set(u.department, d);
  }
  const byDepartment = [...depts.entries()]
    .map(([department, d]) => ({ department, ...d, clickRate: pct(d.clicked, d.sent) }))
    .sort((a, b) => b.clickRate - a.clickRate);

  // Daily first-clicks from campaign send date through today (zero-filled)
  const clicksPerDay = new Map<string, number>();
  for (const u of users) if (u.clickedAt) clicksPerDay.set(u.clickedAt.slice(0, 10), (clicksPerDay.get(u.clickedAt.slice(0, 10)) ?? 0) + 1);
  const clicksOverTime: DashboardData["clicksOverTime"] = [];
  if (sentAt) {
    let cumulative = 0;
    const end = day(new Date());
    for (let d = new Date(day(sentAt)); day(d) <= end; d.setUTCDate(d.getUTCDate() + 1)) {
      const clicks = clicksPerDay.get(day(d)) ?? 0;
      cumulative += clicks;
      clicksOverTime.push({ date: day(d), clicks, cumulative });
    }
  }

  return {
    headline: {
      sent,
      clicked,
      clickRate: pct(clicked, sent),
      completed,
      completionRate: pct(completed, clicked),
      reported,
      reportRate: pct(reported, sent),
      avgScore: scored.length ? Math.round(scored.reduce((s, u) => s + (u.score ?? 0), 0) / scored.length) : null,
    },
    funnel,
    byDepartment,
    clicksOverTime,
    users,
  };
}
