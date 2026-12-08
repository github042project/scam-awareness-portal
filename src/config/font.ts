/**
 * Font loader. Swap `Poppins` for the official brand font here
 * (any next/font/google font, or next/font/local for a licensed .woff2).
 * Also update `fontName` in src/config/brand.ts.
 */
import { Poppins } from "next/font/google";

export const brandFont = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-brand",
});
