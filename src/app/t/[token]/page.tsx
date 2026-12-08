"use client";
/** Landing / reveal: "Relax, this was a security test." Logs link_clicked once. */
import { useEffect, useRef } from "react";
import Link from "next/link";
import { useCourse } from "@/lib/progress";
import { Mascot } from "@/components/Mascot";
import { brand } from "@/config/brand";

export default function RevealPage() {
  const { token, track } = useCourse();
  const logged = useRef(false);

  useEffect(() => {
    if (logged.current) return;
    logged.current = true;
    track("link_clicked"); // server dedupes refreshes
  }, [track]);

  return (
    <div className="grid items-center gap-10 md:grid-cols-[1.2fr_1fr]">
      <section className="animate-pop">
        <span className="chip">🛡️ Security awareness exercise</span>
        <h1 className="mt-4 text-3xl font-bold leading-tight sm:text-5xl">
          Relax — this was a <span className="text-brand">security test</span> by {brand.companyName}.
        </h1>
        <p className="mt-4 text-lg text-ink-muted">
          Oops, you got hooked! 🎣 Don&apos;t worry — that email was a safe simulation from {brand.securityTeam}. Nothing
          bad happened, nothing was collected, and you&apos;re not in trouble.
        </p>
        <p className="mt-3 text-ink-muted">
          Real attackers send emails just like this every day. Take ~12 minutes to learn the tricks so the next one
          bounces right off you.
        </p>
        <ul className="mt-6 grid gap-2 text-sm sm:grid-cols-2">
          {["See the red flags you missed", "Watch a 5-minute explainer", "Play two quick games", "Pass a 10-question quiz & get a certificate"].map((t) => (
            <li key={t} className="flex items-center gap-2">
              <span aria-hidden className="grid h-5 w-5 place-items-center rounded-full bg-brand-soft text-xs text-brand-dark">✓</span>
              {t}
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={`/t/${token}/anatomy`} className="btn-primary px-7 py-3 text-lg">
            Start the course →
          </Link>
        </div>
        <p className="mt-6 text-xs text-ink-muted">
          🔒 This site will never ask for your password, OTP, card number or any personal details.
        </p>
      </section>
      <div className="flex justify-center">
        <div className="relative">
          <div aria-hidden className="absolute inset-0 -z-10 scale-110 rounded-full bg-brand-soft blur-2xl" />
          <Mascot mood="happy" size={260} className="animate-float" title="Kavach, the shield-detective mascot, waving hello" />
        </div>
      </div>
    </div>
  );
}
