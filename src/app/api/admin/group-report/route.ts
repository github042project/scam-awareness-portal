/**
 * GET /api/admin/group-report?campaign=<id>&people=1 → group training report as a PDF.
 *
 *  • campaign  optional; omitted = all campaigns (same as the dashboard selector)
 *  • people=1  append every trainee's individual report, each on new pages,
 *              so one file holds the group summary plus everyone's report
 *
 * Admin only. Drawing lives in src/lib/pdf-report.ts.
 */
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, isValidSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { getContent } from "@/lib/content-store";
import { getDashboardData } from "@/lib/stats";
import { drawGroupReport, drawPersonReport, finishReport, newReport, pdfResponseInit, slugify, sortedUsers, type ReportEvent } from "@/lib/pdf-report";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await isValidSession(req.cookies.get(ADMIN_COOKIE)?.value))) {
    return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  }
  const campaignParam = req.nextUrl.searchParams.get("campaign") || null;
  const withPeople = req.nextUrl.searchParams.get("people") === "1";

  const [data, content] = await Promise.all([getDashboardData(campaignParam), getContent()]);
  if (campaignParam && !data.campaigns.some((c) => c.id === campaignParam)) {
    return NextResponse.json({ error: "No such campaign." }, { status: 404 });
  }
  const campaignLabel = data.campaigns.find((c) => c.id === campaignParam)?.name ?? "All campaigns";

  const doc = newReport();
  drawGroupReport(doc, content, data, campaignLabel, withPeople);

  if (withPeople && data.users.length) {
    const tokens = data.users.map((u) => u.token);
    const [employees, events] = await Promise.all([
      db.employee.findMany({ where: { token: { in: tokens } }, include: { campaign: { select: { name: true } } } }),
      db.event.findMany({ where: { token: { in: tokens } }, orderBy: { createdAt: "asc" }, select: { token: true, type: true, value: true, createdAt: true } }),
    ]);
    const byToken = new Map<string, ReportEvent[]>();
    for (const e of events) {
      const list = byToken.get(e.token) ?? [];
      list.push(e);
      byToken.set(e.token, list);
    }
    const emp = new Map(employees.map((e) => [e.token, e]));
    for (const u of sortedUsers(data)) {
      const e = emp.get(u.token);
      if (!e) continue;
      doc.addPage();
      drawPersonReport(doc, content, {
        token: e.token,
        name: e.name,
        department: e.department,
        campaignName: e.campaign.name,
        events: byToken.get(e.token) ?? [],
      });
    }
  }

  const pdf = finishReport(doc, content);
  const name = `${withPeople ? "group-and-individual" : "group"}-training-report-${slugify(campaignLabel)}.pdf`;
  return new NextResponse(pdf, pdfResponseInit(name));
}
