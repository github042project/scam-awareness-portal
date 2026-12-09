# Phishing Awareness Trainer

A friendly, non-punitive landing course for an **authorised internal phishing simulation**.
Employees who click the simulated email land on `/t/<token>`, learn what they missed, and
earn a certificate. The security team watches progress on `/admin`.

> **Privacy by design.** No page asks for passwords, OTPs, card numbers or personal data.
> The token is the only identifier. The certificate name is typed and rendered in the
> browser only. It is never sent to the server or saved.

---

## Quick start

The app uses **Postgres** (Neon on Vercel). See *Deploying to Vercel* below for the hosted setup.

**Local development, no cloud account needed.** Prisma ships a local Postgres:

```bash
npx prisma dev -n phish -d   # starts it in the background on port 51214
```

Then put these in `.env`. The app URL disables prepared statements, because the local
server does not support them across connections. Neon does not need this.

```
DATABASE_URL="postgres://postgres:postgres@localhost:51214/template1?sslmode=disable&connection_limit=1&pgbouncer=true"
DATABASE_URL_UNPOOLED="postgres://postgres:postgres@localhost:51214/template1?sslmode=disable"
```

Or use your Neon database's connection strings instead. Then:

```bash
cd phish-awareness
npm install            # also runs `prisma generate`
cp .env.example .env   # paste DATABASE_URL + DATABASE_URL_UNPOOLED, set ADMIN_PASSWORD
npm run setup          # applies migrations, seeds demo data if the DB is empty
npm run dev            # http://localhost:3000
```

> On Windows PowerShell, use `npm.cmd` instead of `npm` if you see
> "running scripts is disabled on this system".
>
> npm 11+ blocks dependency install scripts by default. `package.json` already
> allow-lists the four that are needed (`prisma`, `@prisma/engines`, `@prisma/client`,
> `esbuild`). If Prisma complains about a missing engine, run
> `npm rebuild prisma @prisma/engines`.

Try it:

| URL | What you see |
| --- | --- |
| `/t/demo` | Fresh learner: start the course from the reveal page |
| `/t/demo-done` | Learner who already passed: certificate unlocked |
| `/t/does-not-exist` | Friendly "invalid link" page |
| `/admin` | Dashboard (log in with `ADMIN_USER` / `ADMIN_PASSWORD` from `.env`) |

`npm run db:seed` wipes and re-seeds the demo data. `npm run db:reset` drops all tables and re-applies the migrations.

## Course flow

1. **Reveal** (`/t/[token]`): "Relax, this was a security test." Logs `link_clicked`.
2. **Email anatomy**: the lure email, with 7 numbered red-flag hotspots.
3. **Video**: the seek-locked player (see below). Later steps unlock at 100%.
4. **Lessons**: Udemy-style sidebar with 6 lessons, checkmarks and a progress %. Each lesson logs `lesson_completed`.
5. **Games**: *Phish or Legit?* (swipe, ←/→ keys, timer) and *Spot the Red Flags* (tap the suspicious phrases). Each game logs `game_played` with its score.
6. **Quiz**: 10 random questions from a pool of 16. You need 80% to pass, wrong answers get explanations, and you can retry with a fresh draw. A pass logs `quiz_passed` with the score.
7. **Certificate**: the server only shows it once a `quiz_passed` event exists. Download it as a PNG or print it to PDF.

### The seek-locked video player

`src/components/SeekLockedPlayer.tsx` (heavily commented):

- It tracks `maxWatched`, the furthest point reached through **normal playback**.
- The custom seek bar and the keyboard (←/→, Home/End) can only move back, or forward up to `maxWatched`.
- A `seeking` listener catches any other forward jump (dev tools, media keys) and **snaps back**.
- Playback speed is capped at 1×.
- The **Page Visibility API** pauses playback when the tab is hidden.
- Progress is saved to `localStorage` (`pa:<token>:video`), so a refresh resumes where you left off.
- It fires `video_progress` at 25/50/75% and `video_completed` at 100%. After that the lock lifts so people can rewatch freely.

This is a UX control, not DRM. That's fine for awareness training.

## How tokens work

- Each recipient gets one `Employee` row with a random, unguessable `token`. Their email link is `https://<host>/t/<token>`.
- The site never asks who you are. Every event is stored against the token.
- `Employee.name` is optional and only for admin reference. The employee-facing pages never display it; only the admin dashboard and PDF reports show it.
- `POST /api/events` accepts only course events (`link_clicked`, `video_progress`, `video_completed`, `lesson_completed`, `game_played`, `quiz_passed`) with a short structured value (regex `^[a-z0-9:/.\-]{1,40}$`). Free text can't get in. `email_sent` and `phish_reported` come from the seed/import or from GoPhish, never from the browser.
- Repeats are deduped (for example, a refresh doesn't log a second click).

### Creating real tokens

```bash
npx tsx scripts/import-employees.ts recipients.csv "Q1 KYC lure" https://training.example
```

`recipients.csv` has the columns `department,name` (name optional). The script creates the campaign
and employees, logs `email_sent`, and writes `recipients.links.csv` with one link per person.
Give those links to your mailer, or use GoPhish (below).

## Seeding

`prisma/seed.ts` builds one campaign, 50 employees across 8 departments and about 200 realistic
events (clicks clustered in the first day, a funnel drop-off at each stage, reporters, quiz scores).
It uses a fixed RNG seed, so the numbers are the same after every reset. It also creates the
`demo`, `demo2` and `demo-done` tokens.

## Swapping in the brand kit

Everything visual lives in **`src/config/brand.ts`**:

- `colors`: primary red, ink, surfaces, and the green/amber pair used **only** for feedback. These become CSS variables (`src/app/layout.tsx`) and Tailwind tokens (`bg-brand`, `text-ink`, … in `src/app/globals.css`), so you never edit colors anywhere else.
- `logoPath`: drop the official logo in `public/brand/` and set the path. While it's `null`, a neutral text wordmark is shown. **No real logo is bundled.**
- `companyName`, `securityTeam`, `reportEmail`, `reportButtonName`: names used in the copy.
- `course.videoSrc`: the default is a short public-domain (CC0) placeholder clip. Put your video at `public/video/training.mp4` and set `"/video/training.mp4"`.
- Font: `src/config/font.ts` (Next.js needs `next/font` in its own module). The interface (course and admin) uses `Inter` (`consoleFont`); swap it for the brand font, or use `next/font/local` with a licensed `.woff2`.
- Look and density: both the course and the admin share one compact frame (`src/components/shell/AppShell.tsx` + `CompactNav.tsx`). Sizes for buttons, fields, cards and the hover effects live in one commented "Compact density" block in `src/app/globals.css`.

All course wording (lessons, quiz pool, game cards, the annotated emails) lives in
`src/lib/content.ts`. The mascot ("Kavach", an original shield-detective) is pure SVG in
`src/components/Mascot.tsx`.

## Admin dashboard

`/admin` is protected by `src/middleware.ts` using env credentials and a signed (HMAC) httpOnly
cookie. Only `ADMIN_PASSWORD` is required; with none set, admin login is disabled. **Replace this with SSO before production.**

Every number is computed when the page loads, from `Event` rows (`src/lib/stats.ts`). No counters are stored.

The dashboard shows **training results only**. Sent / clicked / reported figures belong to your
phishing tool (for example GoPhish), so they are deliberately left out here. Only people who opened
the training link are counted.

- Headline cards: started training, completed, completion rate, still in progress, average quiz score, typical time to finish
- "What this means": plain-language takeaways generated from the numbers
- Donut charts: where trainees are now (stage) and quiz results (score bands)
- Drop-off chart: how many people reached each step of the course
- Completion by department, and a running total of started vs completed over time
- Trainee table: search, filter by department and stage, CSV export
- **PDF report per person:** the *PDF* button on each row downloads a one-person report (summary, course steps, lessons, activity log) from `/api/admin/report/<token>`. It is generated on the server and requires the admin login.
- **Group PDF report:** the PDF buttons at the top right of the dashboard follow the campaign selector.
  - *Group report* (`/api/admin/group-report?campaign=<id>`): headline numbers, the takeaways, both donut charts, the drop-off chart, completion by department and the full trainee list.
  - *Group + every person* (`...&people=1`): the group report followed by every trainee's individual report in one file (about 2 pages per person).
  - All PDF drawing lives in `src/lib/pdf-report.ts`; the takeaways and chart colours are shared with the dashboard through `src/lib/insights.ts`.
- Campaign selector when there's more than one campaign

## Content editor (change text and video without code)

Sign in at `/admin` and open **Content editor** in the left sidebar. Every piece of course copy is editable there, grouped into sections: General, Welcome page, Email anatomy, Video, Lessons, Games, Quiz and Certificate.

- **Text:** edit any field, add, remove or reorder lessons, quiz questions and inbox cards, and change the red flags on both simulated emails.
- **Video:** press *Upload a video* (MP4/WebM, up to 500 MB) or paste a direct link to a video file. Changing the video resets each employee's resume point, but anyone who already finished stays finished.
- **Save:** edits are kept while you move between sections and only go live when you press **Save changes**. Employees see them on their next page load.
- **Undo:** *Discard* drops unsaved edits; *Restore this section's defaults* brings back the original copy; *Reset all content* (under General) restores everything.

How it works: the content is stored as one JSON row in the `SiteContent` table. Every save is validated against the schema in `src/lib/content-schema.ts` (the same schema that draws the editor form), and anything missing falls back to the defaults in `src/lib/content.ts`.

Uploaded files are saved to `uploads/` and served from `/media/<file>`. Hosted serverless platforms such as Vercel have a read-only disk, so there you should host the video on your company file server or CDN and paste its link instead.

## Reading GoPhish by token

GoPhish already tracks *sent / clicked / reported* per recipient, and its per-recipient ID
(`RId`, available as `{{.RId}}` in templates) is a natural token.

**Option A: GoPhish links straight into this site.** In the GoPhish email template, set the link to
`https://training.example/t/{{.RId}}`. Then import the campaign's recipients as `Employee`
rows with `token = RId` and `department = position`. Don't import email addresses if you don't need them.

**Option B: sync GoPhish events into the event log.** Add a job (cron or a button on `/admin`)
that calls the GoPhish API and maps the timeline onto `Event`:

```ts
// GET {GOPHISH_URL}/api/campaigns/{id}/results   (header: Authorization: Bearer <API key>)
// results[]:  { id: RId, email, position, ... }
// timeline[]: { email, time, message: "Email Sent" | "Clicked Link" | "Email Reported" | ... }
const MAP = { "Email Sent": "email_sent", "Clicked Link": "link_clicked", "Email Reported": "phish_reported" } as const;
const ridByEmail = new Map(results.map((r) => [r.email, r.id]));
for (const t of timeline) {
  const type = MAP[t.message as keyof typeof MAP];
  const token = ridByEmail.get(t.email);
  if (type && token) await db.event.create({ data: { token, type, createdAt: new Date(t.time) } }); // dedupe on (token,type,time)
}
```

**Option C: keep the two halves apart.** GoPhish keeps reporting sent / clicked / reported, and
this app reports only the learning half (video / lessons / games / quiz). The dashboard already
works this way: `buildDashboard()` in `src/lib/stats.ts` ignores `email_sent` and
`phish_reported`, so imported GoPhish events never change the training numbers.

In every option, keep the local `link_clicked` (landing-page visit). It still means "reached the
training", even if GoPhish also records the click.

## Deploying to Vercel

1. **Database:** in the Vercel project, open *Storage → Create Database → Neon*, then connect it to the project. This sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
2. **Admin login:** set `ADMIN_PASSWORD` under *Settings → Environment Variables*. `ADMIN_USER` (default `admin`) and `ADMIN_SESSION_SECRET` are optional.
3. **Build command:** `npm run build:deploy`. It runs `prisma migrate deploy`, seeds the demo data **only if the database is empty**, then `next build`. Redeploys never wipe data.

Schema changes: edit `prisma/schema.prisma`, run `npx prisma migrate dev --name <change>` against a dev database, and commit the new folder in `prisma/migrations/`.

Before a real campaign, delete the demo campaign (or skip seeding) so the dashboard only shows real recipients.

## Project map

```
prisma/schema.prisma        Campaign · Employee · Event (Postgres)
prisma/migrations/          SQL migrations applied on deploy
prisma/seed.ts              demo data
scripts/import-employees.ts real recipients → tokens + links
src/config/brand.ts         ← brand kit (colors, logo, copy, video)
src/config/font.ts          ← brand font
src/lib/content.ts          ← all course copy, quiz pool, game data
src/lib/events.ts           event vocabulary + allow-lists
src/lib/stats.ts            dashboard aggregation (pure reducer)
src/lib/progress.tsx        per-token client progress + event tracking
src/components/SeekLockedPlayer.tsx
src/components/dashboard/Dashboard.tsx
src/components/games/*      Phish or Legit · Spot the Red Flags
src/app/t/[token]/*         course pages
src/app/admin/*             login, dashboard, content editor
src/app/api/admin/report/*  per-person PDF report (admin only)
src/app/api/admin/group-report  group PDF report, optionally with everyone's report
src/lib/pdf-report.ts       PDF layouts (person + group)
src/app/api/events          the only write endpoint
```

## Accessibility notes

- There's a skip link, a visible focus ring everywhere, and every control works from the keyboard (the player, both games, the quiz radios, the lesson list).
- The colour pairs meet WCAG AA (ratios are noted in `brand.ts`). Feedback never relies on colour alone: there's always a ✓/✗ icon and text.
- Live regions announce feedback, `prefers-reduced-motion` turns animations off, and the video has a text "key takeaways" alternative. Add real captions (`<track>`) when the final video is ready.
