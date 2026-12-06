"use client";

import * as React from "react";
import Link from "next/link";
import { Search, ArrowRight, X, Clock, Inbox } from "lucide-react";
import { ANNOUNCEMENT_CATEGORIES } from "@/lib/announcementHelpers";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { Announcement } from "@/types";

export function AnnouncementsClient({ announcements }: { announcements: Announcement[] }) {
  const [category, setCategory] = React.useState<string>("All");
  const [year, setYear] = React.useState<string>("All");
  const [query, setQuery] = React.useState("");
  const [sort, setSort] = React.useState<"newest" | "oldest">("newest");
  const deferredQuery = React.useDeferredValue(query);

  const announcementYears = React.useMemo(
    () =>
      Array.from(new Set(announcements.map((a) => a.year))).sort(
        (a, b) => Number(b) - Number(a)
      ),
    [announcements]
  );

  const filtered = React.useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const list = announcements.filter((a) => {
      if (category !== "All" && a.category !== category) return false;
      if (year !== "All" && a.year !== year) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.body.some((p) => p.toLowerCase().includes(q))
      );
    });
    return sort === "newest" ? list : [...list].reverse();
  }, [announcements, category, year, deferredQuery, sort]);

  const countFor = (cat: string) =>
    announcements.filter(
      (a) => (cat === "All" || a.category === cat) && (year === "All" || a.year === year)
    ).length;

  const hasFilters = Boolean(query || category !== "All" || year !== "All");
  const reset = () => {
    setQuery("");
    setCategory("All");
    setYear("All");
  };

  if (announcements.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <Inbox className="mx-auto mb-3 h-10 w-10 text-slate-300" />
          <h2 className="text-base font-semibold text-slate-900">No announcements published yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            Community notices and board announcements will appear here once published to the database.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
      {/* Toolbar */}
      <div className="sticky top-[6.5rem] z-20 space-y-4 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-sm backdrop-blur sm:p-5 lg:top-[7rem]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search announcements, e.g. “election”, “Oakgrove”, “management”"
              aria-label="Search announcements"
              className="h-11 w-full rounded-xl border border-slate-300 pl-10 pr-10 text-sm focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-slate-400 hover:text-slate-600"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="flex gap-3">
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              aria-label="Filter by year"
              className="h-11 flex-1 cursor-pointer rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 md:flex-none"
            >
              <option value="All">All years</option>
              {announcementYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as "newest" | "oldest")}
              aria-label="Sort order"
              className="h-11 flex-1 cursor-pointer rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 md:flex-none"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
        </div>

        <div className="no-scrollbar -mx-1 flex items-center gap-2 overflow-x-auto px-1" role="tablist" aria-label="Topic">
          {["All", ...ANNOUNCEMENT_CATEGORIES].map((cat) => (
            <button
              type="button"
              role="tab"
              aria-selected={category === cat}
              key={cat}
              onClick={() => setCategory(cat)}
              className={cn(
                "flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                category === cat
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              )}
            >
              {cat === "All" ? "All topics" : cat}
              <span
                className={cn(
                  "rounded-full px-1.5 text-[10px] font-bold",
                  category === cat ? "bg-white/20 text-white" : "bg-slate-200 text-slate-600"
                )}
              >
                {countFor(cat)}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between px-1 text-sm text-slate-500" aria-live="polite">
        <span>
          Showing <strong className="text-slate-900">{filtered.length}</strong> of {announcements.length} announcements
        </span>
        {hasFilters && (
          <button type="button" onClick={reset} className="cursor-pointer font-medium text-emerald-700 hover:underline">
            Reset filters
          </button>
        )}
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((ann) => (
            <Link
              key={ann.id}
              href={`/announcements/${ann.slug}`}
              className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-900/5"
            >
              <div className="mb-4 flex items-center justify-between gap-2">
                <Badge variant={ann.important ? "warning" : "default"}>{ann.category}</Badge>
                <time dateTime={ann.isoDate} className="text-xs font-medium text-slate-500">
                  {ann.displayDate}
                </time>
              </div>
              <h2 className="mb-2 text-lg font-bold leading-snug text-slate-900 group-hover:text-emerald-800">{ann.title}</h2>
              <p className="line-clamp-3 text-sm leading-relaxed text-slate-600">{ann.summary}</p>
              <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4 text-xs">
                <span className="flex items-center gap-1 text-slate-400">
                  <Clock className="h-3.5 w-3.5" /> {ann.readingMinutes} min read
                </span>
                <span className="flex items-center gap-1 font-semibold text-emerald-700">
                  Read notice <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <Inbox className="mx-auto mb-3 h-10 w-10 text-slate-300" />
          <h2 className="text-base font-semibold text-slate-900">No announcements match your filters</h2>
          <p className="mt-1 text-sm text-slate-500">Try a different keyword, topic or year.</p>
          <Button variant="outline" size="sm" onClick={reset} className="mt-4">
            Reset filters
          </Button>
        </div>
      )}
    </div>
  );
}
