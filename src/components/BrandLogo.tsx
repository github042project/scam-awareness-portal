import { brand } from "@/config/brand";

/**
 * Renders the logo from brand.logoPath, or a neutral wordmark placeholder.
 * `name` lets the admin-edited company name override the brand-kit default;
 * `tone="light"` is for dark backgrounds (the sidebar).
 */
export function BrandLogo({ className = "", name = brand.companyName, tone = "dark" }: { className?: string; name?: string; tone?: "dark" | "light" }) {
  if (brand.logoPath) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={brand.logoPath} alt={brand.logoAlt} className={`h-8 w-auto ${className}`} />;
  }
  return (
    <span className={`inline-flex items-center gap-2.5 font-bold ${tone === "light" ? "text-white" : "text-ink"} ${className}`}>
      <span aria-hidden className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand to-brand-dark text-base text-white shadow-lg shadow-brand/30">
        {name.charAt(0)}
      </span>
      <span className="leading-tight">
        {name}
        <span className={`block text-xs font-medium ${tone === "light" ? "text-white/60" : "text-ink-muted"}`}>Security Academy</span>
      </span>
    </span>
  );
}
