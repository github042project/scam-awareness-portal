"use server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/admin-guard";
import { resetContent, saveContent } from "@/lib/content-store";
import { defaultContent } from "@/lib/content";

type Result = { ok: true; updatedAt: string | null; content: typeof defaultContent } | { ok: false; error: string };

export async function saveContentAction(data: unknown): Promise<Result> {
  if (!(await isAdmin())) return { ok: false, error: "Your admin session has expired. Please sign in again." };
  try {
    const saved = await saveContent(data);
    revalidatePath("/", "layout");
    return { ok: true, ...saved };
  } catch {
    return { ok: false, error: "Couldn't save to the database. Please try again." };
  }
}

export async function resetContentAction(): Promise<Result> {
  if (!(await isAdmin())) return { ok: false, error: "Your admin session has expired. Please sign in again." };
  await resetContent();
  revalidatePath("/", "layout");
  return { ok: true, updatedAt: null, content: defaultContent };
}
