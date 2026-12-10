/**
 * Reads / writes the admin-edited course content (server only).
 * Falls back to the built-in defaults if nothing was saved or the DB is down.
 */
import { db } from "./db";
import { defaultContent, type CourseContent } from "./content";
import { CONTENT_VERSION, sanitizeContent, toStored } from "./content-schema";

const KEY = "course";

export async function getContent(): Promise<CourseContent> {
  try {
    const row = await db.siteContent.findUnique({ where: { key: KEY } });
    return row ? sanitizeContent(row.data) : defaultContent;
  } catch {
    return defaultContent;
  }
}

/** Returns the saved content plus when it was last changed (null = defaults). */
export async function getContentWithMeta() {
  const row = await db.siteContent.findUnique({ where: { key: KEY } }).catch(() => null);
  return { content: row ? sanitizeContent(row.data) : defaultContent, updatedAt: row?.updatedAt.toISOString() ?? null };
}

export async function saveContent(raw: unknown) {
  // The editor always sends the current format
  const content = sanitizeContent({ ...(raw as object), version: CONTENT_VERSION });
  const data = toStored(content) as object;
  const row = await db.siteContent.upsert({
    where: { key: KEY },
    create: { key: KEY, data },
    update: { data },
  });
  return { content, updatedAt: row.updatedAt.toISOString() };
}

export async function resetContent() {
  await db.siteContent.deleteMany({ where: { key: KEY } });
}
