/**
 * Font loaders. Swap `Poppins` for the official brand font here
 * (any next/font/google font, or next/font/local for a licensed .woff2).
 * Also update `fontName` in src/config/brand.ts.
 */
import { Inter, Poppins } from "next/font/google";

/** Employee-facing course font. */
export const brandFont = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-brand",
});

/**
 * Compact UI font for the admin console (dense tables, small labels).
 * Inter is built for small sizes on screens, so the console can run at
 * 12–13px and still read cleanly. Used for everything inside `.compact` (course + admin).
 */
export const consoleFont = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-console",
});
