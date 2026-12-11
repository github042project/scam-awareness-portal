import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { CourseProvider, type ServerProgress } from "@/lib/progress";
import { Mascot } from "@/components/Mascot";
import { BrandLogo } from "@/components/BrandLogo";
import { getContentForView } from "@/lib/content-store";
import { ContentProvider } from "@/lib/content-context";
import { isAdmin } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

/** Preview cookie set by the Content editor's Preview button (admins only). */
export const PREVIEW_COOKIE = "pa_preview";

/**
 * Every course page lives under /t/[token]. The token is the only identifier:
 * we look it up, pull milestones the server already knows, and hand them to
 * the client-side progress store.
 */
export default async function TokenLayout({ children, params }: { children: React.ReactNode; params: Promise<{ token: string }> }) {
  const { token } = await params;
  // Show the unpublished draft only when an admin asked to preview it.
  const wantsDraft = (await cookies()).get(PREVIEW_COOKIE)?.value === "draft";
  const preview = wantsDraft && (await isAdmin());
  const [employee, content] = await Promise.all([
    db.employee.findUnique({ where: { token }, select: { token: true } }),
    getContentForView(preview),
  ]);

  if (!employee) {
    return (
      <main id="main" className="learn mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-3 p-6 text-center">
        <BrandLogo name={content.org.companyName} />
        <Mascot mood="thinking" size={72} />
        <h1 className="text-[17px] font-semibold">Hmm, this link doesn&apos;t look right</h1>
        <p className="text-ink-muted">
          The training link may be incomplete or expired. Please open it again from the original email, or contact{" "}
          {content.org.securityTeam}.
        </p>
      </main>
    );
  }

  const events = await db.event.findMany({
    where: { token, type: { in: ["link_clicked", "quiz_passed", "lesson_completed"] } },
    select: { type: true, value: true },
  });
  const scores = events.filter((e) => e.type === "quiz_passed").map((e) => Number(e.value) || 0);
  const server: ServerProgress = {
    started: events.some((e) => e.type === "link_clicked"),
    quizPassed: scores.length > 0,
    quizBest: scores.length ? Math.max(...scores) : null,
    lessons: events.filter((e) => e.type === "lesson_completed" && e.value).map((e) => e.value!),
  };

  return (
    <ContentProvider content={content}>
      <CourseProvider token={token} server={server}>
        {children}
      </CourseProvider>
    </ContentProvider>
  );
}
