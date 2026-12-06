import { cacheLife, cacheTag } from "next/cache";
import type {
  Announcement,
  BoardMeetingSchedule,
  BoardMember,
  CalendarEvent,
  CommunityService,
  FirestoreAnnouncement,
  ManagementCompany,
} from "@/types";
import { normalizeAnnouncement, sortAnnouncementsDesc } from "@/lib/announcementHelpers";
import { fetchFirestoreCollection, fetchFirestoreDoc } from "@/lib/firebase/firestoreRest";

export const CMS_TAGS = {
  announcements: "announcements",
  calendar: "calendar",
  board: "board",
  management: "management",
  services: "services",
  meta: "cms-meta",
} as const;

function byOrder<T extends { order?: number }>(a: T, b: T): number {
  return (a.order ?? 999) - (b.order ?? 999);
}

export async function getAnnouncements(): Promise<Announcement[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CMS_TAGS.announcements, CMS_TAGS.meta);

  const docs = await fetchFirestoreCollection<FirestoreAnnouncement>("announcements");
  if (!docs) return [];
  return sortAnnouncementsDesc(docs.map(normalizeAnnouncement));
}

export async function getCalendarEvents(): Promise<CalendarEvent[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CMS_TAGS.calendar, CMS_TAGS.meta);

  const docs = await fetchFirestoreCollection<CalendarEvent>("calendarEvents");
  if (!docs) return [];
  return [...docs].sort(byOrder);
}

export async function getBoardMeetingSchedule(): Promise<BoardMeetingSchedule | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CMS_TAGS.calendar, CMS_TAGS.meta);

  const doc = await fetchFirestoreDoc<BoardMeetingSchedule>("siteSettings", "boardMeeting");
  return doc ?? null;
}

export async function getBoardMembers(): Promise<BoardMember[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CMS_TAGS.board, CMS_TAGS.meta);

  const docs = await fetchFirestoreCollection<BoardMember>("boardMembers");
  if (!docs) return [];
  return [...docs].sort(byOrder);
}

export async function getManagementCompany(): Promise<ManagementCompany | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CMS_TAGS.management, CMS_TAGS.meta);

  const doc = await fetchFirestoreDoc<ManagementCompany>("siteSettings", "management");
  if (!doc) return null;
  return {
    ...doc,
    servicesHandled: Array.isArray(doc.servicesHandled) ? doc.servicesHandled : [],
  };
}

export async function getCommunityServices(): Promise<CommunityService[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CMS_TAGS.services, CMS_TAGS.meta);

  const docs = await fetchFirestoreCollection<CommunityService>("communityServices");
  if (!docs) return [];
  return [...docs].sort(byOrder);
}
