"use client";
/** Admin frame: navigation on the left, the dashboard / editor on the right. */
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ExternalLink, LayoutDashboard, LogOut, PenLine } from "lucide-react";
import { logout } from "@/app/admin/actions";
import { SECTIONS } from "@/lib/content-schema";
import { AppShell } from "../shell/AppShell";
import { SideNav, type NavItem } from "../shell/SideNav";
import { Slide } from "../shell/Slide";
import { BrandLogo } from "../BrandLogo";

export function AdminShell({ companyName, previewToken, children }: { companyName: string; previewToken: string | null; children: React.ReactNode }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const inEditor = pathname.startsWith("/admin/content");
  const section = search.get("section") ?? "general";

  const items: NavItem[] = [
    { key: "dashboard", label: "Dashboard", meta: "Live campaign results", href: "/admin", icon: LayoutDashboard, active: !inEditor },
    {
      key: "content",
      label: "Content editor",
      meta: "Edit text, video & questions",
      href: "/admin/content",
      icon: PenLine,
      active: inEditor,
      children: SECTIONS.map((s) => ({ key: s.key, label: s.label, href: `/admin/content?section=${s.key}`, active: inEditor && section === s.key })),
    },
  ];
  if (previewToken) {
    items.push({ key: "preview", label: "Preview course", meta: "Opens in a new tab", href: `/t/${previewToken}`, icon: ExternalLink, external: true });
  }

  const sidebar = (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className="flex h-16 shrink-0 items-center px-5">
        <Link href="/admin" aria-label="Admin home">
          <BrandLogo name={companyName} tone="light" />
        </Link>
      </div>
      <p className="mt-4 px-6 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/50">Admin</p>
      <div className="mt-2 px-3">
        <SideNav items={items} label="Admin navigation" />
      </div>
      <div className="mt-auto p-4">
        <form action={logout}>
          <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-white/75 transition-colors hover:bg-white/5 hover:text-white">
            <LogOut size={18} aria-hidden /> Sign out
          </button>
        </form>
      </div>
    </div>
  );

  const topbar = (
    <div className="min-w-0 flex-1">
      <p className="text-xs font-medium text-ink-muted">Security team console</p>
      <p className="truncate font-semibold">{inEditor ? `Content editor · ${SECTIONS.find((s) => s.key === section)?.label ?? ""}` : "Dashboard"}</p>
    </div>
  );

  // Slide between dashboard and editor sections like windows
  const index = inEditor ? 1 + Math.max(0, SECTIONS.findIndex((s) => s.key === section)) : 0;
  return (
    <AppShell sidebar={sidebar} topbar={topbar}>
      <Slide index={index} id={inEditor ? "editor" : "dashboard"}>{children}</Slide>
    </AppShell>
  );
}
