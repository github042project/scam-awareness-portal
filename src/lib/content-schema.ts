/**
 * Content schema
 * ==========================================================================
 * One description of every editable field, used twice:
 *   1. the admin Content editor renders its form from it, and
 *   2. the server runs every save through `sanitizeContent()`, which coerces
 *      the data back into this exact shape (unknown keys dropped, strings
 *      length-capped, numbers clamped, ids regenerated if malformed).
 *
 * Missing fields fall back to the defaults in src/lib/content.ts, so adding a
 * new field later never breaks content that was saved earlier.
 */
import { defaultContent, type CourseContent } from "./content";

/* eslint-disable @typescript-eslint/no-explicit-any */

export type Node =
  | { t: "text"; label: string; help?: string; multiline?: boolean; max?: number; upload?: "video" | "image" }
  | { t: "number"; label: string; help?: string; min: number; max: number; oneBased?: boolean }
  | { t: "bool"; label: string; help?: string }
  | { t: "choice"; label: string; options: { value: string; label: string }[] }
  | { t: "id"; prefix: string }
  | { t: "object"; label?: string; help?: string; fields: Record<string, Node>; optional?: { add: string; make: () => any } }
  | { t: "list"; label: string; help?: string; of: Node; make: () => any; max: number; min?: number; itemTitle?: (v: any, i: number) => string }
  | { t: "map"; label: string; help?: string; of: Node; make: () => any; max: number }
  | { t: "union"; tag: string; variants: Record<string, { label: string; fields: Record<string, Node> }> };

const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
const text = (label: string, extra: Partial<Extract<Node, { t: "text" }>> = {}): Node => ({ t: "text", label, ...extra });
const long = (label: string, extra: Partial<Extract<Node, { t: "text" }>> = {}): Node => ({ t: "text", label, multiline: true, ...extra });
const textList = (label: string, item: string, max = 20, help?: string): Node => ({
  t: "list", label, help, of: text(item), make: () => "", max, itemTitle: (v) => v || `New ${item.toLowerCase()}`,
});

/* ---------- reusable pieces ---------- */

const seg: Node = {
  t: "object",
  fields: {
    text: long("Text"),
    flag: text("Red-flag id", { max: 30, help: "Leave blank for normal text. To mark this text as a red flag, enter an id from the Red flags list below." }),
  },
};
const segList = (label: string, help?: string): Node => ({
  t: "list", label, help, of: seg, make: () => ({ text: "", flag: "" }), max: 20,
  itemTitle: (v) => (v.text || "New text").slice(0, 60) + (v.flag ? `  🚩 ${v.flag}` : ""),
});

const email = (label: string): Node => ({
  t: "object",
  label,
  fields: {
    fromName: { ...seg, label: "Sender name" } as Node,
    fromAddress: { ...seg, label: "Sender address" } as Node,
    to: text("To"),
    date: text("Date / time"),
    subject: segList("Subject", "Split into parts if only one part is a red flag."),
    greeting: { ...seg, label: "Greeting" } as Node,
    body: {
      t: "list", label: "Body paragraphs", of: segList("Paragraph parts"), make: () => [{ text: "", flag: "" }], max: 10,
      itemTitle: (v: any[], i) => `Paragraph ${i + 1}: ${(v?.map((s) => s.text).join("") || "").slice(0, 50)}`,
    },
    cta: {
      t: "object", label: "Button", optional: { add: "Add a button", make: () => ({ label: "Click here", shownUrl: "", realUrl: "", flag: "" }) },
      fields: {
        label: text("Button text"),
        shownUrl: text("Link the email claims"),
        realUrl: text("Where it really goes"),
        flag: text("Red-flag id", { max: 30 }),
      },
    },
    attachment: { ...(seg as any), label: "Attachment", optional: { add: "Add an attachment", make: () => ({ text: "file.pdf", flag: "" }) } },
    signature: segList("Signature"),
    flags: {
      t: "map", label: "Red flags", max: 15,
      help: "Each red flag needs a short id (lowercase letters, numbers, dashes). Use that id on any text above to make it a hotspot.",
      of: { t: "object", fields: { title: text("Title"), explain: long("Explanation") } },
      make: () => ({ title: "New red flag", explain: "" }),
    },
  },
});

const block: Node = {
  t: "union",
  tag: "type",
  variants: {
    p: { label: "Paragraph", fields: { text: long("Text") } },
    h: { label: "Sub-heading", fields: { text: text("Heading") } },
    list: { label: "Bullet list", fields: { items: textList("Bullets", "Bullet") } },
    steps: {
      label: "Numbered steps",
      fields: {
        items: {
          t: "list", label: "Steps", of: { t: "object", fields: { title: text("Title"), text: long("Text") } },
          make: () => ({ title: "", text: "" }), max: 12, itemTitle: (v) => v.title || "New step",
        },
      },
    },
    callout: {
      label: "Callout box",
      fields: {
        tone: { t: "choice", label: "Style", options: [{ value: "tip", label: "💡 Tip (red)" }, { value: "warn", label: "⚠️ Warning (amber)" }] },
        title: text("Title"),
        text: long("Text"),
      },
    },
  },
};

/* ---------- the whole content tree ---------- */

export const contentSchema: Extract<Node, { t: "object" }> = {
  t: "object",
  fields: {
    org: {
      t: "object", label: "Organisation",
      fields: {
        companyName: text("Company name", { max: 60, help: "Shown in the logo and on the certificate." }),
        securityTeam: text("Security team name", { max: 80 }),
        reportEmail: text("Report-phishing mailbox", { max: 120 }),
        reportButtonName: text("Name of the report button in Outlook / Gmail", { max: 60 }),
      },
    },
    footer: long("Footer note (shown on every course page)"),
    welcome: {
      t: "object", label: "Welcome page",
      fields: {
        badge: text("Small label above the headline"),
        headline: text("Headline"),
        highlight: text("Highlighted words", { help: "These words of the headline are drawn in red. They must appear in the headline exactly." }),
        intro: long("Intro paragraph"),
        body: long("Second paragraph"),
        bullets: textList("What you'll do (checklist)", "Item", 8),
        cta: text("Start button text", { max: 40 }),
        privacyNote: long("Privacy note"),
      },
    },
    anatomy: { t: "object", label: "Page text", fields: { title: text("Title"), intro: long("Intro") } },
    anatomyEmail: email("The simulated phishing email"),
    video: {
      t: "object", label: "Video",
      fields: {
        title: text("Video title"),
        intro: long("Intro under the title"),
        src: text("Video file", { upload: "video", max: 1000, help: "Upload an MP4/WebM, or paste a direct link to a video file (must end in .mp4 / .webm, not a YouTube page)." }),
        poster: text("Cover image (optional)", { upload: "image", max: 1000, help: "Shown before the video starts. Leave blank for none." }),
        takeawaysTitle: text("Side panel title"),
        takeaways: textList("Key takeaways", "Takeaway", 10, "Also serves as the text alternative to the video for accessibility."),
      },
    },
    lessonsPage: { t: "object", label: "Page text", fields: { title: text("Title"), intro: long("Intro") } },
    lessons: {
      t: "list", label: "Lessons", max: 20, min: 1,
      of: {
        t: "object",
        fields: {
          slug: { t: "id", prefix: "lesson" },
          title: text("Title"),
          emoji: text("Emoji", { max: 4 }),
          minutes: { t: "number", label: "Reading time (minutes)", min: 1, max: 60 },
          blocks: {
            t: "list", label: "Content blocks", of: block, max: 30, make: () => ({ type: "p", text: "" }),
            itemTitle: (v) => {
              const name = (block as any).variants[v.type]?.label ?? "Block";
              const preview = v.text || v.title || v.items?.[0]?.title || v.items?.[0] || "";
              return `${name}${preview ? ": " + String(preview).slice(0, 50) : ""}`;
            },
          },
        },
      },
      make: () => ({ slug: uid("lesson"), title: "New lesson", emoji: "📘", minutes: 2, blocks: [{ type: "p", text: "" }] }),
      itemTitle: (v, i) => `${i + 1}. ${v.emoji ?? ""} ${v.title || "Untitled lesson"}`,
    },
    gamesPage: {
      t: "object", label: "Page text",
      fields: {
        title: text("Title"),
        intro: long("Intro"),
        phishOrLegit: { t: "object", label: "Game 1 card", fields: { title: text("Name"), blurb: text("One-line description") } },
        spotTheFlags: { t: "object", label: "Game 2 card", fields: { title: text("Name"), blurb: text("One-line description") } },
      },
    },
    phishCards: {
      t: "list", label: "Phish or Legit? — inbox cards", max: 40, min: 2,
      help: "Each game round shows 10 random cards. Keep a healthy mix of phishing and legitimate emails.",
      of: {
        t: "object",
        fields: {
          id: { t: "id", prefix: "card" },
          phish: { t: "bool", label: "This is a phishing email" },
          fromName: text("Sender name"),
          from: text("Sender address"),
          subject: text("Subject"),
          preview: long("Preview text"),
          why: long("Explanation shown after answering"),
        },
      },
      make: () => ({ id: uid("card"), phish: true, fromName: "", from: "", subject: "", preview: "", why: "" }),
      itemTitle: (v) => `${v.phish ? "🎣 Phish" : "✅ Legit"} · ${v.subject || "New card"}`,
    },
    spotEmail: email("Spot the Red Flags — the email"),
    quizPage: {
      t: "object", label: "Quiz settings",
      fields: {
        title: text("Title"),
        intro: long("Intro"),
        passMark: { t: "number", label: "Pass mark (%)", min: 10, max: 100 },
        quizLength: { t: "number", label: "Questions per attempt", min: 1, max: 40, help: "Drawn at random from the question bank below." },
      },
    },
    quizPool: {
      t: "list", label: "Question bank", max: 80, min: 1,
      of: {
        t: "object",
        fields: {
          id: { t: "id", prefix: "q" },
          q: long("Question"),
          options: textList("Answer options", "Option", 6),
          answer: { t: "number", label: "Correct option number", min: 1, max: 6, oneBased: true, help: "1 = the first option above. Options are shuffled for each employee." },
          explain: long("Explanation"),
        },
      },
      make: () => ({ id: uid("q"), q: "", options: ["", "", "", ""], answer: 0, explain: "" }),
      itemTitle: (v, i) => `Q${i + 1}. ${v.q || "New question"}`,
    },
    certificate: {
      t: "object", label: "Certificate",
      fields: { title: text("Page title"), intro: long("Intro"), courseName: text("Course name printed on the certificate") },
    },
  },
};

/** Admin editor sections → which top-level content keys each one shows. */
export const SECTIONS = [
  { key: "general", label: "General", keys: ["org", "footer"], blurb: "Company name, team, report mailbox and footer." },
  { key: "welcome", label: "Welcome page", keys: ["welcome"], blurb: "The first screen employees see after clicking." },
  { key: "anatomy", label: "Email anatomy", keys: ["anatomy", "anatomyEmail"], blurb: "The annotated phishing email and its red flags." },
  { key: "video", label: "Video", keys: ["video"], blurb: "Swap the training video, its title and takeaways." },
  { key: "lessons", label: "Lessons", keys: ["lessonsPage", "lessons"], blurb: "Add, remove, reorder and edit lessons." },
  { key: "games", label: "Games", keys: ["gamesPage", "phishCards", "spotEmail"], blurb: "Inbox cards and the Spot-the-flags email." },
  { key: "quiz", label: "Quiz", keys: ["quizPage", "quizPool"], blurb: "Pass mark, number of questions and the question bank." },
  { key: "certificate", label: "Certificate", keys: ["certificate"], blurb: "Wording on the completion certificate." },
] as const satisfies readonly { key: string; label: string; keys: readonly (keyof CourseContent)[]; blurb: string }[];

export type SectionKey = (typeof SECTIONS)[number]["key"];

/* ---------- sanitising ---------- */

const ID_RE = /^[a-z0-9-]{1,40}$/;
const MAP_KEY_RE = /^[a-z0-9_-]{1,30}$/;
const isObj = (v: unknown): v is Record<string, any> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Coerce `v` into the shape of `node`; when `v` is missing, use `fallback`. */
export function sanitize(v: any, node: Node, fallback?: any): any {
  if (v === undefined && fallback !== undefined) return structuredClone(fallback);
  switch (node.t) {
    case "text":
      return typeof v === "string" ? v.slice(0, node.max ?? 3000) : "";
    case "number": {
      const n = Number(v);
      const lo = node.oneBased ? node.min - 1 : node.min;
      const hi = node.oneBased ? node.max - 1 : node.max;
      return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : lo;
    }
    case "bool":
      return Boolean(v);
    case "choice":
      return node.options.some((o) => o.value === v) ? v : node.options[0].value;
    case "id":
      return typeof v === "string" && ID_RE.test(v) ? v : uid(node.prefix);
    case "object": {
      // Optional objects (email button / attachment) are stored as null when removed
      if (node.optional && v === null) return null;
      if (node.optional && v === undefined) return null;
      const src = isObj(v) ? v : {};
      const fb = isObj(fallback) ? fallback : {};
      const out: Record<string, any> = {};
      for (const [k, child] of Object.entries(node.fields)) {
        out[k] = sanitize(src[k], child, fb[k]);
      }
      return out;
    }
    case "list": {
      if (!Array.isArray(v)) return fallback !== undefined ? structuredClone(fallback) : [];
      const items = v.slice(0, node.max).map((item) => sanitize(item, node.of));
      return node.min && items.length < node.min && fallback !== undefined ? structuredClone(fallback) : items;
    }
    case "map": {
      if (!isObj(v)) return fallback !== undefined ? structuredClone(fallback) : {};
      const out: Record<string, any> = {};
      for (const [k, val] of Object.entries(v).slice(0, node.max)) {
        if (MAP_KEY_RE.test(k)) out[k] = sanitize(val, node.of);
      }
      return out;
    }
    case "union": {
      const tag = isObj(v) && v[node.tag] in node.variants ? v[node.tag] : Object.keys(node.variants)[0];
      const fields = node.variants[tag].fields;
      const out: Record<string, any> = { [node.tag]: tag };
      for (const [k, child] of Object.entries(fields)) out[k] = sanitize(isObj(v) ? v[k] : undefined, child);
      return out;
    }
  }
}

/** Remove references to red flags that don't exist (they would crash rendering). */
function fixEmailFlags(e: any) {
  const ids = new Set(Object.keys(e.flags ?? {}));
  const fix = (s: any) => {
    if (s && s.flag && !ids.has(s.flag)) s.flag = "";
  };
  [e.fromName, e.fromAddress, e.greeting, e.cta, e.attachment].forEach(fix);
  e.subject?.forEach(fix);
  e.signature?.forEach(fix);
  e.body?.forEach((p: any[]) => p.forEach(fix));
}

/** The one function every save and every read goes through. */
export function sanitizeContent(raw: unknown): CourseContent {
  // Anything missing (e.g. a field added in a later version) falls back to the default
  const c = sanitize(isObj(raw) ? raw : {}, contentSchema, defaultContent) as CourseContent;
  fixEmailFlags(c.anatomyEmail);
  fixEmailFlags(c.spotEmail);
  for (const q of c.quizPool) {
    if (q.options.length < 2) q.options = [...q.options, "Option A", "Option B"].slice(0, 2);
    q.answer = Math.min(q.answer, q.options.length - 1);
  }
  // Ids must be unique (lesson slugs are logged against progress)
  const dedupe = <T,>(arr: T[], key: keyof T, prefix: string) => {
    const seen = new Set<unknown>();
    for (const item of arr) {
      if (seen.has(item[key])) (item as any)[key] = uid(prefix);
      seen.add(item[key]);
    }
  };
  dedupe(c.lessons, "slug", "lesson");
  dedupe(c.quizPool, "id", "q");
  dedupe(c.phishCards, "id", "card");
  c.quizPage.quizLength = Math.min(c.quizPage.quizLength, c.quizPool.length);
  return c;
}
