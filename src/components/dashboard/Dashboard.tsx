"use client";
/**
 * Admin dashboard — training results
 * ==========================================================================
 * Pure presentation: receives a DashboardData snapshot (computed server-side
 * from Event rows in src/lib/stats.ts). Email sent / clicked / reported come
 * from the phishing tool, so everything here starts when a person lands on
 * the training:
 *   • headline cards + a plain-language "what this means" summary
 *   • donut: where trainees are now (stage)        — ordinal red ramp
 *   • donut: quiz results (score band)             — ordinal red ramp + gray
 *   • bars:  where people drop off (funnel)        — one hue
 *   • meter list: completion by department         — one hue
 *   • area:  started vs completed over time        — two ramp steps + legend
 *   • trainee table with CSV export and a PDF report per person
 */
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Award, CheckCircle2, Download, FileText, Hourglass, Lightbulb, Search, ShieldCheck, Target, Timer, Users } from "lucide-react";
import { STAGES, type DashboardData, type Stage, type UserRow } from "@/lib/stats";
import { insightLines } from "@/lib/insights";
import { PageHeader } from "../shell/PageHeader";

/**
 * Admin dashboard on a light background. Chart chrome stays light/muted; the
 * data marks use a colourful palette (like the reference dashboard). GREEN is
 * the "good/done" accent used for every progress bar; the stage ring runs
 * blue→amber→violet→green as people advance.
 */
const CHART = { axis: "#6B7280", grid: "#E6E6E8", stroke: "#FFFFFF", bar: "#14B8A6", ink: "#2A2A2A", cursor: "#F3F4F6", neutral: "#D1D5DB" };
const ACCENT = { blue: "#60A5FA", green: "#34D399", amber: "#FBBF24", violet: "#A78BFA", pink: "#F472B6", teal: "#2DD4BF", slate: "#94A3B8" };
/** Stage ring (ordinal: earliest → completed = green). */
const RAMP = [ACCENT.blue, ACCENT.amber, ACCENT.violet, ACCENT.green];
/** Over-time lines. */
const LINE = { started: ACCENT.blue, completed: ACCENT.green };
/** Score-band colours: greens get stronger as scores rise, grey for "not passed". */
const SCORE_RAMP = ["#A7F3D0", "#6EE7B7", "#34D399", "#10B981"];
function bandColors(data: DashboardData) {
  const ramp = SCORE_RAMP.slice(SCORE_RAMP.length - Math.max(1, data.scoreBands.length - 1));
  return data.scoreBands.map((b, i) => (b.band === "Not passed yet" ? CHART.neutral : ramp[Math.min(ramp.length - 1, i)]));
}
const axis = { fontSize: 11, fill: CHART.axis };
const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const fmtDateTime = (d: string) => new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const fmtDuration = (m: number | null) =>
  m === null ? "—" : m < 60 ? `${m} min` : m < 60 * 24 ? `${Math.round(m / 6) / 10} h` : `${Math.round(m / 144) / 10} days`;

/* ---------------------------------------------------------------- pieces */

/** Ease a whole number from 0 → target once on mount (respects reduced motion). */
function useCountUp(target: number, ms = 900) {
  const [n, setN] = useState(target);
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setN(target); return; }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    setN(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return n;
}

/** Count up the leading integer of a headline value ("80%", "12"); pass others through. */
function AnimatedValue({ value }: { value: string }) {
  const m = /^(\d+)(%?)$/.exec(value);
  const n = useCountUp(m ? Number(m[1]) : 0);
  if (!m) return <>{value}</>;
  return <>{n}{m[2]}</>;
}

/** One cell of the headline strip (cells sit in a single bordered card). */
function Stat({ label, value, sub, icon: Icon }: { label: string; value: string; sub?: string; icon: typeof Users }) {
  return (
    <div className="bg-surface px-4 py-3">
      <p className="flex items-center gap-1.5 text-[12px] font-medium text-ink-muted">
        <Icon size={13} aria-hidden /> {label}
      </p>
      <p className="mt-1 text-[22px] font-semibold leading-none tracking-tight tabular-nums"><AnimatedValue value={value} /></p>
      {sub && <p className="mt-1 text-[11.5px] text-ink-muted">{sub}</p>}
    </div>
  );
}

function ChartCard({ title, desc, children, className = "" }: { title: string; desc?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card p-4 ${className}`} aria-label={title}>
      <h2 className="text-[14px] font-semibold">{title}</h2>
      {desc && <p className="text-[12px] text-ink-muted">{desc}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

type TipRow = { name: string; value: number; color: string };
/** Shared tooltip: values in text ink; a swatch carries identity. */
function Tip({ active, payload, label, fmt }: {
  active?: boolean;
  payload?: { name?: string; value: number; color?: string; payload: Record<string, unknown> }[];
  label?: string;
  fmt?: (row: TipRow, data: Record<string, unknown>) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-line bg-surface px-2.5 py-1.5 text-[12px] shadow-md">
      {label && <p className="font-semibold">{/^d{4}-d{2}-d{2}$/.test(label) ? fmtDate(label) : label}</p>}
      {payload.map((p, i) => {
        const row = { name: String(p.name ?? ""), value: p.value, color: String(p.payload.color ?? p.color ?? p.payload.fill ?? CHART.bar) };
        return (
          <p key={i} className="flex items-center gap-2 text-ink">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: row.color }} />
            {fmt ? fmt(row, p.payload) : `${row.name}: ${row.value}`}
          </p>
        );
      })}
    </div>
  );
}

/** Donut + legend with counts and shares. Center shows the total. */
function Donut({ data, total, centerLabel }: { data: { name: string; count: number; pct: number; color: string }[]; total: number; centerLabel: string }) {
  if (!total) return <p className="py-12 text-center text-[12px] text-ink-muted">No trainees yet.</p>;
  return (
    <div className="grid items-center gap-5 sm:grid-cols-[160px_1fr]">
      <div className="relative mx-auto h-[160px] w-[160px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data.filter((d) => d.count > 0)}
              dataKey="count"
              nameKey="name"
              innerRadius={60}
              outerRadius={78}
              startAngle={90}
              endAngle={-270}
              stroke={CHART.stroke}
              strokeWidth={2}
              cornerRadius={4}
              isAnimationActive
              animationDuration={900}
            >
              {data.filter((d) => d.count > 0).map((d) => <Cell key={d.name} fill={d.color} />)}
            </Pie>
            <Tooltip content={<Tip fmt={(r, p) => `${r.name}: ${r.value} (${p.pct}%)`} />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-xl font-semibold leading-none tabular-nums">{total}</p>
            <p className="mt-0.5 text-[11px] text-ink-muted">{centerLabel}</p>
          </div>
        </div>
      </div>
      <ul className="divide-y divide-line">
        {data.map((d) => (
          <li key={d.name} className="flex items-center gap-2.5 py-1.5 text-[12.5px]">
            <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: d.color }} aria-hidden />
            <span className="flex-1">{d.name}</span>
            <span className="font-semibold tabular-nums">{d.count}</span>
            <span className="w-12 text-right text-ink-muted tabular-nums">{d.pct}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Two-letter avatar initials from a name, falling back to the token. */
function initials(name: string | null, token: string) {
  const s = (name ?? "").trim();
  if (s) return s.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return token.slice(0, 2).toUpperCase();
}

/** Overlapping avatar stack with a +N overflow, like the reference's participants column. */
function AvatarStack({ people }: { people: { name: string | null; token: string }[] }) {
  const shown = people.slice(0, 3);
  const extra = people.length - shown.length;
  return (
    <div className="flex items-center">
      {shown.map((p, i) => (
        <span
          key={p.token}
          className="grid h-6 w-6 place-items-center rounded-full border border-line bg-canvas text-[9px] font-semibold text-ink-muted"
          style={{ marginLeft: i ? -8 : 0, zIndex: shown.length - i }}
        >
          {initials(p.name, p.token)}
        </span>
      ))}
      {extra > 0 && <span className="ml-1.5 text-[11px] text-ink-muted tabular-nums">+{extra}</span>}
    </div>
  );
}

/** "Active Learning Programs"-style table: one row per department, with participants, progress and completed. */
function ProgramsTable({ data, className = "" }: { data: DashboardData; className?: string }) {
  const peopleByDept = useMemo(() => {
    const m = new Map<string, { name: string | null; token: string }[]>();
    for (const u of data.users) {
      const a = m.get(u.department) ?? [];
      a.push({ name: u.name, token: u.token });
      m.set(u.department, a);
    }
    return m;
  }, [data.users]);

  return (
    <section className={`card overflow-hidden ${className}`} aria-labelledby="programs-h">
      <div className="border-b border-line px-4 py-3">
        <h2 id="programs-h" className="text-[14px] font-semibold">Active groups</h2>
        <p className="text-[12px] text-ink-muted">Each department taking the training, with progress</p>
      </div>
      {data.byDepartment.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[460px] text-[12.5px]">
            <thead className="border-b border-line text-left text-[11px] font-medium text-ink-muted">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">Group</th>
                <th scope="col" className="px-3 py-2 font-medium">Participants</th>
                <th scope="col" className="px-3 py-2 font-medium">Progress</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">Completed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.byDepartment.map((d) => (
                <tr key={d.department} className="transition-colors hover:bg-canvas/60">
                  <td className="px-4 py-3 font-medium">{d.department}</td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1.5">
                      <AvatarStack people={peopleByDept.get(d.department) ?? []} />
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2" title={`${d.rate}% completed`}>
                      <span className="h-1.5 w-24 overflow-hidden rounded-full bg-line" aria-hidden>
                        <span className="dash-bar block h-full rounded-full bg-emerald-400 transition-all duration-700" style={{ width: `${Math.max(2, Math.min(100, d.rate))}%` }} />
                      </span>
                      <span className="tabular-nums text-ink-muted">{d.rate}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums"><strong>{d.completed}</strong><span className="text-ink-muted">/{d.trainees}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="px-4 py-12 text-center text-[12px] text-ink-muted">No trainees yet.</p>
      )}
    </section>
  );
}

/** A single labelled meter (image-1 "Team Performance" bar style). */
function Meter({ label, pct, right, title }: { label: string; pct: number; right: React.ReactNode; title?: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-[12.5px]" title={title}>
      <span className="truncate font-medium">{label}</span>
      <span className="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
        <span className="dash-bar block h-full rounded-full bg-emerald-400 transition-all duration-700" style={{ width: `${Math.max(2, Math.min(100, pct))}%` }} />
      </span>
      <span className="w-28 text-right tabular-nums">{right}</span>
    </div>
  );
}

/** Big overall-completion meter, like the "84%" bar in the reference. */
function OverallBar({ rate, completed, trainees }: { rate: number; completed: number; trainees: number }) {
  return (
    <div className="rounded-xl border border-line bg-canvas p-3">
      <div className="flex items-baseline justify-between">
        <p className="text-[12px] font-medium text-ink-muted">Overall completion</p>
        <p className="text-[18px] font-semibold tabular-nums leading-none">{rate}%</p>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-line" aria-hidden>
        <div className="dash-bar h-full rounded-full bg-emerald-400 transition-all duration-700" style={{ width: `${Math.max(2, Math.min(100, rate))}%` }} />
      </div>
      <p className="mt-1.5 text-[11.5px] text-ink-muted tabular-nums">{completed} of {trainees} finished the course</p>
    </div>
  );
}

/** Achievement-style milestone rows (image-1 "Achievements" card), from existing data. */
function Milestones({ data }: { data: DashboardData }) {
  const h = data.headline;
  const perfect = data.scoreBands.find((b) => b.band === "100%")?.count ?? 0;
  const reported = data.funnel.find((f) => /report/i.test(f.step))?.count ?? null;
  const rows: { icon: typeof Award; label: string; hint: string; n: number; d: number; color: string }[] = [
    { icon: CheckCircle2, label: "Completed the course", hint: "passed the quiz", n: h.completed, d: Math.max(1, h.trainees), color: ACCENT.green },
    { icon: Award, label: "Perfect quiz score", hint: "scored 100%", n: perfect, d: Math.max(1, h.completed || 1), color: ACCENT.amber },
    ...(reported !== null ? [{ icon: ShieldCheck, label: "Reported the phishing email", hint: "spotted and reported", n: reported, d: Math.max(1, h.trainees), color: ACCENT.blue }] : []),
    { icon: Hourglass, label: "Still in progress", hint: "not finished yet", n: h.inProgress, d: Math.max(1, h.trainees), color: ACCENT.violet },
  ];
  return (
    <section className="card p-4" aria-labelledby="milestones-h">
      <h2 id="milestones-h" className="flex items-center gap-1.5 text-[14px] font-semibold">
        <Target size={14} aria-hidden /> Milestones
      </h2>
      <p className="text-[12px] text-ink-muted">Key moments across everyone who started</p>
      <ul className="mt-3 space-y-3">
        {rows.map((r) => {
          const pct = Math.round((r.n / r.d) * 100);
          return (
            <li key={r.label} className="flex items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border" style={{ borderColor: `${r.color}55`, background: `${r.color}1f`, color: r.color }}><r.icon size={16} aria-hidden /></span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-[12.5px] font-medium">{r.label}</p>
                  <p className="shrink-0 text-[12px] tabular-nums"><strong>{r.n}</strong><span className="text-ink-muted">/{r.d}</span></p>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
                  <div className="dash-bar h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(2, Math.min(100, pct))}%`, background: r.color }} />
                </div>
                <p className="mt-0.5 text-[11px] text-ink-muted">{r.hint}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Auto-written summary so anyone can read the results without the charts. */
function Insights({ data }: { data: DashboardData }) {
  const lines = insightLines(data);
  return (
    <section className="card p-4" aria-labelledby="insights-h">
      <h2 id="insights-h" className="flex items-center gap-1.5 text-[14px] font-semibold">
        <Lightbulb size={14} className="text-brand" aria-hidden /> What this means
      </h2>
      <ul className="mt-2 space-y-1 text-[13px]">
        {lines.map((l) => (
          <li key={l} className="flex gap-2.5">
            <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-ink-muted" aria-hidden />
            {l}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------------------------------------------------------------- table */

const stageStyle: Record<Stage, string> = {
  "Just started": "border-line bg-canvas text-ink",
  "In the lessons": "border-brand/20 bg-brand-soft text-brand-dark",
  "Lessons done": "border-brand/20 bg-brand-soft text-brand-dark",
  Completed: "border-correct/20 bg-correct-soft text-correct",
};

const csvEsc = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const daysSince = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);

function toCsv(rows: UserRow[]) {
  const head = ["name", "token", "department", "stage", "progress_pct", "lessons_completed", "quiz_score", "started_at", "completed_at"];
  return [
    head.join(","),
    ...rows.map((r) => [r.name, r.token, r.department, r.stage, r.progress, r.lessons, r.score, r.startedAt, r.completedAt].map(csvEsc).join(",")),
  ].join("\n");
}

/** Reminder list: incomplete learners, with a training link to re-send. */
function toReminderCsv(rows: UserRow[]) {
  const origin = typeof location !== "undefined" ? location.origin : "";
  const head = ["department", "name", "token", "training_link", "days_since_start", "stage"];
  return [
    head.join(","),
    ...rows
      .filter((r) => r.score === null)
      .map((r) => [r.department, r.name, r.token, `${origin}/t/${r.token}`, daysSince(r.startedAt), r.stage].map(csvEsc).join(",")),
  ].join("\n");
}

function download(name: string, text: string) {
  const blob = new Blob([text], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

function TraineeTable({ users, lessonsTotal }: { users: UserRow[]; lessonsTotal: number }) {
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("");
  const [stage, setStage] = useState("");
  const [overdue, setOverdue] = useState(0); // 0 = off, else "started N+ days ago and not completed"
  const depts = useMemo(() => [...new Set(users.map((u) => u.department))].sort(), [users]);

  const needle = q.trim().toLowerCase();
  const rows = users.filter(
    (u) =>
      (!needle || u.token.toLowerCase().includes(needle) || (u.name ?? "").toLowerCase().includes(needle)) &&
      (!dept || u.department === dept) &&
      (!stage || u.stage === stage) &&
      (!overdue || (u.score === null && daysSince(u.startedAt) >= overdue)),
  );

  const today = new Date().toISOString().slice(0, 10);
  const exportCsv = () => download(`training-results-${today}.csv`, toCsv(rows));
  const exportReminders = () => download(`reminders-${today}.csv`, toReminderCsv(rows));
  const incomplete = rows.filter((u) => u.score === null).length;

  return (
    <section className="card overflow-hidden" aria-labelledby="users-h">
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
        <div className="mr-auto">
          <h2 id="users-h" className="text-[14px] font-semibold">
            Trainees <span className="font-normal text-ink-muted">{rows.length} of {users.length}</span>
          </h2>
          <p className="text-[12px] text-ink-muted">Everyone who opened the training. Download a PDF report for any person.</p>
        </div>
        <span className="relative">
          <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or token" aria-label="Search trainees" className="field w-48 !pl-7" />
        </span>
        <select value={dept} onChange={(e) => setDept(e.target.value)} aria-label="Department" className="field w-auto">
          <option value="">All departments</option>
          {depts.map((d) => <option key={d}>{d}</option>)}
        </select>
        <select value={stage} onChange={(e) => setStage(e.target.value)} aria-label="Stage" className="field w-auto">
          <option value="">All stages</option>
          {STAGES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={overdue} onChange={(e) => setOverdue(Number(e.target.value))} aria-label="Overdue" className="field w-auto" title="Started this long ago and not yet completed">
          <option value={0}>Any time</option>
          <option value={7}>Overdue 7+ days</option>
          <option value={14}>Overdue 14+ days</option>
          <option value={30}>Overdue 30+ days</option>
        </select>
        <button onClick={exportCsv} className="btn-ghost">
          <Download aria-hidden /> Export CSV
        </button>
        <button onClick={exportReminders} className="btn-ghost" disabled={!incomplete} title="CSV of not-yet-completed trainees and their training links, to send a reminder">
          <Download aria-hidden /> Reminder list{incomplete ? ` (${incomplete})` : ""}
        </button>
      </div>

      <div className="max-h-[560px] overflow-auto">
        <table className="w-full min-w-[820px] text-[12.5px]">
          <thead className="sticky top-0 z-10 border-b border-line bg-canvas text-left text-[11px] font-medium text-ink-muted">
            <tr>
              <th scope="col" className="px-4 py-2 font-medium">Trainee</th>
              <th scope="col" className="px-3 py-2 font-medium">Department</th>
              <th scope="col" className="px-3 py-2 font-medium">Stage</th>
              <th scope="col" className="px-3 py-2 font-medium">Progress</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Quiz</th>
              <th scope="col" className="px-3 py-2 font-medium">Started</th>
              <th scope="col" className="px-4 py-2 text-right font-medium">Report</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((u) => (
              <tr key={u.token} className="transition-colors hover:bg-canvas/70">
                <td className="px-4 py-2">
                  <p className="font-medium">{u.name ?? "—"}</p>
                  <p className="font-mono text-[11px] text-ink-muted">{u.token}</p>
                </td>
                <td className="px-3 py-2">{u.department}</td>
                <td className="px-3 py-2">
                  <span className={`whitespace-nowrap rounded border px-1.5 py-0.5 text-[11px] font-medium ${stageStyle[u.stage]}`}>{u.stage}</span>
                </td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2" title={`${u.lessons}/${lessonsTotal} lessons · quiz ${u.score !== null ? "passed" : "not passed"}`}>
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-line" aria-hidden>
                      <div className="h-full rounded-full bg-brand" style={{ width: `${u.progress}%` }} />
                    </div>
                    <span className="tabular-nums text-ink-muted">{u.progress}%</span>
                  </div>
                </td>
                <td className="px-3 py-2 text-right font-medium tabular-nums">{u.score !== null ? `${u.score}%` : <span className="font-normal text-ink-muted">—</span>}</td>
                <td className="whitespace-nowrap px-3 py-2 text-ink-muted">{fmtDateTime(u.startedAt)}</td>
                <td className="px-4 py-2 text-right">
                  <a
                    href={`/api/admin/report/${encodeURIComponent(u.token)}`}
                    className="inline-flex h-6 items-center gap-1 rounded-md border border-line bg-surface px-2 text-[11.5px] font-medium transition-colors hover:border-ink/25 hover:bg-canvas"
                    aria-label={`Download PDF report for ${u.name ?? u.token}`}
                  >
                    <FileText size={12} aria-hidden /> PDF
                  </a>
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-ink-muted">No trainees match these filters.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- page */

export function Dashboard({ data }: { data: DashboardData }) {
  const router = useRouter();
  const h = data.headline;
  const stageData = data.stages.map((s, i) => ({ name: s.stage, count: s.count, pct: s.pct, color: RAMP[i] }));
  const bands = bandColors(data);
  const scoreData = data.scoreBands.map((b, i) => ({ name: b.band, count: b.count, pct: b.pct, color: bands[i] }));
  const groupHref = (people: boolean) => {
    const q = new URLSearchParams();
    if (data.campaignId) q.set("campaign", data.campaignId);
    if (people) q.set("people", "1");
    const qs = q.toString();
    return `/api/admin/group-report${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="dash-stagger space-y-4">
      <PageHeader
        title="Training results"
        intro="How employees are doing in the awareness course. Email sent / clicked / reported figures come from your phishing tool."
        aside={
          <>
            <select
              value={data.campaignId ?? ""}
              onChange={(e) => router.push(e.target.value ? `/admin?campaign=${e.target.value}` : "/admin")}
              aria-label="Campaign"
              className="field w-auto max-w-[260px]"
            >
              <option value="">All campaigns</option>
              {data.campaigns.map((c) => (
                <option key={c.id} value={c.id}>{c.name} · {fmtDate(c.sentAt)}</option>
              ))}
            </select>
            <a href={groupHref(false)} download className="btn-ghost" title="Headline numbers, charts, departments and the list of trainees">
              <FileText aria-hidden /> Group report
            </a>
            <a href={groupHref(true)} download className="btn-primary" title="The group report followed by every trainee's individual report, in one file">
              <Download aria-hidden /> Group + every person
            </a>
          </>
        }
      />

      {/* Headline strip: one bordered card, hairline dividers between cells */}
      <div className="dash-fade grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border border-line bg-line sm:grid-cols-3 xl:grid-cols-6">
        <Stat icon={Users} label="Started training" value={String(h.trainees)} sub="opened the course" />
        <Stat icon={CheckCircle2} label="Completed" value={String(h.completed)} sub="passed the quiz" />
        <Stat icon={Award} label="Completion rate" value={`${h.completionRate}%`} sub="of those who started" />
        <Stat icon={Hourglass} label="Still in progress" value={String(h.inProgress)} sub="started, not finished" />
        <Stat icon={FileText} label="Average quiz score" value={h.avgScore !== null ? `${h.avgScore}%` : "—"} sub={`pass mark ${data.passMark}%`} />
        <Stat icon={Timer} label="Typical time to finish" value={fmtDuration(h.medianMinutes)} sub="median, start → pass" />
      </div>

      {/* Row 1: active-groups table (left) + training status overview (right) — reference top row */}
      <div className="grid gap-4 xl:grid-cols-5">
        <ProgramsTable data={data} className="xl:col-span-3" />
        <ChartCard title="Training status overview" desc="Where everyone who started is right now" className="xl:col-span-2">
          <Donut data={stageData} total={h.trainees} centerLabel="trainees" />
          <div className="mt-4">
            <OverallBar rate={h.completionRate} completed={h.completed} trainees={h.trainees} />
          </div>
        </ChartCard>
      </div>

      {/* Row 2: team performance (left) + achievements/milestones (right) — reference bottom row */}
      <div className="grid gap-4 xl:grid-cols-5">
        <ChartCard title="Team performance" desc="Completion rate by department, ranked" className="xl:col-span-3">
          {data.byDepartment.length ? (
            <ul className="space-y-2.5">
              {data.byDepartment.map((d) => (
                <Meter
                  key={d.department}
                  label={d.department}
                  pct={d.rate}
                  title={`${d.completed} of ${d.trainees} completed`}
                  right={<><strong>{d.rate}%</strong> <span className="text-ink-muted">({d.completed}/{d.trainees})</span></>}
                />
              ))}
            </ul>
          ) : (
            <p className="py-12 text-center text-[12px] text-ink-muted">No trainees yet.</p>
          )}
        </ChartCard>
        <div className="xl:col-span-2"><Milestones data={data} /></div>
      </div>

      <Insights data={data} />

      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard title="Quiz results" desc={`Best score per person (pass mark ${data.passMark}%)`}>
          <Donut data={scoreData} total={h.trainees} centerLabel="trainees" />
        </ChartCard>
        <ChartCard title="Where people drop off" desc="How many trainees reached each point (% of those who started)">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.funnel} layout="vertical" margin={{ left: 4, right: 64 }} barCategoryGap={10}>
              <CartesianGrid horizontal={false} stroke={CHART.grid} strokeDasharray="3 3" />
              <XAxis type="number" tick={axis} axisLine={false} tickLine={false} allowDecimals={false} />
              <YAxis type="category" dataKey="step" tick={axis} axisLine={false} tickLine={false} width={160} />
              <Tooltip cursor={{ fill: CHART.cursor }} content={<Tip fmt={(r, p) => `${r.value} trainees · ${p.pct}%`} />} />
              <Bar dataKey="count" name="Trainees" fill={CHART.bar} radius={[0, 4, 4, 0]} maxBarSize={16} animationDuration={900}>
                <LabelList dataKey="pct" position="right" formatter={(v) => `${v}%`} style={{ fontSize: 11, fill: CHART.ink, fontWeight: 600 }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard title="Training over time" desc="Running total of people who started and who completed the course">
        <div className="mb-1 flex gap-4 text-[12px] text-ink-muted" aria-hidden>
          <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: LINE.started }} /> Started</span>
          <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: LINE.completed }} /> Completed</span>
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={data.overTime} margin={{ top: 8, right: 16, bottom: 0 }}>
            <defs>
              <linearGradient id="g-started" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={LINE.started} stopOpacity={0.35} />
                <stop offset="100%" stopColor={LINE.started} stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="g-completed" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={LINE.completed} stopOpacity={0.35} />
                <stop offset="100%" stopColor={LINE.completed} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={CHART.grid} strokeDasharray="3 3" />
            <XAxis dataKey="date" tickFormatter={fmtDate} tick={axis} axisLine={{ stroke: CHART.grid }} tickLine={false} minTickGap={28} />
            <YAxis tick={axis} axisLine={false} tickLine={false} allowDecimals={false} width={32} />
            <Tooltip
              cursor={{ stroke: CHART.axis, strokeDasharray: "3 3" }}
              content={<Tip fmt={(r) => `${r.name}: ${r.value}`} />}
            />
            <Area type="monotone" dataKey="started" name="Started" stroke={LINE.started} strokeWidth={2} fill="url(#g-started)" activeDot={{ r: 4, stroke: CHART.stroke, strokeWidth: 2 }} />
            <Area type="monotone" dataKey="completed" name="Completed" stroke={LINE.completed} strokeWidth={2} fill="url(#g-completed)" activeDot={{ r: 4, stroke: CHART.stroke, strokeWidth: 2 }} />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <TraineeTable users={data.users} lessonsTotal={data.lessonsTotal} />
    </div>
  );
}
