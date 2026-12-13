import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { SignInForm } from "@/components/learn/SignInForm";
import { LearnBackground } from "@/components/learn/LearnBackground";
import { SoundToggle, UiSounds } from "@/components/learn/UiSounds";
import { getContent } from "@/lib/content-store";
import { db } from "@/lib/db";
import { LEARNER_COOKIE } from "@/lib/email-hash";
import { signToken } from "@/lib/access-token";

export const dynamic = "force-dynamic";

/**
 * Learner sign-in. Employees enter their work email, or open the personal
 * link from their training email (/t/[token]), which still works as before.
 * Someone who already signed in on this browser goes straight to their path.
 */
export default async function SignInPage() {
  const remembered = (await cookies()).get(LEARNER_COOKIE)?.value;
  if (remembered) {
    const employee = await db.employee.findUnique({ where: { token: remembered }, select: { token: true } });
    if (employee) redirect(`/t/${signToken(employee.token) ?? employee.token}`);
  }

  const { org } = await getContent();
  return (
    <div className="learn flex min-h-screen flex-col">
      <LearnBackground />
      <UiSounds />
      <header className="sticky top-0 z-20 border-b border-line bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-5">
          <BrandLogo name={org.companyName} />
          <div className="-mr-2"><SoundToggle /></div>
        </div>
      </header>

      <main id="main" className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center px-5 py-12">
        <p className="text-[13px] font-medium text-ink-muted">Phishing awareness</p>
        <h1 className="mt-2 text-[22px] font-semibold leading-tight tracking-tight">Sign in to your training</h1>
        <p className="mt-2 text-ink-muted">Four short lessons and a quiz. About 20 minutes.</p>

        <SignInForm />

        <p className="mt-10 text-center text-[13px] text-ink-muted">
          Security team?{" "}
          <Link href="/admin" className="font-medium text-ink underline-offset-4 hover:underline">
            Admin console
          </Link>
        </p>
      </main>

      <footer className="px-5 pb-8 text-center text-[12px] text-ink-muted">
        Authorised security-awareness training by {org.securityTeam}.
      </footer>
    </div>
  );
}
