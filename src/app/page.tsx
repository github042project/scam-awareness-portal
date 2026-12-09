import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { Mascot } from "@/components/Mascot";
import { getContent } from "@/lib/content-store";

export const dynamic = "force-dynamic";

/** Root: employees always arrive via /t/[token]; this is just a friendly stop. */
export default async function Home() {
  const { org } = await getContent();
  return (
    <main id="main" className="grid min-h-screen place-items-center p-6">
      <div className="card animate-rise flex max-w-xl flex-col items-center gap-5 p-10 text-center shadow-xl">
        <BrandLogo name={org.companyName} />
        <Mascot mood="happy" size={140} className="animate-float" />
        <h1 className="text-3xl font-bold">Security Awareness Academy</h1>
        <p className="text-ink-muted">
          This site hosts {org.securityTeam}&apos;s phishing-awareness course. Please use the personal link from your
          training email to begin.
        </p>
        <Link href="/admin" className="text-sm font-medium text-brand underline-offset-4 hover:underline">
          Admin dashboard →
        </Link>
      </div>
    </main>
  );
}
