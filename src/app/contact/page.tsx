import type { Metadata } from "next";
import { Mail, Phone, ShieldCheck, Users, Clock, ChevronDown, MessageSquare } from "lucide-react";
import { ARCRequestForm } from "@/components/forms/ARCRequestForm";
import { managementCompanyData } from "@/data/board";
import { PageHeader, SectionHeading } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  title: "Contact & ARC Requests",
  description: "Contact the Brook Haven HOA Board or management company, and prepare an Architectural Change Request.",
};

const CONTACTS = [
  {
    title: "Board of Directors",
    desc: "Governance, bylaws, agenda items and community concerns.",
    icon: Users,
    tone: "bg-emerald-50 text-emerald-700",
    link: { href: "mailto:directors@brook-haven.org", label: "directors@brook-haven.org" },
  },
  {
    title: "Management agent",
    desc: "Dues, account questions, resale packages and maintenance.",
    icon: ShieldCheck,
    tone: "bg-sky-50 text-sky-700",
    link: { href: `mailto:${managementCompanyData.email}`, label: managementCompanyData.email },
  },
  {
    title: "Phone",
    desc: "Mon–Fri, 9:00 AM – 5:00 PM Eastern.",
    icon: Phone,
    tone: "bg-purple-50 text-purple-700",
    link: { href: "tel:7035640534", label: "(703) 564-0534" },
  },
];

const FAQ = [
  {
    q: "Who should I contact — the board or the management company?",
    a: "Contact the management company for anything about your account: dues, payment plans, violation letters, resale certificates or common-area maintenance. Contact the board for governance questions, agenda items or community-wide concerns.",
  },
  {
    q: "Do I need ARC approval to replace something with the same style?",
    a: "Generally yes for anything that changes the exterior appearance (color, material, size or location). Like-for-like repairs may not need approval, but check the Architectural Standards or ask before starting work.",
  },
  {
    q: "How long does an ARC review take?",
    a: "Allow up to 30 days from receipt of a complete package. Missing plats, color samples or signatures will delay the review.",
  },
  {
    q: "How do I report a common-area maintenance issue?",
    a: "Email or call the management company with the location and, if possible, a photo. For emergencies involving utilities or safety, call the provider or 911 first.",
  },
];

export default function ContactPage() {
  return (
    <>
      <PageHeader
        eyebrow="Resident support"
        icon={Mail}
        title="Contact the HOA"
        description="Questions for the Board or management company, or planning an exterior change? Start here."
        breadcrumbs={[{ label: "Contact" }]}
      />

      <div className="mx-auto max-w-7xl space-y-16 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {CONTACTS.map((c) => {
            const Icon = c.icon;
            return (
              <a
                key={c.title}
                href={c.link.href}
                className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-900/5"
              >
                <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${c.tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="font-bold text-slate-900">{c.title}</h2>
                <p className="mt-1 text-sm text-slate-500">{c.desc}</p>
                <p className="mt-4 break-all text-sm font-semibold text-emerald-700 group-hover:text-emerald-800">{c.link.label} →</p>
              </a>
            );
          })}
        </div>

        <section id="arc" className="space-y-8">
          <SectionHeading
            eyebrow="Exterior property improvements"
            title="Architectural Review (ARC) request"
            description="Complete the checklist, fill in your project details and we'll prepare an email to the committee for you."
          />
          <ARCRequestForm />
        </section>

        <section className="grid gap-8 lg:grid-cols-3">
          <div>
            <SectionHeading eyebrow="Help center" title="Frequently asked questions" />
            <p className="mt-4 flex items-center gap-2 text-sm text-slate-500">
              <Clock className="h-4 w-4" /> Typical email response: 1–2 business days
            </p>
          </div>
          <div className="space-y-3 lg:col-span-2">
            {FAQ.map((item) => (
              <details key={item.q} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs open:shadow-md">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
                  <span className="flex items-center gap-3">
                    <MessageSquare className="h-4 w-4 shrink-0 text-emerald-600" />
                    {item.q}
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-3 pl-7 text-sm leading-relaxed text-slate-600">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
