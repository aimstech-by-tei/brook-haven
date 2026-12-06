import * as React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Calendar, Clock, FileText, Mail } from "lucide-react";
import { findAnnouncementWithContext } from "@/lib/announcementHelpers";
import { getAnnouncements, getManagementCompany } from "@/lib/cms";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { ShareActions } from "@/components/ui/ShareButton";

interface AnnouncementPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: AnnouncementPageProps): Promise<Metadata> {
  const { slug } = await params;
  const list = await getAnnouncements();
  const data = findAnnouncementWithContext(list, slug);
  if (!data) return { title: "Announcement not found" };
  return {
    title: { absolute: `${data.announcement.title} | Brook Haven HOA` },
    description: data.announcement.summary,
    openGraph: { type: "article", title: data.announcement.title, description: data.announcement.summary },
  };
}

/** Turns bare URLs in the scraped text into links. */
function Linkified({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s)]+)/g);
  return (
    <>
      {parts.map((part, i) =>
        /^https?:\/\//.test(part) ? (
          <a
            key={i}
            href={part.replace(/[.,]$/, "")}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all font-medium text-emerald-700 underline decoration-emerald-300 underline-offset-2 hover:text-emerald-900"
          >
            {part.replace(/[.,]$/, "")}
          </a>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

function AnnouncementSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6">
      <div className="h-6 w-36 animate-pulse rounded bg-slate-200" />
      <div className="h-10 w-3/4 animate-pulse rounded bg-slate-200" />
      <div className="space-y-3 pt-4">
        <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
        <div className="h-4 w-5/6 animate-pulse rounded bg-slate-100" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
      </div>
    </div>
  );
}

async function AnnouncementContent({ params }: AnnouncementPageProps) {
  const { slug } = await params;
  const [list, management] = await Promise.all([
    getAnnouncements(),
    getManagementCompany(),
  ]);
  const data = findAnnouncementWithContext(list, slug);
  if (!data) notFound();
  const { announcement, newer, older, related } = data;
  const boardHref = management?.boardEmail ? `mailto:${management.boardEmail}` : "/contact";

  return (
    <article className="pb-16">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-14">
          <nav aria-label="Breadcrumb" className="mb-6">
            <Link href="/announcements" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-emerald-700">
              <ArrowLeft className="h-4 w-4" /> All announcements
            </Link>
          </nav>
          <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-slate-500">
            <Badge variant={announcement.important ? "warning" : "default"}>{announcement.category}</Badge>
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              <time dateTime={announcement.isoDate}>{announcement.displayDate}</time>
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4" /> {announcement.readingMinutes} min read
            </span>
          </div>
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">
            {announcement.title}
          </h1>
          <div className="mt-6">
            <ShareActions title={announcement.title} />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        {announcement.body.length > 0 ? (
          <div className="space-y-5 text-base leading-8 text-slate-700 sm:text-[17px]">
            {announcement.body.map((para, i) => (
              <p key={i}>
                <Linkified text={para} />
              </p>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-600">
            <p>
              This notice was posted on {announcement.displayDate}. The full details were shared with residents at the
              time; related agendas and minutes are kept in the Document Hub.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <ButtonLink href="/documents?category=minutes" size="sm">
                <FileText className="h-4 w-4" /> Meeting minutes
              </ButtonLink>
              <ButtonLink href={boardHref} variant="outline" size="sm">
                <Mail className="h-4 w-4" /> Ask the board
              </ButtonLink>
            </div>
          </div>
        )}

        {/* Prev / next */}
        <nav aria-label="More announcements" className="no-print mt-14 grid gap-4 border-t border-slate-200 pt-8 sm:grid-cols-2">
          {older ? (
            <Link href={`/announcements/${older.slug}`} className="group rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-emerald-200">
              <span className="flex items-center gap-1 text-xs font-medium text-slate-500">
                <ArrowLeft className="h-3.5 w-3.5" /> Older
              </span>
              <span className="mt-1 block font-semibold text-slate-900 group-hover:text-emerald-700">{older.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {newer && (
            <Link href={`/announcements/${newer.slug}`} className="group rounded-2xl border border-slate-200 bg-white p-5 text-right transition-colors hover:border-emerald-200">
              <span className="flex items-center justify-end gap-1 text-xs font-medium text-slate-500">
                Newer <ArrowRight className="h-3.5 w-3.5" />
              </span>
              <span className="mt-1 block font-semibold text-slate-900 group-hover:text-emerald-700">{newer.title}</span>
            </Link>
          )}
        </nav>

        {related.length > 0 && (
          <section className="no-print mt-12">
            <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500">More {announcement.category.toLowerCase()} notices</h2>
            <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
              {related.map((r) => (
                <li key={r.id}>
                  <Link href={`/announcements/${r.slug}`} className="flex items-center justify-between gap-4 p-4 hover:bg-slate-50">
                    <span className="font-medium text-slate-800">{r.title}</span>
                    <span className="shrink-0 text-xs text-slate-400">{r.displayDate}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </article>
  );
}

export default function AnnouncementDetailPage(props: AnnouncementPageProps) {
  return (
    <React.Suspense fallback={<AnnouncementSkeleton />}>
      <AnnouncementContent params={props.params} />
    </React.Suspense>
  );
}
