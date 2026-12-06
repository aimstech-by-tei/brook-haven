"use client";

import * as React from "react";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  FileText,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { getUpcomingBoardMeetings } from "@/lib/calendar";
import type { AdminSnapshot } from "@/lib/firebase/adminClient";
import { deriveTrashSummary } from "@/lib/trashSchedule";

export type AdminSectionKey =
  | "overview"
  | "announcements"
  | "calendar"
  | "board"
  | "management"
  | "services";

export function AdminOverviewTab({
  snapshot,
  onNavigate,
}: {
  snapshot: AdminSnapshot;
  onNavigate: (tab: AdminSectionKey) => void;
}) {
  const activeDirectors = snapshot.boardMembers.filter((m) => m.active !== false);
  const nextMeeting = React.useMemo(
    () =>
      snapshot.boardMeeting
        ? getUpcomingBoardMeetings(1, new Date(), snapshot.boardMeeting)[0]
        : null,
    [snapshot.boardMeeting]
  );
  const trashSummary = React.useMemo(
    () => deriveTrashSummary(snapshot.communityServices),
    [snapshot.communityServices]
  );

  const kpis = [
    {
      label: "Active Board Directors",
      value: `${activeDirectors.length}`,
      sub: `${snapshot.boardMembers.length} total records`,
      icon: Users,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Calendar Events",
      value: `${snapshot.calendarEvents.length}`,
      sub: snapshot.boardMeeting?.scheduleLabel ?? "Meeting schedule not set",
      icon: CalendarDays,
      tone: "bg-sky-50 text-sky-700",
    },
    {
      label: "Community Services",
      value: `${snapshot.communityServices.length}`,
      sub: trashSummary ? `Trash pickup: ${trashSummary}` : "Trash days not set",
      icon: Sparkles,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "Next Board Meeting",
      value: nextMeeting
        ? nextMeeting.toLocaleDateString("en-US", { month: "short", day: "numeric" })
        : "Not set",
      sub: snapshot.boardMeeting?.timeLabel ?? "Configure under Calendar & Meetings",
      icon: ShieldCheck,
      tone: "bg-purple-50 text-purple-700",
    },
  ];

  const modules: {
    key: Exclude<AdminSectionKey, "overview">;
    title: string;
    description: string;
    icon: React.ElementType;
    tone: string;
    liveSummary: string;
    surfaces: string[];
    cta: string;
  }[] = [
    {
      key: "announcements",
      title: "Announcements & Community Notices",
      description:
        "Publish new HOA notices, highlight urgent updates, pick publication dates, and manage the full community bulletin archive.",
      icon: Bell,
      tone: "bg-rose-50 text-rose-700",
      liveSummary:
        snapshot.announcements.length > 0
          ? `${snapshot.announcements.length} notices · Latest: ${snapshot.announcements[0].title}`
          : "No announcements published yet",
      surfaces: ["Home Bulletin", "/announcements", "/announcements/[slug]", "Sitemap", "Search"],
      cta: "Manage Announcements",
    },
    {
      key: "calendar",
      title: "Calendar & Recurring Meetings",
      description:
        "Configure the monthly Board of Directors cadence (week, day, AM/PM times) and manage annual HOA events, elections, and maintenance notices.",
      icon: CalendarDays,
      tone: "bg-sky-50 text-sky-700",
      liveSummary: snapshot.boardMeeting
        ? `${snapshot.calendarEvents.length} events · Next: ${
            nextMeeting
              ? nextMeeting.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
              : snapshot.boardMeeting.scheduleLabel
          }`
        : `${snapshot.calendarEvents.length} events · Monthly meeting not configured yet`,
      surfaces: ["Home Next Meeting", "/calendar", ".ics Downloads"],
      cta: "Manage Calendar",
    },
    {
      key: "board",
      title: "Board of Directors Directory",
      description:
        "Add or update elected directors, select term start/end months and years, toggle active visibility, and control display order.",
      icon: Users,
      tone: "bg-emerald-50 text-emerald-700",
      liveSummary:
        activeDirectors.length > 0
          ? activeDirectors.map((d) => d.name).join(" · ")
          : "No active directors listed",
      surfaces: ["/directory", "Site Search"],
      cta: "Manage Board",
    },
    {
      key: "management",
      title: "Management & HOA Contacts",
      description:
        "Update the managing agent name, phone, office/mailing addresses, office hours, board email, and the ARC application recipient address.",
      icon: ShieldCheck,
      tone: "bg-purple-50 text-purple-700",
      liveSummary: snapshot.management
        ? `${snapshot.management.name} · ${snapshot.management.phone} · ${snapshot.management.email}`
        : "Not configured in Firestore yet",
      surfaces: ["Navbar", "Footer", "Home", "/management", "/contact & ARC", "Search"],
      cta: "Edit Contacts",
    },
    {
      key: "services",
      title: "Community Services & Trash Schedule",
      description:
        "Manage contracted vendors (trash, recycling, yard waste, landscaping, bulk pickup) and select weekly pickup days for the live countdown.",
      icon: Sparkles,
      tone: "bg-amber-50 text-amber-700",
      liveSummary:
        snapshot.communityServices.length > 0
          ? `${snapshot.communityServices.length} providers · ${
              trashSummary ? `Trash days: ${trashSummary}` : "Trash days not set"
            }`
          : "No community services configured yet",
      surfaces: ["Trash Countdown", "Navbar Strip", "/services", ".ics Reminders", "Search"],
      cta: "Manage Services",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Executive KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500">{kpi.label}</span>
                <span className={`rounded-xl p-2 ${kpi.tone}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">
                {kpi.value}
              </p>
              <p className="mt-1 truncate text-xs text-slate-500">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Manageable Features Showcase */}
      <div className="space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Manageable Website Modules</h2>
          <p className="text-xs text-slate-500">
            Changes saved in any module publish immediately to Firestore and refresh the live public site cache.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.key}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all hover:border-emerald-200 hover:shadow-md"
              >
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div className={`rounded-xl p-2.5 ${mod.tone}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex flex-wrap justify-end gap-1">
                    {mod.surfaces.map((s) => (
                      <span
                        key={s}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <h3 className="text-lg font-bold text-slate-900">{mod.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{mod.description}</p>

                <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                  <span className="font-semibold text-slate-500">Live now: </span>
                  <span className="font-medium text-slate-900">{mod.liveSummary}</span>
                </div>

                <div className="mt-5 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onNavigate(mod.key)}
                    className="w-full justify-between"
                  >
                    <span>{mod.cta}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Static Archive Info */}
      <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-100/70 p-4 text-xs leading-relaxed text-slate-600">
        <FileText className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
        <p>
          <strong className="text-slate-800">Static repository records:</strong> Governing documents (PDF/DOCX files &amp;
          section search index) and townhome floor plans remain version-controlled in the repository so Firebase stays
          100% free on the Spark plan without Cloud Storage billing.
        </p>
      </div>
    </div>
  );
}
