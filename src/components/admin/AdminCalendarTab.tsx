"use client";

import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Clock,
  Edit3,
  MapPin,
  Megaphone,
  Plus,
  Save,
  Search,
  Trash2,
  Trees,
  Users,
  Wrench,
} from "lucide-react";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import {
  formatIsoDateToDisplay,
  formatMonthlyRecurrence,
  formatTimeRange12h,
  fromHHMM,
  MONTH_NAMES,
  ORDINAL_SHORT,
  parseDisplayDateToIso,
  parseTimeRange,
  SEASON_NAMES,
  TIME_SLOTS_15,
  toHHMM,
} from "@/lib/adminFormatters";
import { getUpcomingBoardMeetings } from "@/lib/calendar";
import {
  deleteBoardMeetingSchedule,
  deleteCalendarEvent,
  reorderCollectionItems,
  saveBoardMeetingSchedule,
  saveCalendarEvent,
} from "@/lib/firebase/adminClient";
import { WEEKDAY_NAMES, WEEKDAY_SHORT } from "@/lib/trashSchedule";
import type { BoardMeetingSchedule, CalendarEvent } from "@/types";

const CATEGORIES: {
  key: CalendarEvent["category"];
  label: string;
  icon: React.ElementType;
  tone: string;
}[] = [
  { key: "Meeting", label: "Meeting", icon: Users, tone: "bg-slate-900 text-white" },
  { key: "Social", label: "Social", icon: Trees, tone: "bg-emerald-100 text-emerald-800" },
  { key: "Maintenance", label: "Maintenance", icon: Wrench, tone: "bg-amber-100 text-amber-800" },
  { key: "Service", label: "Service", icon: Megaphone, tone: "bg-sky-100 text-sky-800" },
];

const EMPTY_EVENT: CalendarEvent = {
  id: "",
  title: "",
  date: "",
  time: "7:00 PM – 8:30 PM",
  location: "",
  category: "Meeting",
  description: "",
};

const INPUT_CLASS =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15";

type EventDateMode = "specific" | "recurring";
type RecurringPattern = "annual-month" | "annual-season" | "biannual-season" | "monthly" | "custom";
type EventTimeMode = "range" | "single" | "all-day";

function EventModalForm({
  initial,
  orderForNew,
  onClose,
  onSaved,
  onNotify,
}: {
  initial: CalendarEvent;
  orderForNew: number;
  onClose: () => void;
  onSaved: () => Promise<void>;
  onNotify: (kind: "success" | "error", msg: string) => void;
}) {
  const parsedIso = initial.date ? parseDisplayDateToIso(initial.date) : null;
  const parsedTime = parseTimeRange(initial.time || "7:00 PM – 8:30 PM");

  const [title, setTitle] = React.useState(initial.title);
  const [location, setLocation] = React.useState(initial.location);
  const [category, setCategory] = React.useState<CalendarEvent["category"]>(initial.category);
  const [description, setDescription] = React.useState(initial.description);

  // Date selector state
  const [dateMode, setDateMode] = React.useState<EventDateMode>(
    !initial.id || parsedIso ? "specific" : "recurring"
  );
  const [isoDate, setIsoDate] = React.useState(parsedIso ?? "2026-05-15");
  const [recPattern, setRecPattern] = React.useState<RecurringPattern>(
    initial.id && !parsedIso ? "custom" : "annual-month"
  );
  const [recMonth, setRecMonth] = React.useState("January");
  const [recSeason, setRecSeason] = React.useState("Spring");
  const [recWeek, setRecWeek] = React.useState(3);
  const [recWeekday, setRecWeekday] = React.useState(3);
  const [customDate, setCustomDate] = React.useState(initial.date);

  // Time selector state
  const [timeMode, setTimeMode] = React.useState<EventTimeMode>(
    parsedTime.mode === "all-day"
      ? "all-day"
      : parsedTime.mode === "single"
        ? "single"
        : "range"
  );
  const [startTime, setStartTime] = React.useState(
    parsedTime.mode === "range" || parsedTime.mode === "single" ? parsedTime.start : "19:00"
  );
  const [endTime, setEndTime] = React.useState(
    parsedTime.mode === "range" ? parsedTime.end : "20:30"
  );

  const [saving, setSaving] = React.useState(false);

  const computedDate = React.useMemo(() => {
    if (dateMode === "specific") {
      return isoDate ? formatIsoDateToDisplay(isoDate) : "";
    }
    if (recPattern === "annual-month") return `${recMonth} (Annual)`;
    if (recPattern === "annual-season") return `${recSeason} (Annual)`;
    if (recPattern === "biannual-season") return `Scheduled Bi-annually (${recSeason})`;
    if (recPattern === "monthly") return formatMonthlyRecurrence(recWeek, recWeekday);
    return customDate.trim();
  }, [dateMode, isoDate, recPattern, recMonth, recSeason, recWeek, recWeekday, customDate]);

  const computedTime = React.useMemo(() => {
    if (timeMode === "all-day") return "All Day";
    const s = fromHHMM(startTime);
    if (timeMode === "single") {
      return TIME_SLOTS_15.find((t) => t.value === startTime)?.label ?? `${s.hour}:00`;
    }
    const e = fromHHMM(endTime);
    return formatTimeRange12h(s.hour, s.minute, e.hour, e.minute);
  }, [timeMode, startTime, endTime]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !computedDate || !computedTime || !location.trim() || !description.trim()) {
      onNotify("error", "All event fields are required.");
      return;
    }
    setSaving(true);
    try {
      await saveCalendarEvent({
        id: initial.id,
        title: title.trim(),
        date: computedDate,
        time: computedTime,
        location: location.trim(),
        category,
        description: description.trim(),
        order: initial.id ? initial.order ?? 0 : orderForNew,
      });
      await onSaved();
      onNotify("success", "Calendar event saved & published.");
      onClose();
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to save event.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-700">Event Title *</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Annual Membership General Meeting & Elections"
          className={INPUT_CLASS}
        />
      </div>

      {/* Category Picker */}
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-slate-700">Category *</span>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {CATEGORIES.map((c) => {
            const Icon = c.icon;
            const selected = category === c.key;
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => setCategory(c.key)}
                className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-2.5 text-left text-xs font-semibold transition-all ${
                  selected
                    ? "border-emerald-600 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500/20"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${c.tone}`}>
                  <Icon className="h-3.5 w-3.5" />
                </span>
                {c.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Structured Date Picker */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-700">Event Date *</span>
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 text-xs font-semibold">
            {(
              [
                { key: "specific", label: "Specific Date" },
                { key: "recurring", label: "Recurring / Seasonal" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setDateMode(opt.key)}
                className={`cursor-pointer rounded-lg px-3 py-1 transition-colors ${
                  dateMode === opt.key ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {dateMode === "specific" ? (
          <div className="grid gap-3 sm:grid-cols-2 sm:items-center">
            <input
              type="date"
              value={isoDate}
              onChange={(e) => setIsoDate(e.target.value)}
              className={INPUT_CLASS}
              aria-label="Select event date"
            />
            <div className="rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-xs text-slate-600">
              Displays as:{" "}
              <strong className="text-emerald-800">{computedDate || "Choose a date"}</strong>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Recurrence Pattern
                </label>
                <select
                  value={recPattern}
                  onChange={(e) => setRecPattern(e.target.value as RecurringPattern)}
                  className={INPUT_CLASS}
                >
                  <option value="annual-month">Annual (by Month)</option>
                  <option value="annual-season">Annual (by Season)</option>
                  <option value="biannual-season">Bi-annually (by Season)</option>
                  <option value="monthly">Monthly (Nth Weekday)</option>
                  <option value="custom">Existing / Custom Label</option>
                </select>
              </div>

              {recPattern === "annual-month" && (
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Month
                  </label>
                  <select
                    value={recMonth}
                    onChange={(e) => setRecMonth(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    {MONTH_NAMES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {(recPattern === "annual-season" || recPattern === "biannual-season") && (
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Season
                  </label>
                  <select
                    value={recSeason}
                    onChange={(e) => setRecSeason(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    {SEASON_NAMES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {recPattern === "monthly" && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Week
                    </label>
                    <select
                      value={recWeek}
                      onChange={(e) => setRecWeek(Number(e.target.value))}
                      className={INPUT_CLASS}
                    >
                      {ORDINAL_SHORT.map((o, idx) => (
                        <option key={o} value={idx + 1}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Weekday
                    </label>
                    <select
                      value={recWeekday}
                      onChange={(e) => setRecWeekday(Number(e.target.value))}
                      className={INPUT_CLASS}
                    >
                      {WEEKDAY_NAMES.map((d, idx) => (
                        <option key={d} value={idx}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {recPattern === "custom" && (
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Custom Date Text
                  </label>
                  <input
                    type="text"
                    value={customDate}
                    onChange={(e) => setCustomDate(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              )}
            </div>

            <div className="rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-xs text-slate-600">
              Displays as: <strong className="text-emerald-800">{computedDate || "—"}</strong>
            </div>
          </div>
        )}
      </div>

      {/* Structured Time Picker */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-700">Event Time *</span>
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 text-xs font-semibold">
            {(
              [
                { key: "range", label: "Time Range" },
                { key: "single", label: "Start Time" },
                { key: "all-day", label: "All Day" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setTimeMode(opt.key)}
                className={`cursor-pointer rounded-lg px-3 py-1 transition-colors ${
                  timeMode === opt.key ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {timeMode === "range" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Start Time
              </label>
              <select
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className={INPUT_CLASS}
              >
                {TIME_SLOTS_15.map((slot) => (
                  <option key={slot.value} value={slot.value}>
                    {slot.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                End Time
              </label>
              <select
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className={INPUT_CLASS}
              >
                {TIME_SLOTS_15.map((slot) => (
                  <option key={slot.value} value={slot.value}>
                    {slot.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {timeMode === "single" && (
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Start Time
            </label>
            <select
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className={INPUT_CLASS}
            >
              {TIME_SLOTS_15.map((slot) => (
                <option key={slot.value} value={slot.value}>
                  {slot.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-xs text-slate-600">
          Displays as: <strong className="text-emerald-800">{computedTime}</strong>
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-700">Location *</label>
        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Parkside Clubhouse / Virtual Hybrid"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-700">Description *</label>
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={INPUT_CLASS}
        />
      </div>

      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
        <Button type="button" variant="outline" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={saving}>
          <Save className="h-4 w-4" />
          {saving ? "Saving…" : "Save Event"}
        </Button>
      </div>
    </form>
  );
}

const EMPTY_BOARD_MEETING: BoardMeetingSchedule = {
  scheduleLabel: "Third Wednesday of each month",
  weekday: 3,
  weekOfMonth: 3,
  startHour: 19,
  startMinute: 0,
  endHour: 20,
  endMinute: 30,
  timeLabel: "7:00 PM – 8:30 PM",
  location: "",
  description: "",
};

export function AdminCalendarTab({
  events,
  boardMeeting,
  onReload,
  onNotify,
}: {
  events: CalendarEvent[];
  boardMeeting: BoardMeetingSchedule | null;
  onReload: () => Promise<void>;
  onNotify: (kind: "success" | "error", msg: string) => void;
}) {
  const [schedule, setSchedule] = React.useState<BoardMeetingSchedule>(
    boardMeeting ?? EMPTY_BOARD_MEETING
  );
  const [savingSchedule, setSavingSchedule] = React.useState(false);
  const [confirmDeleteSchedule, setConfirmDeleteSchedule] = React.useState(false);
  const [deletingSchedule, setDeletingSchedule] = React.useState(false);

  const [editing, setEditing] = React.useState<CalendarEvent | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState<CalendarEvent | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const [filterCat, setFilterCat] = React.useState<string>("All");
  const [query, setQuery] = React.useState("");

  const startValue = toHHMM(schedule.startHour, schedule.startMinute);
  const endValue = toHHMM(schedule.endHour, schedule.endMinute);

  const updateRecurrence = (weekOfMonth: number, weekday: number) => {
    setSchedule((prev) => ({
      ...prev,
      weekOfMonth,
      weekday,
      scheduleLabel: formatMonthlyRecurrence(weekOfMonth, weekday),
    }));
  };

  const updateStartTime = (hhmm: string) => {
    const { hour, minute } = fromHHMM(hhmm);
    setSchedule((prev) => ({
      ...prev,
      startHour: hour,
      startMinute: minute,
      timeLabel: formatTimeRange12h(hour, minute, prev.endHour, prev.endMinute),
    }));
  };

  const updateEndTime = (hhmm: string) => {
    const { hour, minute } = fromHHMM(hhmm);
    setSchedule((prev) => ({
      ...prev,
      endHour: hour,
      endMinute: minute,
      timeLabel: formatTimeRange12h(prev.startHour, prev.startMinute, hour, minute),
    }));
  };

  const upcomingPreview = React.useMemo(
    () => getUpcomingBoardMeetings(3, new Date(), schedule),
    [schedule]
  );

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedule.scheduleLabel.trim() || !schedule.timeLabel.trim() || !schedule.location.trim() || !schedule.description.trim()) {
      onNotify("error", "Please fill in all recurring meeting fields.");
      return;
    }
    setSavingSchedule(true);
    try {
      await saveBoardMeetingSchedule(schedule);
      await onReload();
      onNotify("success", "Monthly board meeting schedule updated & published.");
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to save board meeting schedule.");
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleConfirmDeleteSchedule = async () => {
    setDeletingSchedule(true);
    try {
      await deleteBoardMeetingSchedule();
      setConfirmDeleteSchedule(false);
      await onReload();
      onNotify("success", "Recurring board meeting schedule deleted from Firestore.");
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to delete board meeting schedule.");
    } finally {
      setDeletingSchedule(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setBusyId(confirmDelete.id);
    try {
      await deleteCalendarEvent(confirmDelete.id);
      setConfirmDelete(null);
      await onReload();
      onNotify("success", "Calendar event deleted.");
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to delete event.");
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= events.length) return;
    const reordered = [...events];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setBusyId(events[index].id);
    try {
      await reorderCollectionItems("calendarEvents", reordered, "calendar");
      await onReload();
      onNotify("success", "Event order updated.");
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to reorder events.");
    } finally {
      setBusyId(null);
    }
  };

  const filteredEvents = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((ev) => {
      if (filterCat !== "All" && ev.category !== filterCat) return false;
      if (!q) return true;
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.location.toLowerCase().includes(q) ||
        ev.date.toLowerCase().includes(q)
      );
    });
  }, [events, filterCat, query]);

  return (
    <div className="space-y-8">
      {/* Recurring Board Meeting Schedule */}
      <form onSubmit={handleSaveSchedule} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
              <CalendarDays className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">Recurring Monthly Board Meeting</h2>
                {!boardMeeting && (
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                    Not saved in Firestore yet
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Select the monthly cadence and time slots — automatically drives the Next Meeting countdown &amp; .ics downloads.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {boardMeeting && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setConfirmDeleteSchedule(true)}
                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              >
                <Trash2 className="h-4 w-4" /> Delete Schedule
              </Button>
            )}
            <Button type="submit" disabled={savingSchedule} size="sm">
              <Save className="h-4 w-4" />
              {savingSchedule ? "Saving…" : "Save Schedule"}
            </Button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            {/* Visual Week & Weekday Selectors */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <span className="mb-2 block text-xs font-semibold text-slate-700">Week of Month</span>
                <div className="grid grid-cols-4 gap-1.5">
                  {ORDINAL_SHORT.map((label, idx) => {
                    const val = idx + 1;
                    const active = schedule.weekOfMonth === val;
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() => updateRecurrence(val, schedule.weekday)}
                        className={`cursor-pointer rounded-xl border py-2 text-xs font-semibold transition-colors ${
                          active
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold text-slate-700">Day of Week</span>
                <div className="grid grid-cols-7 gap-1">
                  {WEEKDAY_SHORT.map((short, idx) => {
                    const active = schedule.weekday === idx;
                    return (
                      <button
                        key={short}
                        type="button"
                        onClick={() => updateRecurrence(schedule.weekOfMonth, idx)}
                        className={`cursor-pointer rounded-xl border py-2 text-xs font-semibold transition-colors ${
                          active
                            ? "border-emerald-700 bg-emerald-700 text-white"
                            : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {short}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Time Range Selectors + Location */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Start Time</label>
                <select
                  value={startValue}
                  onChange={(e) => updateStartTime(e.target.value)}
                  className={INPUT_CLASS}
                >
                  {TIME_SLOTS_15.map((slot) => (
                    <option key={slot.value} value={slot.value}>
                      {slot.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">End Time</label>
                <select
                  value={endValue}
                  onChange={(e) => updateEndTime(e.target.value)}
                  className={INPUT_CLASS}
                >
                  {TIME_SLOTS_15.map((slot) => (
                    <option key={slot.value} value={slot.value}>
                      {slot.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Location</label>
                <input
                  type="text"
                  value={schedule.location}
                  onChange={(e) => setSchedule({ ...schedule, location: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Resident Forum Description</label>
              <textarea
                rows={2}
                value={schedule.description}
                onChange={(e) => setSchedule({ ...schedule, description: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {/* Live Upcoming Dates Preview */}
          <div className="flex flex-col justify-between rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-950 to-slate-900 p-5 text-white lg:col-span-4">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                Live Schedule Preview
              </span>
              <div>
                <p className="text-base font-bold">{schedule.scheduleLabel}</p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-emerald-200/80">
                  <Clock className="h-3.5 w-3.5" /> {schedule.timeLabel}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-emerald-200/80">
                  <MapPin className="h-3.5 w-3.5" /> {schedule.location}
                </p>
              </div>
            </div>

            <div className="mt-5 border-t border-white/10 pt-4">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                Next 3 Computed Dates
              </p>
              <ul className="space-y-1.5 text-xs text-slate-200">
                {upcomingPreview.map((d) => (
                  <li key={d.toISOString()} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    {d.toLocaleDateString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </form>

      {/* Calendar Events List */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Calendar Events ({events.length})</h2>
            <p className="text-xs text-slate-500">Shown in the timeline on the Community Calendar page.</p>
          </div>
          <Button type="button" size="sm" onClick={() => setEditing({ ...EMPTY_EVENT })}>
            <Plus className="h-4 w-4" /> Add Event
          </Button>
        </div>

        {/* Search & Category Filter Toolbar */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter events…"
              className="h-9 w-full rounded-xl border border-slate-300 pl-9 pr-3 text-xs focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {["All", ...CATEGORIES.map((c) => c.key)].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  filterCat === cat
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filteredEvents.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 py-10 text-center text-sm text-slate-500">
            No matching calendar events found.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filteredEvents.map((ev) => {
              const realIdx = events.findIndex((item) => item.id === ev.id);
              const canReorder = filterCat === "All" && !query.trim();
              const catMeta = CATEGORIES.find((c) => c.key === ev.category) ?? CATEGORIES[0];
              const CatIcon = catMeta.icon;
              return (
                <li key={ev.id} className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 items-start gap-3.5">
                    <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${catMeta.tone}`}>
                      <CatIcon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                          {ev.category}
                        </span>
                        <span className="text-xs font-semibold text-emerald-700">
                          {ev.date} · {ev.time}
                        </span>
                      </div>
                      <h3 className="font-bold text-slate-900">{ev.title}</h3>
                      <p className="text-xs text-slate-500">{ev.location}</p>
                      <p className="line-clamp-2 text-sm text-slate-600">{ev.description}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {canReorder && (
                      <>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={realIdx === 0 || busyId === ev.id}
                          onClick={() => handleMove(realIdx, -1)}
                          aria-label="Move up"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={realIdx === events.length - 1 || busyId === ev.id}
                          onClick={() => handleMove(realIdx, 1)}
                          aria-label="Move down"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                    <Button type="button" variant="outline" size="sm" onClick={() => setEditing({ ...ev })}>
                      <Edit3 className="h-4 w-4" /> Edit
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={busyId === ev.id}
                      onClick={() => setConfirmDelete(ev)}
                      className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      aria-label={`Delete ${ev.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Add/Edit Event Modal */}
      <Modal
        isOpen={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Edit Calendar Event" : "New Calendar Event"}
        maxWidth="xl"
      >
        {editing && (
          <EventModalForm
            key={editing.id || "new-event"}
            initial={editing}
            orderForNew={events.length}
            onClose={() => setEditing(null)}
            onSaved={onReload}
            onNotify={onNotify}
          />
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Calendar Event"
        description={`Are you sure you want to remove "${confirmDelete?.title}" from the Community Calendar?`}
        confirmLabel="Delete Event"
        loading={!!confirmDelete && busyId === confirmDelete.id}
      />

      <ConfirmDialog
        isOpen={confirmDeleteSchedule}
        onClose={() => setConfirmDeleteSchedule(false)}
        onConfirm={handleConfirmDeleteSchedule}
        title="Delete Recurring Board Meeting"
        description="Are you sure you want to remove the recurring monthly board meeting schedule from Firestore?"
        confirmLabel="Delete Schedule"
        loading={deletingSchedule}
      />
    </div>
  );
}
