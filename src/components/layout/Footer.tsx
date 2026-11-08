import Link from "next/link";
import { Building, Mail, Phone, MapPin, ExternalLink, Clock } from "lucide-react";
import { managementCompanyData } from "@/data/board";
import { CurrentYear } from "@/lib/useNow";

const FORUM_URL = "https://groups.google.com/forum/#!forum/brook-haven-hoa-community-group";

const COLUMNS = [
  {
    title: "Resources",
    links: [
      { label: "Documents & Bylaws", href: "/documents" },
      { label: "Policy Resolutions", href: "/documents?category=resolutions" },
      { label: "Meeting Minutes", href: "/documents?category=minutes" },
      { label: "Townhome Floor Plans", href: "/floor-plans" },
      { label: "Website Search", href: "/search" },
    ],
  },
  {
    title: "Community",
    links: [
      { label: "Announcements", href: "/announcements" },
      { label: "Community Calendar", href: "/calendar" },
      { label: "Trash & Recycling", href: "/services" },
      { label: "Board of Directors", href: "/directory" },
    ],
  },
  {
    title: "Residents",
    links: [
      { label: "Architectural Request (ARC)", href: "/contact#arc" },
      { label: "Pay Dues & Assessments", href: "/management#dues" },
      { label: "Resale Disclosures", href: "/management#resale" },
      { label: "Contact the Board", href: "/contact" },
    ],
  },
];

export function Footer() {

  return (
    <footer className="mt-auto border-t border-slate-800 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-4 lg:grid-cols-12">
          <div className="col-span-2 space-y-5 lg:col-span-4">
            <Link href="/" className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-800 text-white">
                <Building className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <span className="block text-lg font-bold tracking-tight text-white">
                  Brook Haven <span className="text-emerald-400">HOA</span>
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                  Manassas, Virginia
                </span>
              </div>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-slate-400">
              A quiet townhome community dedicated to maintaining property values, safety and neighborly engagement.
            </p>
            <a
              href={FORUM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-emerald-300 transition-colors hover:border-emerald-800 hover:text-emerald-200"
            >
              Join the community discussion group <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title} className="lg:col-span-2">
              <h4 className="mb-4 text-xs font-semibold uppercase tracking-wider text-white">{col.title}</h4>
              <ul className="space-y-2.5 text-sm">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-slate-400 transition-colors hover:text-emerald-400">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="col-span-2 md:col-span-4 lg:col-span-2">
            <h4 className="mb-4 text-xs font-semibold uppercase tracking-wider text-white">Management</h4>
            <address className="space-y-3 text-sm not-italic text-slate-400">
              <p className="font-semibold text-slate-200">{managementCompanyData.name}</p>
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                {managementCompanyData.address}
              </p>
              <a href="tel:7035640534" className="flex items-center gap-2 hover:text-white">
                <Phone className="h-4 w-4 shrink-0 text-emerald-500" />
                (703) 564-0534
              </a>
              <a href={`mailto:${managementCompanyData.email}`} className="flex items-center gap-2 break-all hover:text-white">
                <Mail className="h-4 w-4 shrink-0 text-emerald-500" />
                {managementCompanyData.email}
              </a>
              <p className="flex items-start gap-2 text-xs">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                Mon–Fri, 9:00 AM – 5:00 PM
              </p>
            </address>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-8 text-xs text-slate-500 sm:flex-row">
          <p>© <CurrentYear /> Brook Haven Homeowners Association. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/documents?category=governance" className="hover:text-slate-300">
              Governing Documents
            </Link>
            <Link href="/contact" className="hover:text-slate-300">
              Contact
            </Link>
            <Link href="/search" className="hover:text-slate-300">
              Search
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
