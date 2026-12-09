/**
 * Dashboard aggregation — TRAINING results only.
 *
 * Who received / clicked / reported the simulated email is tracked by the
 * phishing tool (e.g. GoPhish), so this dashboard deliberately starts at the
 * moment someone lands on the training: everyone counted here is a "trainee"
 * (has a link_clicked event). EVERY number is derived from Event rows at
 * request time — there are no stored counters.
 */
import { db } from "./db";
import { getContent } from "./content-store";

export const STAGES = ["Just started", "Watching video", "Video done", "Completed"] as const;
export type Stage = (typeof STAGES)[number];

export type UserRow = {
  token: string;
  name: string | null;
  department: string;
  stage: Stage;
  startedAt: string;
  completedAt: string | null;
  videoPct: number;
  lessons: number;
  games: number;
  score: number | null;
  /** Overall course progress 0–100 (video, lessons, games, quiz weighted equally) */
  progress: number;
};

export type DashboardData = {
  campaigns: { id: string; name: string; sentAt: string }[];
  campaignId: string | null;
  passMark: number;
  lessonsTotal: number;
  headline: {
    trainees: number;
    completed: number;
    completionRate: number;
    inProgress: number;
    avgScore: number | null;
    medianMinutes: number | null;
  };
  stages: { stage: Stage; count: number; pct: number }[];
  scoreBands: { band: string; count: number; pct: number }[];
  funnel: { step: string; count: number; pct: number }[];
  byDepartment: { department: string; trainees: number; completed: number; rate: number }[];
  overTime: { date: string; started: number; completed: number }[];
  users: UserRow[];
};

type Ev = { token: string; type: string; value: string | null; createdAt: Date };
type Emp = { token: string; name: string | null; department: string };

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 1000) / 10 : 0);
const day = (d: Date) => d.toISOString().slice(0, 10);

export async function getDashboardData(campaignId?: string | null): Promise<DashboardData> {
  const [campaigns, content] = await Promise.all([db.campaign.findMany({ orderBy: { sentAt: "desc" } }), getContent()]);
  const employees = await db.employee.findMany({
    where: campaignId ? { campaignId } : undefined,
    select: { token: true, name: true, department: true },
  });
  const events = await db.event.findMany({
    where: { token: { in: employees.map((e) => e.token) } },
    select: { token: true, type: true, value: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });
  return {
    campaigns: campaigns.map((c) => ({ id: c.id, name: c.name, sentAt: c.sentAt.toISOString() })),
    campaignId: campaignId ?? null,
    ...buildDashboard(employees, events, content.lessons.length, content.quizPage.passMark),
  };
}

/** Pure reducer: employees + events → training dashboard numbers. */
export function buildDashboard(employees: Emp[], events: Ev[], lessonsTotal: number, passMark: number) {
  const byToken = new Map<string, Ev[]>();
  for (const e of events) {
    const list = byToken.get(e.token);
    if (list) list.push(e);
    else byToken.set(e.token, [e]);
  }

  const users: UserRow[] = [];
  for (const emp of employees) {
    const evs = byToken.get(emp.token) ?? [];
    const start = evs.find((e) => e.type === "link_clicked");
    if (!start) continue; // never reached the training → the phishing tool's concern
    const videoDone = evs.some((e) => e.type === "video_completed");
    const milestones = evs.filter((e) => e.type === "video_progress").map((e) => Number(e.value) || 0);
    const videoPct = videoDone ? 100 : milestones.length ? Math.max(...milestones) : 0;
    const passes = evs.filter((e) => e.type === "quiz_passed");
    const score = passes.length ? Math.max(...passes.map((e) => Number(e.value) || 0)) : null;
    const lessons = new Set(evs.filter((e) => e.type === "lesson_completed").map((e) => e.value)).size;
    const games = new Set(evs.filter((e) => e.type === "game_played").map((e) => e.value?.split(":")[0])).size;
    const stage: Stage = score !== null ? "Completed" : videoDone ? "Video done" : videoPct > 0 ? "Watching video" : "Just started";
    const progress = Math.round(
      ((videoPct / 100 + Math.min(1, lessons / Math.max(1, lessonsTotal)) + Math.min(1, games / 2) + (score !== null ? 1 : 0)) / 4) * 100,
    );
    users.push({
      ...emp,
      stage,
      startedAt: start.createdAt.toISOString(),
      completedAt: passes[0]?.createdAt.toISOString() ?? null,
      videoPct,
      lessons,
      games,
      score,
      progress,
    });
  }

  const trainees = users.length;
  const completedUsers = users.filter((u) => u.score !== null);
  const completed = completedUsers.length;

  const stages = STAGES.map((stage) => {
    const count = users.filter((u) => u.stage === stage).length;
    return { stage, count, pct: pct(count, trainees) };
  });

  // Quiz results: score bands for those who passed, plus "not passed yet"
  const bands = [
    { band: `${passMark}–89%`, lo: passMark, hi: 89 },
    { band: "90–99%", lo: Math.max(90, passMark), hi: 99 },
    { band: "100%", lo: 100, hi: 100 },
  ].filter((b) => b.lo <= b.hi);
  const scoreBands = [
    ...bands.map((b) => {
      const count = completedUsers.filter((u) => u.score! >= b.lo && u.score! <= b.hi).length;
      return { band: b.band, count, pct: pct(count, trainees) };
    }),
    { band: "Not passed yet", count: trainees - completed, pct: pct(trainees - completed, trainees) },
  ];

  const funnel = [
    { step: "Started training", count: trainees },
    { step: "Watched half the video", count: users.filter((u) => u.videoPct >= 50).length },
    { step: "Finished the video", count: users.filter((u) => u.videoPct >= 100).length },
    { step: "Read every lesson", count: users.filter((u) => u.lessons >= lessonsTotal).length },
    { step: "Played a game", count: users.filter((u) => u.games > 0).length },
    { step: "Passed the quiz", count: completed },
  ].map((f) => ({ ...f, pct: pct(f.count, trainees) }));

  const depts = new Map<string, { trainees: number; completed: number }>();
  for (const u of users) {
    const d = depts.get(u.department) ?? { trainees: 0, completed: 0 };
    d.trainees += 1;
    if (u.score !== null) d.completed += 1;
    depts.set(u.department, d);
  }
  const byDepartment = [...depts.entries()]
    .map(([department, d]) => ({ department, ...d, rate: pct(d.completed, d.trainees) }))
    .sort((a, b) => b.rate - a.rate || b.trainees - a.trainees);

  // Cumulative started vs completed per day, zero-filled to today
  const overTime: DashboardData["overTime"] = [];
  if (users.length) {
    const first = users.reduce((m, u) => (u.startedAt < m ? u.startedAt : m), users[0].startedAt);
    const end = day(new Date());
    for (let d = new Date(first.slice(0, 10)); day(d) <= end; d.setUTCDate(d.getUTCDate() + 1)) {
      const key = day(d);
      overTime.push({
        date: key,
        started: users.filter((u) => u.startedAt.slice(0, 10) <= key).length,
        completed: users.filter((u) => u.completedAt && u.completedAt.slice(0, 10) <= key).length,
      });
    }
  }

  const durations = completedUsers
    .map((u) => (new Date(u.completedAt!).getTime() - new Date(u.startedAt).getTime()) / 60000)
    .filter((m) => m >= 0)
    .sort((a, b) => a - b);
  const medianMinutes = durations.length ? Math.round(durations[Math.floor(durations.length / 2)]) : null;

  return {
    passMark,
    lessonsTotal,
    headline: {
      trainees,
      completed,
      completionRate: pct(completed, trainees),
      inProgress: trainees - completed,
      avgScore: completed ? Math.round(completedUsers.reduce((s, u) => s + u.score!, 0) / completed) : null,
      medianMinutes,
    },
    stages,
    scoreBands,
    funnel,
    byDepartment,
    overTime,
    users: users.sort((a, b) => b.startedAt.localeCompare(a.startedAt)),
  };
}
