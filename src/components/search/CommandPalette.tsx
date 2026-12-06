"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  X,
  FileText,
  BookOpen,
  Bell,
  Sparkles,
  Building,
  Users,
  CornerDownLeft,
  ArrowRight,
  CalendarDays,
  ShieldCheck,
  Mail,
  CreditCard,
} from "lucide-react";
import { useSearch } from "@/lib/useSearch";
import { SearchResult } from "@/types";
import { useDialog } from "@/lib/useDialog";
import { cn } from "@/lib/utils";

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  boardEmail?: string | null;
}

function getQuickLinks(boardEmail?: string | null): { title: string; snippet: string; url: string; icon: React.ElementType }[] {
  return [
    { title: "Document Hub", snippet: "Bylaws, covenants, resolutions & minutes", url: "/documents", icon: FileText },
    { title: "Trash & recycling schedule", snippet: "Pickup days and container rules", url: "/services", icon: Sparkles },
    { title: "Submit an ARC request", snippet: "Fences, decks, paint & exterior changes", url: "/contact#arc", icon: ShieldCheck },
    { title: "Pay HOA dues", snippet: "Online portal and mail-in options", url: "/management#dues", icon: CreditCard },
    { title: "Community calendar", snippet: "Board meetings and events", url: "/calendar", icon: CalendarDays },
    { title: "Contact the board", snippet: boardEmail || "Board & management inquiries", url: "/contact", icon: Mail },
  ];
}

const CATEGORIES = ["All", "Section", "Document", "Announcement", "Service", "Floor Plan", "Governance"] as const;

function CategoryIcon({ category }: { category: string }) {
  const map: Record<string, [React.ElementType, string]> = {
    Section: [BookOpen, "text-emerald-700"],
    Document: [FileText, "text-emerald-600"],
    Announcement: [Bell, "text-amber-600"],
    Service: [Sparkles, "text-sky-600"],
    "Floor Plan": [Building, "text-purple-600"],
    Governance: [Users, "text-indigo-600"],
  };
  const [Icon, color] = map[category] ?? [FileText, "text-slate-500"];
  return <Icon className={cn("h-4 w-4", color)} />;
}

export function CommandPalette({ isOpen, onClose, boardEmail }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [activeCategory, setActiveCategory] = React.useState<string>("All");
  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const listRef = React.useRef<HTMLDivElement>(null);
  const dialogRef = useDialog<HTMLDivElement>(isOpen, onClose);
  const quickLinks = React.useMemo(() => getQuickLinks(boardEmail), [boardEmail]);

  const hasQuery = query.trim().length > 0;
  const { data, loading } = useSearch(query, { category: activeCategory, limit: 8 });
  const results = React.useMemo(() => data?.results ?? [], [data]);

  // Items the keyboard can move through: results, or quick links when idle.
  const items = hasQuery || activeCategory !== "All"
    ? results.map((r) => ({ key: r.id, url: r.url }))
    : quickLinks.map((q) => ({ key: q.url, url: q.url }));


  React.useEffect(() => {
    listRef.current?.querySelector(`[data-index="${selectedIndex}"]`)?.scrollIntoView({ block: "nearest" });
  }, [selectedIndex]);

  const go = (url: string) => {
    onClose();
    router.push(url);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((i) => (items.length ? (i + 1) % items.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (items[selectedIndex]) go(items[selectedIndex].url);
      else if (hasQuery) go(`/search?q=${encodeURIComponent(query)}`);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-3 pt-[10vh] sm:p-4 sm:pt-[12vh]">
      <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm animate-fade-in" onClick={onClose} aria-hidden />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Search the website"
        className="relative z-10 flex w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-zoom-in"
        onKeyDown={onKeyDown}
      >
        <div className="flex items-center border-b border-slate-100 px-4">
          <Search className="mr-3 h-5 w-5 shrink-0 text-emerald-600" />
          <input
            data-autofocus
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search documents, trash days, board, announcements…"
            className="w-full bg-transparent py-4 text-base text-slate-900 placeholder-slate-400 focus:outline-none"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-results"
            aria-activedescendant={items[selectedIndex] ? `palette-item-${selectedIndex}` : undefined}
            autoComplete="off"
            spellCheck={false}
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedIndex(0);
              }}
              className="cursor-pointer rounded-md p-1 text-slate-400 hover:text-slate-600"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <kbd className="ml-2 hidden rounded border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500 sm:inline-block">
            ESC
          </kbd>
        </div>

        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-slate-100 bg-slate-50/60 px-4 py-2 text-xs">
          {CATEGORIES.map((cat) => (
            <button
              type="button"
              key={cat}
              onClick={() => {
                setActiveCategory(cat);
                setSelectedIndex(0);
              }}
              className={cn(
                "cursor-pointer whitespace-nowrap rounded-full px-3 py-1 font-medium transition-colors",
                activeCategory === cat
                  ? "bg-emerald-700 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
              )}
            >
              {cat === "All" ? "All" : cat === "Governance" ? "Governance" : `${cat}s`}
            </button>
          ))}
        </div>

        <div ref={listRef} id="palette-results" role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
          {!hasQuery && activeCategory === "All" ? (
            <>
              <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Quick actions
              </p>
              {quickLinks.map((q, idx) => {
                const Icon = q.icon;
                return (
                  <div
                    key={q.url}
                    id={`palette-item-${idx}`}
                    data-index={idx}
                    role="option"
                    aria-selected={selectedIndex === idx}
                    onClick={() => go(q.url)}
                    onMouseMove={() => setSelectedIndex(idx)}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-colors",
                      selectedIndex === idx ? "bg-emerald-50" : "hover:bg-slate-50"
                    )}
                  >
                    <div className="rounded-lg border border-slate-100 bg-white p-2 shadow-xs">
                      <Icon className="h-4 w-4 text-emerald-700" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{q.title}</p>
                      <p className="truncate text-xs text-slate-500">{q.snippet}</p>
                    </div>
                    {selectedIndex === idx && <ArrowRight className="h-4 w-4 text-emerald-600" />}
                  </div>
                );
              })}
            </>
          ) : results.length > 0 ? (
            results.map((item: SearchResult, idx) => (
              <div
                key={item.id}
                id={`palette-item-${idx}`}
                data-index={idx}
                role="option"
                aria-selected={selectedIndex === idx}
                onClick={() => go(item.url)}
                onMouseMove={() => setSelectedIndex(idx)}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-xl p-3 transition-colors",
                  selectedIndex === idx ? "bg-emerald-50" : "hover:bg-slate-50"
                )}
              >
                <div className="mt-0.5 shrink-0 rounded-lg border border-slate-100 bg-white p-2 shadow-xs">
                  <CategoryIcon category={item.category} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="truncate text-sm font-semibold text-slate-900">{item.title}</h4>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      {item.category === "Section" && item.pageStart ? `Section · p. ${item.pageStart}` : item.category}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{item.snippet}</p>
                </div>
              </div>
            ))
          ) : loading ? (
            <div className="py-12 text-center text-sm text-slate-500" aria-live="polite">
              Searching documents…
            </div>
          ) : (
            <div className="py-12 text-center text-slate-500">
              <Search className="mx-auto mb-2 h-8 w-8 text-slate-300" />
              <p className="text-sm font-medium">No results for &ldquo;{query}&rdquo;</p>
              <p className="mt-1 text-xs text-slate-400">Try &ldquo;bylaws&rdquo;, &ldquo;parking&rdquo;, &ldquo;trash&rdquo; or &ldquo;fence&rdquo;.</p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-[11px] text-slate-500">
          <span className="hidden items-center gap-3 sm:flex">
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-slate-200 bg-white px-1.5">↑</kbd>
              <kbd className="rounded border border-slate-200 bg-white px-1.5">↓</kbd> navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-slate-200 bg-white px-1.5">
                <CornerDownLeft className="inline h-3 w-3" />
              </kbd>
              open
            </span>
          </span>
          {hasQuery && (
            <button
              type="button"
              onClick={() => go(`/search?q=${encodeURIComponent(query)}`)}
              className="ml-auto cursor-pointer font-semibold text-emerald-700 hover:underline"
            >
              See all results for &ldquo;{query}&rdquo; →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
