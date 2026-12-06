import type { CommunityService } from "@/types";

export const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
export const ICS_BYDAY = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"] as const;

export type CollectionKind = "trash" | "recycling" | "yard";

export interface DerivedDaySchedule {
  label: string;
  kinds: CollectionKind[];
}

export interface DerivedTrashSchedule {
  scheduleByDay: Record<number, DerivedDaySchedule>;
  provider: string;
  bulkPhone: string;
}

function parseWeekdays(days: string[]): number[] {
  const indices: number[] = [];
  for (const raw of days) {
    const normalized = raw.trim().toLowerCase();
    const idx = WEEKDAY_NAMES.findIndex(
      (name, i) => name.toLowerCase() === normalized || WEEKDAY_SHORT[i].toLowerCase() === normalized
    );
    if (idx !== -1 && !indices.includes(idx)) {
      indices.push(idx);
    }
  }
  return indices;
}

function labelForKinds(kinds: CollectionKind[]): string {
  const hasTrash = kinds.includes("trash");
  const hasRecycling = kinds.includes("recycling");
  const hasYard = kinds.includes("yard");

  if (hasTrash && hasRecycling && hasYard) return "Trash, Recycling & Yard Waste";
  if (hasTrash && hasRecycling) return "Trash & Recycling";
  if (hasTrash && hasYard) return "Trash & Yard Waste";
  if (hasRecycling && hasYard) return "Recycling & Yard Waste";
  if (hasTrash) return "Household Trash";
  if (hasRecycling) return "Curbside Recycling";
  if (hasYard) return "Yard Waste";
  return "Collection Day";
}

function classifyServiceKind(service: CommunityService): CollectionKind | null {
  if (service.id === "service-trash" || service.iconName === "Trash2") return "trash";
  if (service.id === "service-recycling" || service.iconName === "Recycle") return "recycling";
  if (service.id === "service-yard-waste" || service.iconName === "Trees") return "yard";
  return null;
}

export function deriveTrashSchedule(
  services: CommunityService[],
  fallbackPhone?: string | null
): DerivedTrashSchedule {
  const byDay = new Map<number, Set<CollectionKind>>();
  let trashProvider = "";
  let bulkPhone = "";

  for (const svc of services) {
    if (svc.id === "service-bulk-pickup" || svc.iconName === "Truck") {
      if (svc.contactPhone) bulkPhone = svc.contactPhone;
    }

    const kind = classifyServiceKind(svc);
    if (!kind) continue;

    if (kind === "trash" && svc.provider) {
      trashProvider = svc.provider;
    }
    if (kind === "trash" && !bulkPhone && svc.contactPhone) {
      bulkPhone = svc.contactPhone;
    }

    for (const dayIdx of parseWeekdays(svc.days ?? [])) {
      const set = byDay.get(dayIdx) ?? new Set<CollectionKind>();
      set.add(kind);
      byDay.set(dayIdx, set);
    }
  }

  const scheduleByDay: Record<number, DerivedDaySchedule> = {};
  for (const [dayIdx, set] of byDay.entries()) {
    const kinds = (["trash", "recycling", "yard"] as const).filter((k) => set.has(k));
    if (kinds.length > 0) {
      scheduleByDay[dayIdx] = { label: labelForKinds(kinds), kinds };
    }
  }

  return {
    scheduleByDay,
    provider: trashProvider,
    bulkPhone: bulkPhone || fallbackPhone || "",
  };
}

export function deriveTrashSummary(services: CommunityService[]): string | null {
  const trashSvc = services.find((s) => s.id === "service-trash" || s.iconName === "Trash2");
  const days = trashSvc ? parseWeekdays(trashSvc.days ?? []) : [];
  if (days.length === 0) return null;
  const shorts = days.sort((a, b) => a - b).map((d) => WEEKDAY_SHORT[d]);
  if (shorts.length === 1) return shorts[0];
  if (shorts.length === 2) return `${shorts[0]} & ${shorts[1]}`;
  return shorts.join(", ");
}

export function formatPhoneHref(phone: string): string {
  return phone.replace(/[^\d+]/g, "");
}
