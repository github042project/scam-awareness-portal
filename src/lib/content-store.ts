/**
 * Reads / writes the admin-edited course content (server only).
 *
 * Two copies are stored:
 *   - "course"       — the PUBLISHED content trainees see (via getContent).
 *   - "course:draft" — the admin's work in progress (autosaved by the editor).
 *
 * Publishing validates the draft and copies it into the published slot. Falls
 * back to the built-in defaults if nothing was saved or the DB is down.
 */
import { db } from "./db";
import { defaultContent, type CourseContent } from "./content";
import { CONTENT_VERSION, sanitizeContent, toStored, validateContent, type ContentProblem } from "./content-schema";

const KEY = "course";
const DRAFT_KEY = "course:draft";

async function read(key: string): Promise<{ content: CourseContent; updatedAt: string | null }> {
  try {
    const row = await db.siteContent.findUnique({ where: { key } });
    return { content: row ? sanitizeContent(row.data) : defaultContent, updatedAt: row?.updatedAt.toISOString() ?? null };
  } catch {
    return { content: defaultContent, updatedAt: null };
  }
}

async function write(key: string, content: CourseContent) {
  const data = toStored(content) as object;
  const row = await db.siteContent.upsert({ where: { key }, create: { key, data }, update: { data } });
  return row.updatedAt.toISOString();
}

/** The PUBLISHED content trainees see. */
export async function getContent(): Promise<CourseContent> {
  return (await read(KEY)).content;
}

/** Published content plus when it last changed (null = defaults). */
export async function getContentWithMeta() {
  return read(KEY);
}

/**
 * What the editor loads: the draft if one exists, otherwise the published
 * content. `hasDraft` lets the editor show whether there are unpublished edits.
 */
export async function getDraftWithMeta() {
  const draft = await read(DRAFT_KEY);
  const published = await read(KEY);
  const hasDraft = draft.updatedAt !== null;
  return {
    content: hasDraft ? draft.content : published.content,
    draftUpdatedAt: draft.updatedAt,
    publishedUpdatedAt: published.updatedAt,
    hasDraft,
  };
}

/** For Preview: the draft when asked (and allowed), else the published content. */
export async function getContentForView(preferDraft: boolean): Promise<CourseContent> {
  if (!preferDraft) return getContent();
  const draft = await read(DRAFT_KEY);
  return draft.updatedAt !== null ? draft.content : getContent();
}

/** Autosave: store the editor's current content as the draft (not yet live). */
export async function saveDraft(raw: unknown) {
  const content = sanitizeContent({ ...(raw as object), version: CONTENT_VERSION });
  const updatedAt = await write(DRAFT_KEY, content);
  return { content, draftUpdatedAt: updatedAt };
}

/**
 * Validate and go live. Returns the problems if any block publishing; otherwise
 * writes both the published slot and the draft (so the editor shows a clean,
 * just-published state).
 */
export async function publish(
  raw: unknown,
): Promise<{ ok: true; content: CourseContent; publishedUpdatedAt: string } | { ok: false; problems: ContentProblem[] }> {
  const content = sanitizeContent({ ...(raw as object), version: CONTENT_VERSION });
  const problems = validateContent(content);
  if (problems.length) return { ok: false, problems };
  const publishedUpdatedAt = await write(KEY, content);
  await write(DRAFT_KEY, content);
  return { ok: true, content, publishedUpdatedAt };
}

/** Throw away unpublished edits (draft reverts to the published content). */
export async function discardDraft() {
  await db.siteContent.deleteMany({ where: { key: DRAFT_KEY } });
}

/** Restore the built-in defaults (clears both published and draft). */
export async function resetContent() {
  await db.siteContent.deleteMany({ where: { key: { in: [KEY, DRAFT_KEY] } } });
}
