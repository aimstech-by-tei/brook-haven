"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileText,
  Sparkles,
  Building,
  Bell,
  Users,
  ShieldCheck,
  Search,
  Menu,
  X,
  ExternalLink,
  CalendarDays,
  Mail,
  ChevronDown,
  Phone,
  Trees,
  House,
} from "lucide-react";
import { CommandPalette } from "@/components/search/CommandPalette";
import { buttonVariants } from "@/components/ui/Button";
import { formatPhoneHref } from "@/lib/trashSchedule";
import { cn } from "@/lib/utils";
import type { ManagementCompany } from "@/types";

type NavItem = { name: string; href: string; icon: React.ElementType; description?: string };

const PRIMARY: NavItem[] = [
  { name: "Documents", href: "/documents", icon: FileText },
  { name: "Services & Trash", href: "/services", icon: Sparkles },
  { name: "Announcements", href: "/announcements", icon: Bell },
  { name: "Calendar", href: "/calendar", icon: CalendarDays },
];

const COMMUNITY: NavItem[] = [
  { name: "Board Directory", href: "/directory", icon: Users, description: "Directors, terms & elections" },
  { name: "Management & Dues", href: "/management", icon: ShieldCheck, description: "Managing agent, payments, resale" },
  { name: "Floor Plans", href: "/floor-plans", icon: Building, description: "Fulton, Pinewood & Princeton models" },
];

const FORUM_URL = "https://groups.google.com/forum/#!forum/brook-haven-hoa-community-group";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

const subscribeNoop = () => () => {};
function useIsMac() {
  return React.useSyncExternalStore(
    subscribeNoop,
    () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent),
    () => true
  );
}

export function Navbar({
  management = null,
  trashSummary = null,
}: {
  management?: ManagementCompany | null;
  trashSummary?: string | null;
} = {}) {
  const pathname = usePathname();
  const isMac = useIsMac();
  const [isSearchOpen, setIsSearchOpen] = React.useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const [isCommunityOpen, setIsCommunityOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const communityRef = React.useRef<HTMLDivElement>(null);
  const phoneHref = management?.phone ? `tel:${formatPhoneHref(management.phone)}` : null;

  // Close menus on navigation.
  const [lastPath, setLastPath] = React.useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setIsMobileMenuOpen(false);
    setIsCommunityOpen(false);
  }

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Global shortcuts: Cmd/Ctrl+K and "/" open search.
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      } else if (e.key === "/" && !typing) {
        e.preventDefault();
        setIsSearchOpen(true);
      } else if (e.key === "Escape") {
        setIsCommunityOpen(false);
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Close the Community dropdown on outside click.
  React.useEffect(() => {
    if (!isCommunityOpen) return;
    const onClick = (e: MouseEvent) => {
      if (!communityRef.current?.contains(e.target as Node)) setIsCommunityOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [isCommunityOpen]);

  // Lock scroll behind the mobile menu.
  React.useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen]);

  const communityActive = COMMUNITY.some((l) => isActive(pathname, l.href));

  const linkClass = (active: boolean) =>
    cn(
      "relative whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors",
      active ? "text-emerald-800" : "text-slate-600 hover:bg-slate-100/70 hover:text-slate-900"
    );

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 w-full border-b bg-white/90 backdrop-blur-lg transition-shadow",
          scrolled ? "border-slate-200 shadow-sm shadow-slate-900/5" : "border-slate-200/70"
        )}
      >
        {/* Utility strip */}
        <div className="bg-emerald-950 px-4 py-1.5 text-xs text-emerald-100">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
            <p className="flex min-w-0 items-center gap-2 truncate">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              <span className="truncate">Official Homeowners Association Portal · Manassas, VA</span>
            </p>
            <div className="hidden items-center gap-5 text-[11px] text-emerald-200 md:flex">
              {management?.phone && phoneHref && (
                <a href={phoneHref} className="flex items-center gap-1.5 hover:text-white">
                  <Phone className="h-3 w-3" /> Management: <strong className="font-semibold text-white">{management.phone}</strong>
                </a>
              )}
              {trashSummary && (
                <Link href="/services" className="flex items-center gap-1.5 hover:text-white">
                  <Trees className="h-3 w-3" /> Trash: <strong className="font-semibold text-white">{trashSummary}</strong>
                </Link>
              )}
              <a href={FORUM_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-white">
                Community forum <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4 lg:h-[4.5rem]">
            <Link href="/" className="group flex shrink-0 items-center gap-3" aria-label="Brook Haven HOA home">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-900 text-white shadow-md shadow-emerald-900/20 transition-transform group-hover:scale-105">
                <Building className="h-5 w-5 text-emerald-50" />
              </div>
              <div className="leading-tight">
                <span className="block text-lg font-bold tracking-tight text-slate-900">
                  Brook Haven <span className="text-emerald-700">HOA</span>
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Community Portal
                </span>
              </div>
            </Link>

            <nav aria-label="Main" className="hidden items-center gap-0.5 xl:flex">
              {PRIMARY.map((link) => {
                const active = isActive(pathname, link.href);
                return (
                  <Link key={link.href} href={link.href} className={linkClass(active)} aria-current={active ? "page" : undefined}>
                    {link.name}
                    {active && <span className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-emerald-600" />}
                  </Link>
                );
              })}

              <div className="relative" ref={communityRef}>
                <button
                  type="button"
                  onClick={() => setIsCommunityOpen((v) => !v)}
                  aria-expanded={isCommunityOpen}
                  aria-haspopup="true"
                  className={cn(linkClass(communityActive), "flex cursor-pointer items-center gap-1")}
                >
                  Community
                  <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", isCommunityOpen && "rotate-180")} />
                  {communityActive && <span className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-emerald-600" />}
                </button>
                {isCommunityOpen && (
                  <div className="absolute left-1/2 top-full z-50 mt-3 w-80 -translate-x-1/2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/10 animate-slide-down">
                    {COMMUNITY.map((item) => {
                      const Icon = item.icon;
                      const active = isActive(pathname, item.href);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          className={cn(
                            "flex items-start gap-3 rounded-xl p-3 transition-colors",
                            active ? "bg-emerald-50" : "hover:bg-slate-50"
                          )}
                        >
                          <div className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                            <p className="text-xs text-slate-500">{item.description}</p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>

              <Link
                href="/contact"
                className={linkClass(isActive(pathname, "/contact"))}
                aria-current={isActive(pathname, "/contact") ? "page" : undefined}
              >
                Contact
                {isActive(pathname, "/contact") && (
                  <span className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-emerald-600" />
                )}
              </Link>
            </nav>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsSearchOpen(true)}
                className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500 transition-colors hover:border-slate-300 hover:bg-white"
                aria-label="Search website"
              >
                <Search className="h-4 w-4 text-slate-400" />
                <span className="hidden sm:inline">Search…</span>
                <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 sm:inline-flex">
                  {isMac ? "⌘" : "Ctrl"} K
                </kbd>
              </button>

              <Link href="/management#dues" className={buttonVariants({ size: "md", className: "hidden sm:inline-flex" })}>
                Pay Dues
              </Link>

              <button
                type="button"
                onClick={() => setIsMobileMenuOpen((v) => !v)}
                className="cursor-pointer rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 xl:hidden"
                aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
                aria-expanded={isMobileMenuOpen}
                aria-controls="mobile-menu"
              >
                {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </div>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div
            id="mobile-menu"
            className="max-h-[calc(100dvh-10.5rem)] md:max-h-[calc(100dvh-6.5rem)] overflow-y-auto border-t border-slate-200 bg-white px-4 pb-6 pt-3 shadow-xl animate-slide-down xl:hidden"
          >
            <nav aria-label="Mobile" className="space-y-1">
              {[...PRIMARY, ...COMMUNITY, { name: "Contact & ARC", href: "/contact", icon: Mail }].map((link) => {
                const Icon = link.icon;
                const active = isActive(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium",
                      active ? "bg-emerald-50 font-semibold text-emerald-800" : "text-slate-700 hover:bg-slate-50"
                    )}
                  >
                    <Icon className={cn("h-4 w-4", active ? "text-emerald-700" : "text-slate-400")} />
                    {link.name}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-4">
              <Link href="/management#dues" className={buttonVariants({ size: "lg", className: "w-full" })}>
                Pay Dues &amp; Assessments
              </Link>
              {phoneHref && (
                <a href={phoneHref} className={buttonVariants({ variant: "outline", size: "lg", className: "w-full" })}>
                  <Phone className="h-4 w-4" /> Call Management
                </a>
              )}
              <a
                href={FORUM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 py-2 text-xs text-slate-500 hover:text-slate-800"
              >
                Community discussion forum <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        )}
      </header>

      {/* App-style bottom tab bar for phones */}
      <nav
        aria-label="Quick navigation"
        className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(15,23,42,0.06)] backdrop-blur-lg md:hidden"
      >
        <ul className="mx-auto grid h-16 max-w-md grid-cols-5">
          {[
            { name: "Home", href: "/", icon: House },
            { name: "Documents", href: "/documents", icon: FileText },
            { name: "Search", icon: Search, onClick: () => setIsSearchOpen(true), pressed: isSearchOpen },
            { name: "Calendar", href: "/calendar", icon: CalendarDays },
            {
              name: isMobileMenuOpen ? "Close" : "Menu",
              icon: isMobileMenuOpen ? X : Menu,
              onClick: () => {
                setIsMobileMenuOpen((v) => !v);
                window.scrollTo({ top: 0 });
              },
              pressed: isMobileMenuOpen,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = "href" in tab && tab.href ? isActive(pathname, tab.href) && !isMobileMenuOpen : !!tab.pressed;
            const inner = (
              <>
                <span
                  className={cn(
                    "flex h-7 w-12 items-center justify-center rounded-full transition-colors",
                    active ? "bg-emerald-100 text-emerald-800" : "text-slate-500"
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span className={cn("text-[11px] font-medium", active ? "text-emerald-800" : "text-slate-500")}>
                  {tab.name}
                </span>
              </>
            );
            const cls = "flex h-full w-full cursor-pointer flex-col items-center justify-center gap-0.5 active:scale-95 transition-transform";
            return (
              <li key={tab.name === "Close" ? "Menu" : tab.name}>
                {"href" in tab && tab.href ? (
                  <Link href={tab.href} className={cls} aria-current={active ? "page" : undefined}>
                    {inner}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={tab.onClick}
                    className={cls}
                    aria-expanded={tab.name === "Search" ? undefined : isMobileMenuOpen}
                    aria-controls={tab.name === "Search" ? undefined : "mobile-menu"}
                  >
                    {inner}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      {isSearchOpen && <CommandPalette isOpen onClose={() => setIsSearchOpen(false)} boardEmail={management?.boardEmail} />}
    </>
  );
}
