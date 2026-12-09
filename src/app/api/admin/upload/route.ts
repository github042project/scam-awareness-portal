/**
 * Admin-only upload for the training video / cover image.
 * Files are saved to <project>/uploads and served from /media/<name>.
 *
 * Hosted (serverless) platforms such as Vercel have a read-only disk, so
 * there the editor tells the admin to paste a link to the file instead.
 */
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, isValidSession } from "@/lib/auth";
import { MEDIA_TYPES, UPLOAD_DIR } from "@/lib/media";

export const runtime = "nodejs";

const EXT_BY_MIME: Record<string, string> = Object.fromEntries(Object.entries(MEDIA_TYPES).map(([ext, t]) => [t.mime, ext]));

export async function POST(req: NextRequest) {
  if (!(await isValidSession(req.cookies.get(ADMIN_COOKIE)?.value))) {
    return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  }
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const want = form?.get("kind");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file received." }, { status: 400 });

  const ext = EXT_BY_MIME[file.type];
  const type = ext ? MEDIA_TYPES[ext] : undefined;
  if (!type || type.kind !== want) {
    const allowed = want === "image" ? "PNG, JPG or WebP" : "MP4 or WebM";
    return NextResponse.json({ error: `Please choose a ${allowed} file.` }, { status: 415 });
  }
  if (file.size > type.maxMB * 1024 * 1024) {
    return NextResponse.json({ error: `That file is too large (max ${type.maxMB} MB).` }, { status: 413 });
  }

  const name = `${randomUUID()}.${ext}`;
  try {
    await mkdir(UPLOAD_DIR, { recursive: true });
    await writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  } catch {
    return NextResponse.json(
      { error: "This server can't store uploaded files (common on hosted platforms). Upload the file to your company file host or CDN and paste its direct link instead." },
      { status: 501 },
    );
  }
  return NextResponse.json({ url: `/media/${name}` });
}
