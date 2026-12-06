"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FileText, Search, X, LayoutGrid, List, FolderOpen } from "lucide-react";
import { documentsData } from "@/data/documents";
import { DocumentItem, DocumentCategory } from "@/types";
import { DocumentCard } from "@/components/documents/DocumentCard";
import { PDFViewerModal } from "@/components/documents/PDFViewerModal";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/layout/PageHeader";
import { cn } from "@/lib/utils";

type SortKey = "featured" | "newest" | "oldest" | "az";
type FormatKey = "all" | "pdf" | "docx";
type ViewKey = "grid" | "list";
const SORTS: SortKey[] = ["featured", "newest", "oldest", "az"];
const FORMATS: FormatKey[] = ["all", "pdf", "docx"];

const CATEGORIES: { key: DocumentCategory; label: string }[] = [
  { key: "all", label: "All" },
  { key: "governance", label: "Governance & Bylaws" },
  { key: "resolutions", label: "Resolutions" },
  { key: "arc", label: "Architectural (ARC)" },
  { key: "minutes", label: "Meeting Minutes" },
  { key: "floor-plans", label: "Floor Plans" },
];

/** Sortable timestamp from free-form dates like "2023" or "March 18, 2021". */
function dateValue(doc: DocumentItem): number | null {
  if (/^\d{4}$/.test(doc.date)) return new Date(Number(doc.date), 0, 1).getTime();
  const t = Date.parse(doc.date);
  return Number.isNaN(t) ? null : t;
}

export default function DocumentsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Official records & resource center"
        icon={FileText}
        title="Document Hub"
        description="Search, preview and download every official Brook Haven HOA document — governing documents, policy resolutions, architectural standards, floor plans and meeting minutes."
        breadcrumbs={[{ label: "Documents" }]}
      />
      <React.Suspense fallback={<DocumentsSkeleton />}>
        <DocumentsContent />
      </React.Suspense>
    </>
  );
}

function DocumentsSkeleton() {
  return (
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-5 px-4 py-10 sm:px-6 md:grid-cols-2 lg:grid-cols-3 lg:px-8">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ))}
    </div>
  );
}

function DocumentsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const highlightId = searchParams.get("highlight");
  const pageParam = searchParams.get("page");
  const parsedPage = pageParam ? Number.parseInt(pageParam, 10) : NaN;
  const initialPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : undefined;
  const paramCategory = searchParams.get("category") as DocumentCategory | null;
  const activeCategory: DocumentCategory =
    paramCategory && CATEGORIES.some((c) => c.key === paramCategory) ? paramCategory : "all";

  const paramFormat = searchParams.get("format");
  const paramSort = searchParams.get("sort");
  const paramView = searchParams.get("view");

  const [query, setQuery] = React.useState(searchParams.get("q") ?? "");
  const format: FormatKey = FORMATS.includes(paramFormat as FormatKey) ? (paramFormat as FormatKey) : "all";
  const sort: SortKey = SORTS.includes(paramSort as SortKey) ? (paramSort as SortKey) : "featured";
  const view: ViewKey = paramView === "list" || paramView === "grid" ? paramView : "grid";
  const [preview, setPreview] = React.useState<DocumentItem | null>(null);
  const deferredQuery = React.useDeferredValue(query);

  // Every filter lives in the URL so filtered views can be shared, bookmarked
  // and survive a reload. Default values are dropped to keep links short.
  const updateParams = React.useCallback(
    (patch: Record<string, string | null>) => {
      const params = new URLSearchParams(window.location.search);
      for (const [key, value] of Object.entries(patch)) {
        if (value === null || value === "" || value === "all" || value === "featured" || value === "grid") params.delete(key);
        else params.set(key, value);
      }
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router]
  );

  const setCategory = (key: DocumentCategory) => updateParams({ category: key, highlight: null, page: null });
  const setFormat = (value: FormatKey) => updateParams({ format: value });
  const setSort = (value: SortKey) => updateParams({ sort: value });
  const setView = (value: ViewKey) => {
    updateParams({ view: value });
    try {
      localStorage.setItem("bh-docs-view", value);
    } catch {
      /* storage unavailable */
    }
  };

  // Restore the resident's preferred layout when the link doesn't specify one.
  React.useEffect(() => {
    if (paramView) return;
    try {
      if (localStorage.getItem("bh-docs-view") === "list") updateParams({ view: "list" });
    } catch {
      /* storage unavailable */
    }
    // Only on first mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Mirror the keyword into ?q= once typing settles.
  React.useEffect(() => {
    const current = new URLSearchParams(window.location.search).get("q") ?? "";
    const next = deferredQuery.trim();
    if (current === next) return;
    const t = setTimeout(() => updateParams({ q: next || null }), 300);
    return () => clearTimeout(t);
  }, [deferredQuery, updateParams]);

  // Bring a linked document (?highlight=) into view and optionally open at ?page=.
  React.useEffect(() => {
    if (!highlightId) return;
    const t = setTimeout(() => {
      document.getElementById(highlightId)?.scrollIntoView({ behavior: "smooth", block: "center" });
      if (initialPage) {
        const match = documentsData.find((d) => d.id === highlightId);
        if (match) setPreview(match);
      }
    }, 150);
    return () => clearTimeout(t);
  }, [highlightId, initialPage]);

  const filtered = React.useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const list = documentsData.filter((doc) => {
      if (activeCategory !== "all" && doc.category !== activeCategory) return false;
      if (format !== "all" && doc.format !== format) return false;
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.description.toLowerCase().includes(q) ||
        doc.date.toLowerCase().includes(q) ||
        doc.tags.some((t) => t.toLowerCase().includes(q)) ||
        (doc.resolutionNumber?.toLowerCase().includes(q) ?? false)
      );
    });
    if (sort === "az") return [...list].sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "newest" || sort === "oldest") {
      const dir = sort === "newest" ? -1 : 1;
      return [...list].sort((a, b) => {
        const da = dateValue(a);
        const db = dateValue(b);
        if (da === null && db === null) return 0;
        if (da === null) return 1;
        if (db === null) return -1;
        return (da - db) * dir;
      });
    }
    return list;
  }, [activeCategory, format, deferredQuery, sort]);

  const countFor = (key: DocumentCategory) =>
    key === "all" ? documentsData.length : documentsData.filter((d) => d.category === key).length;

  const reset = () => {
    setQuery("");
    updateParams({ q: null, format: null, sort: null, category: null, highlight: null, page: null });
  };

  const selectClass =
    "h-11 cursor-pointer rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
      <div className="grid gap-8 lg:grid-cols-[15rem_1fr]">
        {/* Category sidebar (desktop) */}
        <aside className="hidden lg:block">
          <div className="sticky top-32 space-y-1">
            <p className="mb-2 px-3 text-xs font-bold uppercase tracking-wider text-slate-400">Categories</p>
            {CATEGORIES.map((c) => (
              <button
                type="button"
                key={c.key}
                onClick={() => setCategory(c.key)}
                aria-current={activeCategory === c.key ? "true" : undefined}
                className={cn(
                  "flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors",
                  activeCategory === c.key
                    ? "bg-emerald-50 font-semibold text-emerald-800"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                {c.key === "all" ? "All documents" : c.label}
                <span className={cn("text-xs", activeCategory === c.key ? "text-emerald-700" : "text-slate-400")}>
                  {countFor(c.key)}
                </span>
              </button>
            ))}
          </div>
        </aside>

        <div className="min-w-0 space-y-5">
          {/* Toolbar */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
            <div className="flex flex-col gap-3 md:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter by keyword — parking, bylaws, fence, 2022…"
                  aria-label="Filter documents"
                  className="h-11 w-full rounded-xl border border-slate-300 pl-10 pr-10 text-sm focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-slate-400 hover:text-slate-600"
                    aria-label="Clear filter"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className="flex gap-3">
                <select value={format} onChange={(e) => setFormat(e.target.value as FormatKey)} aria-label="File format" className={cn(selectClass, "flex-1 md:flex-none")}>
                  <option value="all">All formats</option>
                  <option value="pdf">PDF</option>
                  <option value="docx">Word (.docx)</option>
                </select>
                <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort documents" className={cn(selectClass, "flex-1 md:flex-none")}>
                  <option value="featured">Featured</option>
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="az">Title A–Z</option>
                </select>
                <div className="flex shrink-0 rounded-xl border border-slate-300 p-1" role="group" aria-label="Layout">
                  {(["grid", "list"] as const).map((v) => {
                    const Icon = v === "grid" ? LayoutGrid : List;
                    return (
                      <button
                        type="button"
                        key={v}
                        onClick={() => setView(v)}
                        aria-pressed={view === v}
                        aria-label={v === "grid" ? "Card view" : "Compact list view"}
                        className={cn(
                          "flex h-8 w-9 cursor-pointer items-center justify-center rounded-lg transition-colors",
                          view === v ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100"
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Category chips (mobile/tablet) */}
            <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 lg:hidden">
              {CATEGORIES.map((c) => (
                <button
                  type="button"
                  key={c.key}
                  onClick={() => setCategory(c.key)}
                  className={cn(
                    "flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                    activeCategory === c.key ? "bg-emerald-800 text-white" : "border border-slate-200 bg-slate-50 text-slate-700"
                  )}
                >
                  {c.label}
                  <span className="opacity-70">{countFor(c.key)}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between px-1 text-sm text-slate-500" aria-live="polite">
            <span>
              Showing <strong className="text-slate-900">{filtered.length}</strong> of {documentsData.length} documents
            </span>
            {(query || format !== "all" || activeCategory !== "all" || sort !== "featured") && (
              <button type="button" onClick={reset} className="cursor-pointer font-medium text-emerald-700 hover:underline">
                Reset all
              </button>
            )}
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
              <FolderOpen className="mx-auto mb-3 h-10 w-10 text-slate-300" />
              <h2 className="text-base font-semibold text-slate-900">No matching documents</h2>
              <p className="mt-1 text-sm text-slate-500">Try another keyword or clear the filters.</p>
              <Button variant="outline" size="sm" onClick={reset} className="mt-4">
                Reset filters
              </Button>
            </div>
          ) : view === "grid" ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filtered.map((doc) => (
                <DocumentCard key={doc.id} document={doc} onPreview={setPreview} isHighlighted={highlightId === doc.id} />
              ))}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              {filtered.map((doc) => (
                <DocumentCard key={doc.id} document={doc} onPreview={setPreview} isHighlighted={highlightId === doc.id} view="list" />
              ))}
            </div>
          )}
        </div>
      </div>

      <PDFViewerModal
        isOpen={!!preview}
        onClose={() => setPreview(null)}
        documentTitle={preview?.title ?? ""}
        documentUrl={preview?.filePath ?? ""}
        format={preview?.format ?? "pdf"}
        initialPage={preview?.id === highlightId ? initialPage : undefined}
        meta={preview ? `${preview.format.toUpperCase()} · ${preview.fileSizeFormatted} · ${preview.date}` : undefined}
      />
    </div>
  );
}
