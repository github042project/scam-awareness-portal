import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { Mascot } from "@/components/Mascot";
import { getContent } from "@/lib/content-store";

export const dynamic = "force-dynamic";

/** Root: employees always arrive via /t/[token]; this is just a friendly stop. */
export default async function Home() {
  const { org } = await getContent();
  return (
    <main id="main" className="compact grid min-h-screen place-items-center p-6">
      <div className="card flex max-w-md flex-col items-center gap-3 p-7 text-center">
        <BrandLogo name={org.companyName} />
        <Mascot mood="happy" size={80} />
        <h1 className="text-xl font-semibold tracking-tight">Security Awareness Academy</h1>
        <p className="text-ink-muted">
          This site hosts {org.securityTeam}&apos;s phishing-awareness course. Please use the personal link from your
          training email to begin.
        </p>
        <Link href="/admin" className="text-[12.5px] font-medium text-brand-dark underline-offset-4 hover:underline">
          Admin dashboard →
        </Link>
      </div>
    </main>
  );
}
