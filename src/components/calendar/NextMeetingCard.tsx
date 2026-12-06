"use client";

import * as React from "react";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import { useNow } from "@/lib/useNow";
import { daysUntil, getUpcomingBoardMeetings } from "@/lib/calendar";
import { AddToCalendarButton } from "@/components/ui/AddToCalendarButton";
import { cn } from "@/lib/utils";
import type { BoardMeetingSchedule } from "@/types";

function relative(days: number) {
  if (days === 0) return "Tonight";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}

export function meetingIcsEvents(
  dates: Date[],
  schedule: BoardMeetingSchedule,
  boardEmail?: string | null
) {
  return dates.map((d) => {
    const end = new Date(d);
    end.setHours(schedule.endHour, schedule.endMinute, 0, 0);
    return {
      uid: `board-${d.toISOString().slice(0, 10)}`,
      title: "Brook Haven HOA Board of Directors Meeting",
      start: d.toISOString(),
      end: end.toISOString(),
      location: schedule.location,
      description: boardEmail
        ? `Monthly board meeting with open resident forum. Request the virtual link from ${boardEmail}.`
        : "Monthly board meeting with open resident forum.",
    };
  });
}

/** Compact "next board meeting" card with a live countdown. */
export function NextMeetingCard({
  className,
  upcoming = 3,
  schedule = null,
  boardEmail = null,
}: {
  className?: string;
  upcoming?: number;
  schedule?: BoardMeetingSchedule | null;
  boardEmail?: string | null;
}) {
  const now = useNow();
  const meetings = React.useMemo(
    () => (now && schedule ? getUpcomingBoardMeetings(upcoming, now, schedule) : []),
    [now, upcoming, schedule]
  );
  const next = meetings[0];

  if (!schedule) {
    return (
      <div className={cn("flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-xs", className)}>
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Next board meeting</span>
        <p className="mt-4 text-sm text-slate-500">
          The monthly board meeting schedule has not been published yet.
        </p>
      </div>
    );
  }

  return (
    <div className={cn("flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-xs", className)}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Next board meeting</span>
        {next && now && (
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
            {relative(daysUntil(next, now))}
          </span>
        )}
      </div>

      <div className="mt-4 flex items-start gap-4">
        <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-slate-900 text-white">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
            {next ? next.toLocaleDateString("en-US", { month: "short" }) : "—"}
          </span>
          <span className="text-2xl font-bold leading-none">{next ? next.getDate() : "··"}</span>
        </div>
        <div className="min-w-0 space-y-1.5 text-sm">
          <p className="font-semibold text-slate-900">
            {next ? next.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) : schedule.scheduleLabel}
          </p>
          <p className="flex items-center gap-1.5 text-slate-500">
            <Clock className="h-3.5 w-3.5" /> {schedule.timeLabel}
          </p>
          <p className="flex items-center gap-1.5 text-slate-500">
            <MapPin className="h-3.5 w-3.5" /> {schedule.location}
          </p>
        </div>
      </div>

      {meetings.length > 1 && (
        <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
          {meetings.slice(1).map((d) => (
            <li key={d.toISOString()} className="flex items-center gap-2">
              <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
              {d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <AddToCalendarButton
          filename="brook-haven-board-meetings.ics"
          events={meetingIcsEvents(meetings, schedule, boardEmail)}
          label={meetings.length > 1 ? `Add next ${meetings.length} to calendar` : "Add to calendar"}
          className="flex-1"
        />
      </div>
    </div>
  );
}
