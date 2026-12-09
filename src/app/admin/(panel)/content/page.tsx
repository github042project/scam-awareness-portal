import { getContentWithMeta } from "@/lib/content-store";
import { defaultContent } from "@/lib/content";
import { SECTIONS, type SectionKey } from "@/lib/content-schema";
import { ContentEditor } from "@/components/admin/ContentEditor";

export const dynamic = "force-dynamic";
export const metadata = { title: "Content editor · Admin" };

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ section?: string }> }) {
  const { section } = await searchParams;
  const key = (SECTIONS.find((s) => s.key === section)?.key ?? "general") as SectionKey;
  const { content, updatedAt } = await getContentWithMeta();
  return <ContentEditor initial={content} defaults={defaultContent} updatedAt={updatedAt} section={key} />;
}
