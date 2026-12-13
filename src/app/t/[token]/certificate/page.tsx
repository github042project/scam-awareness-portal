"use client";
/** Completion certificate: learner names themselves, downloads a PDF. */
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Award, Download, ShieldCheck } from "lucide-react";
import { LmsShell } from "@/components/learn/LmsShell";
import { useCourse } from "@/lib/progress";
import { useContent } from "@/lib/content-context";
import { downloadCertificatePdf } from "@/lib/certificate-pdf";

type Cert = { id: string | null; score: number; issuedAt: string };

export default function CertificatePage() {
  const router = useRouter();
  const { token, progress, ready } = useCourse();
  const content = useContent();
  const base = `/t/${token}`;

  const [name, setName] = useState("");
  const [cert, setCert] = useState<Cert | null>(null);
  const [loading, setLoading] = useState(true);

  // Only passers can get a certificate.
  useEffect(() => {
    if (ready && !progress.quizPassed) router.replace(base);
  }, [ready, progress.quizPassed, router, base]);

  useEffect(() => {
    if (!ready || !progress.quizPassed) return;
    let live = true;
    fetch("/api/certificate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (live && d) setCert({ id: d.id ?? null, score: d.score, issuedAt: d.issuedAt }); })
      .catch(() => undefined)
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [ready, progress.quizPassed, token]);

  const dateText = cert ? new Date(cert.issuedAt).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }) : "";
  const verifyUrl = cert?.id ? `${typeof location !== "undefined" ? location.origin : ""}/verify/${cert.id}` : null;
  const gain = progress.preScore !== null && progress.postScore !== null ? progress.postScore - progress.preScore : null;

  const download = () => {
    if (!cert) return;
    downloadCertificatePdf({
      name: name.trim(),
      company: content.org.companyName,
      courseTitle: content.home.title && content.home.title.length < 48 ? content.home.title : "Security Awareness Training",
      score: cert.score,
      dateText,
      verifyId: cert.id,
      verifyUrl,
    });
  };

  return (
    <LmsShell active={{ key: "quiz" }}>
      <div className="mx-auto max-w-[632px] px-5 py-10 sm:px-8">
        <div className="text-center">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-brand-soft text-brand"><Award size={30} aria-hidden /></span>
          <h1 className="mt-5 text-[24px] font-semibold tracking-tight">Your certificate</h1>
          <p className="mt-2 text-ink-muted">
            {loading ? "Preparing your certificate…" : cert ? `You passed with ${cert.score}%. Add your name and download the PDF.` : "We couldn't prepare a certificate just now."}
          </p>
        </div>

        {cert && (
          <div className="mt-8 rounded-2xl border border-line bg-surface p-6 shadow-sm">
            <label htmlFor="cert-name" className="text-[13px] font-medium text-ink">Your name (as it should appear)</label>
            <input
              id="cert-name"
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, 80))}
              placeholder="e.g. Aarav Sharma"
              className="field mt-1.5 w-full"
              autoComplete="name"
            />
            <p className="mt-1.5 text-[12px] text-ink-muted">Your name is only printed on the PDF — it isn&apos;t stored or sent anywhere.</p>

            {gain !== null && (
              <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-line bg-canvas/60 p-3.5 text-[13.5px]">
                <ShieldCheck size={18} className="shrink-0 text-brand" aria-hidden />
                <span>Your knowledge check went from <b>{progress.preScore}%</b> to <b>{progress.postScore}%</b>{gain > 0 ? ` — up ${gain} points.` : "."}</span>
              </div>
            )}

            <button type="button" className="btn-cta mt-5 w-full sm:w-auto" disabled={!name.trim()} onClick={download}>
              <Download size={17} aria-hidden /> Download certificate (PDF)
            </button>
            {cert.id ? (
              <p className="mt-3 text-[12px] text-ink-muted">Verification ID <span className="font-medium text-ink">{cert.id}</span> — anyone can confirm it at <span className="font-medium text-ink">/verify/{cert.id}</span>.</p>
            ) : (
              <p className="mt-3 text-[12px] text-ink-muted">This certificate couldn&apos;t be registered for online verification, but the PDF is still yours.</p>
            )}
          </div>
        )}

        <div className="mt-8 text-center">
          <Link href={base} className="btn-quiet">Back to your course</Link>
        </div>
      </div>
    </LmsShell>
  );
}
