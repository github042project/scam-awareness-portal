import { getDashboardData } from "@/lib/stats";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { BrandLogo } from "@/components/BrandLogo";
import { logout } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Phishing simulation" };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ campaign?: string }> }) {
  const { campaign } = await searchParams;
  const data = await getDashboardData(campaign || null);
  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <BrandLogo />
          <form action={logout}>
            <button className="btn-ghost px-4 py-1.5 text-sm">Sign out</button>
          </form>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-7xl px-4 py-6">
        <Dashboard data={data} />
      </main>
    </div>
  );
}
