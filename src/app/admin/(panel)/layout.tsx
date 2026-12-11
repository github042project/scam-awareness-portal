import { db } from "@/lib/db";
import { getContent } from "@/lib/content-store";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

/** Shared frame for every signed-in admin page (dashboard + content editor). */
export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const [content, demo] = await Promise.all([
    getContent(),
    // A token to preview the course with (seeded demo first, else any employee)
    db.employee.findMany({ where: { token: { in: ["demo2", "demo"] } }, select: { token: true } })
      .then((rows) => rows.find((r) => r.token === "demo2") ?? rows[0] ?? db.employee.findFirst({ select: { token: true } }))
      .catch(() => null),
  ]);
  return (
    <AdminShell companyName={content.org.companyName} previewToken={demo?.token ?? null} sectionLabels={content.sectionLabels}>
      {children}
    </AdminShell>
  );
}
