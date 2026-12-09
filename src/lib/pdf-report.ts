/**
 * PDF training reports (server only), built with jsPDF from the same Event rows
 * the dashboard uses, so the PDFs always match the dashboard.
 *
 *  • drawPersonReport → one trainee: summary, course steps, lessons, activity log
 *  • drawGroupReport  → a whole campaign (or all campaigns): headline numbers,
 *                       takeaways, donut charts, drop-off, departments, trainee list
 *  • finishReport     → confidential footer + "Page x of y" on every page
 *
 * A combined file is simply the group report followed by drawPersonReport for
 * each trainee, each starting on a new page.
 *
 * Training data only: email sent / clicked / reported belong to the phishing tool.
 */
import { jsPDF } from "jspdf";
import { autoTable, type UserOptions } from "jspdf-autotable";
import { brand } from "@/config/brand";
import type { CourseContent } from "@/lib/content";
import type { DashboardData } from "@/lib/stats";
import { bandColors, fmtMinutes, insightLines, stageColors } from "@/lib/insights";

const TZ = "Asia/Kolkata";
const c = brand.colors;
const M = 16; // page margin (mm)

export const when = (d: Date | string) =>
  new Date(d).toLocaleString("en-IN", { timeZone: TZ, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const dateOnly = (d: Date | string) => new Date(d).toLocaleDateString("en-IN", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" });

/** The built-in PDF font only covers Latin-1: swap smart punctuation, drop emoji. */
export const clean = (s: string) =>
  s
    .replace(/[–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, "...")
    .replace(/→/g, "->")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "")
    .replace(/\s+/g, " ")
    .trim();

export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "report";

const GAME_NAMES: Record<string, string> = { "phish-or-legit": "Phish or Legit?", "spot-the-flags": "Spot the Red Flags" };

export type ReportEvent = { type: string; value: string | null; createdAt: Date };
export type ReportPerson = { token: string; name: string | null; department: string; campaignName: string; events: ReportEvent[] };

export function newReport() {
  return new jsPDF({ unit: "mm", format: "a4" });
}

/* ------------------------------------------------------------ shared pieces */

const tableStyle: Partial<UserOptions> = {
  theme: "grid",
  margin: { left: M, right: M, bottom: 18, top: 18 },
  styles: { font: "helvetica", fontSize: 9.5, cellPadding: 2.6, textColor: c.ink, lineColor: c.border, lineWidth: 0.2 },
  headStyles: { fillColor: c.ink, textColor: "#FFFFFF", fontStyle: "bold" },
  alternateRowStyles: { fillColor: c.canvas },
};

/** A tiny layout cursor: tracks y, breaks pages before headings, follows tables. */
function flow(doc: jsPDF, startY: number) {
  const H = doc.internal.pageSize.getHeight();
  const f = {
    y: startY,
    /** Start a new page if fewer than `need` mm are left. */
    ensure(need: number) {
      if (f.y + need > H - 20) {
        doc.addPage();
        f.y = 20;
      }
    },
    heading(text: string, sub?: string) {
      f.ensure(sub ? 40 : 35);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(c.ink);
      doc.text(text, M, f.y);
      doc.setFont("helvetica", "normal");
      if (sub) {
        doc.setFontSize(8.5);
        doc.setTextColor(c.inkMuted);
        doc.text(clean(sub), M, f.y + 4.5);
        f.y += 4.5;
      }
      f.y += 3;
    },
    afterTable() {
      f.y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
    },
  };
  return f;
}

function header(doc: jsPDF, content: CourseContent, subtitle: string) {
  const W = doc.internal.pageSize.getWidth();
  doc.setFillColor(c.primary);
  doc.rect(0, 0, W, 34, "F");
  doc.setFillColor(c.primaryDark);
  doc.rect(0, 34, W, 1.5, "F");
  doc.setTextColor("#FFFFFF");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(clean(`${content.org.companyName} Security Academy`), M, 15);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(clean(subtitle), M, 23);
  doc.setFontSize(9);
  doc.text(clean(`Generated ${when(new Date())} IST`), W - M, 23, { align: "right" });
}

function tiles(doc: jsPDF, y: number, items: [string, string][], perRow = 4) {
  const W = doc.internal.pageSize.getWidth();
  const gap = 4;
  const tw = (W - 2 * M - gap * (perRow - 1)) / perRow;
  items.forEach(([label, value], i) => {
    const x = M + (i % perRow) * (tw + gap);
    const yy = y + Math.floor(i / perRow) * 26;
    doc.setFillColor(c.primarySoft);
    doc.roundedRect(x, yy, tw, 22, 3, 3, "F");
    doc.setFillColor(c.primary);
    doc.rect(x, yy, tw, 1.2, "F");
    doc.setFont("helvetica", "normal");
    doc.setTextColor(c.inkMuted);
    doc.setFontSize(8.5);
    doc.text(clean(label), x + 4, yy + 8);
    doc.setTextColor(c.ink);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(clean(value), x + 4, yy + 17);
    doc.setFont("helvetica", "normal");
  });
  return y + Math.ceil(items.length / perRow) * 26 + 2;
}

function bar(doc: jsPDF, x: number, y: number, w: number, h: number, pct: number, color: string = c.primary) {
  doc.setFillColor(c.border);
  doc.roundedRect(x, y, w, h, h / 2, h / 2, "F");
  if (pct > 0) {
    doc.setFillColor(color);
    doc.roundedRect(x, y, Math.max(h, (w * Math.min(100, pct)) / 100), h, h / 2, h / 2, "F");
  }
}

/**
 * Donut chart: each slice is a fan of thin triangles, white seams separate
 * slices, and a white disc cuts the hole. Total sits in the middle.
 */
function donut(doc: jsPDF, cx: number, cy: number, r: number, slices: { value: number; color: string }[], total: number, centerLabel: string) {
  const sum = slices.reduce((a, s) => a + s.value, 0);
  if (!sum) {
    doc.setFillColor(c.border);
    doc.circle(cx, cy, r, "F");
  } else {
    let a = -Math.PI / 2;
    const step = Math.PI / 90; // 2°
    for (const s of slices) {
      if (!s.value) continue;
      const end = a + (s.value / sum) * Math.PI * 2;
      doc.setFillColor(s.color);
      doc.setDrawColor(s.color);
      doc.setLineWidth(0.15); // hides hairline seams between triangles
      for (let t = a; t < end; t += step) {
        const t2 = Math.min(end, t + step);
        doc.triangle(cx, cy, cx + r * Math.cos(t), cy + r * Math.sin(t), cx + r * Math.cos(t2), cy + r * Math.sin(t2), "FD");
      }
      a = end;
    }
    // white seams between slices
    if (slices.filter((s) => s.value).length > 1) {
      doc.setDrawColor("#FFFFFF");
      doc.setLineWidth(0.7);
      let b = -Math.PI / 2;
      for (const s of slices) {
        if (!s.value) continue;
        doc.line(cx, cy, cx + r * Math.cos(b), cy + r * Math.sin(b));
        b += (s.value / sum) * Math.PI * 2;
      }
    }
  }
  doc.setFillColor("#FFFFFF");
  doc.circle(cx, cy, r * 0.6, "F");
  doc.setTextColor(c.ink);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(String(total), cx, cy + 1, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(c.inkMuted);
  doc.text(centerLabel, cx, cy + 5.5, { align: "center" });
}

function legend(doc: jsPDF, x: number, y: number, w: number, rows: { label: string; count: number; pct: number; color: string }[]) {
  rows.forEach((r, i) => {
    const yy = y + i * 6.5;
    doc.setFillColor(r.color);
    doc.roundedRect(x, yy - 2.8, 3.2, 3.2, 0.6, 0.6, "F");
    doc.setFontSize(9);
    doc.setTextColor(c.ink);
    doc.text(clean(r.label), x + 5.5, yy);
    doc.setFont("helvetica", "bold");
    doc.text(String(r.count), x + w - 18, yy, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setTextColor(c.inkMuted);
    doc.text(`${r.pct}%`, x + w, yy, { align: "right" });
  });
}

/* ------------------------------------------------------------ one person */

/** Draws one trainee's report starting at the top of the current page. */
export function drawPersonReport(doc: jsPDF, content: CourseContent, p: ReportPerson) {
  const W = doc.internal.pageSize.getWidth();
  const events = p.events;
  const of = (t: string) => events.filter((e) => e.type === t);
  const started = of("link_clicked")[0];
  const videoDoneEv = of("video_completed")[0];
  const videoPct = videoDoneEv ? 100 : Math.max(0, ...of("video_progress").map((e) => Number(e.value) || 0));
  const lessonDone = new Map<string, Date>();
  for (const e of of("lesson_completed")) if (e.value && !lessonDone.has(e.value)) lessonDone.set(e.value, e.createdAt);
  const games = new Map<string, { score: string; at: Date }>();
  for (const e of of("game_played")) {
    const [id, score] = (e.value ?? "").split(":");
    if (id) games.set(id, { score, at: e.createdAt }); // latest attempt
  }
  const passes = of("quiz_passed");
  const best = passes.length ? Math.max(...passes.map((e) => Number(e.value) || 0)) : null;
  const lessons = content.lessons;
  const lessonsRead = lessons.filter((l) => lessonDone.has(l.slug)).length;
  const progress = started
    ? Math.round(((videoPct / 100 + lessonsRead / Math.max(1, lessons.length) + Math.min(1, games.size / 2) + (best !== null ? 1 : 0)) / 4) * 100)
    : 0;
  const status = best !== null ? "Completed" : started ? "In progress" : "Not started";
  const minutes = best !== null && started ? Math.round((passes[0].createdAt.getTime() - started.createdAt.getTime()) / 60000) : null;

  header(doc, content, "Phishing-awareness training report");

  // Person + status pill
  let y = 50;
  doc.setTextColor(c.ink);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text(clean(p.name ?? "Unnamed trainee"), M, y);
  const pillColor = status === "Completed" ? c.correct : status === "In progress" ? c.primary : c.inkMuted;
  doc.setFontSize(10);
  const pw = doc.getTextWidth(status) + 10;
  doc.setFillColor(pillColor);
  doc.roundedRect(W - M - pw, y - 6, pw, 8, 4, 4, "F");
  doc.setTextColor("#FFFFFF");
  doc.text(status, W - M - pw / 2, y - 0.8, { align: "center" });

  y += 8;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  const facts: [string, string][] = [
    ["Department", p.department],
    ["Campaign", p.campaignName],
    ["Reference", p.token],
    ["Started training", started ? `${when(started.createdAt)} IST` : "Not yet"],
  ];
  facts.forEach(([k, v], i) => {
    const x = M + (i % 2) * ((W - 2 * M) / 2);
    const yy = y + Math.floor(i / 2) * 6;
    doc.setTextColor(c.inkMuted);
    doc.text(`${k}:`, x, yy);
    doc.setTextColor(c.ink);
    doc.text(clean(v), x + 30, yy);
  });
  y += 16;

  y = tiles(doc, y, [
    ["Overall progress", `${progress}%`],
    ["Training video", `${videoPct}% watched`],
    ["Lessons", `${lessonsRead} of ${lessons.length}`],
    ["Best quiz score", best !== null ? `${best}%` : "Not passed"],
  ]);
  bar(doc, M, y, W - 2 * M, 3, progress);
  const f = flow(doc, y + 12);

  // Course steps
  f.heading("Course steps");
  const game = (id: string) => games.get(id);
  const lastLesson = [...lessonDone.values()].sort((a, b) => b.getTime() - a.getTime())[0];
  autoTable(doc, {
    ...tableStyle,
    startY: f.y,
    head: [["Step", "Result", "When"]],
    body: [
      ["Opened the training", started ? "Yes" : "No", started ? when(started.createdAt) : "-"],
      ["Training video", videoDoneEv ? "Watched to the end" : `${videoPct}% watched`, videoDoneEv ? when(videoDoneEv.createdAt) : "-"],
      ["Lessons", `${lessonsRead} of ${lessons.length} completed`, lastLesson ? when(lastLesson) : "-"],
      ["Game: Phish or Legit?", game("phish-or-legit") ? `Scored ${game("phish-or-legit")!.score}` : "Not played", game("phish-or-legit") ? when(game("phish-or-legit")!.at) : "-"],
      ["Game: Spot the Red Flags", game("spot-the-flags") ? `Found ${game("spot-the-flags")!.score} red flags` : "Not played", game("spot-the-flags") ? when(game("spot-the-flags")!.at) : "-"],
      ["Final quiz", best !== null ? `Passed - best score ${best}% (pass mark ${content.quizPage.passMark}%)` : "Not passed yet", passes[0] ? when(passes[0].createdAt) : "-"],
      ["Time to complete", fmtMinutes(minutes), ""],
    ].map((r) => r.map(clean)),
    columnStyles: { 0: { fontStyle: "bold", cellWidth: 52 }, 2: { cellWidth: 44 } },
  });
  f.afterTable();

  // Lessons
  f.heading("Lessons");
  autoTable(doc, {
    ...tableStyle,
    startY: f.y,
    head: [["#", "Lesson", "Completed", "When"]],
    body: lessons.map((l, i) => {
      const at = lessonDone.get(l.slug);
      return [String(i + 1), clean(l.title), at ? "Yes" : "-", at ? when(at) : "-"];
    }),
    columnStyles: { 0: { cellWidth: 10 }, 2: { cellWidth: 24 }, 3: { cellWidth: 44 } },
    didParseCell: (d) => {
      if (d.section === "body" && d.column.index === 2 && d.cell.raw === "Yes") {
        d.cell.styles.textColor = c.correct;
        d.cell.styles.fontStyle = "bold";
      }
    },
  });
  f.afterTable();

  // Activity log
  const describe = (type: string, value: string | null) => {
    switch (type) {
      case "link_clicked": return "Opened the training";
      case "video_progress": return `Watched ${value}% of the video`;
      case "video_completed": return "Finished the training video";
      case "lesson_completed": return `Completed lesson: ${lessons.find((l) => l.slug === value)?.title ?? value}`;
      case "game_played": {
        const [id, score] = (value ?? "").split(":");
        return `Played ${GAME_NAMES[id] ?? id} - scored ${score}`;
      }
      case "quiz_passed": return `Passed the quiz with ${value}%`;
      default: return null; // email sent / reported come from the phishing tool
    }
  };
  const log = events.map((e) => ({ at: e.createdAt, what: describe(e.type, e.value) })).filter((e) => e.what);
  f.heading("Activity log");
  autoTable(doc, {
    ...tableStyle,
    startY: f.y,
    head: [["Date & time (IST)", "Activity"]],
    body: log.length ? log.map((e) => [when(e.at), clean(e.what!)]) : [["-", "No training activity recorded yet."]],
    columnStyles: { 0: { cellWidth: 48 } },
  });
}

/* ------------------------------------------------------------ whole group */

/** Draws the group summary starting at the top of the current page. */
export function drawGroupReport(doc: jsPDF, content: CourseContent, data: DashboardData, campaignLabel: string, withPeople: boolean) {
  const W = doc.internal.pageSize.getWidth();
  const h = data.headline;
  header(doc, content, "Group training report");

  let y = 50;
  doc.setTextColor(c.ink);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text(clean(campaignLabel), M, y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(c.inkMuted);
  const campaign = data.campaigns.find((x) => x.id === data.campaignId);
  const meta = [
    campaign ? `Email sent ${dateOnly(campaign.sentAt)}` : `${data.campaigns.length} campaign${data.campaigns.length === 1 ? "" : "s"}`,
    `${h.trainees} trainee${h.trainees === 1 ? "" : "s"}`,
    `Pass mark ${data.passMark}%`,
  ];
  doc.text(clean(meta.join("   |   ")), M, y + 7);
  doc.setFontSize(8.5);
  doc.text("Counts only people who opened the training link. Email sent / clicked / reported figures come from the phishing tool.", M, y + 12.5);
  y += 20;

  y = tiles(
    doc,
    y,
    [
      ["Started training", String(h.trainees)],
      ["Completed", String(h.completed)],
      ["Completion rate", `${h.completionRate}%`],
      ["Still in progress", String(h.inProgress)],
      ["Average quiz score", h.avgScore !== null ? `${h.avgScore}%` : "-"],
      ["Typical time to finish", fmtMinutes(h.medianMinutes)],
    ],
    3,
  );

  // What this means
  const lines = insightLines(data).map(clean);
  doc.setFontSize(9.5);
  const wrapped = lines.map((l) => doc.splitTextToSize(l, W - 2 * M - 14) as string[]);
  const boxH = 12 + wrapped.reduce((a, w) => a + w.length * 4.6 + 1.6, 0);
  doc.setFillColor(c.canvas);
  doc.roundedRect(M, y, W - 2 * M, boxH, 3, 3, "F");
  doc.setFillColor(c.primary);
  doc.rect(M, y, 1.5, boxH, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(c.ink);
  doc.text("What this means", M + 6, y + 7);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  let ly = y + 13;
  for (const w of wrapped) {
    doc.setFillColor(c.primary);
    doc.circle(M + 7.5, ly - 1.2, 0.8, "F");
    doc.text(w, M + 11, ly);
    ly += w.length * 4.6 + 1.6;
  }
  y += boxH + 10;

  // Two donuts side by side
  const f = flow(doc, y);
  const colW = (W - 2 * M - 8) / 2;
  const sc = stageColors(data);
  const bc = bandColors(data);
  const charts = [
    {
      title: "Where trainees are now",
      sub: "Each person's furthest stage in the course",
      rows: data.stages.map((s, i) => ({ label: s.stage, count: s.count, pct: s.pct, color: sc[i] })),
      center: "trainees",
    },
    {
      title: "Quiz results",
      sub: `Best score per person (pass mark ${data.passMark}%)`,
      rows: data.scoreBands.map((b, i) => ({ label: b.band, count: b.count, pct: b.pct, color: bc[i] })),
      center: "trainees",
    },
  ];
  // Donut on top, legend rows underneath across the full card width
  const cardH = 62 + Math.max(...charts.map((ch) => ch.rows.length)) * 6.5;
  f.ensure(cardH + 4);
  charts.forEach((ch, i) => {
    const x = M + i * (colW + 8);
    doc.setDrawColor(c.border);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, f.y, colW, cardH, 3, 3, "S");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(c.ink);
    doc.text(ch.title, x + 5, f.y + 8);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(c.inkMuted);
    doc.text(clean(ch.sub), x + 5, f.y + 12.5);
    donut(doc, x + colW / 2, f.y + 36, 18, ch.rows.map((r) => ({ value: r.count, color: r.color })), h.trainees, ch.center);
    legend(doc, x + 8, f.y + 63, colW - 16, ch.rows);
  });
  f.y += cardH + 10;

  // Drop-off
  f.heading("Where people drop off", "How many trainees reached each step (% of those who started)");
  f.ensure(data.funnel.length * 8 + 6);
  f.y += 3;
  const labelW = 48;
  const barW = W - 2 * M - labelW - 28;
  for (const s of data.funnel) {
    doc.setFontSize(9);
    doc.setTextColor(c.ink);
    doc.text(clean(s.step), M, f.y + 3.4);
    bar(doc, M + labelW, f.y, barW, 4.6, s.pct);
    doc.setFont("helvetica", "bold");
    doc.text(String(s.count), M + labelW + barW + 4, f.y + 3.4);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(c.inkMuted);
    doc.text(`${s.pct}%`, W - M, f.y + 3.4, { align: "right" });
    f.y += 8;
  }
  f.y += 6;

  // Departments, with a drawn meter in the last column
  f.heading("Completion by department", "Share of each department's trainees who passed the quiz");
  autoTable(doc, {
    ...tableStyle,
    startY: f.y,
    head: [["Department", "Trainees", "Completed", "Rate", ""]],
    body: data.byDepartment.map((d) => [clean(d.department), String(d.trainees), String(d.completed), `${d.rate}%`, ""]),
    columnStyles: { 1: { halign: "right", cellWidth: 22 }, 2: { halign: "right", cellWidth: 24 }, 3: { halign: "right", cellWidth: 20, fontStyle: "bold" }, 4: { cellWidth: 60 } },
    didDrawCell: (d) => {
      if (d.section === "body" && d.column.index === 4) {
        const rate = data.byDepartment[d.row.index]?.rate ?? 0;
        bar(doc, d.cell.x + 3, d.cell.y + d.cell.height / 2 - 1.5, d.cell.width - 6, 3, rate);
      }
    },
  });
  f.afterTable();

  // Everyone
  const users = sortedUsers(data);
  f.heading(`All trainees (${users.length})`, withPeople ? "Each person's full report follows on the next pages." : undefined);
  autoTable(doc, {
    ...tableStyle,
    startY: f.y,
    styles: { ...tableStyle.styles, fontSize: 8.5, cellPadding: 2 },
    head: [["Trainee", "Department", "Stage", "Progress", "Quiz", "Started"]],
    body: users.map((u) => [
      `${clean(u.name ?? "Unnamed")}\n${u.token}`,
      clean(u.department),
      u.stage,
      `${u.progress}%`,
      u.score !== null ? `${u.score}%` : "-",
      dateOnly(u.startedAt),
    ]),
    columnStyles: { 3: { halign: "right", cellWidth: 20 }, 4: { halign: "right", cellWidth: 16 }, 5: { cellWidth: 26 } },
    didParseCell: (d) => {
      if (d.section === "body" && d.column.index === 0) d.cell.styles.fontStyle = "bold";
      if (d.section === "body" && d.column.index === 2 && d.cell.raw === "Completed") {
        d.cell.styles.textColor = c.correct;
        d.cell.styles.fontStyle = "bold";
      }
    },
  });
}

/** Group table and combined-file order: department, then name. */
export function sortedUsers(data: DashboardData) {
  return [...data.users].sort(
    (a, b) => a.department.localeCompare(b.department) || (a.name ?? a.token).localeCompare(b.name ?? b.token),
  );
}

/* ------------------------------------------------------------ finishing */

export function finishReport(doc: jsPDF, content: CourseContent) {
  const W = doc.internal.pageSize.getWidth();
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    const H = doc.internal.pageSize.getHeight();
    doc.setDrawColor(c.border);
    doc.setLineWidth(0.2);
    doc.line(M, H - 12, W - M, H - 12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(c.inkMuted);
    doc.text(clean(`Confidential - ${content.org.securityTeam} - internal security-awareness use only`), M, H - 7);
    doc.text(`Page ${i} of ${pages}`, W - M, H - 7, { align: "right" });
  }
  return Buffer.from(doc.output("arraybuffer"));
}

export function pdfResponseInit(filename: string): ResponseInit {
  return {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  };
}
