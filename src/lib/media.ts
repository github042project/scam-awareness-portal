/** Uploaded media (videos / cover images) live in <project>/uploads. */
import path from "node:path";

export const UPLOAD_DIR = path.join(process.cwd(), "uploads");
export const MEDIA_TYPES: Record<string, { mime: string; kind: "video" | "image"; maxMB: number }> = {
  mp4: { mime: "video/mp4", kind: "video", maxMB: 500 },
  webm: { mime: "video/webm", kind: "video", maxMB: 500 },
  png: { mime: "image/png", kind: "image", maxMB: 8 },
  jpg: { mime: "image/jpeg", kind: "image", maxMB: 8 },
  webp: { mime: "image/webp", kind: "image", maxMB: 8 },
};
export const MEDIA_NAME_RE = /^[a-f0-9-]{36}\.(mp4|webm|png|jpg|webp)$/;
