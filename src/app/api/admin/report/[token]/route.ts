/**
 * GET /api/admin/report/<token> → one trainee's training report as a PDF.
 * Admin only. Drawing lives in src/lib/pdf-report.ts (shared with the group report).
 */
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, isValidSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { getContent } from "@/lib/content-store";
import { drawPersonReport, finishReport, newReport, pdfResponseInit, slugify } from "@/lib/pdf-report";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  if (!(await isValidSession(req.cookies.get(ADMIN_COOKIE)?.value))) {
    return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  }
  const { token } = await params;
  const [employee, content, events] = await Promise.all([
    db.employee.findUnique({ where: { token }, include: { campaign: true } }),
    getContent(),
    db.event.findMany({ where: { token }, orderBy: { createdAt: "asc" } }),
  ]);
  if (!employee) return NextResponse.json({ error: "No such trainee." }, { status: 404 });

  const doc = newReport();
  drawPersonReport(doc, content, {
    token: employee.token,
    name: employee.name,
    department: employee.department,
    campaignName: employee.campaign.name,
    events,
  });
  const pdf = finishReport(doc, content);
  return new NextResponse(pdf, pdfResponseInit(`training-report-${slugify(employee.name ?? employee.token)}.pdf`));
}
