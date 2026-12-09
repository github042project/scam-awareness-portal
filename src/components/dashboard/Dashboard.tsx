"use client";
/**
 * Admin dashboard
 * ==========================================================================
 * Pure presentation: receives a DashboardData snapshot (computed server-side
 * from Event rows in src/lib/stats.ts) and renders
 *   • headline stat cards
 *   • drop-off funnel (sent → clicked → video → quiz)
 *   • click rate by department (bar)
 *   • clicks over time (line)
 *   • filterable user table with CSV export
 *
 * Chart conventions: each chart is a single series in the brand color, thin
 * marks, recessive grid, hover tooltips; the card title names the series.
 */
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import type { DashboardData, UserRow, UserStatus } from "@/lib/stats";
import { brand } from "@/config/brand";
import { LayoutDashboard } from "lucide-react";
import { PageHeader } from "../shell/PageHeader";

const C = brand.colors;
const axis = { fontSize: 12, fill: C.inkMuted };
const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/* ---------------------------------------------------------------- cards */

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="card card-hover relative overflow-hidden p-4">
      <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand to-brand-dark opacity-80" />
      <p className="text-sm text-ink-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold tabular-nums">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-ink-muted">{sub}</p>}
    </div>
  );
}

function ChartCard({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="card p-5" aria-label={title}>
      <h2 className="font-semibold">{title}</h2>
      {desc && <p className="text-xs text-ink-muted">{desc}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** Shared tooltip: values in text ink, a small brand swatch carries identity. */
function Tip({ active, payload, label, fmt }: { active?: boolean; payload?: { value: number; payload: Record<string, unknown> }[]; label?: string; fmt: (v: number, row: Record<string, unknown>) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-sm shadow-md">
      <p className="font-semibold">{label}</p>
      <p className="flex items-center gap-2 text-ink">
        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: C.primary }} />
        {fmt(payload[0].value, payload[0].payload)}
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------- table */

const STATUSES: UserStatus[] = ["Not clicked", "Clicked", "Watching", "Video done", "Completed"];
const statusStyle: Record<UserStatus, string> = {
  "Not clicked": "bg-canvas text-ink",
  Clicked: "bg-brand-soft text-brand-dark",
  Watching: "bg-brand-soft text-brand-dark",
  "Video done": "bg-brand-soft text-brand-dark",
  Completed: "bg-correct-soft text-correct",
};

function toCsv(rows: UserRow[]) {
  const head = ["token", "department", "status", "clicked_at", "video_pct", "lessons_completed", "quiz_score", "reported"];
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [head.join(","), ...rows.map((r) => [r.token, r.department, r.status, r.clickedAt, r.videoPct, r.lessons, r.score, r.reported].map(esc).join(","))].join("\n");
}

function UserTable({ users }: { users: UserRow[] }) {
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("");
  const [status, setStatus] = useState("");
  const [reportedOnly, setReportedOnly] = useState(false);
  const depts = useMemo(() => [...new Set(users.map((u) => u.department))].sort(), [users]);

  const rows = users.filter(
    (u) =>
      (!q || u.token.toLowerCase().includes(q.toLowerCase())) &&
      (!dept || u.department === dept) &&
      (!status || u.status === status) &&
      (!reportedOnly || u.reported),
  );

  const exportCsv = () => {
    const blob = new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `phish-awareness-users-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const input = "rounded-xl border border-line bg-surface px-3 py-2 text-sm outline-none focus:border-brand";
  return (
    <section className="card p-5" aria-labelledby="users-h">
      <div className="flex flex-wrap items-end gap-3">
        <h2 id="users-h" className="mr-auto font-semibold">
          Employees <span className="font-normal text-ink-muted">({rows.length} of {users.length})</span>
        </h2>
        <label className="text-xs text-ink-muted">
          Token
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className={`${input} mt-1 block w-36`} />
        </label>
        <label className="text-xs text-ink-muted">
          Department
          <select value={dept} onChange={(e) => setDept(e.target.value)} className={`${input} mt-1 block`}>
            <option value="">All</option>
            {depts.map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
        <label className="text-xs text-ink-muted">
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${input} mt-1 block`}>
            <option value="">All</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input type="checkbox" checked={reportedOnly} onChange={(e) => setReportedOnly(e.target.checked)} className="accent-[var(--brand-primary)]" />
          Reported only
        </label>
        <button onClick={exportCsv} className="btn-primary px-4 py-2 text-sm">⬇ Export CSV</button>
      </div>

      <div className="mt-4 max-h-[480px] overflow-auto rounded-xl border border-line">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="sticky top-0 bg-canvas text-left text-xs uppercase tracking-wide text-ink-muted">
            <tr>
              <th scope="col" className="px-3 py-2">Token</th>
              <th scope="col" className="px-3 py-2">Department</th>
              <th scope="col" className="px-3 py-2">Video</th>
              <th scope="col" className="px-3 py-2 text-right">Score</th>
              <th scope="col" className="px-3 py-2">Status</th>
              <th scope="col" className="px-3 py-2">Reported</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.token} className="border-t border-line hover:bg-canvas/60">
                <td className="px-3 py-2 font-mono text-xs">{u.token}</td>
                <td className="px-3 py-2">{u.department}</td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-line" aria-hidden>
                      <div className="h-full rounded-full bg-brand" style={{ width: `${u.videoPct}%` }} />
                    </div>
                    <span className="tabular-nums">{u.videoPct}%</span>
                  </div>
                </td>
                <td className="px-3 py-2 text-right tabular-nums">{u.score !== null ? `${u.score}%` : "—"}</td>
                <td className="px-3 py-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${statusStyle[u.status]}`}>{u.status}</span>
                </td>
                <td className="px-3 py-2">{u.reported ? "✓ Yes" : <span className="text-ink-muted">—</span>}</td>
              </tr>
            ))}
            {!rows.length && (
              <tr><td colSpan={6} className="px-3 py-8 text-center text-ink-muted">No employees match these filters.</td></tr>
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

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="Phishing simulation dashboard"
        intro="All figures are computed live from the event log."
        icon={LayoutDashboard}
        aside={
        <label className="text-xs font-semibold text-white">
          Campaign
          <select
            value={data.campaignId ?? ""}
            onChange={(e) => router.push(e.target.value ? `/admin?campaign=${e.target.value}` : "/admin")}
            className="mt-1 block rounded-xl border-0 bg-white px-3 py-2 text-sm font-normal text-ink outline-none"
          >
            <option value="">All campaigns</option>
            {data.campaigns.map((c) => (
              <option key={c.id} value={c.id}>{c.name} · {fmtDate(c.sentAt)}</option>
            ))}
          </select>
        </label>
        }
      />

      <div className="stagger grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        <Stat label="Emails sent" value={String(h.sent)} />
        <Stat label="Clicked" value={String(h.clicked)} />
        <Stat label="Click rate" value={`${h.clickRate}%`} sub="clicked ÷ sent" />
        <Stat label="Course completed" value={String(h.completed)} sub="quiz passed" />
        <Stat label="Completion rate" value={`${h.completionRate}%`} sub="of those who clicked" />
        <Stat label="Reported" value={String(h.reported)} sub={`${h.reportRate}% of recipients`} />
        <Stat label="Avg quiz score" value={h.avgScore !== null ? `${h.avgScore}%` : "—"} sub="best attempt per person" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="Drop-off funnel" desc="Employees reaching each stage (% of emails sent)">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.funnel} layout="vertical" margin={{ left: 10, right: 70 }} barCategoryGap={6}>
              <CartesianGrid horizontal={false} stroke={C.border} strokeDasharray="3 3" />
              <XAxis type="number" tick={axis} axisLine={false} tickLine={false} allowDecimals={false} />
              <YAxis type="category" dataKey="stage" tick={axis} axisLine={false} tickLine={false} width={120} />
              <Tooltip cursor={{ fill: C.canvas }} content={<Tip fmt={(v, r) => `${v} employees · ${r.pct}% of sent`} />} />
              <Bar dataKey="count" fill={C.primary} radius={[0, 4, 4, 0]} maxBarSize={34}>
                <LabelList dataKey="pct" position="right" formatter={(v) => `${v}%`} style={{ fontSize: 12, fill: C.ink }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Click rate by department" desc="% of recipients in each department who clicked">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.byDepartment} margin={{ top: 16, right: 8, bottom: 8, left: 24 }}>
              <CartesianGrid vertical={false} stroke={C.border} strokeDasharray="3 3" />
              <XAxis dataKey="department" tick={{ ...axis, fontSize: 11 }} axisLine={{ stroke: C.border }} tickLine={false} interval={0} angle={-25} textAnchor="end" height={56} />
              <YAxis tick={axis} axisLine={false} tickLine={false} unit="%" domain={[0, 100]} width={44} />
              <Tooltip cursor={{ fill: C.canvas }} content={<Tip fmt={(v, r) => `${v}% clicked (${r.clicked}/${r.sent})`} />} />
              <Bar dataKey="clickRate" fill={C.primary} radius={[4, 4, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard title="Clicks over time" desc="New employees clicking the simulated link, per day since send">
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={data.clicksOverTime} margin={{ top: 8, right: 16, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={C.border} strokeDasharray="3 3" />
            <XAxis dataKey="date" tickFormatter={fmtDate} tick={axis} axisLine={{ stroke: C.border }} tickLine={false} minTickGap={24} />
            <YAxis tick={axis} axisLine={false} tickLine={false} allowDecimals={false} width={32} />
            <Tooltip
              cursor={{ stroke: C.inkMuted, strokeDasharray: "3 3" }}
              content={<Tip fmt={(v, r) => `${v} new clicks · ${r.cumulative} total`} />}
              labelFormatter={(l) => fmtDate(String(l))}
            />
            <Line type="monotone" dataKey="clicks" stroke={C.primary} strokeWidth={2} dot={{ r: 4, fill: C.primary, stroke: C.surface, strokeWidth: 2 }} activeDot={{ r: 6, stroke: C.surface, strokeWidth: 2 }} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <UserTable users={data.users} />
    </div>
  );
}
