import { brand } from "@/config/brand";

/** Renders the logo from brand.logoPath, or a neutral wordmark placeholder. */
export function BrandLogo({ className = "" }: { className?: string }) {
  if (brand.logoPath) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={brand.logoPath} alt={brand.logoAlt} className={`h-8 w-auto ${className}`} />;
  }
  return (
    <span className={`inline-flex items-center gap-2 font-bold text-ink ${className}`}>
      <span aria-hidden className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-sm text-white">
        {brand.companyName.charAt(0)}
      </span>
      <span>
        {brand.companyName} <span className="font-medium text-ink-muted">Security Academy</span>
      </span>
    </span>
  );
}
