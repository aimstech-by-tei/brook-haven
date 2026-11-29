"use client";

import * as React from "react";
import type { ExtractiveAnswer, SearchResult } from "@/types";

/** Shape returned by GET /api/search. */
export interface SearchApiResponse {
  query: string;
  category: string;
  total: number;
  sectionCount: number;
  documentCount: number;
  generatedAt: string;
  answer: ExtractiveAnswer | null;
  results: SearchResult[];
}

interface UseSearchOptions {
  category?: string;
  limit?: number;
  /** Include each section's full text (needed to expand / preview sections). */
  includeText?: boolean;
  /** Also call the API for an empty query (returns index stats, no results). */
  fetchWhenEmpty?: boolean;
  debounceMs?: number;
}

// Responses are deterministic for a given deployment, so keep recent ones in memory.
const responseCache = new Map<string, SearchApiResponse>();
const MAX_CACHE_ENTRIES = 60;

function remember(url: string, data: SearchApiResponse) {
  responseCache.set(url, data);
  if (responseCache.size > MAX_CACHE_ENTRIES) {
    const oldest = responseCache.keys().next().value;
    if (oldest !== undefined) responseCache.delete(oldest);
  }
}

/**
 * Query the server-side section search index. The index and ranking engine live only in
 * the /api/search route, so the browser never downloads them.
 */
export function useSearch(query: string, options: UseSearchOptions = {}) {
  const { category = "All", limit = 20, includeText = false, fetchWhenEmpty = false, debounceMs = 160 } = options;
  const q = query.trim();
  const enabled = q.length > 0 || category !== "All" || fetchWhenEmpty;

  const url = React.useMemo(() => {
    if (!enabled) return null;
    const params = new URLSearchParams({ q, category, limit: String(limit) });
    if (includeText) params.set("includeText", "true");
    return `/api/search?${params.toString()}`;
  }, [enabled, q, category, limit, includeText]);

  const [settled, setSettled] = React.useState<{ url: string; data: SearchApiResponse } | null>(null);
  const [failed, setFailed] = React.useState<{ url: string; message: string } | null>(null);

  const cached = url ? responseCache.get(url) : undefined;

  React.useEffect(() => {
    if (!url || responseCache.has(url)) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error(`Search failed (${res.status})`);
        const data = (await res.json()) as SearchApiResponse;
        remember(url, data);
        setSettled({ url, data });
      } catch (err) {
        if (controller.signal.aborted) return;
        setFailed({ url, message: err instanceof Error ? err.message : "Search failed" });
      }
    }, q ? debounceMs : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [url, q, debounceMs]);

  const error = failed && failed.url === url ? failed.message : null;
  // While a new query is in flight keep showing the previous results (no flicker).
  const data = url ? (cached ?? settled?.data ?? null) : null;
  const loading = !!url && !cached && !error;
  const isStale = !!data && !!url && !cached;

  return { data, loading, error, isStale };
}
