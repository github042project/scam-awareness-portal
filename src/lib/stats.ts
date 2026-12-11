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

export const STAGES = ["Just started", "In the lessons", "Lessons done", "Completed"] as const;
export type Stage = (typeof STAGES)[number];

export type UserRow = {
  token: string;
  name: string | null;
  department: string;
  stage: Stage;
  startedAt: string;
  completedAt: string | null;
  lessons: number;
  score: number | null;
  /** Overall course progress 0–100: each lesson and the quiz count as one step */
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
    ...buildDashboard(employees, events, content.lessons.filter((l) => !l.hidden), content.quizPage.passMark),
  };
}

/** Pure reducer: employees + events → training dashboard numbers. */
export function buildDashboard(employees: Emp[], events: Ev[], lessonList: { slug: string; title: string }[], passMark: number) {
  const lessonsTotal = lessonList.length;
  const slugs = new Set(lessonList.map((l) => l.slug));
  const byToken = new Map<string, Ev[]>();
  for (const e of events) {
    const list = byToken.get(e.token);
    if (list) list.push(e);
    else byToken.set(e.token, [e]);
  }

  const users: UserRow[] = [];
  const lessonSets = new Map<string, Set<string>>();
  for (const emp of employees) {
    const evs = byToken.get(emp.token) ?? [];
    const start = evs.find((e) => e.type === "link_clicked");
    if (!start) continue; // never reached the training → the phishing tool's concern
    const passes = evs.filter((e) => e.type === "quiz_passed");
    const score = passes.length ? Math.max(...passes.map((e) => Number(e.value) || 0)) : null;
    // Only lessons that are still in the course count
    const done = new Set(evs.filter((e) => e.type === "lesson_completed" && e.value && slugs.has(e.value)).map((e) => e.value!));
    const lessons = done.size;
    const stage: Stage = score !== null ? "Completed" : lessons >= lessonsTotal ? "Lessons done" : lessons > 0 ? "In the lessons" : "Just started";
    const progress = Math.round(((lessons + (score !== null ? 1 : 0)) / (lessonsTotal + 1)) * 100);
    lessonSets.set(emp.token, done);
    users.push({
      ...emp,
      stage,
      startedAt: start.createdAt.toISOString(),
      completedAt: passes[0]?.createdAt.toISOString() ?? null,
      lessons,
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
    ...lessonList.map((l, i) => ({
      step: `Lesson ${i + 1}: ${l.title}`,
      count: users.filter((u) => lessonSets.get(u.token)?.has(l.slug)).length,
    })),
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
