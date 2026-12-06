import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { boardMembersData, managementCompanyData } from "@/data/board";
import { calendarEventsData, defaultBoardMeetingSchedule } from "@/data/events";
import { communityServicesData } from "@/data/services";
import { announcements as seedAnnouncements } from "@/lib/announcements";
import { normalizeAnnouncement, sortAnnouncementsDesc } from "@/lib/announcementHelpers";
import { getFirebaseAuth, getFirebaseDb } from "@/lib/firebase/config";
import type {
  Announcement,
  BoardMeetingSchedule,
  BoardMember,
  CalendarEvent,
  CommunityService,
  FirestoreAnnouncement,
  ManagementCompany,
} from "@/types";

export interface CmsMeta {
  seeded: boolean;
  seededAt: string;
  version: number;
}

export interface AdminSnapshot {
  announcements: Announcement[];
  calendarEvents: CalendarEvent[];
  boardMeeting: BoardMeetingSchedule | null;
  boardMembers: BoardMember[];
  management: ManagementCompany | null;
  communityServices: CommunityService[];
  meta: CmsMeta | null;
}

function sortByOrder<T extends { order?: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      out[key] = value;
    }
  }
  return out;
}

export async function triggerRevalidate(tags: string[]): Promise<void> {
  const auth = getFirebaseAuth();
  const token = await auth.currentUser?.getIdToken();
  if (!token) {
    throw new Error("You must be signed in as admin to publish changes.");
  }

  const res = await fetch("/api/revalidate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ tags }),
  });

  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? "Failed to refresh cached pages.");
  }
}

export async function loadAllAdminData(): Promise<AdminSnapshot> {
  const db = getFirebaseDb();

  const [annSnap, eventsSnap, boardSnap, servicesSnap, mgmtSnap, meetingSnap, metaSnap] =
    await Promise.all([
      getDocs(collection(db, "announcements")),
      getDocs(collection(db, "calendarEvents")),
      getDocs(collection(db, "boardMembers")),
      getDocs(collection(db, "communityServices")),
      getDoc(doc(db, "siteSettings", "management")),
      getDoc(doc(db, "siteSettings", "boardMeeting")),
      getDoc(doc(db, "siteSettings", "meta")),
    ]);

  const announcements = sortAnnouncementsDesc(
    annSnap.docs.map((d) =>
      normalizeAnnouncement({
        ...(d.data() as Omit<FirestoreAnnouncement, "id">),
        id: d.id,
      })
    )
  );

  const calendarEvents = sortByOrder(
    eventsSnap.docs.map((d) => ({ ...(d.data() as Omit<CalendarEvent, "id">), id: d.id }))
  );
  const boardMembers = sortByOrder(
    boardSnap.docs.map((d) => ({ ...(d.data() as Omit<BoardMember, "id">), id: d.id }))
  );
  const communityServices = sortByOrder(
    servicesSnap.docs.map((d) => ({ ...(d.data() as Omit<CommunityService, "id">), id: d.id }))
  );

  const management: ManagementCompany | null = mgmtSnap.exists()
    ? (mgmtSnap.data() as ManagementCompany)
    : null;

  const boardMeeting: BoardMeetingSchedule | null = meetingSnap.exists()
    ? (meetingSnap.data() as BoardMeetingSchedule)
    : null;

  const meta: CmsMeta | null = metaSnap.exists() ? (metaSnap.data() as CmsMeta) : null;

  return {
    announcements,
    calendarEvents,
    boardMeeting,
    boardMembers,
    management,
    communityServices,
    meta,
  };
}

export async function saveAnnouncement(item: FirestoreAnnouncement): Promise<void> {
  const db = getFirebaseDb();
  const { id, ...rest } = item;
  const docId = id || item.slug || doc(collection(db, "announcements")).id;
  await setDoc(
    doc(db, "announcements", docId),
    stripUndefined({ ...rest, updatedAt: new Date().toISOString() })
  );
  await triggerRevalidate(["announcements"]);
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const db = getFirebaseDb();
  await deleteDoc(doc(db, "announcements", id));
  await triggerRevalidate(["announcements"]);
}

export async function saveCalendarEvent(item: CalendarEvent): Promise<void> {
  const db = getFirebaseDb();
  const { id, ...rest } = item;
  const docId = id || doc(collection(db, "calendarEvents")).id;
  await setDoc(
    doc(db, "calendarEvents", docId),
    stripUndefined({ ...rest, order: rest.order ?? 0, updatedAt: new Date().toISOString() })
  );
  await triggerRevalidate(["calendar"]);
}

export async function deleteCalendarEvent(id: string): Promise<void> {
  const db = getFirebaseDb();
  await deleteDoc(doc(db, "calendarEvents", id));
  await triggerRevalidate(["calendar"]);
}

export async function saveBoardMeetingSchedule(schedule: BoardMeetingSchedule): Promise<void> {
  const db = getFirebaseDb();
  await setDoc(
    doc(db, "siteSettings", "boardMeeting"),
    stripUndefined({ ...schedule, updatedAt: new Date().toISOString() })
  );
  await triggerRevalidate(["calendar"]);
}

export async function deleteBoardMeetingSchedule(): Promise<void> {
  const db = getFirebaseDb();
  await deleteDoc(doc(db, "siteSettings", "boardMeeting"));
  await triggerRevalidate(["calendar"]);
}

export async function saveBoardMember(member: BoardMember): Promise<void> {
  const db = getFirebaseDb();
  const { id, ...rest } = member;
  const docId = id || doc(collection(db, "boardMembers")).id;
  const payload = stripUndefined({
    ...rest,
    phone: rest.phone?.trim() ? rest.phone.trim() : undefined,
    order: rest.order ?? 0,
    updatedAt: new Date().toISOString(),
  });
  await setDoc(doc(db, "boardMembers", docId), payload);
  await triggerRevalidate(["board"]);
}

export async function deleteBoardMember(id: string): Promise<void> {
  const db = getFirebaseDb();
  await deleteDoc(doc(db, "boardMembers", id));
  await triggerRevalidate(["board"]);
}

export async function saveManagementCompany(management: ManagementCompany): Promise<void> {
  const db = getFirebaseDb();
  await setDoc(
    doc(db, "siteSettings", "management"),
    stripUndefined({ ...management, updatedAt: new Date().toISOString() })
  );
  await triggerRevalidate(["management", "calendar", "board", "services"]);
}

export async function deleteManagementCompany(): Promise<void> {
  const db = getFirebaseDb();
  await deleteDoc(doc(db, "siteSettings", "management"));
  await triggerRevalidate(["management", "calendar", "board", "services"]);
}

export async function saveCommunityService(service: CommunityService): Promise<void> {
  const db = getFirebaseDb();
  const { id, ...rest } = service;
  const docId = id || doc(collection(db, "communityServices")).id;
  const payload = stripUndefined({
    ...rest,
    contactPhone: rest.contactPhone?.trim() ? rest.contactPhone.trim() : undefined,
    contactEmail: rest.contactEmail?.trim() ? rest.contactEmail.trim() : undefined,
    notes: rest.notes?.trim() ? rest.notes.trim() : undefined,
    order: rest.order ?? 0,
    updatedAt: new Date().toISOString(),
  });
  await setDoc(doc(db, "communityServices", docId), payload);
  await triggerRevalidate(["services"]);
}

export async function deleteCommunityService(id: string): Promise<void> {
  const db = getFirebaseDb();
  await deleteDoc(doc(db, "communityServices", id));
  await triggerRevalidate(["services"]);
}

export async function reorderCollectionItems<T extends { id: string; order?: number }>(
  collectionName: "calendarEvents" | "boardMembers" | "communityServices",
  items: T[],
  revalidateTagName: string
): Promise<void> {
  const db = getFirebaseDb();
  const batch = writeBatch(db);
  const now = new Date().toISOString();

  items.forEach((item, index) => {
    const { id, ...rest } = item as T & Record<string, unknown>;
    batch.set(
      doc(db, collectionName, id),
      stripUndefined({ ...rest, order: index, updatedAt: now })
    );
  });

  await batch.commit();
  await triggerRevalidate([revalidateTagName]);
}

export async function seedDefaultData(): Promise<void> {
  const db = getFirebaseDb();
  const batch = writeBatch(db);
  const now = new Date().toISOString();

  calendarEventsData.forEach((ev, index) => {
    const { id, ...rest } = ev;
    batch.set(
      doc(db, "calendarEvents", id),
      stripUndefined({ ...rest, order: index, updatedAt: now })
    );
  });

  boardMembersData.forEach((member, index) => {
    const { id, ...rest } = member;
    batch.set(
      doc(db, "boardMembers", id),
      stripUndefined({ ...rest, order: index, updatedAt: now })
    );
  });

  communityServicesData.forEach((svc, index) => {
    const { id, ...rest } = svc;
    batch.set(
      doc(db, "communityServices", id),
      stripUndefined({ ...rest, order: index, updatedAt: now })
    );
  });

  seedAnnouncements.forEach((ann) => {
    const cleanSlug =
      ann.slug
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 140) || ann.id.toLowerCase();
    const safeYear = /^\d{4}$/.test(ann.year) ? ann.year : "2022";
    const isoDate =
      ann.isoDate && /^\d{4}-\d{2}-\d{2}$/.test(ann.isoDate)
        ? ann.isoDate
        : `${safeYear}-01-01`;

    batch.set(doc(db, "announcements", ann.id), {
      slug: cleanSlug,
      title: ann.title.trim().slice(0, 200),
      isoDate,
      category: ann.category,
      important: Boolean(ann.important),
      summary: ann.summary.trim().slice(0, 600) || ann.title.trim().slice(0, 200),
      body: ann.body.slice(0, 60),
      updatedAt: now,
    });
  });

  batch.set(
    doc(db, "siteSettings", "management"),
    stripUndefined({ ...managementCompanyData, updatedAt: now })
  );
  batch.set(
    doc(db, "siteSettings", "boardMeeting"),
    stripUndefined({ ...defaultBoardMeetingSchedule, updatedAt: now })
  );
  batch.set(doc(db, "siteSettings", "meta"), {
    seeded: true,
    seededAt: now,
    version: 1,
  });

  await batch.commit();
  await triggerRevalidate(["announcements", "calendar", "board", "management", "services", "cms-meta"]);
}
