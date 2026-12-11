"use client";
/**
 * Printable course cheat-sheet. Opens as its own page with a "Download PDF"
 * button that triggers the browser's print-to-PDF. Laid out with hairline
 * borders (no filled backgrounds) so it prints cleanly in black and white.
 */
import { use } from "react";
import { Download, Printer } from "lucide-react";
import { useContent } from "@/lib/content-context";
import { courseFlow } from "@/lib/path";
import type { Block } from "@/lib/content";

const keyPoints = (blocks: Block[]) =>
  blocks.filter((b) => !b.hidden && b.type === "video").flatMap((b) => (b as Extract<Block, { type: "video" }>).transcript).slice(0, 6);

export default function SummaryPage({ params }: { params: Promise<{ token: string }> }) {
  use(params); // token not needed for the sheet, but keeps the route signature
  const content = useContent();
  const order = courseFlow(content.lessons, content.flow).filter((k) => k !== "quiz");
  const bySlug = new Map(content.lessons.map((l) => [l.slug, l] as const));
  const lessons = order.map((k) => bySlug.get(k)!).filter(Boolean);
  const flags = Object.values(content.quizEmail.flags);

  return (
    <div className="learn min-h-screen bg-canvas">
      {/* Toolbar (not printed) */}
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-surface px-5 py-3 print:hidden">
        <p className="text-[14px] font-semibold text-ink">{content.org.companyName} · Quick reference</p>
        <button type="button" onClick={() => window.print()} className="btn-cta">
          <Download size={16} aria-hidden /> Download PDF
        </button>
      </div>

      <main className="mx-auto max-w-[760px] px-6 py-8 text-ink print:py-0">
        <header className="border-b-2 border-ink pb-4">
          <h1 className="text-[24px] font-bold tracking-tight">Phishing awareness — quick reference</h1>
          <p className="mt-1 text-[13px] text-ink-muted">A one-page refresher from {content.org.securityTeam}. Keep it handy.</p>
        </header>

        {/* Lessons */}
        <section className="mt-6">
          <h2 className="text-[12px] font-semibold uppercase tracking-wide text-ink-muted">What each lesson taught</h2>
          <ol className="mt-3 space-y-4">
            {lessons.map((l, i) => {
              const points = keyPoints(l.blocks);
              return (
                <li key={l.slug} className="break-inside-avoid border-l-2 border-brand pl-4">
                  <h3 className="text-[15px] font-semibold">{i + 1}. {l.title}</h3>
                  {l.summary && <p className="mt-0.5 text-[13.5px] text-ink-muted">{l.summary}</p>}
                  <p className="mt-1.5 text-[14px]"><span className="font-semibold">Remember: </span>{l.takeaway}</p>
                  {points.length > 0 && (
                    <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-[13px] text-ink">
                      {points.map((p, n) => <li key={n}>{p}</li>)}
                    </ul>
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        {/* Red flags */}
        {flags.length > 0 && (
          <section className="mt-7 break-inside-avoid">
            <h2 className="text-[12px] font-semibold uppercase tracking-wide text-ink-muted">Red flags to spot in any email</h2>
            <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
              {flags.map((f, i) => (
                <li key={i} className="break-inside-avoid text-[13px]">
                  <span className="font-semibold">{f.title}.</span> <span className="text-ink-muted">{f.explain}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* How to report */}
        <section className="mt-7 break-inside-avoid rounded-lg border border-line p-4">
          <h2 className="text-[13px] font-semibold">If you spot a suspicious email</h2>
          <p className="mt-1 text-[13.5px]">
            Don&apos;t click links or open attachments. Report it with the{" "}
            <span className="font-semibold">{content.org.reportButtonName}</span> button, or forward it to{" "}
            <span className="font-semibold">{content.org.reportEmail}</span>. Never share a password, OTP or personal detail.
          </p>
        </section>

        <footer className="mt-6 border-t border-line pt-3 text-[11.5px] text-ink-muted">{content.footer}</footer>

        <p className="mt-6 text-center text-[12px] text-ink-muted print:hidden">
          <Printer size={13} className="mb-0.5 mr-1 inline" aria-hidden />
          Choose &quot;Save as PDF&quot; as the destination in the print dialog.
        </p>
      </main>
    </div>
  );
}
