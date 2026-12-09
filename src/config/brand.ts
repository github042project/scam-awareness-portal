/**
 * ============================================================================
 *  BRAND KIT — the ONE place to drop in the official Airtel brand assets.
 * ============================================================================
 *
 *  Everything visual in the app reads from here:
 *    • colors   → injected as CSS variables in src/app/layout.tsx and exposed
 *                 to Tailwind as `brand`, `brand-dark`, `ink`, etc.
 *                 (see the @theme block in src/app/globals.css)
 *    • logo     → <BrandLogo/> (src/components/BrandLogo.tsx)
 *    • font     → the loader lives in src/config/font.ts (Next.js requires
 *                 next/font calls in their own module); change it there.
 *    • copy     → company / team names used in microcopy and certificate
 *
 *  All values below are PLACEHOLDERS.
 */

export const brand = {
  /** Company + team names used in copy ("Relax, this was a security test by …") */
  companyName: "Airtel",
  securityTeam: "Airtel Information Security",
  /** Where employees report suspicious mail (shown in lessons + footer) */
  reportEmail: "report-phishing@example.invalid", // TODO: real internal mailbox
  reportButtonName: "Report Phish", // name of the Outlook/Gmail add-in button

  /**
   * Logo. Put the official SVG/PNG at public/brand/ and set the path.
   * While `logoPath` is null, a neutral text wordmark is rendered instead —
   * we intentionally do NOT ship any real company logo.
   */
  logoPath: null as string | null, // e.g. "/brand/airtel-logo.svg"
  logoAlt: "Airtel",

  /**
   * Colors. Hex only. Keep text/background pairs at WCAG AA (4.5:1) or better.
   *   primary  #E40000 on white ≈ 4.9:1  ✔ (placeholder Airtel red)
   *   ink      #2A2A2A on white ≈ 14:1   ✔
   * Green/amber are reserved for correct/wrong FEEDBACK only — don't use them
   * for decoration, so their meaning stays obvious.
   */
  colors: {
    primary: "#E40000", //      buttons, highlights, progress
    primaryDark: "#B30000", //  hover/pressed states
    primarySoft: "#FDECEC", //  tinted backgrounds, chips
    ink: "#2A2A2A", //          body text
    inkMuted: "#5F5F5F", //     secondary text (≈ 6.4:1 on white)
    surface: "#FFFFFF", //      cards
    canvas: "#F7F7F8", //       page background
    border: "#E6E6E8",
    correct: "#15803D", //      feedback: correct (≈ 5.0:1 on white)
    correctSoft: "#E8F6EC",
    wrong: "#B45309", //        feedback: wrong / caution (amber, ≈ 5.0:1)
    wrongSoft: "#FDF3E6",
    sidebar: "#16161B", //      left navigation background (white text ≈ 18:1)
    sidebarAccent: "#2B0D10", // subtle red glow at the top of the sidebar
  },

  /** Display name of the font family (the loader is in src/config/font.ts) */
  fontName: "Poppins",

  /** Course media */
  course: {
    /**
     * Training video. Drop your file at public/video/training.mp4 and set
     * videoSrc to "/video/training.mp4". The default is a short public-domain
     * (CC0) clip from MDN, used purely as a placeholder.
     */
    videoSrc: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    videoTitle: "Phishing in 5 minutes: how the hook works",
    videoPoster: null as string | null,
    passMark: 80, // quiz pass percentage
    quizLength: 10, // questions drawn from the pool per attempt
  },
} as const;

export type Brand = typeof brand;
