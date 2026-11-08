"use client";

import * as React from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { Search, FileText, Bell, Sparkles, Building, Users, ArrowRight, X, Globe } from "lucide-react";
import { performSearch } from "@/lib/searchIndex";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/layout/PageHeader";
import { cn } from "@/lib/utils";

const CATEGORIES = ["All", "Document", "Announcement", "Service", "Floor Plan", "Governance", "Page"] as const;
const SUGGESTED = ["bylaws", "trash schedule", "parking", "fulton floor plan", "board election", "architectural standards"];

const ICONS: Record<string, [React.ElementType, string]> = {
  Document: [FileText, "bg-emerald-50 text-emerald-700"],
  Announcement: [Bell, "bg-amber-50 text-amber-700"],
  Service: [Sparkles, "bg-sky-50 text-sky-700"],
  "Floor Plan": [Building, "bg-purple-50 text-purple-700"],
  Governance: [Users, "bg-indigo-50 text-indigo-700"],
  Page: [Globe, "bg-slate-100 text-slate-600"],
};

const BADGE: Record<string, "success" | "warning" | "info" | "default" | "slate"> = {
  Document: "success",
  Announcement: "warning",
  Service: "info",
};

function Highlight({ text, query }: { text: string; query: string }) {
  const terms = query.trim().split(/\s+/).filter((t) => t.length > 1).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!terms.length) return <>{text}</>;
  const re = new RegExp(`(${terms.join("|")})`, "gi");
  return (
    <>
      {text.split(re).map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="rounded bg-emerald-100 px-0.5 text-emerald-900">
            {part}
          </mark>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        )
      )}
    </>
  );
}

export default function SearchPage() {
  return (
    <>
      <PageHeader
        eyebrow="Site-wide search"
        icon={Search}
        title="Search Brook Haven"
        description="Search across bylaws, resolutions, meeting minutes, announcements, services, board members and floor plans."
        breadcrumbs={[{ label: "Search" }]}
      />
      <React.Suspense fallback={<div className="mx-auto max-w-4xl px-4 py-12 text-slate-500">Loading search…</div>}>
        <SearchContent />
      </React.Suspense>
    </>
  );
}

function SearchContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("q") ?? "";

  const [query, setQuery] = React.useState(urlQuery);
  const [category, setCategory] = React.useState<string>("All");
  const deferredQuery = React.useDeferredValue(query);

  // Follow back/forward navigation and links like /search?q=parking.
  const [lastUrlQuery, setLastUrlQuery] = React.useState(urlQuery);
  if (urlQuery !== lastUrlQuery) {
    setLastUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

  // Keep the URL shareable while typing (debounced).
  React.useEffect(() => {
    const t = setTimeout(() => {
      const trimmed = query.trim();
      if (trimmed === urlQuery) return;
      router.replace(trimmed ? `${pathname}?q=${encodeURIComponent(trimmed)}` : pathname, { scroll: false });
    }, 350);
    return () => clearTimeout(t);
  }, [query, urlQuery, pathname, router]);

  const allResults = React.useMemo(() => performSearch(deferredQuery), [deferredQuery]);
  const results = category === "All" ? allResults : allResults.filter((r) => r.category === category);
  const counts = React.useMemo(() => {
    const c: Record<string, number> = { All: allResults.length };
    for (const r of allResults) c[r.category] = (c[r.category] ?? 0) + 1;
    return c;
  }, [allResults]);

  const hasQuery = deferredQuery.trim().length > 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:py-12">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          router.replace(`${pathname}?q=${encodeURIComponent(query.trim())}`, { scroll: false });
        }}
        className="relative"
      >
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-emerald-600" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search documents, trash schedule, bylaws, meetings…"
          aria-label="Search the website"
          autoFocus
          className="h-14 w-full rounded-2xl border border-slate-300 bg-white pl-12 pr-12 text-base shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute right-4 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-slate-400 hover:text-slate-600"
            aria-label="Clear search"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </form>

      {hasQuery && (
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1" role="tablist" aria-label="Result type">
          {CATEGORIES.map((cat) => {
            const n = counts[cat] ?? 0;
            if (cat !== "All" && n === 0) return null;
            return (
              <button
                type="button"
                role="tab"
                aria-selected={category === cat}
                key={cat}
                onClick={() => setCategory(cat)}
                className={cn(
                  "flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                  category === cat ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                )}
              >
                {cat === "All" ? "All results" : `${cat}s`}
                <span className="opacity-70">{n}</span>
              </button>
            );
          })}
        </div>
      )}

      {!hasQuery && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">Popular searches</p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED.map((s) => (
              <button
                type="button"
                key={s}
                onClick={() => setQuery(s)}
                className="cursor-pointer rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {hasQuery && (
        <p className="px-1 text-sm text-slate-500" aria-live="polite">
          {results.length} {results.length === 1 ? "result" : "results"} for{" "}
          <strong className="text-slate-900">&ldquo;{deferredQuery}&rdquo;</strong>
          {category !== "All" && ` in ${category}s`}
        </p>
      )}

      {hasQuery && results.length > 0 && (
        <ul className="space-y-3">
          {results.map((item) => {
            const [Icon, tone] = ICONS[item.category] ?? ICONS.Page;
            return (
              <li key={item.id}>
                <Link
                  href={item.url}
                  className="group flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-emerald-200 hover:shadow-md"
                >
                  <div className={cn("mt-0.5 shrink-0 rounded-xl p-2.5", tone)}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex items-center gap-2">
                      <Badge variant={BADGE[item.category] ?? "default"}>{item.category}</Badge>
                      {item.date && <span className="text-xs text-slate-400">{item.date}</span>}
                    </div>
                    <h2 className="font-semibold text-slate-900 group-hover:text-emerald-700">
                      <Highlight text={item.title} query={deferredQuery} />
                    </h2>
                    <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-600">
                      <Highlight text={item.snippet} query={deferredQuery} />
                    </p>
                  </div>
                  <ArrowRight className="h-5 w-5 shrink-0 self-center text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-600" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {hasQuery && results.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <Search className="mx-auto mb-3 h-10 w-10 text-slate-300" />
          <h2 className="font-semibold text-slate-900">No results for &ldquo;{deferredQuery}&rdquo;</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
            Check the spelling or try a broader term like &ldquo;trash&rdquo;, &ldquo;parking&rdquo;, &ldquo;dues&rdquo; or &ldquo;minutes&rdquo;.
          </p>
          <Button variant="outline" size="sm" onClick={() => { setQuery(""); setCategory("All"); }} className="mt-4">
            Clear search
          </Button>
        </div>
      )}
    </div>
  );
}
