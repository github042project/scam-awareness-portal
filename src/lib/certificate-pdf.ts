/**
 * Client-side completion-certificate PDF (jsPDF). Rendered in the browser so the
 * learner's name never leaves the device — only the verification id is stored.
 */
import { jsPDF } from "jspdf";

export type CertificateData = {
  name: string;
  company: string;
  courseTitle: string;
  score: number;
  dateText: string;
  verifyId: string | null;
  verifyUrl: string | null;
};

export function downloadCertificatePdf(d: CertificateData) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const ink = "#111827";
  const muted = "#6B7280";

  // Outer + inner border
  doc.setDrawColor(ink);
  doc.setLineWidth(1.2);
  doc.rect(10, 10, W - 20, H - 20);
  doc.setLineWidth(0.3);
  doc.rect(14, 14, W - 28, H - 28);

  const centre = (text: string, y: number) => doc.text(text, W / 2, y, { align: "center" });

  doc.setTextColor(muted);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  centre(d.company.toUpperCase() + "  ·  SECURITY AWARENESS", 34);

  doc.setTextColor(ink);
  doc.setFontSize(30);
  centre("Certificate of Completion", 56);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(muted);
  doc.setFontSize(13);
  centre("This certifies that", 72);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(ink);
  doc.setFontSize(26);
  centre(d.name || "—", 88);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(muted);
  doc.setFontSize(13);
  centre(`has successfully completed "${d.courseTitle}"`, 104);
  centre(`with a score of ${d.score}%`, 114);

  doc.setFontSize(11);
  doc.setTextColor(ink);
  doc.text(`Date: ${d.dateText}`, 24, H - 26);
  if (d.verifyId) {
    doc.text(`Verification ID: ${d.verifyId}`, 24, H - 20);
    if (d.verifyUrl) {
      doc.setTextColor(muted);
      doc.text(`Verify at: ${d.verifyUrl}`, 24, H - 14);
    }
  }

  doc.setDrawColor(ink);
  doc.setLineWidth(0.4);
  doc.line(W - 90, H - 24, W - 24, H - 24);
  doc.setTextColor(muted);
  doc.setFontSize(10);
  doc.text("Authorised security-awareness training", W - 24, H - 19, { align: "right" });

  doc.save(`certificate-${d.verifyId ?? "completion"}.pdf`);
}
