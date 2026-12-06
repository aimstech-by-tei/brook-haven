import type { Metadata } from "next";
import { CalendarDays, Clock, MapPin, ExternalLink, Video, Users, Trees, Wrench, Megaphone } from "lucide-react";
import { getBoardMeetingSchedule, getCalendarEvents, getCommunityServices, getManagementCompany } from "@/lib/cms";
import { ButtonLink } from "@/components/ui/Button";
import { PageHeader, SectionHeading } from "@/components/layout/PageHeader";
import { NextMeetingCard } from "@/components/calendar/NextMeetingCard";
import { MonthCalendar } from "@/components/calendar/MonthCalendar";
import type { CalendarEvent } from "@/types";

export const metadata: Metadata = {
  title: "Community Calendar",
  description: "Brook Haven HOA board meeting dates, annual elections, community events and maintenance notices.",
};

const CATEGORY_STYLE: Record<CalendarEvent["category"], { icon: React.ElementType; tone: string }> = {
  Meeting: { icon: Users, tone: "bg-slate-900 text-white" },
  Social: { icon: Trees, tone: "bg-emerald-100 text-emerald-800" },
  Maintenance: { icon: Wrench, tone: "bg-amber-100 text-amber-800" },
  Service: { icon: Megaphone, tone: "bg-sky-100 text-sky-800" },
};

export default async function CalendarPage() {
  const [events, boardMeeting, management, services] = await Promise.all([
    getCalendarEvents(),
    getBoardMeetingSchedule(),
    getManagementCompany(),
    getCommunityServices(),
  ]);
  const holidaysEmbedUrl =
    "https://www.google.com/calendar/embed?embed_style=WyJhdDplbWI6c3QiLCIjZTBlMGUwIiwiI2VkZWRlZCIsIiM0MTg0ZjMiLCJyb2JvdG8iLCIjNjM2MzYzIiw1MDAsIiNmZmYiXQo&eopt=0&mode=agenda&showCalendars=1&showPrint=0&showTz=0&src=en.usa%23holiday@group.v.calendar.google.com";

  return (
    <>
      <PageHeader
        eyebrow="Schedules & meetings"
        icon={CalendarDays}
        title="Community calendar"
        description="Monthly Board of Directors meetings, the annual election, neighborhood events and scheduled maintenance."
        breadcrumbs={[{ label: "Calendar" }]}
        actions={
          management?.boardEmail ? (
            <ButtonLink href={`mailto:${management.boardEmail}?subject=Request%20Meeting%20Link`} size="lg">
              <Video className="h-4 w-4" /> Request virtual link
            </ButtonLink>
          ) : undefined
        }
      />

      <div className="mx-auto max-w-7xl space-y-16 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <section className="grid gap-6 lg:grid-cols-5">
          <NextMeetingCard className="lg:col-span-2" upcoming={4} schedule={boardMeeting} boardEmail={management?.boardEmail} />

          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-900 to-slate-950 p-6 text-white sm:p-8 lg:col-span-3">
            <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-emerald-500/20 blur-3xl" />
            {boardMeeting ? (
              <div className="relative space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">Recurring schedule</span>
                <h2 className="text-2xl font-bold">Monthly Board of Directors meeting</h2>
                <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-emerald-50/80">
                  <span className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-emerald-400" /> {boardMeeting.scheduleLabel}
                  </span>
                  <span className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-emerald-400" /> {boardMeeting.timeLabel}
                  </span>
                  <span className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-emerald-400" /> {boardMeeting.location}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-emerald-50/70">
                  {boardMeeting.description}
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  {management?.boardEmail && (
                    <ButtonLink href={`mailto:${management.boardEmail}?subject=Agenda%20Item%20Request`} variant="light" size="md">
                      Submit an agenda item
                    </ButtonLink>
                  )}
                  <ButtonLink href="/documents?category=minutes" variant="outline-dark" size="md">
                    Past meeting minutes
                  </ButtonLink>
                </div>
              </div>
            ) : (
              <div className="relative space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">Recurring schedule</span>
                <h2 className="text-2xl font-bold">Monthly Board of Directors meeting</h2>
                <p className="text-sm leading-relaxed text-emerald-50/70">
                  Monthly board meeting schedule has not been configured yet.
                </p>
                <div className="pt-2">
                  <ButtonLink href="/documents?category=minutes" variant="outline-dark" size="md">
                    Past meeting minutes
                  </ButtonLink>
                </div>
              </div>
            )}
          </div>
        </section>

        <section aria-labelledby="month-view" className="space-y-6">
          <SectionHeading
            id="month-view"
            eyebrow="Month at a glance"
            title="Meetings & collection days"
            description="Tap any day to see what's happening. Board meetings and curbside pickups are plotted from the association's published schedules."
          />
          <MonthCalendar schedule={boardMeeting} services={services} boardEmail={management?.boardEmail} />
        </section>

        <section className="space-y-8">
          <SectionHeading eyebrow="Key association milestones" title="Annual events & notices" />
          {events.length > 0 ? (
            <ol className="relative space-y-4 border-l-2 border-slate-200 pl-6 sm:pl-8">
              {events.map((event) => {
                const style = CATEGORY_STYLE[event.category] ?? CATEGORY_STYLE.Meeting;
                const Icon = style.icon;
                return (
                  <li key={event.id} className="relative">
                    <span className={`absolute -left-[2.35rem] top-5 flex h-8 w-8 items-center justify-center rounded-full ring-4 ring-slate-50 sm:-left-[2.85rem] ${style.tone}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">{event.date}</span>
                          <h3 className="mt-1 text-lg font-bold text-slate-900">{event.title}</h3>
                        </div>
                        <span className="w-fit rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                          {event.category}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">{event.description}</p>
                      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-500">
                        <span className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" /> {event.time}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5" /> {event.location}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No community events are scheduled right now.
            </div>
          )}
        </section>

        <section className="space-y-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Federal holidays</h2>
              <p className="text-sm text-slate-500">Trash collection may shift by one day during holiday weeks.</p>
            </div>
            <a
              href="https://calendar.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline"
            >
              Open Google Calendar <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          <div className="h-96 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <iframe src={holidaysEmbedUrl} className="h-full w-full border-none" title="US federal holidays calendar" loading="lazy" />
          </div>
        </section>
      </div>
    </>
  );
}
