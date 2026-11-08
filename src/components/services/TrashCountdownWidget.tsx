"use client";

import * as React from "react";
import Link from "next/link";
import { Trash2, Recycle, Trees, Clock, AlertCircle } from "lucide-react";
import { useNow } from "@/lib/useNow";
import { cn } from "@/lib/utils";
import { AddToCalendarButton } from "@/components/ui/AddToCalendarButton";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** 0 = Sunday. */
const SCHEDULE: Record<number, { label: string; kinds: ("trash" | "recycling" | "yard")[] }> = {
  2: { label: "Household Trash", kinds: ["trash"] },
  3: { label: "Yard Waste", kinds: ["yard"] },
  5: { label: "Trash & Recycling", kinds: ["trash", "recycling"] },
};

const KIND_STYLE = {
  trash: { icon: Trash2, color: "text-emerald-400", dot: "bg-emerald-400" },
  recycling: { icon: Recycle, color: "text-sky-400", dot: "bg-sky-400" },
  yard: { icon: Trees, color: "text-amber-400", dot: "bg-amber-400" },
};

function nextPickup(now: Date) {
  // After 9 PM, today's pickup is over – look from tomorrow.
  const startOffset = now.getHours() >= 21 ? 1 : 0;
  for (let i = startOffset; i < startOffset + 7; i++) {
    const day = (now.getDay() + i) % 7;
    if (SCHEDULE[day]) return { day, inDays: i, ...SCHEDULE[day] };
  }
  return { day: 2, inDays: 0, ...SCHEDULE[2] };
}

/** Next date (from today) that falls on the given weekday, at hour:min. */
function nextWeekday(now: Date, weekday: number, hour: number, min = 0) {
  const d = new Date(now);
  d.setDate(d.getDate() + ((weekday - d.getDay() + 7) % 7));
  d.setHours(hour, min, 0, 0);
  return d;
}

export function TrashCountdownWidget({ className }: { className?: string }) {
  const now = useNow();
  const pickup = now ? nextPickup(now) : null;

  // Reminder events the evening before each pickup (bins out after 6 PM).
  const reminders = now
    ? [
        { uid: "trash-tue", title: "Put out trash bins (Tuesday pickup)", weekday: 1, byday: "MO" },
        { uid: "yard-wed", title: "Put out yard waste (Wednesday pickup)", weekday: 2, byday: "TU" },
        { uid: "trash-fri", title: "Put out trash & recycling (Friday pickup)", weekday: 4, byday: "TH" },
      ].map((r) => {
        const start = nextWeekday(now, r.weekday, 18);
        const end = new Date(start);
        end.setMinutes(30);
        return {
          uid: r.uid,
          title: r.title,
          start: start.toISOString(),
          end: end.toISOString(),
          description: "Brook Haven HOA: bins may go out after 6:00 PM and must be stored by 9:00 PM on collection day.",
          rrule: `FREQ=WEEKLY;BYDAY=${r.byday}`,
        };
      })
    : [];

  const headline = !pickup
    ? "Checking the collection schedule…"
    : pickup.inDays === 0
      ? `Today: ${pickup.label}`
      : pickup.inDays === 1
        ? `Tomorrow: ${pickup.label}`
        : `${DAY_NAMES[pickup.day]}: ${pickup.label}`;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-3xl border border-emerald-800/40 bg-gradient-to-br from-emerald-900 via-emerald-950 to-slate-950 p-6 text-white shadow-2xl shadow-emerald-950/30 sm:p-8",
        className
      )}
    >
      <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-emerald-500/15 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:18px_18px]" />

      <div className="relative z-10 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
            <Clock className="h-3.5 w-3.5" />
            Next collection · Republic Services
          </div>
          <h3 className="text-2xl font-bold tracking-tight sm:text-3xl" aria-live="polite">
            {headline}
          </h3>
          <p className="max-w-xl text-sm leading-relaxed text-emerald-50/70">
            {pickup && pickup.inDays > 1 && <span className="font-semibold text-emerald-200">In {pickup.inDays} days. </span>}
            Set bins out after <strong className="text-white">6:00 PM</strong> the evening before and store them out of view by{" "}
            <strong className="text-white">9:00 PM</strong> on collection day.
          </p>
          <div className="pt-2">
            <AddToCalendarButton
              filename="brook-haven-trash-reminders.ics"
              events={reminders}
              label="Get weekly bin reminders"
              variant="outline-dark"
            />
          </div>
        </div>

        {/* Week strip */}
        <ol className="grid grid-cols-7 gap-1.5 sm:gap-2" aria-label="Weekly collection schedule">
          {SHORT.map((d, i) => {
            const sched = SCHEDULE[i];
            const isToday = now?.getDay() === i;
            const isNext = pickup?.day === i;
            return (
              <li
                key={d}
                className={cn(
                  "flex min-w-[2.6rem] flex-col items-center gap-2 rounded-xl border px-1.5 py-3 text-center sm:min-w-[3.4rem]",
                  isNext
                    ? "border-emerald-300/60 bg-emerald-400/15 ring-1 ring-emerald-300/40"
                    : sched
                      ? "border-white/10 bg-white/[0.06]"
                      : "border-white/5 bg-transparent",
                )}
              >
                <span className={cn("text-[11px] font-semibold uppercase", isToday ? "text-white" : "text-emerald-100/60")}>
                  {d}
                </span>
                <div className="flex h-5 items-center gap-0.5">
                  {sched?.kinds.map((k) => {
                    const Icon = KIND_STYLE[k].icon;
                    return <Icon key={k} className={cn("h-4 w-4", KIND_STYLE[k].color)} aria-label={k} />;
                  })}
                </div>
                <span className={cn("h-1 w-1 rounded-full", isToday ? "bg-white" : "bg-transparent")} />
              </li>
            );
          })}
        </ol>
      </div>

      <div className="relative z-10 mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-white/10 pt-4 text-xs text-emerald-50/60">
        <div className="flex flex-wrap items-center gap-4">
          {(["trash", "recycling", "yard"] as const).map((k) => (
            <span key={k} className="flex items-center gap-1.5 capitalize">
              <span className={cn("h-2 w-2 rounded-full", KIND_STYLE[k].dot)} />
              {k === "yard" ? "Yard waste" : k}
            </span>
          ))}
          <span className="flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 text-amber-400" />
            Bulk pickup by appointment:{" "}
            <a href="tel:7035640534" className="font-semibold text-white hover:underline">
              (703) 564-0534
            </a>
          </span>
        </div>
        <Link href="/documents?highlight=doc-res-trash-2023" className="font-medium text-emerald-300 underline-offset-4 hover:text-white hover:underline">
          Resolution 1-2023 trash policy →
        </Link>
      </div>
    </div>
  );
}
