import Link from "next/link";
import {
  FileText,
  Sparkles,
  Building,
  Users,
  ShieldCheck,
  Download,
  ArrowRight,
  MapPin,
  ExternalLink,
  Search,
  CreditCard,
  CalendarDays,
  Bell,
  Phone,
  Mail,
} from "lucide-react";
import { TrashCountdownWidget } from "@/components/services/TrashCountdownWidget";
import { NextMeetingCard } from "@/components/calendar/NextMeetingCard";
import { SectionHeading } from "@/components/layout/PageHeader";
import { getAnnouncements, getBoardMeetingSchedule, getCommunityServices, getManagementCompany } from "@/lib/cms";
import { formatPhoneHref } from "@/lib/trashSchedule";
import { documentsData } from "@/data/documents";
import { floorPlansData } from "@/data/floorPlans";
import { ButtonLink } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

const QUICK_ACTIONS = [
  { title: "Document Hub", desc: "Bylaws, covenants, resolutions & minutes", href: "/documents", icon: FileText, tone: "bg-emerald-50 text-emerald-700" },
  { title: "ARC Request", desc: "Approval for fences, decks & exterior work", href: "/contact#arc", icon: ShieldCheck, tone: "bg-sky-50 text-sky-700" },
  { title: "Pay Dues", desc: "Online portal or mail-in payment", href: "/management#dues", icon: CreditCard, tone: "bg-amber-50 text-amber-700" },
  { title: "Trash & Services", desc: "Pickup days, vendors & utilities", href: "/services", icon: Sparkles, tone: "bg-lime-50 text-lime-700" },
  { title: "Calendar", desc: "Board meetings & community events", href: "/calendar", icon: CalendarDays, tone: "bg-rose-50 text-rose-700" },
  { title: "Floor Plans", desc: "Fulton, Pinewood & Princeton models", href: "/floor-plans", icon: Building, tone: "bg-purple-50 text-purple-700" },
];

const POPULAR = ["bylaws", "parking", "fence", "trash", "minutes"];

export default async function HomePage() {
  const [management, services, boardMeeting, announcements] = await Promise.all([
    getManagementCompany(),
    getCommunityServices(),
    getBoardMeetingSchedule(),
    getAnnouncements(),
  ]);
  const latestAnnouncements = announcements.slice(0, 4);
  const featuredDocuments = documentsData.filter((d) =>
    ["doc-bylaws", "doc-covenant", "doc-arc-standards", "doc-arc-request-form", "doc-res-trash-2023", "doc-res-parking-2010"].includes(d.id)
  );

  const stats = [
    { value: documentsData.length, label: "Official documents" },
    { value: announcements.length, label: "Community notices" },
    { value: floorPlansData.length, label: "Townhome models" },
    { value: "24/7", label: "Online access" },
  ];

  return (
    <div className="pb-20">
      {/* Hero */}
      <section className="relative overflow-hidden bg-slate-950 px-4 pb-36 pt-16 text-white sm:px-6 sm:pt-20 lg:px-8 lg:pb-44 lg:pt-24">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(16,185,129,0.28),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(20,184,166,0.16),transparent_50%)]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:linear-gradient(to_right,#334155_1px,transparent_1px),linear-gradient(to_bottom,#334155_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />

        <div className="relative mx-auto max-w-7xl">
          <div className="max-w-3xl space-y-7 animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <MapPin className="h-3.5 w-3.5" />
              Manassas · Prince William County, VA
            </div>

            <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Welcome home to{" "}
              <span className="bg-gradient-to-r from-emerald-300 via-emerald-400 to-teal-300 bg-clip-text text-transparent">
                Brook Haven
              </span>
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              The official resident portal of the Brook Haven Homeowners Association. Find governing documents, submit
              architectural requests, check trash days and stay up to date with your board.
            </p>

            {/* Works without JavaScript: a plain GET form to /search */}
            <form action="/search" method="get" role="search" className="relative max-w-xl">
              <label htmlFor="hero-search" className="sr-only">
                Search the website
              </label>
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input
                id="hero-search"
                name="q"
                type="search"
                placeholder="Search bylaws, parking rules, trash schedule…"
                className="h-14 w-full rounded-2xl border border-white/10 bg-white/95 pl-12 pr-28 text-base text-slate-900 shadow-xl shadow-black/20 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-emerald-400/30"
              />
              <button
                type="submit"
                className="absolute right-2 top-1/2 h-10 -translate-y-1/2 cursor-pointer rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
              >
                Search
              </button>
            </form>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>Popular:</span>
              {POPULAR.map((p) => (
                <Link
                  key={p}
                  href={`/search?q=${encodeURIComponent(p)}`}
                  className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 font-medium text-slate-200 transition-colors hover:border-emerald-400/40 hover:text-white"
                >
                  {p}
                </Link>
              ))}
            </div>
          </div>

          <dl className="mt-14 grid max-w-3xl grid-cols-2 gap-6 border-t border-white/10 pt-8 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label}>
                <dt className="text-xs text-slate-400">{s.label}</dt>
                <dd className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="relative z-10 mx-auto -mt-24 max-w-7xl space-y-20 px-4 sm:px-6 lg:-mt-32 lg:px-8">
        <TrashCountdownWidget services={services} managementPhone={management?.phone} />

        {/* Quick actions */}
        <section aria-labelledby="quick-actions" className="space-y-8">
          <SectionHeading
            id="quick-actions"
            eyebrow="Resident essentials"
            title="What can we help you with?"
            description="The most-used services, one click away."
          />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {QUICK_ACTIONS.map((a) => {
              const Icon = a.icon;
              return (
                <Link
                  key={a.title}
                  href={a.href}
                  className="group flex flex-col items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-all hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-900/5 active:scale-[0.98] sm:flex-row sm:items-center sm:gap-4 sm:p-5"
                >
                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12 ${a.tone}`}>
                    <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-slate-900 sm:text-base">{a.title}</h3>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-snug text-slate-500 sm:text-sm">{a.desc}</p>
                  </div>
                  <ArrowRight className="hidden h-5 w-5 shrink-0 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-emerald-600 sm:block" />
                </Link>
              );
            })}
          </div>
        </section>

        {/* Announcements + meeting */}
        <section aria-labelledby="latest-news" className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <SectionHeading
              id="latest-news"
              eyebrow="Community bulletin"
              title="Latest announcements"
              action={
                <Link href="/announcements" className="flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-800">
                  All {announcements.length} notices <ArrowRight className="h-4 w-4" />
                </Link>
              }
            />
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              {latestAnnouncements.length > 0 ? (
                latestAnnouncements.map((ann) => (
                  <li key={ann.id}>
                    <Link href={`/announcements/${ann.slug}`} className="group flex gap-4 p-5 transition-colors hover:bg-slate-50 sm:p-6">
                      <div className="hidden w-20 shrink-0 text-xs text-slate-500 sm:block">
                        <time dateTime={ann.isoDate} className="font-semibold text-slate-700">
                          {ann.displayDate}
                        </time>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="mb-1.5 flex items-center gap-2">
                          <Badge variant={ann.important ? "warning" : "default"}>{ann.category}</Badge>
                          <span className="text-xs text-slate-400 sm:hidden">{ann.displayDate}</span>
                        </div>
                        <h3 className="font-semibold text-slate-900 group-hover:text-emerald-700">{ann.title}</h3>
                        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-500">{ann.summary}</p>
                      </div>
                      <ArrowRight className="hidden h-5 w-5 shrink-0 self-center text-slate-300 group-hover:text-emerald-600 sm:block" />
                    </Link>
                  </li>
                ))
              ) : (
                <li className="p-8 text-center text-sm text-slate-500">
                  No announcements have been published yet.
                </li>
              )}
            </ul>
          </div>

          <div className="space-y-6">
            <div className="hidden h-[52px] lg:block" aria-hidden />
            <NextMeetingCard className="h-auto" schedule={boardMeeting} boardEmail={management?.boardEmail} />
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Need help?</span>
              <p className="mt-2 text-sm text-slate-600">Dues, violations, resale packages and maintenance requests.</p>
              <div className="mt-4 space-y-2 text-sm">
                {management?.phone && (
                  <a href={`tel:${formatPhoneHref(management.phone)}`} className="flex items-center gap-2 font-semibold text-slate-900 hover:text-emerald-700">
                    <Phone className="h-4 w-4 text-emerald-600" /> {management.phone}
                  </a>
                )}
                {management?.boardEmail && (
                  <a href={`mailto:${management.boardEmail}`} className="flex items-center gap-2 text-slate-700 hover:text-emerald-700">
                    <Mail className="h-4 w-4 text-emerald-600" /> {management.boardEmail}
                  </a>
                )}
                {!management?.phone && !management?.boardEmail && (
                  <Link href="/contact" className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline">
                    Contact &amp; ARC options <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Featured documents */}
        <section aria-labelledby="featured-docs" className="space-y-8">
          <SectionHeading
            id="featured-docs"
            eyebrow="Key association records"
            title="Frequently accessed documents"
            action={
              <Link href="/documents" className="flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-800">
                All {documentsData.length} documents <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {featuredDocuments.map((doc) => (
              <div key={doc.id} className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-slate-300 hover:shadow-md">
                <div className="flex items-start gap-3">
                  <div className="shrink-0 rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <Link href={`/documents?highlight=${doc.id}`} className="font-semibold text-slate-900 hover:text-emerald-700">
                      {doc.title}
                    </Link>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-500">{doc.description}</p>
                  </div>
                </div>
                <div className="mt-auto flex items-center justify-between pt-4 text-xs text-slate-400">
                  <span>
                    <span className="font-semibold uppercase text-slate-500">{doc.format}</span> · {doc.fileSizeFormatted}
                  </span>
                  <a
                    href={doc.filePath}
                    download
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-semibold text-emerald-700 hover:bg-emerald-50"
                    aria-label={`Download ${doc.title}`}
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Engagement banner */}
        <section className="relative overflow-hidden rounded-3xl bg-slate-950 p-8 text-white sm:p-12">
          <div aria-hidden className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-emerald-500/20 blur-3xl" />
          <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                <Bell className="h-4 w-4" /> Resident engagement
              </div>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Connect with your neighbors and board</h2>
              <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                Join the community discussion group, attend the monthly open forum, or reach out to the Board of Directors directly.
              </p>
            </div>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <ButtonLink href="/directory" size="lg">
                <Users className="h-4 w-4" /> Board Directory
              </ButtonLink>
              <ButtonLink href="https://groups.google.com/forum/#!forum/brook-haven-hoa-community-group" variant="outline-dark" size="lg">
                Discussion Group <ExternalLink className="h-4 w-4" />
              </ButtonLink>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
