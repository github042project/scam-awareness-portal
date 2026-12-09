import { getDashboardData } from "@/lib/stats";
import { Dashboard } from "@/components/dashboard/Dashboard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Phishing simulation" };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ campaign?: string }> }) {
  const { campaign } = await searchParams;
  const data = await getDashboardData(campaign || null);
  return <Dashboard data={data} />;
}
