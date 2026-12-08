import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { Certificate } from "@/components/Certificate";

export const dynamic = "force-dynamic";

/** Server-side gate: the certificate only renders once a quiz_passed event exists. */
export default async function CertificatePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const passes = await db.event.findMany({ where: { token, type: "quiz_passed" }, orderBy: { createdAt: "asc" } });
  if (!passes.length) redirect(`/t/${token}/quiz`);
  const best = Math.max(...passes.map((p) => Number(p.value) || 0));
  return <Certificate score={best} date={passes[0].createdAt.toISOString()} />;
}
