import { NextRequest, NextResponse } from "next/server";
import { getSectionIndexStats, performNaturalLanguageSearch } from "@/lib/searchIndex";

const MAX_QUERY_LENGTH = 200;

/**
 * GET /api/search?q=<question>&category=All|Section|Document|...&limit=20&includeText=true
 *
 * Ranks the locally built section index (src/data/documentSectionsIndex.json) with
 * BM25F + TF-IDF cosine + proximity, merged with fuzzy matches over site pages.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const query = (searchParams.get("q") ?? "").slice(0, MAX_QUERY_LENGTH);
  const category = searchParams.get("category") ?? "All";
  const limitParam = Number(searchParams.get("limit") ?? "20");
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(Math.trunc(limitParam), 1), 50) : 20;
  const includeText = searchParams.get("includeText") === "true";

  const stats = getSectionIndexStats();
  const response = performNaturalLanguageSearch(query, category);
  const results = response.results.slice(0, limit).map((item) => {
    if (includeText) return item;
    const { fullText: _omit, ...rest } = item;
    void _omit;
    return rest;
  });

  return NextResponse.json(
    {
      query: query.trim(),
      category,
      total: response.results.length,
      sectionCount: stats.sectionCount,
      documentCount: stats.documentCount,
      generatedAt: stats.generatedAt,
      answer: response.answer,
      results,
    },
    {
      headers: {
        // Results only change when the index is rebuilt and redeployed: let the CDN cache them.
        "Cache-Control": "public, max-age=60, s-maxage=86400, stale-while-revalidate=604800",
      },
    }
  );
}
