import type { Announcement, AnnouncementCategory, FirestoreAnnouncement } from "@/types";

export const ANNOUNCEMENT_CATEGORIES: readonly AnnouncementCategory[] = [
  "Meeting",
  "Notice",
  "Management",
  "Election",
  "Community",
];

export function slugifyAnnouncementTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
}

export function formatAnnouncementDisplayDate(isoDate: string): {
  year: string;
  displayDate: string;
} {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    const [, y, m, d] = match;
    const dt = new Date(Number(y), Number(m) - 1, Number(d));
    if (!Number.isNaN(dt.getTime())) {
      return {
        year: y,
        displayDate: dt.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
      };
    }
  }
  const yearFallback = isoDate.slice(0, 4) || "2026";
  return { year: yearFallback, displayDate: isoDate || yearFallback };
}

export function buildAnnouncementSummary(
  body: string[],
  category: AnnouncementCategory,
  displayDate: string
): string {
  const fullText = body.join(" ").trim();
  if (!fullText) {
    return `Official ${category.toLowerCase()} notice posted to the Brook Haven community bulletin on ${displayDate}.`;
  }
  if (fullText.length <= 180) return fullText;
  return `${fullText.slice(0, 177).replace(/\s+\S*$/, "")}…`;
}

export function normalizeAnnouncement(doc: FirestoreAnnouncement): Announcement {
  const body = Array.isArray(doc.body)
    ? doc.body.map((p) => String(p).trim()).filter(Boolean)
    : [];
  const isoDate = doc.isoDate || "2026-01-01";
  const { year, displayDate } = formatAnnouncementDisplayDate(isoDate);
  const category = ANNOUNCEMENT_CATEGORIES.includes(doc.category) ? doc.category : "Notice";
  const summary =
    doc.summary?.trim() || buildAnnouncementSummary(body, category, displayDate);
  const words = body.join(" ").split(/\s+/).filter(Boolean).length;

  return {
    id: doc.id,
    slug: doc.slug,
    title: doc.title,
    isoDate,
    date: displayDate,
    displayDate,
    year,
    category,
    important: Boolean(doc.important),
    summary,
    body,
    readingMinutes: Math.max(1, Math.round(words / 200)),
    updatedAt: doc.updatedAt,
  };
}

export function sortAnnouncementsDesc(list: Announcement[]): Announcement[] {
  return [...list].sort((a, b) => b.isoDate.localeCompare(a.isoDate));
}

export function findAnnouncementWithContext(list: Announcement[], slug: string) {
  const index = list.findIndex((a) => a.slug === slug);
  if (index === -1) return null;
  return {
    announcement: list[index],
    newer: index > 0 ? list[index - 1] : null,
    older: index < list.length - 1 ? list[index + 1] : null,
    related: list
      .filter((a) => a.slug !== slug && a.category === list[index].category)
      .slice(0, 3),
  };
}
