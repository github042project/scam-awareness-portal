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
import { defaultContent, EMAIL_PARTS, type CourseContent } from "./content";

/* eslint-disable @typescript-eslint/no-explicit-any */

export type Node =
  | { t: "text"; label: string; help?: string; multiline?: boolean; max?: number; upload?: "video" | "image"; rich?: boolean }
  | { t: "number"; label: string; help?: string; min: number; max: number; oneBased?: boolean }
  | { t: "bool"; label: string; help?: string }
  | { t: "choice"; label: string; options: { value: string; label: string }[] }
  | { t: "id"; prefix: string }
  | { t: "object"; label?: string; help?: string; fields: Record<string, Node>; optional?: { add: string; make: () => any }; custom?: "choice-options" }
  | { t: "list"; label: string; help?: string; of: Node; make: () => any; max: number; min?: number; itemTitle?: (v: any, i: number) => string; titleKey?: string }
  | { t: "map"; label: string; help?: string; of: Node; make: () => any; max: number }
  | { t: "union"; tag: string; tagLabel?: string; variants: Record<string, { label: string; fields: Record<string, Node>; custom?: "choice-options" }> };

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

/* ---------- lesson blocks ---------- */

const listOf = (label: string, of: Node, make: () => any, max: number, itemTitle: (v: any, i: number) => string, min?: number): Node => ({
  t: "list", label, of, make, max, min, itemTitle,
});

const block: Node = {
  t: "union",
  tag: "type",
  tagLabel: "Screen type",
  variants: {
    cards: {
      label: "Read: 2–4 short cards",
      fields: {
        title: text("Heading"),
        cards: listOf("Cards", { t: "object", fields: { title: text("Card title"), text: long("Text (1–3 short lines)", { max: 300, rich: true }) } },
          () => ({ title: "", text: "" }), 4, (v) => v.title || "New card", 1),
      },
    },
    video: {
      label: "Watch: short video",
      fields: {
        title: text("Video title"),
        src: text("Video", { upload: "video", max: 1000, help: "Upload an MP4/WebM, paste a direct link to one, or paste a YouTube link. Keep it under 2 minutes." }),
        captions: text("Captions file (optional)", { max: 1000, help: "Link to a WebVTT (.vtt) file. Leave blank to build captions from the transcript." }),
        transcript: textList("Transcript (one line per caption)", "Line", 30, "Shown beside the video as follow-along key points, and as the text alternative."),
        checks: {
          t: "list",
          label: "Quick checks after the video",
          help: "Optional. After the video a random few of these are asked, one at a time; a correct answer slides to the next.",
          titleKey: "q",
          min: 0,
          max: 8,
          make: () => ({ q: "", options: ["", ""], answer: 0, explain: "" }),
          of: {
            t: "object",
            custom: "choice-options",
            fields: {
              q: text("Question"),
              options: textList("Answer options", "Option", 4),
              answer: { t: "number", label: "Correct option number", min: 1, max: 4, oneBased: true, help: "1 = the first option above." },
              explain: long("Explanation (shown after answering)", { max: 300 }),
            },
          },
        },
      },
    },
    matching: {
      label: "Activity: matching",
      fields: {
        prompt: text("Instruction"),
        pairs: listOf("Pairs", { t: "object", fields: { left: text("Item"), right: text("Its match") } },
          () => ({ left: "", right: "" }), 6, (v) => `${v.left || "Item"} → ${v.right || "match"}`, 2),
      },
    },
    sort: {
      label: "Activity: put in order",
      fields: {
        prompt: text("Instruction"),
        items: { ...(textList("Items, in the CORRECT order (shuffled for the learner)", "Item", 6) as any), min: 2 },
        topLabel: text("Label above the list", { max: 30 }),
        bottomLabel: text("Label below the list", { max: 30 }),
        explain: long("Explanation shown when solved", { max: 300 }),
      },
    },
    spot: {
      label: "Activity: spot the phish",
      fields: { prompt: text("Instruction"), email: email("The email") },
    },
    realOrFake: {
      label: "Activity: real or fake",
      fields: {
        prompt: text("Instruction"),
        items: listOf("Messages", {
          t: "object",
          fields: {
            phish: { t: "bool", label: "This message is fake (phishing)" },
            fromName: text("Sender name"),
            from: text("Sender address"),
            subject: text("Subject"),
            preview: long("Preview text", { max: 300 }),
            why: long("Why (shown after answering)", { max: 300 }),
          },
        }, () => ({ phish: true, fromName: "", from: "", subject: "", preview: "", why: "" }), 10, (v) => `${v.phish ? "Fake" : "Real"} · ${v.subject || "New message"}`, 2),
      },
    },
    flip: {
      label: "Activity: flip cards (key terms)",
      fields: {
        prompt: text("Instruction"),
        cards: listOf("Cards", { t: "object", fields: { front: text("Term", { max: 40 }), back: long("Meaning", { max: 200 }) } },
          () => ({ front: "", back: "" }), 6, (v) => v.front || "New card", 2),
      },
    },
  },
};

/* ---------- quiz questions ---------- */

const question: Node = {
  t: "union",
  tag: "kind",
  tagLabel: "Question type",
  variants: {
    choice: {
      label: "Multiple choice / scenario",
      custom: "choice-options",
      fields: {
        id: { t: "id", prefix: "q" },
        q: long("Question"),
        scenario: long("Scenario (optional)", { help: "A short situation shown in a box above the answers." }),
        withEmail: { t: "bool", label: "Show the quiz email above the answers" },
        options: textList("Answer options", "Option", 6),
        answer: { t: "number", label: "Correct option number", min: 1, max: 6, oneBased: true, help: "1 = the first option above." },
        explain: long("Explanation"),
      },
    },
    part: {
      label: "Email anatomy: tap a part",
      fields: {
        id: { t: "id", prefix: "q" },
        q: long("Question"),
        part: { t: "choice", label: "Correct part of the email", options: Object.entries(EMAIL_PARTS).map(([value, label]) => ({ value, label })) },
        explain: long("Explanation"),
      },
    },
    flags: {
      label: "Email anatomy: select red flags",
      fields: {
        id: { t: "id", prefix: "q" },
        q: long("Question"),
        need: { t: "number", label: "How many red flags to select", min: 1, max: 6 },
        explain: long("Explanation"),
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
        companyName: text("Company name", { max: 60, help: "Shown in the logo." }),
        securityTeam: text("Security team name", { max: 80 }),
        reportEmail: text("Report-phishing mailbox", { max: 120 }),
        reportButtonName: text("Name of the report button in Outlook / Gmail", { max: 60 }),
      },
    },
    footer: long("Footer note (shown on every course page)"),
    home: {
      t: "object", label: "Learning path header",
      fields: {
        title: text("Headline (why the learner is here)", { max: 80 }),
        intro: long("One line under the headline", { max: 240 }),
        privacyNote: text("Privacy note (footer)", { max: 160 }),
      },
    },
    lessons: {
      t: "list", label: "Lessons", max: 12, min: 1, titleKey: "title",
      help: "Learners take lessons in this order, then the quiz. Each lesson needs at least one activity and one video.",
      of: {
        t: "object",
        fields: {
          slug: { t: "id", prefix: "lesson" },
          title: text("Title", { max: 80 }),
          summary: text("One-line summary (shown on the path)", { max: 120 }),
          minutes: { t: "number", label: "Time (minutes)", min: 1, max: 30 },
          blocks: {
            t: "list", label: "Screens", help: "Shown one at a time, in this order. Mix reading, activities and a short video.", of: block, max: 12, min: 1,
            make: () => ({ type: "cards", title: "", cards: [{ title: "", text: "" }] }),
            itemTitle: (v, i) => {
              const name = (block as any).variants[v.type]?.label ?? "Screen";
              const preview = v.title || v.prompt || "";
              return `${i + 1}. ${name}${preview ? ": " + String(preview).slice(0, 45) : ""}`;
            },
          },
          takeaway: text("Takeaway (one line, shown on the last screen)", { max: 160 }),
        },
      },
      make: () => ({
        slug: uid("lesson"), title: "New lesson", summary: "", minutes: 3, takeaway: "",
        blocks: [{ type: "cards", title: "", cards: [{ title: "", text: "" }] }],
      }),
      itemTitle: (v, i) => `${i + 1}. ${v.title || "Untitled lesson"}`,
    },
    quizPage: {
      t: "object", label: "Quiz settings",
      fields: {
        title: text("Title", { max: 60 }),
        intro: long("Intro", { max: 240 }),
        passMark: { t: "number", label: "Pass mark (%)", min: 10, max: 100 },
        poolSize: { t: "number", label: "Questions per attempt (0 = ask all)", min: 0, max: 50 },
        maxAttempts: { t: "number", label: "Max attempts (0 = unlimited)", min: 0, max: 20 },
      },
    },
    quizEmail: email("Quiz email (used by email-anatomy questions)"),
    quiz: {
      t: "list", label: "Questions", max: 15, min: 1, titleKey: "q",
      help: "Asked in this order. Aim for 8–10, mixing email-anatomy questions with short scenarios.",
      of: question,
      make: () => ({ kind: "choice", id: uid("q"), q: "", scenario: "", withEmail: false, options: ["", "", "", ""], answer: 0, explain: "" }),
      itemTitle: (v, i) => `Q${i + 1}. ${v.q || "New question"}`,
    },
    assessments: {
      t: "object", label: "Before / after tests (optional)",
      help: "Short multiple-choice tests before and after the course, to measure how much people learned. Leave both empty to skip.",
      fields: {
        pre: {
          t: "list", label: "Before-course test", max: 10, titleKey: "q", of: question,
          make: () => ({ kind: "choice", id: uid("q"), q: "", scenario: "", withEmail: false, options: ["", "", "", ""], answer: 0, explain: "" }),
          itemTitle: (v, i) => `Q${i + 1}. ${v.q || "New question"}`,
        },
        post: {
          t: "list", label: "After-course test", max: 10, titleKey: "q", of: question,
          make: () => ({ kind: "choice", id: uid("q"), q: "", scenario: "", withEmail: false, options: ["", "", "", ""], answer: 0, explain: "" }),
          itemTitle: (v, i) => `Q${i + 1}. ${v.q || "New question"}`,
        },
      },
    },
    flow: { t: "list", label: "Course flow", of: text("Step"), make: () => "quiz", max: 20 },
    sectionLabels: {
      t: "object",
      label: "Editor section names (optional)",
      help: "Rename the editor's sections. These names are only seen by admins; the trainee course is unchanged. Leave blank to keep the defaults.",
      fields: {
        general: text("“General” section name", { max: 40 }),
        home: text("“Learning path” section name", { max: 40 }),
        lessons: text("“Lessons” section name", { max: 40 }),
        quiz: text("“Quiz” section name", { max: 40 }),
      },
    },
  },
};

/** Admin editor sections → which top-level content keys each one shows. */
export const SECTIONS = [
  { key: "general", label: "General", keys: ["org", "footer", "sectionLabels"], blurb: "Company name, team, report mailbox and footer." },
  { key: "home", label: "Learning path", keys: ["home"], blurb: "The headline learners see first." },
  { key: "lessons", label: "Lessons", keys: ["lessons"], blurb: "Add, reorder and edit lessons, their activities and videos." },
  { key: "quiz", label: "Quiz", keys: ["quizPage", "quizEmail", "quiz", "assessments"], blurb: "Pass mark, the quiz email, the questions and the optional before/after tests." },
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
      const items = v.slice(0, node.max).map((item) => {
        const s = sanitize(item, node.of);
        // `hidden` is a property of a reorderable card, carried across any list
        // item (lesson / screen / question) without a per-variant schema field.
        if (isObj(item) && item.hidden === true && isObj(s)) s.hidden = true;
        return s;
      });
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

/**
 * Content saved before the course redesign (schema 1) had a different
 * lesson and quiz format. Those parts are dropped so the new defaults are
 * used; company names, team and footer carry over.
 */
export const CONTENT_VERSION = 2;

/** The one function every save and every read goes through. */
export function sanitizeContent(raw: unknown): CourseContent {
  let src: Record<string, any> = isObj(raw) ? raw : {};
  if (src.version !== CONTENT_VERSION) src = { org: src.org, footer: src.footer };
  // Migrate a single legacy `check` on a video into the new `checks` list.
  for (const l of Array.isArray(src.lessons) ? src.lessons : []) {
    if (!l || !Array.isArray(l.blocks)) continue;
    for (const b of l.blocks) {
      if (b && b.type === "video" && b.check && !Array.isArray(b.checks)) b.checks = [b.check];
    }
  }
  // Anything missing (e.g. a field added in a later version) falls back to the default
  const c = sanitize(src, contentSchema, defaultContent) as CourseContent;
  fixEmailFlags(c.quizEmail);
  for (const l of c.lessons) for (const b of l.blocks) {
    if (b.type === "spot") fixEmailFlags(b.email);
    if (b.type === "video") {
      // Drop any quick-check without a real question or at least two options.
      b.checks = (b.checks ?? []).filter((ck) => {
        const opts = ck.options.filter((o) => o.trim());
        if (!ck.q.trim() || opts.length < 2) return false;
        ck.answer = Math.min(ck.answer, ck.options.length - 1);
        return true;
      });
    }
  }
  for (const q of c.quiz) {
    if (q.kind !== "choice") continue;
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
  dedupe(c.quiz, "id", "q");

  // Normalise the course flow: keep only real steps, drop duplicates, then make
  // sure every lesson (hidden included) and the quiz appear exactly once.
  const slugs = c.lessons.map((l) => l.slug);
  const allowed = new Set([...slugs, "quiz"]);
  const flow: string[] = [];
  for (const k of c.flow ?? []) if (allowed.has(k) && !flow.includes(k)) flow.push(k);
  for (const s of slugs) if (!flow.includes(s)) flow.push(s);
  if (!flow.includes("quiz")) flow.push("quiz");
  c.flow = flow;
  return c;
}

/** What gets stored: the sanitised content plus its format version. */
export function toStored(c: CourseContent) {
  return { ...c, version: CONTENT_VERSION };
}

/* ---------- validation (run before Publish) ---------- */

export type ContentProblem = { where: string; message: string };
const visible = <T extends { hidden?: boolean }>(x: T) => !x.hidden;

/**
 * Checks the content is safe to show trainees. Only *visible* items are
 * checked — a hidden lesson or question never reaches a learner. Returns an
 * empty list when everything is publishable.
 */
export function validateContent(c: CourseContent): ContentProblem[] {
  const p: ContentProblem[] = [];
  if (!c.org.companyName.trim()) p.push({ where: "General", message: "Company name is empty." });
  if (!c.home.title.trim()) p.push({ where: "Learning path", message: "The headline is empty." });
  if (!c.quizPage.title.trim()) p.push({ where: "Quiz", message: "The quiz title is empty." });

  const lessons = c.lessons.filter(visible);
  if (lessons.length === 0) p.push({ where: "Lessons", message: "At least one lesson must be visible." });
  for (const l of lessons) {
    const where = `Lesson “${l.title || "Untitled"}”`;
    if (!l.title.trim()) p.push({ where, message: "The lesson title is empty." });
    const screens = l.blocks.filter(visible);
    if (screens.length === 0) p.push({ where, message: "Has no visible screens." });
    for (const b of screens) {
      if (b.type === "video") for (const ck of b.checks ?? []) {
        const opts = ck.options.filter((o) => o.trim());
        if (opts.length >= 2 && (ck.answer < 0 || ck.answer >= ck.options.length))
          p.push({ where, message: "A video quick-check has no valid correct answer." });
      }
    }
  }

  const questions = c.quiz.filter(visible);
  if (questions.length === 0) p.push({ where: "Quiz", message: "At least one question must be visible." });
  questions.forEach((q, i) => {
    const where = `Quiz question ${i + 1}`;
    if (!q.q.trim()) p.push({ where, message: "The question text is empty." });
    if (q.kind === "choice") {
      const opts = q.options.filter((o) => o.trim());
      if (opts.length < 2) p.push({ where, message: "Needs at least two answer options." });
      if (q.answer < 0 || q.answer >= q.options.length) p.push({ where, message: "No correct answer is selected." });
    }
  });
  return p;
}
