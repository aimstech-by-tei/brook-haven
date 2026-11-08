/**
 * Date helpers for recurring HOA events and .ics (iCalendar) generation, so
 * residents can add meetings and pickup reminders to their own calendars.
 */

/** The nth weekday of a month (weekday: 0 = Sunday). */
export function nthWeekdayOfMonth(year: number, month: number, weekday: number, n: number) {
  const first = new Date(year, month, 1);
  const offset = (weekday - first.getDay() + 7) % 7;
  return new Date(year, month, 1 + offset + (n - 1) * 7);
}

/** Upcoming board meetings: third Wednesday of each month at 7:00 PM. */
export function getUpcomingBoardMeetings(count = 3, from = new Date()) {
  const dates: Date[] = [];
  let y = from.getFullYear();
  let m = from.getMonth();
  while (dates.length < count) {
    const d = nthWeekdayOfMonth(y, m, 3, 3);
    d.setHours(19, 0, 0, 0);
    // Keep today's meeting listed until it ends (8:30 PM).
    const end = new Date(d);
    end.setHours(20, 30);
    if (end >= from) dates.push(d);
    m += 1;
    if (m > 11) {
      m = 0;
      y += 1;
    }
  }
  return dates;
}

export function formatLongDate(d: Date) {
  return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
}

export function daysUntil(d: Date, from = new Date()) {
  const a = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const b = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** Floating local time (no timezone suffix) – interpreted in the viewer's zone. */
function icsDate(d: Date) {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
}

function escapeIcs(text: string) {
  return text.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

export interface IcsEvent {
  uid: string;
  title: string;
  start: Date;
  end: Date;
  description?: string;
  location?: string;
  /** e.g. "FREQ=WEEKLY;BYDAY=TU,FR" */
  rrule?: string;
}

export function buildIcs(events: IcsEvent[]) {
  const now = icsDate(new Date());
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Brook Haven HOA//Community Portal//EN",
    "CALSCALE:GREGORIAN",
    ...events.flatMap((e) => [
      "BEGIN:VEVENT",
      `UID:${e.uid}@brook-haven.org`,
      `DTSTAMP:${now}`,
      `DTSTART:${icsDate(e.start)}`,
      `DTEND:${icsDate(e.end)}`,
      `SUMMARY:${escapeIcs(e.title)}`,
      ...(e.description ? [`DESCRIPTION:${escapeIcs(e.description)}`] : []),
      ...(e.location ? [`LOCATION:${escapeIcs(e.location)}`] : []),
      ...(e.rrule ? [`RRULE:${e.rrule}`] : []),
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
  ];
  return lines.join("\r\n");
}

/** Trigger a browser download of an .ics file. Client-side only. */
export function downloadIcs(filename: string, events: IcsEvent[]) {
  const blob = new Blob([buildIcs(events)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
