import Fuse from "fuse.js";
import { SearchResult } from "@/types";
import { documentsData } from "@/data/documents";
import { announcements as announcementsData } from "@/lib/announcements";
import { communityServicesData } from "@/data/services";
import { boardMembersData, managementCompanyData } from "@/data/board";
import { floorPlansData } from "@/data/floorPlans";

// Build a unified searchable list
export const allSearchableItems: SearchResult[] = [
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
    snippet: "Trash collection (Tues/Fri), recycling (Fri), lawn maintenance (Blade Runners), and bulk pickup details.",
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
    snippet: "Contact info for Community Management Group, HOA dues payment instructions, and resale disclosures.",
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
  })),

  // 3. Announcements
  ...announcementsData.map((ann) => ({
    id: ann.id,
    title: ann.title,
    category: "Announcement" as const,
    url: `/announcements/${ann.slug}`,
    snippet: ann.summary,
    date: ann.date,
  })),

  // 4. Community Services
  ...communityServicesData.map((svc) => ({
    id: svc.id,
    title: `${svc.title} - ${svc.provider}`,
    category: "Service" as const,
    url: "/services",
    snippet: `${svc.schedule}: ${svc.description}`,
  })),

  // 5. Floor Plans
  ...floorPlansData.map((plan) => ({
    id: plan.id,
    title: plan.model,
    category: "Floor Plan" as const,
    url: "/floor-plans",
    snippet: `${plan.sizeEstimate}: ${plan.description}`,
  })),

  // 6. Management Info
  {
    id: "svc-mgmt",
    title: managementCompanyData.name,
    category: "Service" as const,
    url: "/management",
    snippet: `Address: ${managementCompanyData.address} | Phone: ${managementCompanyData.phone} | Email: ${managementCompanyData.email}`,
  },
  ...boardMembersData.map((board) => ({
    id: board.id,
    title: `${board.name} (${board.title})`,
    category: "Governance" as const,
    url: "/directory",
    snippet: `Term: ${board.termStart} to ${board.termEnd} | Contact: ${board.email}`,
  })),
];

// Configure Fuse.js
const fuseOptions = {
  keys: [
    { name: "title", weight: 0.5 },
    { name: "snippet", weight: 0.3 },
    { name: "category", weight: 0.2 },
  ],
  threshold: 0.35,
  ignoreLocation: true,
  minMatchCharLength: 2,
};

export const searchIndex = new Fuse(allSearchableItems, fuseOptions);

export function performSearch(query: string, categoryFilter?: string): SearchResult[] {
  if (!query || query.trim().length === 0) {
    if (categoryFilter && categoryFilter !== "All") {
      return allSearchableItems.filter((item) => item.category === categoryFilter);
    }
    return [];
  }

  const results = searchIndex.search(query).map((res) => res.item);

  if (categoryFilter && categoryFilter !== "All") {
    return results.filter((item) => item.category === categoryFilter);
  }

  return results;
}

