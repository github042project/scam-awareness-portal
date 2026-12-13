import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { CourseProvider, type ServerProgress } from "@/lib/progress";
import { Mascot } from "@/components/Mascot";
import { BrandLogo } from "@/components/BrandLogo";
import { getContentForView } from "@/lib/content-store";
import { ContentProvider } from "@/lib/content-context";
import { isAdmin } from "@/lib/admin-guard";
import { resolveToken } from "@/lib/resolve-token";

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
  // Resolve the URL token (signed+expiring, or a legacy bare token) to the real
  // employee token that Event rows are keyed by. null → invalid/expired link.
  const [realToken, content] = await Promise.all([resolveToken(token), getContentForView(preview)]);

  if (!realToken) {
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
    where: { token: realToken, type: { in: ["link_clicked", "quiz_passed", "lesson_completed"] } },
    select: { type: true, value: true },
  });
  const scores = events.filter((e) => e.type === "quiz_passed").map((e) => Number(e.value) || 0);
  // Server-side resume points (survive a device switch). No-op if the table
  // isn't present yet (migration not applied in this environment).
  let lessonStep: Record<string, number> = {};
  let quizAttempts = 0;
  let preDone = false;
  let postDone = false;
  let preScore: number | null = null;
  let postScore: number | null = null;
  try {
    const states = await db.lessonState.findMany({ where: { token: realToken }, select: { lessonSlug: true, reachedScreen: true } });
    lessonStep = Object.fromEntries(states.map((s) => [s.lessonSlug, s.reachedScreen]));
    const attempts = await db.quizAttempt.findMany({ where: { token: realToken }, select: { kind: true, score: true, createdAt: true }, orderBy: { createdAt: "asc" } });
    quizAttempts = attempts.filter((a) => a.kind === "quiz").length;
    const pre = attempts.filter((a) => a.kind === "pre");
    const post = attempts.filter((a) => a.kind === "post");
    preDone = pre.length > 0;
    postDone = post.length > 0;
    preScore = pre.length ? pre[0].score : null; // first pre-test = the baseline
    postScore = post.length ? post[post.length - 1].score : null; // latest post-test
  } catch {}
  const server: ServerProgress = {
    started: events.some((e) => e.type === "link_clicked"),
    quizPassed: scores.length > 0,
    quizBest: scores.length ? Math.max(...scores) : null,
    lessons: events.filter((e) => e.type === "lesson_completed" && e.value).map((e) => e.value!),
    lessonStep,
    quizAttempts,
    preDone,
    postDone,
    preScore,
    postScore,
  };

  return (
    <ContentProvider content={content}>
      <CourseProvider token={token} server={server}>
        {children}
      </CourseProvider>
    </ContentProvider>
  );
}
