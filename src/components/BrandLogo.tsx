import { brand } from "@/config/brand";

/**
 * Compact wordmark: the logo from brand.logoPath, or a neutral placeholder
 * (24px initial tile + company name). `name` lets the admin-edited company
 * name override the brand-kit default; `tag` adds a small outlined label
 * next to it (e.g. "Admin").
 */
export function BrandLogo({ className = "", name = brand.companyName, tag }: { className?: string; name?: string; tag?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      {brand.logoPath ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={brand.logoPath} alt={brand.logoAlt} className="h-6 w-auto" />
      ) : (
        <>
          <span aria-hidden className="grid h-6 w-6 place-items-center rounded-md bg-brand text-[12px] font-bold text-white">
            {name.charAt(0)}
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-ink">{name}</span>
        </>
      )}
      {tag && <span className="rounded border border-line px-1.5 py-px text-[10px] font-medium uppercase tracking-wide text-ink-muted">{tag}</span>}
    </span>
  );
}
