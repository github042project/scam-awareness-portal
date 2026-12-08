import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { Mascot } from "@/components/Mascot";
import { brand } from "@/config/brand";

/** Root: employees always arrive via /t/[token]; this is just a friendly stop. */
export default function Home() {
  return (
    <main id="main" className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-5 p-6 text-center">
      <BrandLogo />
      <Mascot mood="happy" size={140} />
      <h1 className="text-3xl font-bold">Security Awareness Academy</h1>
      <p className="text-ink-muted">
        This site hosts {brand.securityTeam}&apos;s phishing-awareness course. Please use the personal link from your
        training email to begin.
      </p>
      <Link href="/admin" className="text-sm font-medium text-brand underline-offset-4 hover:underline">
        Admin dashboard →
      </Link>
    </main>
  );
}
