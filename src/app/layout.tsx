import type { Metadata } from "next";
import type { CSSProperties } from "react";
import "./globals.css";
import { brand } from "@/config/brand";
import { brandFont, consoleFont } from "@/config/font";

export const metadata: Metadata = {
  title: `Security Awareness · ${brand.companyName}`,
  description: "A short, friendly phishing-awareness course.",
  robots: { index: false, follow: false },
};

// Brand colors → CSS variables (consumed by Tailwind via globals.css)
const c = brand.colors;
const brandVars = {
  "--brand-primary": c.primary,
  "--brand-primary-dark": c.primaryDark,
  "--brand-primary-soft": c.primarySoft,
  "--brand-ink": c.ink,
  "--brand-ink-muted": c.inkMuted,
  "--brand-surface": c.surface,
  "--brand-canvas": c.canvas,
  "--brand-border": c.border,
  "--brand-correct": c.correct,
  "--brand-correct-soft": c.correctSoft,
  "--brand-wrong": c.wrong,
  "--brand-wrong-soft": c.wrongSoft,
  "--brand-sidebar": c.sidebar,
  "--brand-sidebar-accent": c.sidebarAccent,
} as CSSProperties;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${brandFont.variable} ${consoleFont.variable}`} style={brandVars}>
      <body className="min-h-screen font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-brand focus:px-4 focus:py-2 focus:text-white">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
