"use client";
/**
 * Completion certificate.
 *
 * PRIVACY: the name field is client-side only. It is never placed in a form,
 * never sent to the server, and never written to localStorage. The PNG is
 * drawn locally on a <canvas> and downloaded straight from the browser.
 */
import { useRef, useState } from "react";
import { Download, Lock, Printer } from "lucide-react";
import { brand } from "@/config/brand";
import { useContent } from "@/lib/content-context";
import { PageHeader } from "./shell/PageHeader";
import { Mascot } from "./Mascot";
import { Confetti } from "./Confetti";
import { STEP_ICONS } from "./CourseShell";

const W = 1600;
const H = 1130;

export function Certificate({ score, date }: { score: number; date: string }) {
  const { org, certificate: cert } = useContent();
  const [name, setName] = useState("");
  const mascotRef = useRef<HTMLDivElement>(null);
  const prettyDate = new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  const displayName = name.trim() || "Your Name";

  /** Draws the certificate onto a canvas and triggers a PNG download. */
  const download = async () => {
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d")!;
    const font = getComputedStyle(document.body).fontFamily;
    const c = brand.colors;

    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = c.primary;
    ctx.lineWidth = 18;
    ctx.strokeRect(40, 40, W - 80, H - 80);
    ctx.strokeStyle = c.border;
    ctx.lineWidth = 3;
    ctx.strokeRect(80, 80, W - 160, H - 160);

    // Mascot: serialise the on-page SVG, resolving CSS variables to hex
    const svg = mascotRef.current?.querySelector("svg");
    if (svg) {
      const xml = new XMLSerializer()
        .serializeToString(svg)
        .replaceAll("var(--brand-primary-soft)", c.primarySoft)
        .replaceAll("var(--brand-primary)", c.primary);
      const img = new Image();
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
      await img.decode().catch(() => {});
      if (img.complete && img.naturalWidth) ctx.drawImage(img, W / 2 - 80, 120, 160, 173);
    }

    ctx.textAlign = "center";
    ctx.fillStyle = c.primary;
    ctx.font = `600 30px ${font}`;
    ctx.fillText(`${org.companyName.toUpperCase()} SECURITY ACADEMY`, W / 2, 345);
    ctx.fillStyle = c.ink;
    ctx.font = `700 72px ${font}`;
    ctx.fillText("Certificate of Completion", W / 2, 440);
    ctx.fillStyle = c.inkMuted;
    ctx.font = `400 32px ${font}`;
    ctx.fillText("This certifies that", W / 2, 530);
    ctx.fillStyle = c.ink;
    ctx.font = `700 80px ${font}`;
    ctx.fillText(displayName, W / 2, 640, W - 300);
    ctx.fillStyle = c.primary;
    ctx.fillRect(W / 2 - 300, 670, 600, 4);
    ctx.fillStyle = c.inkMuted;
    ctx.font = `400 32px ${font}`;
    ctx.fillText(`has successfully completed the ${cert.courseName}`, W / 2, 750, W - 300);
    ctx.fillText(`with a quiz score of ${score}%`, W / 2, 800);

    ctx.font = `600 28px ${font}`;
    ctx.fillStyle = c.ink;
    ctx.fillText(prettyDate, W / 2 - 400, 950);
    ctx.fillText(org.securityTeam, W / 2 + 400, 950);
    ctx.font = `400 22px ${font}`;
    ctx.fillStyle = c.inkMuted;
    ctx.fillText("Date", W / 2 - 400, 990);
    ctx.fillText("Issued by", W / 2 + 400, 990);

    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `phishing-awareness-certificate.png`;
    a.click();
  };

  return (
    <div className="mx-auto max-w-5xl">
      <Confetti />
      <div className="no-print">
        <PageHeader eyebrow="Step 6 · Certificate" title={cert.title} intro={cert.intro} icon={STEP_ICONS.certificate} />
      </div>

      {/* Deliberately NOT a <form>: nothing here is ever submitted */}
      <div className="no-print card mx-auto mt-4 max-w-md p-4">
        <label htmlFor="cert-name" className="block text-[12px] font-medium">
          Name on certificate
        </label>
        <input
          id="cert-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value.slice(0, 60))}
          maxLength={60}
          autoComplete="off"
          spellCheck={false}
          placeholder="e.g. Priya Sharma"
          className="field mt-1"
          aria-describedby="cert-name-note"
        />
        <p id="cert-name-note" className="mt-1 text-[11.5px] text-ink-muted">
          <Lock size={12} className="mr-1 inline" aria-hidden />Stays on your device — your name is never sent or saved.
        </p>
      </div>

      {/* On-screen preview (also what gets printed) */}
      <section aria-label="Certificate preview" className="animate-rise mt-4 rounded-[10px] border border-line bg-white p-2.5 shadow-sm">
        <div className="rounded-md border-2 border-brand/80 px-6 py-8 text-center outline outline-1 outline-offset-[-7px] outline-brand/30 sm:px-12">
          <div ref={mascotRef} className="flex justify-center">
            <Mascot mood="cheer" size={64} />
          </div>
          <p className="mt-3 text-[11px] font-semibold tracking-[0.2em] text-brand">{org.companyName.toUpperCase()} SECURITY ACADEMY</p>
          <h2 className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-3xl">Certificate of Completion</h2>
          <p className="mt-4 text-ink-muted">This certifies that</p>
          <p className={`mx-auto mt-2 max-w-xl break-words border-b-2 border-brand pb-1.5 text-2xl font-semibold tracking-tight sm:text-4xl ${name.trim() ? "" : "text-ink-muted/60"}`}>
            {displayName}
          </p>
          <p className="mt-4 text-ink-muted">
            has successfully completed the {cert.courseName}
            <br />
            with a quiz score of <strong className="text-ink">{score}%</strong>
          </p>
          <div className="mt-8 grid grid-cols-2 gap-6 text-[12.5px]">
            <div>
              <p className="font-semibold">{prettyDate}</p>
              <p className="text-ink-muted">Date</p>
            </div>
            <div>
              <p className="font-semibold">{org.securityTeam}</p>
              <p className="text-ink-muted">Issued by</p>
            </div>
          </div>
        </div>
      </section>

      <div className="no-print mt-4 flex flex-wrap justify-center gap-2">
        <button className="btn-primary" onClick={download} disabled={!name.trim()}>
          <Download aria-hidden /> Download PNG
        </button>
        <button className="btn-ghost" onClick={() => window.print()} disabled={!name.trim()}>
          <Printer aria-hidden /> Print / Save as PDF
        </button>
      </div>
      {!name.trim() && <p className="no-print mt-2 text-center text-[12px] text-ink-muted">Enter a name to enable download.</p>}
    </div>
  );
}
