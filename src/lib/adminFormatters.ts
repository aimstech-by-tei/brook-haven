import { WEEKDAY_NAMES } from "@/lib/trashSchedule";

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const TERM_YEARS = Array.from({ length: 19 }, (_, i) => String(2018 + i));

export const ORDINAL_LABELS = ["First", "Second", "Third", "Fourth"] as const;
export const ORDINAL_SHORT = ["1st", "2nd", "3rd", "4th"] as const;

export const SEASON_NAMES = ["Spring", "Summer", "Fall", "Winter"] as const;

export const WEEKDAYS_MON_FIRST = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export interface TimeSlot {
  value: string; // "HH:MM" 24-hour
  label: string; // "h:mm AM/PM"
  hour: number;
  minute: number;
}

export function formatTime12h(hour: number, minute: number): string {
  const period = hour >= 12 ? "PM" : "AM";
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const mm = String(minute).padStart(2, "0");
  return `${h12}:${mm} ${period}`;
}

export function toHHMM(hour: number, minute: number): string {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function fromHHMM(hhmm: string): { hour: number; minute: number } {
  const [h, m] = hhmm.split(":").map(Number);
  return {
    hour: Number.isFinite(h) ? h : 19,
    minute: Number.isFinite(m) ? m : 0,
  };
}

export function buildTimeSlots(stepMinutes: 15 | 30): TimeSlot[] {
  const slots: TimeSlot[] = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += stepMinutes) {
      slots.push({
        value: toHHMM(h, m),
        label: formatTime12h(h, m),
        hour: h,
        minute: m,
      });
    }
  }
  return slots;
}

export const TIME_SLOTS_15: TimeSlot[] = buildTimeSlots(15);
export const TIME_SLOTS_30: TimeSlot[] = buildTimeSlots(30);

export function formatTimeRange12h(
  startHour: number,
  startMinute: number,
  endHour: number,
  endMinute: number
): string {
  return `${formatTime12h(startHour, startMinute)} – ${formatTime12h(endHour, endMinute)}`;
}

export function parseTime12hToHHMM(str: string): string | null {
  const trimmed = str.trim();
  const match12 = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match12) {
    let hour = Number(match12[1]);
    const minute = Number(match12[2]);
    const period = match12[3].toUpperCase();
    if (hour === 12) hour = 0;
    if (period === "PM") hour += 12;
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      return toHHMM(hour, minute);
    }
  }
  const match24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const hour = Number(match24[1]);
    const minute = Number(match24[2]);
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      return toHHMM(hour, minute);
    }
  }
  return null;
}

export type ParsedTimeRange =
  | { mode: "all-day" }
  | { mode: "range"; start: string; end: string }
  | { mode: "single"; start: string }
  | { mode: "custom"; custom: string };

export function parseTimeRange(str: string): ParsedTimeRange {
  const trimmed = str.trim();
  if (/^all\s*day$/i.test(trimmed)) return { mode: "all-day" };

  const parts = trimmed.split(/\s*[-–—]\s*/);
  if (parts.length === 2) {
    const end = parseTime12hToHHMM(parts[1]);
    // Support shorthand like "7:00 - 8:30 PM" where start omits AM/PM
    let start = parseTime12hToHHMM(parts[0]);
    if (!start && end) {
      const endPeriod = parts[1].match(/(AM|PM)/i)?.[1];
      if (endPeriod) {
        start = parseTime12hToHHMM(`${parts[0].trim()} ${endPeriod}`);
      }
    }
    if (start && end) return { mode: "range", start, end };
  }

  const single = parseTime12hToHHMM(trimmed);
  if (single) return { mode: "single", start: single };

  return { mode: "custom", custom: trimmed };
}

/** Formats "YYYY-MM-DD" in local time to "May 15, 2026" without UTC shift. */
export function formatIsoDateToDisplay(iso: string): string {
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return iso;
  const [, y, m, d] = match;
  const date = new Date(Number(y), Number(m) - 1, Number(d));
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

/** Parses "May 15, 2026" or "2026-05-15" into "YYYY-MM-DD" if possible. */
export function parseDisplayDateToIso(str: string): string | null {
  const trimmed = str.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

  const match = trimmed.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
  if (!match) return null;

  const monthIdx = MONTH_NAMES.findIndex(
    (m) => m.toLowerCase() === match[1].toLowerCase() || m.slice(0, 3).toLowerCase() === match[1].toLowerCase()
  );
  if (monthIdx === -1) return null;

  const day = Number(match[2]);
  const year = Number(match[3]);
  if (day < 1 || day > 31 || year < 1900 || year > 2100) return null;

  return `${year}-${String(monthIdx + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function formatMonthlyRecurrence(weekOfMonth: number, weekday: number): string {
  const ord = ORDINAL_LABELS[Math.min(3, Math.max(0, weekOfMonth - 1))];
  const day = WEEKDAY_NAMES[Math.min(6, Math.max(0, weekday))];
  return `${ord} ${day} of each month`;
}

export function parseMonthYear(
  str: string,
  fallbackMonth = "January",
  fallbackYear = "2026"
): { month: string; year: string } {
  const trimmed = str.trim();
  const monthMatch = MONTH_NAMES.find((m) =>
    trimmed.toLowerCase().includes(m.toLowerCase())
  );
  const yearMatch = trimmed.match(/\b(20\d{2})\b/)?.[1];
  return {
    month: monthMatch ?? fallbackMonth,
    year: yearMatch ?? fallbackYear,
  };
}

export type ParsedOfficeHours =
  | {
      mode: "structured";
      startDay: string;
      endDay: string;
      open: string;
      close: string;
    }
  | {
      mode: "custom";
      custom: string;
    };

export function formatOfficeHours(
  startDay: string,
  endDay: string,
  openHHMM: string,
  closeHHMM: string
): string {
  const o = fromHHMM(openHHMM);
  const c = fromHHMM(closeHHMM);
  const daySpan = startDay === endDay ? startDay : `${startDay} - ${endDay}`;
  return `${daySpan}: ${formatTime12h(o.hour, o.minute)} - ${formatTime12h(c.hour, c.minute)}`;
}

export function parseOfficeHours(str: string): ParsedOfficeHours {
  const match = str
    .trim()
    .match(/^([A-Za-z]+)(?:\s*[-–]\s*([A-Za-z]+))?\s*:\s*(.+?)\s*[-–]\s*(.+)$/);
  if (match) {
    const startDay = WEEKDAYS_MON_FIRST.find(
      (d) => d.toLowerCase() === match[1].toLowerCase()
    );
    const endDay = match[2]
      ? WEEKDAYS_MON_FIRST.find((d) => d.toLowerCase() === match[2].toLowerCase())
      : startDay;
    const open = parseTime12hToHHMM(match[3]);
    const close = parseTime12hToHHMM(match[4]);
    if (startDay && endDay && open && close) {
      return { mode: "structured", startDay, endDay, open, close };
    }
  }
  return { mode: "custom", custom: str };
}

export type ServiceFrequency = "weekly-days" | "weekly" | "bimonthly" | "appointment";

export function formatServiceSchedule(
  freq: ServiceFrequency,
  weekdays: string[],
  windowLabel: string
): string {
  const suffix = windowLabel && windowLabel !== "None" ? ` (${windowLabel})` : "";
  if (freq === "bimonthly") return `Bi-monthly${suffix}`;
  if (freq === "weekly") return `Weekly Servicing${suffix}`;
  if (freq === "appointment") return `By Special Appointment${suffix}`;

  const sorted = WEEKDAY_NAMES.filter((d) => weekdays.includes(d));
  if (sorted.length === 0) return `Weekly${suffix}`;
  if (sorted.length === 1) return `Every ${sorted[0]}${suffix}`;
  if (sorted.length === 2) return `${sorted[0]}s & ${sorted[1]}s${suffix}`;
  const plurals = sorted.map((d) => `${d}s`);
  return `${plurals.slice(0, -1).join(", ")} & ${plurals[plurals.length - 1]}${suffix}`;
}
