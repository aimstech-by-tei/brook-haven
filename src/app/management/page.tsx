import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, MapPin, Phone, Mail, CreditCard, FileCheck, Clock, CheckCircle2, Landmark, AlertTriangle } from "lucide-react";
import { getManagementCompany } from "@/lib/cms";
import { formatPhoneHref } from "@/lib/trashSchedule";
import { ButtonLink } from "@/components/ui/Button";
import { PageHeader } from "@/components/layout/PageHeader";
import { CopyButton } from "@/components/ui/CopyButton";

export const metadata: Metadata = {
  title: "Management & Dues",
  description: "Brook Haven HOA management company contact, assessment payment options and Virginia resale disclosure packages.",
};

export default async function ManagementPage() {
  const management = await getManagementCompany();

  if (!management) {
    return (
      <>
        <PageHeader
          eyebrow="Professional community management"
          icon={ShieldCheck}
          title="Management & dues"
          description="Our managing agent, how to pay assessments, and how to request resale disclosure packages."
          breadcrumbs={[{ label: "Community" }, { label: "Management & Dues" }]}
        />
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            Management company details have not been configured in the database yet.
          </div>
        </div>
      </>
    );
  }

  const phoneHref = `tel:${formatPhoneHref(management.phone)}`;

  return (
    <>
      <PageHeader
        eyebrow="Professional community management"
        icon={ShieldCheck}
        title="Management & dues"
        description="Our managing agent, how to pay assessments, and how to request resale disclosure packages."
        breadcrumbs={[{ label: "Community" }, { label: "Management & Dues" }]}
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Agent card */}
          <aside className="space-y-6 lg:sticky lg:top-32 lg:col-span-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-700 text-white">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="font-bold leading-tight text-slate-900">{management.name}</h2>
                  <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Managing agent</span>
                </div>
              </div>

              <dl className="mt-6 space-y-4 text-sm">
                <div className="flex gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <dd className="text-slate-700">{management.address}</dd>
                </div>
                <div className="flex gap-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <dd>
                    <a href={phoneHref} className="font-semibold text-slate-900 hover:text-emerald-700">
                      {management.phone}
                    </a>
                  </dd>
                </div>
                <div className="flex gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <dd className="break-all">
                    <a href={`mailto:${management.email}`} className="text-slate-900 hover:text-emerald-700">
                      {management.email}
                    </a>
                  </dd>
                </div>
                <div className="flex gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <dd className="text-slate-600">{management.officeHours}</dd>
                </div>
              </dl>

              <div className="mt-6 space-y-2 border-t border-slate-100 pt-6">
                <ButtonLink href={`mailto:${management.email}?subject=Brook%20Haven%20Management%20Inquiry`} className="w-full">
                  <Mail className="h-4 w-4" /> Email management
                </ButtonLink>
                <ButtonLink href={phoneHref} variant="outline" className="w-full">
                  <Phone className="h-4 w-4" /> Call the office
                </ButtonLink>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h3 className="mb-3 text-sm font-bold text-slate-900">Management handles</h3>
              <ul className="space-y-2">
                {management.servicesHandled.map((s) => (
                  <li key={s} className="flex items-start gap-2 text-sm text-slate-600">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> {s}
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          <div className="space-y-8 lg:col-span-8">
            {/* Dues */}
            <section id="dues" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
              <div className="flex items-center gap-2.5">
                <Landmark className="h-5 w-5 text-emerald-700" />
                <h2 className="text-xl font-bold text-slate-900">Paying your HOA assessment</h2>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Assessments fund landscaping, common-area lighting, trash removal, maintenance and the capital reserve.
                Payments are due on the 1st of each assessment period.
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col rounded-2xl border-2 border-emerald-200 bg-emerald-50/50 p-5">
                  <span className="mb-1 w-fit rounded-full bg-emerald-700 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    Recommended
                  </span>
                  <h3 className="mt-2 flex items-center gap-2 font-bold text-slate-900">
                    <CreditCard className="h-4 w-4 text-emerald-700" /> Online portal
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Automatic recurring ACH or one-time card payments through the management company&apos;s resident portal.
                  </p>
                  <ButtonLink
                    href={`mailto:${management.email}?subject=Request%20Portal%20Access`}
                    size="sm"
                    className="mt-4 w-fit"
                  >
                    Request portal access
                  </ButtonLink>
                </div>

                <div className="flex flex-col rounded-2xl border border-slate-200 bg-slate-50 p-5">
                  <h3 className="mt-6 flex items-center gap-2 font-bold text-slate-900">
                    <FileCheck className="h-4 w-4 text-emerald-700" /> Mail a check
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Payable to <strong>Brook Haven HOA</strong>. Write your property address on the memo line.
                  </p>
                  <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3 font-mono text-xs leading-relaxed text-slate-700">
                    {management.mailingAddress}
                  </div>
                  <CopyButton text={management.mailingAddress} label="Copy mailing address" className="mt-3 w-fit" />
                </div>
              </div>

              <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <p>
                  <strong>Late policy:</strong> under Resolution 3-2007, late charges and interest apply to balances unpaid
                  after the grace period.{" "}
                  <Link href="/documents?highlight=doc-res-assessments-2007" className="font-semibold underline underline-offset-2">
                    Read the assessment policy
                  </Link>
                </p>
              </div>
            </section>

            {/* Resale */}
            <section id="resale" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
              <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
                <FileCheck className="h-5 w-5 text-emerald-700" /> Resale disclosure packages
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Selling or refinancing? Virginia&apos;s Property Owners&apos; Association Act (POAA) requires sellers to give
                buyers an official resale disclosure packet.
              </p>
              <ol className="mt-6 grid gap-4 sm:grid-cols-3">
                {[
                  ["Request", "Email the management company with your address and closing date."],
                  ["Inspection", "An exterior architectural inspection is scheduled if required."],
                  ["Delivery", "The certificate and governing documents are issued to you or your agent."],
                ].map(([title, text], i) => (
                  <li key={title} className="rounded-xl bg-slate-50 p-4">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">{i + 1}</span>
                    <h3 className="mt-3 font-semibold text-slate-900">{title}</h3>
                    <p className="mt-1 text-sm text-slate-600">{text}</p>
                  </li>
                ))}
              </ol>
              <ButtonLink
                href={`mailto:${management.email}?subject=Resale%20Disclosure%20Package%20Request`}
                variant="outline"
                className="mt-6"
              >
                <Mail className="h-4 w-4" /> Request a resale package
              </ButtonLink>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
