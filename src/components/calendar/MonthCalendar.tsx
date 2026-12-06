"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, Clock, MapPin, Recycle, Trash2, Trees, Users, CalendarCheck } from "lucide-react";
import { useNow } from "@/lib/useNow";
import { nthWeekdayOfMonth } from "@/lib/calendar";
import { deriveTrashSchedule, WEEKDAY_SHORT, type CollectionKind } from "@/lib/trashSchedule";
import { meetingIcsEvents } from "@/components/calendar/NextMeetingCard";
import { AddToCalendarButton } from "@/components/ui/AddToCalendarButton";
import { cn } from "@/lib/utils";
import type { BoardMeetingSchedule, CommunityService } from "@/types";

type EntryKind = "meeting" | CollectionKind;

const KIND_META: Record<EntryKind, { label: string; icon: React.ElementType; dot: string; chip: string }> = {
  meeting: { label: "Board meeting", icon: Users, dot: "bg-slate-900", chip: "bg-slate-900 text-white" },
  trash: { label: "Trash", icon: Trash2, dot: "bg-emerald-500", chip: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200" },
  recycling: { label: "Recycling", icon: Recycle, dot: "bg-sky-500", chip: "bg-sky-50 text-sky-800 ring-1 ring-sky-200" },
  yard: { label: "Yard waste", icon: Trees, dot: "bg-amber-500", chip: "bg-amber-50 text-amber-800 ring-1 ring-amber-200" },
};

const KIND_ORDER: EntryKind[] = ["meeting", "trash", "recycling", "yard"];

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/**
 * Month-at-a-glance view combining the recurring board meeting with the
 * curbside collection schedule. Rendered client-side (the current date is
 * only known in the browser) with a neutral skeleton on the server.
 */
export function MonthCalendar({
  schedule,
  services,
  boardEmail,
}: {
  schedule: BoardMeetingSchedule | null;
  services: CommunityService[];
  boardEmail?: string | null;
}) {
  const now = useNow();
  const pickups = React.useMemo(() => deriveTrashSchedule(services).scheduleByDay, [services]);
  const [offset, setOffset] = React.useState(0);
  const [selected, setSelected] = React.useState<Date | null>(null);

  if (!now) {
    return <div className="h-[30rem] animate-pulse rounded-2xl border border-slate-200 bg-white" aria-hidden />;
  }

  const month = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const year = month.getFullYear();
  const m = month.getMonth();
  const daysInMonth = new Date(year, m + 1, 0).getDate();
  const leading = month.getDay();
  const totalCells = Math.ceil((leading + daysInMonth) / 7) * 7;

  let meetingDate: Date | null = null;
  if (schedule) {
    meetingDate = nthWeekdayOfMonth(year, m, schedule.weekday, schedule.weekOfMonth);
    meetingDate.setHours(schedule.startHour, schedule.startMinute, 0, 0);
    if (meetingDate.getMonth() !== m) meetingDate = null;
  }

  const entriesFor = (d: Date): EntryKind[] => {
    const kinds: EntryKind[] = [];
    if (meetingDate && sameDay(d, meetingDate)) kinds.push("meeting");
    for (const k of pickups[d.getDay()]?.kinds ?? []) kinds.push(k);
    return kinds;
  };

  const counts = KIND_ORDER.map((kind) => {
    let n = 0;
    for (let day = 1; day <= daysInMonth; day++) {
      if (entriesFor(new Date(year, m, day)).includes(kind)) n++;
    }
    return { kind, n };
  }).filter((c) => c.n > 0);

  const activeDay =
    selected && selected.getMonth() === m && selected.getFullYear() === year
      ? selected
      : offset === 0
        ? new Date(now.getFullYear(), now.getMonth(), now.getDate())
        : meetingDate
          ? new Date(year, m, meetingDate.getDate())
          : new Date(year, m, 1);
  const activeEntries = entriesFor(activeDay);
  const monthLabel = month.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const go = (delta: number) => {
    setOffset((o) => Math.min(12, Math.max(-12, o + delta)));
    setSelected(null);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 sm:px-6">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => go(-1)}
            disabled={offset <= -12}
            aria-label="Previous month"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <h3 className="min-w-[9.5rem] text-center text-base font-bold text-slate-900 sm:text-lg" aria-live="polite">
            {monthLabel}
          </h3>
          <button
            type="button"
            onClick={() => go(1)}
            disabled={offset >= 12}
            aria-label="Next month"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          {offset !== 0 && (
            <button
              type="button"
              onClick={() => {
                setOffset(0);
                setSelected(null);
              }}
              className="ml-1 cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              Today
            </button>
          )}
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600" aria-label="Legend and monthly totals">
          {counts.map(({ kind, n }) => (
            <li key={kind} className="flex items-center gap-1.5">
              <span className={cn("h-2.5 w-2.5 rounded-full", KIND_META[kind].dot)} aria-hidden />
              {KIND_META[kind].label}
              <span className="font-semibold text-slate-900">{n}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid lg:grid-cols-[1fr_18rem]">
        {/* Month grid */}
        <div className="p-2 sm:p-4">
          <div className="grid grid-cols-7 pb-1 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-400" aria-hidden>
            {WEEKDAY_SHORT.map((d) => (
              <div key={d} className="py-1.5">
                <span className="sm:hidden">{d[0]}</span>
                <span className="hidden sm:inline">{d}</span>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1" role="grid" aria-label={monthLabel}>
            {Array.from({ length: totalCells }).map((_, i) => {
              const dayNum = i - leading + 1;
              if (dayNum < 1 || dayNum > daysInMonth) {
                return <div key={i} className="min-h-12 rounded-lg sm:min-h-20" aria-hidden />;
              }
              const date = new Date(year, m, dayNum);
              const kinds = entriesFor(date);
              const isToday = sameDay(date, now);
              const isPast = date < new Date(now.getFullYear(), now.getMonth(), now.getDate());
              const isSelected = sameDay(date, activeDay);
              const label = `${date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}${
                kinds.length ? `: ${kinds.map((k) => KIND_META[k].label).join(", ")}` : ""
              }`;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelected(date)}
                  aria-label={label}
                  aria-pressed={isSelected}
                  className={cn(
                    "group flex min-h-12 cursor-pointer flex-col items-center gap-1 rounded-lg border p-1 text-left transition-colors sm:min-h-20 sm:items-stretch sm:p-1.5",
                    isSelected
                      ? "border-emerald-500 bg-emerald-50/60 ring-2 ring-emerald-500/20"
                      : "border-transparent hover:border-slate-200 hover:bg-slate-50",
                    isPast && !isSelected && "opacity-50"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold",
                      isToday ? "bg-emerald-600 text-white" : "text-slate-700"
                    )}
                  >
                    {dayNum}
                  </span>
                  {/* Phones: dots. Larger screens: labelled chips. */}
                  <span className="flex gap-0.5 sm:hidden" aria-hidden>
                    {kinds.map((k) => (
                      <span key={k} className={cn("h-1.5 w-1.5 rounded-full", KIND_META[k].dot)} />
                    ))}
                  </span>
                  <span className="hidden flex-col gap-0.5 sm:flex" aria-hidden>
                    {kinds.map((k) => (
                      <span key={k} className={cn("truncate rounded px-1 py-px text-[10px] font-semibold", KIND_META[k].chip)}>
                        {k === "meeting" ? "Board" : KIND_META[k].label}
                      </span>
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected-day details */}
        <aside className="border-t border-slate-100 bg-slate-50/60 p-5 lg:border-l lg:border-t-0" aria-live="polite">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            {sameDay(activeDay, now) ? "Today" : "Selected day"}
          </p>
          <p className="mt-1 text-lg font-bold text-slate-900">
            {activeDay.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
          </p>

          {activeEntries.length === 0 ? (
            <p className="mt-4 flex items-center gap-2 text-sm text-slate-500">
              <CalendarCheck className="h-4 w-4 text-slate-400" /> Nothing scheduled.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {activeEntries.map((k) => {
                const meta = KIND_META[k];
                const Icon = meta.icon;
                if (k === "meeting" && schedule && meetingDate) {
                  return (
                    <li key={k} className="rounded-xl border border-slate-200 bg-white p-4">
                      <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <span className={cn("flex h-7 w-7 items-center justify-center rounded-lg", meta.chip)}>
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        Board of Directors meeting
                      </p>
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                        <Clock className="h-3.5 w-3.5" /> {schedule.timeLabel}
                      </p>
                      <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-500">
                        <MapPin className="mt-px h-3.5 w-3.5 shrink-0" /> {schedule.location}
                      </p>
                      {meetingDate >= now && (
                        <AddToCalendarButton
                          filename={`brook-haven-board-meeting-${year}-${m + 1}.ics`}
                          events={meetingIcsEvents([meetingDate], schedule, boardEmail)}
                          className="mt-3 w-full"
                        />
                      )}
                    </li>
                  );
                }
                return (
                  <li key={k} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
                    <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", meta.chip)}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="text-sm">
                      <p className="font-semibold text-slate-900">{meta.label} collection</p>
                      <p className="text-xs text-slate-500">Curb after 6 PM the night before · bins in by 9 PM</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
