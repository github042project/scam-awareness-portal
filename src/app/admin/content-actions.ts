"use server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/admin-guard";
import { discardDraft, publish, resetContent, saveDraft } from "@/lib/content-store";
import { defaultContent, type CourseContent } from "@/lib/content";
import type { ContentProblem } from "@/lib/content-schema";

const EXPIRED = "Your admin session has expired. Please sign in again." as const;

/** Autosave the editor's current content as a draft (not shown to trainees). */
export async function saveDraftAction(
  data: unknown,
): Promise<{ ok: true; draftUpdatedAt: string; content: CourseContent } | { ok: false; error: string }> {
  if (!(await isAdmin())) return { ok: false, error: EXPIRED };
  try {
    return { ok: true, ...(await saveDraft(data)) };
  } catch {
    return { ok: false, error: "Couldn't save your draft. Check your connection and keep editing — we'll retry." };
  }
}

/** Validate and publish. Trainees see the change on their next page load. */
export async function publishAction(
  data: unknown,
): Promise<{ ok: true; publishedUpdatedAt: string; content: CourseContent } | { ok: false; error?: string; problems?: ContentProblem[] }> {
  if (!(await isAdmin())) return { ok: false, error: EXPIRED };
  try {
    const res = await publish(data);
    if (!res.ok) return { ok: false, problems: res.problems };
    revalidatePath("/", "layout");
    return { ok: true, publishedUpdatedAt: res.publishedUpdatedAt, content: res.content };
  } catch {
    return { ok: false, error: "Couldn't publish to the database. Please try again." };
  }
}

/** Throw away unpublished edits; the editor reloads the published content. */
export async function discardDraftAction(): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!(await isAdmin())) return { ok: false, error: EXPIRED };
  try {
    await discardDraft();
    return { ok: true };
  } catch {
    return { ok: false, error: "Couldn't discard the draft. Please try again." };
  }
}

export async function resetContentAction(): Promise<
  { ok: true; publishedUpdatedAt: string | null; content: CourseContent } | { ok: false; error: string }
> {
  if (!(await isAdmin())) return { ok: false, error: EXPIRED };
  await resetContent();
  revalidatePath("/", "layout");
  return { ok: true, publishedUpdatedAt: null, content: defaultContent };
}
