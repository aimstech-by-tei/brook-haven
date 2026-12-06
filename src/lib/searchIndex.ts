/**
 * Server-side search: the section index (built locally by scripts/build_document_index.py)
 * and the ranking engine are only imported by app/api/search/route.ts. Client components
 * call that route through useSearch() instead of importing this module.
 */
import Fuse from "fuse.js";
import { DocumentSectionChunk, ExtractiveAnswer, SearchResult } from "@/types";
import { documentsData } from "@/data/documents";
import { floorPlansData } from "@/data/floorPlans";
import { getAnnouncements, getBoardMembers, getCommunityServices, getManagementCompany } from "@/lib/cms";
import documentSectionsJson from "@/data/documentSectionsIndex.json";
import { ClassicSectionSearchEngine, SectionSearchHit } from "@/lib/irEngine";

interface SectionIndexPayload {
  version: number;
  generatedAt: string;
  documentCount: number;
  sectionCount: number;
  sections: DocumentSectionChunk[];
}

const sectionPayload = documentSectionsJson as SectionIndexPayload;
const sectionEngine = new ClassicSectionSearchEngine(sectionPayload.sections);

export function getSectionIndexStats() {
  return {
    documentCount: sectionPayload.documentCount,
    sectionCount: sectionPayload.sectionCount,
    generatedAt: sectionPayload.generatedAt,
  };
}

// Static searchable items (pages, documents, announcements, floor plans).
export const staticSearchableItems: SearchResult[] = [
  // 1. Static Pages
  {
    id: "page-home",
    title: "Home - Brook Haven HOA",
    category: "Page",
    url: "/",
    snippet: "Welcome to the Brook Haven Homeowners Association official website in Manassas, VA.",
  },
  {
    id: "page-documents",
    title: "Document Hub & Resource Center",
    category: "Page",
    url: "/documents",
    snippet: "Access all HOA documents, bylaws, architectural standards, resolutions, and meeting minutes.",
  },
  {
    id: "page-services",
    title: "Community Services & Trash Schedule",
    category: "Page",
    url: "/services",
    snippet: "Trash collection, recycling, lawn maintenance, and bulk pickup details.",
  },
  {
    id: "page-announcements",
    title: "Announcements & Community Notices",
    category: "Page",
    url: "/announcements",
    snippet: "Official HOA announcements, election updates, meeting notices, and community letters.",
  },
  {
    id: "page-directory",
    title: "Board Directory & Leadership",
    category: "Page",
    url: "/directory",
    snippet: "Brook Haven Board of Directors members, term timelines, and direct email contacts.",
  },
  {
    id: "page-management",
    title: "HOA Management Company & Assessment Portal",
    category: "Page",
    url: "/management",
    snippet: "Contact info for our management company, HOA dues payment instructions, and resale disclosures.",
  },
  {
    id: "page-floorplans",
    title: "Townhome Floor Plans Gallery",
    category: "Page",
    url: "/floor-plans",
    snippet: "Download and view architectural schematics for the Fulton, Pinewood, and Princeton models.",
  },
  {
    id: "page-calendar",
    title: "Community Calendar & Meeting Dates",
    category: "Page",
    url: "/calendar",
    snippet: "HOA monthly meetings, annual elections, landscaping dates, and community gatherings.",
  },
  {
    id: "page-contact",
    title: "Contact HOA & ARC Change Application",
    category: "Page",
    url: "/contact",
    snippet: "Submit inquiries to the board or download and submit an Architectural Change Request.",
  },

  // 2. Documents
  ...documentsData.map((doc) => ({
    id: doc.id,
    title: doc.title,
    category: "Document" as const,
    url: `/documents?highlight=${doc.id}`,
    snippet: `${doc.description} (${doc.fileSizeFormatted}, ${doc.format.toUpperCase()})`,
    date: doc.date,
    docId: doc.id,
    filePath: doc.filePath,
    format: doc.format,
  })),

  // 3. Floor Plans
  ...floorPlansData.map((plan) => ({
    id: plan.id,
    title: plan.model,
    category: "Floor Plan" as const,
    url: "/floor-plans",
    snippet: `${plan.sizeEstimate}: ${plan.description}`,
  })),
];

const fuseOptions = {
  includeScore: true,
  keys: [
    { name: "title", weight: 0.5 },
    { name: "snippet", weight: 0.3 },
    { name: "category", weight: 0.2 },
  ],
  threshold: 0.35,
  ignoreLocation: true,
  minMatchCharLength: 2,
};

async function getDynamicSearchableItems(): Promise<SearchResult[]> {
  const [announcements, services, management, boardMembers] = await Promise.all([
    getAnnouncements(),
    getCommunityServices(),
    getManagementCompany(),
    getBoardMembers(),
  ]);

  return [
    ...announcements.map((ann) => ({
      id: ann.id,
      title: ann.title,
      category: "Announcement" as const,
      url: `/announcements/${ann.slug}`,
      snippet: ann.summary,
      date: ann.date,
    })),
    ...services.map((svc) => ({
      id: svc.id,
      title: `${svc.title} - ${svc.provider}`,
      category: "Service" as const,
      url: "/services",
      snippet: `${svc.schedule}: ${svc.description}`,
    })),
    ...(management
      ? [
          {
            id: "svc-mgmt",
            title: management.name,
            category: "Service" as const,
            url: "/management",
            snippet: `Address: ${management.address} | Phone: ${management.phone} | Email: ${management.email}`,
          },
        ]
      : []),
    ...boardMembers
      .filter((board) => board.active !== false)
      .map((board) => ({
        id: board.id,
        title: `${board.name} (${board.title})`,
        category: "Governance" as const,
        url: "/directory",
        snippet: `Term: ${board.termStart} to ${board.termEnd} | Contact: ${board.email}`,
      })),
  ];
}

function hitToSearchResult(hit: SectionSearchHit): SearchResult {
  const { chunk } = hit;
  const url =
    chunk.format === "csv"
      ? chunk.filePath
      : chunk.format === "pdf"
        ? `/documents?highlight=${chunk.docId}&page=${chunk.pageStart}`
        : `/documents?highlight=${chunk.docId}`;

  return {
    id: chunk.id,
    title: `${chunk.docTitle} — ${chunk.sectionHeading}`,
    category: "Section",
    url,
    snippet: hit.snippet,
    date: chunk.date,
    docId: chunk.docId,
    docTitle: chunk.docTitle,
    sectionHeading: chunk.sectionHeading,
    pageStart: chunk.pageStart,
    pageEnd: chunk.pageEnd,
    filePath: chunk.filePath,
    format: chunk.format,
    score: hit.normalizedScore,
    fullText: chunk.text,
    matchedTerms: hit.matchedTerms,
    ocrUsed: chunk.ocrUsed,
  };
}

export interface NaturalLanguageSearchResponse {
  results: SearchResult[];
  answer: ExtractiveAnswer | null;
  sectionCount: number;
  documentCount: number;
}

if (typeof window !== "undefined") {
  throw new Error("searchIndex is server-only; use the useSearch() hook in client components.");
}

export async function performNaturalLanguageSearch(
  query: string,
  categoryFilter?: string
): Promise<NaturalLanguageSearchResponse> {
  const allSearchableItems = [...staticSearchableItems, ...(await getDynamicSearchableItems())];
  const trimmed = query.trim();
  if (!trimmed) {
    const empty =
      categoryFilter && categoryFilter !== "All" && categoryFilter !== "Section"
        ? allSearchableItems.filter((item) => item.category === categoryFilter)
        : [];
    return {
      results: empty,
      answer: null,
      sectionCount: sectionPayload.sectionCount,
      documentCount: sectionPayload.documentCount,
    };
  }

  // 1. Classic IR section search (BM25F + TF-IDF Cosine + Bigram Proximity + Synonyms)
  const { hits: sectionHits, answer } = sectionEngine.search(trimmed, {
    limit: 20,
    includeAnswer: true,
  });
  const sectionResults = sectionHits.map(hitToSearchResult);

  if (categoryFilter === "Section") {
    return {
      results: sectionResults,
      answer,
      sectionCount: sectionPayload.sectionCount,
      documentCount: sectionPayload.documentCount,
    };
  }

  // 2. Site metadata fuzzy search (pages, announcements, services, docs, board)
  const fuseMatches = new Fuse(allSearchableItems, fuseOptions).search(trimmed);
  const strongMeta: SearchResult[] = [];
  const weakMeta: SearchResult[] = [];

  for (const res of fuseMatches) {
    if (categoryFilter && categoryFilter !== "All" && res.item.category !== categoryFilter) {
      continue;
    }
    if ((res.score ?? 1) <= 0.22) {
      strongMeta.push(res.item);
    } else {
      weakMeta.push(res.item);
    }
  }

  if (categoryFilter && categoryFilter !== "All") {
    return {
      results: [...strongMeta, ...weakMeta],
      answer: null,
      sectionCount: sectionPayload.sectionCount,
      documentCount: sectionPayload.documentCount,
    };
  }

  // In "All" mode: surface top section matches + strong metadata matches cleanly
  const merged = [...sectionResults.slice(0, 3), ...strongMeta.slice(0, 4), ...sectionResults.slice(3), ...weakMeta];
  return {
    results: merged,
    answer,
    sectionCount: sectionPayload.sectionCount,
    documentCount: sectionPayload.documentCount,
  };
}

