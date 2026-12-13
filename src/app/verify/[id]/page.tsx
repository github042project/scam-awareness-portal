/**
 * Public certificate verification: /verify/<id>. Confirms a certificate is
 * genuine by showing its score and issue date — no personal data is stored or
 * shown, so nothing identifies the learner.
 */
import { BadgeCheck, ShieldAlert } from "lucide-react";
import { db } from "@/lib/db";
import { getContent } from "@/lib/content-store";
import { BrandLogo } from "@/components/BrandLogo";

export const dynamic = "force-dynamic";

export default async function VerifyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let cert: { id: string; score: number; issuedAt: Date } | null = null;
  try {
    cert = await db.certificate.findUnique({ where: { id }, select: { id: true, score: true, issuedAt: true } });
  } catch {
    cert = null;
  }
  const { org } = await getContent();
  const dateText = cert ? new Date(cert.issuedAt).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }) : "";

  return (
    <main className="learn mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <BrandLogo name={org.companyName} />
      {cert ? (
        <>
          <span className="grid h-14 w-14 place-items-center rounded-full bg-correct-soft text-correct"><BadgeCheck size={28} aria-hidden /></span>
          <h1 className="text-[20px] font-semibold">Valid certificate</h1>
          <p className="text-ink-muted">
            This is a genuine {org.companyName} security-awareness completion certificate.
          </p>
          <div className="w-full rounded-xl border border-line bg-surface p-4 text-left text-[14px]">
            <div className="flex justify-between py-1"><span className="text-ink-muted">Verification ID</span><span className="font-medium">{cert.id}</span></div>
            <div className="flex justify-between py-1"><span className="text-ink-muted">Score</span><span className="font-medium">{cert.score}%</span></div>
            <div className="flex justify-between py-1"><span className="text-ink-muted">Issued</span><span className="font-medium">{dateText}</span></div>
          </div>
          <p className="text-[12px] text-ink-muted">No personal data is stored with a certificate.</p>
        </>
      ) : (
        <>
          <span className="grid h-14 w-14 place-items-center rounded-full bg-canvas text-ink-muted"><ShieldAlert size={28} aria-hidden /></span>
          <h1 className="text-[20px] font-semibold">Certificate not found</h1>
          <p className="text-ink-muted">We couldn&apos;t find a certificate with that ID. Check the ID and try again.</p>
        </>
      )}
    </main>
  );
}
