import { announcementsData as rawAnnouncements } from "@/data/announcements";
import { AnnouncementItem } from "@/types";

/**
 * The raw announcement data was scraped from the legacy Google Sites page and
 * still contains site chrome ("Search this site", the sidebar list of every
 * post title, "Mailing List Subscription") plus the title and post date glued
 * to the body text. This module cleans each record once so every page can
 * show a real summary, the real publication date and readable paragraphs.
 */

export interface Announcement extends AnnouncementItem {
  /** ISO date (yyyy-mm-dd) parsed from the original "Post date". */
  isoDate: string | null;
  /** Human-readable date, e.g. "Dec 28, 2017". */
  displayDate: string;
  /** Cleaned body paragraphs. */
  body: string[];
  readingMinutes: number;
}

const JUNK_EXACT = new Set([
  "Search this siteEmbedded Files",
  "Skip to main contentSkip to navigation",
  "Mailing List Subscription",
]);

const POST_DATE_RE = /^([\s\S]*?)Post date:\s*([A-Z][a-z]{2} \d{1,2}, \d{4})\s+\d{1,2}:\d{1,2}:\d{1,2}\s*[AP]M([\s\S]*)$/;

function isSiteChrome(p: string) {
  if (JUNK_EXACT.has(p.trim())) return true;
  // The sidebar list of every post title concatenated together.
  return p.includes("Waterside Development Approved") && p.includes("Annual Board Meeting Scheduled") && p.length > 400;
}

function tidy(text: string) {
  return text
    .replace(/ /g, " ")
    .replace(/\s{2,}/g, " ")
    // "here:Candidate Forms" -> "here: Candidate Forms"
    .replace(/:(?=[A-Z])/g, ": ")
    .trim();
}

/** Lost line breaks show up as "sentence.Next sentence" – split on those. */
function splitParagraphs(text: string): string[] {
  return tidy(text)
    .split(/(?<=[.!?)])(?=[A-Z])/g)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseDate(str: string): Date | null {
  const d = new Date(`${str} 12:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function clean(item: AnnouncementItem): Announcement {
  const paragraphs = item.paragraphs.filter((p) => !isSiteChrome(p));
  let date: Date | null = null;
  const body: string[] = [];

  for (const p of paragraphs) {
    const match = !date ? p.match(POST_DATE_RE) : null;
    if (match) {
      date = parseDate(match[2]);
      if (match[3].trim()) body.push(...splitParagraphs(match[3]));
    } else {
      body.push(...splitParagraphs(p));
    }
  }

  const year = date ? String(date.getFullYear()) : item.year;
  const displayDate = date
    ? date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : item.year;

  const fullText = body.join(" ");
  const summary = fullText
    ? fullText.length > 180
      ? `${fullText.slice(0, 177).replace(/\s+\S*$/, "")}…`
      : fullText
    : `Official ${item.category.toLowerCase()} notice posted to the Brook Haven community bulletin on ${displayDate}. Related records are available in the Document Hub.`;

  const words = fullText.split(/\s+/).filter(Boolean).length;

  return {
    ...item,
    year,
    date: displayDate,
    displayDate,
    isoDate: date ? date.toISOString().slice(0, 10) : null,
    summary,
    body,
    readingMinutes: Math.max(1, Math.round(words / 200)),
  };
}

export const announcements: Announcement[] = rawAnnouncements
  .map(clean)
  .sort((a, b) => (b.isoDate ?? b.year).localeCompare(a.isoDate ?? a.year));

export const announcementYears: string[] = Array.from(new Set(announcements.map((a) => a.year))).sort(
  (a, b) => Number(b) - Number(a)
);

export const announcementCategories = ["Meeting", "Notice", "Management", "Election", "Community"] as const;

export function getAnnouncement(slug: string) {
  const index = announcements.findIndex((a) => a.slug === slug);
  if (index === -1) return null;
  return {
    announcement: announcements[index],
    newer: index > 0 ? announcements[index - 1] : null,
    older: index < announcements.length - 1 ? announcements[index + 1] : null,
    related: announcements
      .filter((a) => a.slug !== slug && a.category === announcements[index].category)
      .slice(0, 3),
  };
}
