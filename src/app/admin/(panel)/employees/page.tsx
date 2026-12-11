import { db } from "@/lib/db";
import { EmployeeImport } from "@/components/admin/EmployeeImport";

export const dynamic = "force-dynamic";
export const metadata = { title: "Employees · Admin" };

export default async function EmployeesPage() {
  const [campaigns, total, canSignIn] = await Promise.all([
    db.campaign.findMany({ orderBy: { sentAt: "desc" }, select: { id: true, name: true, _count: { select: { employees: true } } } }),
    db.employee.count(),
    db.employee.count({ where: { emailHash: { not: null } } }),
  ]);
  return (
    <EmployeeImport
      campaigns={campaigns.map((c) => ({ id: c.id, name: c.name, people: c._count.employees }))}
      total={total}
      canSignIn={canSignIn}
    />
  );
}
