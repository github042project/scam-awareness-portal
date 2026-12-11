import { db } from "@/lib/db";
import { getDraftWithMeta } from "@/lib/content-store";
import { defaultContent } from "@/lib/content";
import { SECTIONS, type SectionKey } from "@/lib/content-schema";
import { ContentEditor } from "@/components/admin/ContentEditor";

export const dynamic = "force-dynamic";
export const metadata = { title: "Content editor · Admin" };

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ section?: string }> }) {
  const { section } = await searchParams;
  const key = (SECTIONS.find((s) => s.key === section)?.key ?? "general") as SectionKey;
  const [{ content, draftUpdatedAt, publishedUpdatedAt, hasDraft }, demo] = await Promise.all([
    getDraftWithMeta(),
    db.employee
      .findMany({ where: { token: { in: ["demo2", "demo"] } }, select: { token: true } })
      .then((rows) => rows.find((r) => r.token === "demo2") ?? rows[0] ?? db.employee.findFirst({ select: { token: true } }))
      .catch(() => null),
  ]);
  return (
    <ContentEditor
      initial={content}
      defaults={defaultContent}
      draftUpdatedAt={draftUpdatedAt}
      publishedUpdatedAt={publishedUpdatedAt}
      hasDraft={hasDraft}
      section={key}
      previewToken={demo?.token ?? null}
    />
  );
}
