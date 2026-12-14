"use client";
/**
 * Admin frame: navigation on the left, the dashboard / editor on the right.
 * Same compact AppShell + CompactNav as the course.
 */
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronRight, ExternalLink, LayoutDashboard, LogOut, PenLine, ShieldCheck, Users } from "lucide-react";
import { logout } from "@/app/admin/actions";
import { SECTIONS } from "@/lib/content-schema";
import { brand } from "@/config/brand";
import { AppShell } from "../shell/AppShell";
import { Slide } from "../shell/Slide";
import { CompactNav, type CompactNavItem } from "../shell/CompactNav";
import { BrandLogo } from "../BrandLogo";

export function AdminShell({ companyName, previewToken, sectionLabels, children }: { companyName: string; previewToken: string | null; sectionLabels?: Record<string, string | undefined>; children: React.ReactNode }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const inEditor = pathname.startsWith("/admin/content");
  const inEmployees = pathname.startsWith("/admin/employees");
  const section = search.get("section") ?? "general";
  const labelFor = (key: string, fallback: string) => sectionLabels?.[key]?.trim() || fallback;
  const sectionLabel = labelFor(section, SECTIONS.find((s) => s.key === section)?.label ?? "");

  const items: CompactNavItem[] = [
    { key: "dashboard", label: "Dashboard", href: "/admin", icon: LayoutDashboard, active: !inEditor && !inEmployees },
    { key: "employees", label: "Employees", href: "/admin/employees", icon: Users, active: inEmployees },
    {
      key: "content",
      label: "Content editor",
      href: "/admin/content",
      icon: PenLine,
      active: inEditor,
      children: SECTIONS.map((s) => ({ key: s.key, label: labelFor(s.key, s.label), href: `/admin/content?section=${s.key}`, active: inEditor && section === s.key })),
    },
  ];

  const sidebar = (
    <div className="flex h-full flex-col overflow-y-auto px-3 pb-3">
      {/* Wordmark (or the official logo once brand.logoPath is set) */}
      <div className="flex h-12 shrink-0 items-center px-1.5">
        <Link href="/admin" aria-label="Admin home">
          <BrandLogo name={companyName} tag="Admin" />
        </Link>
      </div>

      {previewToken && (
        <a href={`/t/${previewToken}`} target="_blank" rel="noreferrer" className="btn-ghost mt-2 w-full">
          <ExternalLink aria-hidden /> Preview course
        </a>
      )}

      <div className="mt-4">
        <CompactNav items={items} label="Admin navigation" />
      </div>

      <div className="mt-auto space-y-2 pt-4">
        <div className="flex items-center gap-2 rounded-lg border border-line bg-canvas px-2.5 py-2">
          <ShieldCheck size={15} className="shrink-0 text-correct" aria-hidden />
          <p className="min-w-0 text-[11.5px] leading-tight">
            <span className="block font-semibold">Security team</span>
            <span className="block truncate text-ink-muted">{brand.securityTeam}</span>
          </p>
        </div>
        <form action={logout}>
          <button className="flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium text-ink-muted transition-colors hover:bg-canvas hover:text-ink">
            <LogOut size={15} aria-hidden /> Sign out
          </button>
        </form>
      </div>
    </div>
  );

  // Breadcrumb in the 48px top bar
  const topbar = (
    <nav aria-label="Breadcrumb" className="flex min-w-0 flex-1 items-center gap-1.5 text-[13px]">
      <span className="text-ink-muted">Console</span>
      <ChevronRight size={13} className="text-ink-muted" aria-hidden />
      {inEditor ? (
        <>
          <Link href="/admin/content" className="text-ink-muted hover:text-ink">Content editor</Link>
          <ChevronRight size={13} className="text-ink-muted" aria-hidden />
          <span className="truncate font-medium" aria-current="page">{sectionLabel}</span>
        </>
      ) : (
        <span className="font-medium" aria-current="page">{inEmployees ? "Employees" : "Dashboard"}</span>
      )}
    </nav>
  );

  // Slide between dashboard and editor sections like windows
  const index = inEditor ? 2 + Math.max(0, SECTIONS.findIndex((s) => s.key === section)) : inEmployees ? 1 : 0;
  return (
    <AppShell sidebar={sidebar} topbar={topbar} className="admin-dark">
      <Slide index={index} id={inEditor ? "editor" : inEmployees ? "employees" : "dashboard"}>{children}</Slide>
    </AppShell>
  );
}
