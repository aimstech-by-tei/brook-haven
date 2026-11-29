"use client";

import * as React from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  Search,
  FileText,
  BookOpen,
  Bell,
  Sparkles,
  Building,
  Users,
  ArrowRight,
  X,
  Globe,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Quote,
} from "lucide-react";
import { useSearch } from "@/lib/useSearch";
import { SearchResult } from "@/types";
import { PDFViewerModal } from "@/components/documents/PDFViewerModal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/layout/PageHeader";
import { cn } from "@/lib/utils";

const CATEGORIES = ["All", "Section", "Document", "Announcement", "Service", "Floor Plan", "Governance", "Page"] as const;

const SUGGESTED = [
  "When do I have to put away trash cans?",
  "visitor parking and towing rules",
  "approval needed for a new fence or deck",
  "late assessment fees and liens",
  "board quorum and annual election",
  "Fulton model floor plan",
];

const STOP_HIGHLIGHT = new Set([
  "the", "and", "for", "are", "was", "were", "with", "that", "this", "from",
  "have", "has", "had", "what", "when", "where", "which", "who", "how", "can",
  "could", "would", "should", "does", "did", "need", "put", "away", "new", "into",
]);

const ICONS: Record<string, [React.ElementType, string]> = {
  Section: [BookOpen, "bg-emerald-50 text-emerald-700"],
  Document: [FileText, "bg-emerald-50 text-emerald-700"],
  Announcement: [Bell, "bg-amber-50 text-amber-700"],
  Service: [Sparkles, "bg-sky-50 text-sky-700"],
  "Floor Plan": [Building, "bg-purple-50 text-purple-700"],
  Governance: [Users, "bg-indigo-50 text-indigo-700"],
  Page: [Globe, "bg-slate-100 text-slate-600"],
};

const BADGE: Record<string, "success" | "warning" | "info" | "default" | "slate"> = {
  Section: "success",
  Document: "success",
  Announcement: "warning",
  Service: "info",
};

function Highlight({ text, query }: { text: string; query: string }) {
  const terms = query
    .trim()
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2 && !STOP_HIGHLIGHT.has(t))
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!terms.length) return <>{text}</>;
  const re = new RegExp(`(${terms.join("|")}[a-z]*)`, "gi");
  return (
    <>
      {text.split(re).map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="rounded bg-emerald-100 px-0.5 text-emerald-950">
            {part}
          </mark>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        )
      )}
    </>
  );
}

interface PreviewState {
  title: string;
  url: string;
  format: "pdf" | "docx" | "csv";
  initialPage?: number;
  sectionHeading?: string;
  sectionText?: string;
  meta?: string;
}

export default function SearchPage() {
  return (
    <>
      <PageHeader
        eyebrow="Natural-language document & site search"
        icon={Search}
        title="Search Brook Haven"
        description="Ask questions in plain English to locate exact sections inside bylaws, covenants, architectural standards, resolutions, and meeting minutes."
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
  const [expandedIds, setExpandedIds] = React.useState<Record<string, boolean>>({});
  const [preview, setPreview] = React.useState<PreviewState | null>(null);
  const { data, loading, error, isStale } = useSearch(query, { includeText: true, limit: 30, fetchWhenEmpty: true });
  // The query the displayed results belong to (lags the input slightly while fetching).
  const deferredQuery = query.trim() ? (data?.query ?? query) : "";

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

  const allResults = React.useMemo(() => data?.results ?? [], [data]);
  const answer = data?.answer ?? null;

  const results = category === "All" ? allResults : allResults.filter((r) => r.category === category);
  const counts = React.useMemo(() => {
    const c: Record<string, number> = { All: allResults.length };
    for (const r of allResults) c[r.category] = (c[r.category] ?? 0) + 1;
    return c;
  }, [allResults]);

  const hasQuery = deferredQuery.trim().length > 0;
  const showAnswer =
    hasQuery &&
    answer &&
    answer.citations.length > 0 &&
    (category === "All" || category === "Section");

  const openSectionPreview = (item: {
    docTitle?: string;
    title: string;
    filePath?: string;
    format?: "pdf" | "docx" | "csv";
    pageStart?: number;
    pageEnd?: number;
    sectionHeading?: string;
    fullText?: string;
  }) => {
    if (!item.filePath || !item.format) return;
    if (item.format === "csv") {
      router.push(item.filePath);
      return;
    }
    const pageLabel =
      item.pageStart && item.pageEnd && item.pageEnd !== item.pageStart
        ? `Pages ${item.pageStart}–${item.pageEnd}`
        : item.pageStart
          ? `Page ${item.pageStart}`
          : undefined;
    setPreview({
      title: item.docTitle ?? item.title,
      url: item.filePath,
      format: item.format,
      initialPage: item.format === "pdf" ? item.pageStart : undefined,
      sectionHeading: item.sectionHeading,
      sectionText: item.fullText,
      meta: [item.format.toUpperCase(), item.sectionHeading, pageLabel].filter(Boolean).join(" · "),
    });
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:py-12">
      <div className="space-y-2">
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
            placeholder="Ask a question, e.g. “When do trash cans need to be stored?” or “fence approval”…"
            aria-label="Search documents and website in natural language"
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
        <p className="px-1 text-xs text-slate-500">
          {data
            ? `Indexed ${data.sectionCount} document sections across ${data.documentCount} official files (BM25 + TF-IDF hybrid retrieval).`
            : "Loading section index…"}
          {loading && query.trim() && <span className="ml-2 text-emerald-700">Searching…</span>}
          {error && <span className="ml-2 text-red-600">{error}. Please try again.</span>}
        </p>
      </div>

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
                {cat === "All" ? "All results" : cat === "Governance" ? "Governance" : `${cat}s`}
                <span className="opacity-70">{n}</span>
              </button>
            );
          })}
        </div>
      )}

      {!hasQuery && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
            Try asking in natural language
          </p>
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

      {showAnswer && (
        <section
          aria-label="Relevant policy excerpts"
          className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/90 via-white to-white p-5 shadow-xs sm:p-6"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-emerald-100 p-1.5 text-emerald-700">
                <Quote className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-bold text-slate-900">Direct Policy Excerpts</h2>
            </div>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
              {answer.confidence === "high" ? "High relevance match" : "Cited from documents"}
            </span>
          </div>
          <ul className="space-y-3">
            {answer.citations.map((cit, idx) => {
              const matchingResult = allResults.find((r) => r.id === cit.chunkId);
              return (
                <li key={`${cit.chunkId}-${idx}`} className="rounded-xl border border-emerald-100 bg-white/90 p-3.5">
                  <p className="text-sm leading-relaxed text-slate-700">
                    <Highlight text={cit.sentence} query={deferredQuery} />
                  </p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-500">
                      {cit.docTitle} · <span className="text-emerald-800">{cit.sectionHeading}</span>
                      {cit.format === "pdf" ? ` · p. ${cit.pageStart}` : ""}
                    </span>
                    {cit.format !== "csv" && (
                      <button
                        type="button"
                        onClick={() =>
                          openSectionPreview({
                            docTitle: cit.docTitle,
                            title: cit.docTitle,
                            filePath: cit.filePath,
                            format: cit.format,
                            pageStart: cit.pageStart,
                            pageEnd: cit.pageEnd,
                            sectionHeading: cit.sectionHeading,
                            fullText: matchingResult?.fullText ?? cit.sentence,
                          })
                        }
                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900 hover:underline"
                      >
                        {cit.format === "pdf" ? `Open PDF p. ${cit.pageStart}` : "Read section"}
                        <ExternalLink className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {hasQuery && (
        <p className="px-1 text-sm text-slate-500" aria-live="polite">
          {results.length} {results.length === 1 ? "result" : "results"} for{" "}
          <strong className="text-slate-900">&ldquo;{deferredQuery}&rdquo;</strong>
          {category !== "All" && ` in ${category}s`}
        </p>
      )}

      {hasQuery && results.length > 0 && (
        <ul className={cn("space-y-3 transition-opacity", isStale && "opacity-60")} aria-busy={isStale}>
          {results.map((item: SearchResult) => {
            const [Icon, tone] = ICONS[item.category] ?? ICONS.Page;
            const isSection = item.category === "Section";
            const isExpanded = !!expandedIds[item.id];
            const pageLabel =
              item.pageStart && item.pageEnd && item.pageEnd !== item.pageStart
                ? `pp. ${item.pageStart}–${item.pageEnd}`
                : item.pageStart
                  ? `p. ${item.pageStart}`
                  : null;

            if (isSection) {
              return (
                <li
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-emerald-200 hover:shadow-md"
                >
                  <div className="flex items-start gap-4">
                    <div className={cn("mt-0.5 shrink-0 rounded-xl p-2.5", tone)}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="mb-1.5 flex flex-wrap items-center gap-2">
                        <Badge variant="success">Section</Badge>
                        {item.format === "pdf" && pageLabel && (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                            {pageLabel}
                          </span>
                        )}
                        {item.score !== undefined && (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                            {Math.round(item.score * 100)}% match
                          </span>
                        )}
                        {item.date && <span className="text-xs text-slate-400">{item.date}</span>}
                      </div>

                      <h2 className="font-semibold text-slate-900">
                        <Highlight text={item.docTitle ?? item.title} query={deferredQuery} />
                      </h2>
                      {item.sectionHeading && (
                        <p className="mt-0.5 text-xs font-semibold uppercase tracking-wide text-emerald-700">
                          § <Highlight text={item.sectionHeading} query={deferredQuery} />
                        </p>
                      )}

                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        <Highlight text={isExpanded && item.fullText ? item.fullText : item.snippet} query={deferredQuery} />
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        {item.filePath && item.format && item.format !== "csv" && (
                          <button
                            type="button"
                            onClick={() => openSectionPreview(item)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            {item.format === "pdf" && item.pageStart
                              ? `Open PDF at page ${item.pageStart}`
                              : "Preview extracted section"}
                          </button>
                        )}
                        {item.fullText && item.fullText.length > item.snippet.length && (
                          <button
                            type="button"
                            onClick={() => toggleExpand(item.id)}
                            className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                          >
                            {isExpanded ? (
                              <>
                                Show excerpt <ChevronUp className="h-3.5 w-3.5" />
                              </>
                            ) : (
                              <>
                                Read full section <ChevronDown className="h-3.5 w-3.5" />
                              </>
                            )}
                          </button>
                        )}
                        <Link
                          href={item.url}
                          className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-emerald-700"
                        >
                          Locate in Document Hub <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </li>
              );
            }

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

      {hasQuery && !loading && results.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <Search className="mx-auto mb-3 h-10 w-10 text-slate-300" />
          <h2 className="font-semibold text-slate-900">No results for &ldquo;{deferredQuery}&rdquo;</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
            Try asking about &ldquo;trash containers&rdquo;, &ldquo;visitor parking&rdquo;, &ldquo;fences&rdquo;, &ldquo;assessments&rdquo;, or &ldquo;quorum&rdquo;.
          </p>
          <Button variant="outline" size="sm" onClick={() => { setQuery(""); setCategory("All"); }} className="mt-4">
            Clear search
          </Button>
        </div>
      )}

      <PDFViewerModal
        isOpen={!!preview}
        onClose={() => setPreview(null)}
        documentTitle={preview?.title ?? ""}
        documentUrl={preview?.url ?? ""}
        format={preview?.format ?? "pdf"}
        initialPage={preview?.initialPage}
        sectionHeading={preview?.sectionHeading}
        sectionText={preview?.sectionText}
        meta={preview?.meta}
      />
    </div>
  );
}
