import type { Metadata } from "next";
import Link from "next/link";
import { Sparkles, Phone, ShieldAlert, Droplet, Zap, Flame, Clock, Ban, PackageOpen, Siren } from "lucide-react";
import { getCommunityServices, getManagementCompany } from "@/lib/cms";
import { ServiceCard } from "@/components/services/ServiceCard";
import { TrashCountdownWidget } from "@/components/services/TrashCountdownWidget";
import { PageHeader, SectionHeading } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  title: "Services & Trash Schedule",
  description: "Brook Haven trash, recycling and yard waste schedule, contracted service providers and local utility contacts.",
};

const UTILITIES = [
  { name: "Electric", provider: "NOVEC", phone: "(888) 336-6832", icon: Zap },
  { name: "Water & sewer", provider: "PWC Service Authority", phone: "(703) 335-7900", icon: Droplet },
  { name: "Natural gas", provider: "Washington Gas", phone: "(844) 927-4427", icon: Flame },
  { name: "Police (non-emergency)", provider: "Prince William County Police", phone: "(703) 792-6500", icon: ShieldAlert },
];

const RULES = [
  { icon: Clock, title: "Set out after 6:00 PM", text: "Containers may go to the curb no earlier than 6:00 PM the evening before collection." },
  { icon: PackageOpen, title: "Store by 9:00 PM", text: "Return empty bins out of public view — garage or fenced rear yard — by 9:00 PM on collection day." },
  { icon: Ban, title: "Keep recycling clean", text: "No plastic bags in recycling bins. Flatten all cardboard boxes before setting them out." },
];

export default async function ServicesPage() {
  const [services, management] = await Promise.all([
    getCommunityServices(),
    getManagementCompany(),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Community services & utilities"
        icon={Sparkles}
        title="Services, trash & neighborhood care"
        description="Collection schedules, contracted vendors, container rules and county utility contacts for Brook Haven residents."
        breadcrumbs={[{ label: "Services & Trash" }]}
      />

      <div className="mx-auto max-w-7xl space-y-16 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <TrashCountdownWidget services={services} managementPhone={management?.phone} />

        <section className="space-y-8">
          <SectionHeading eyebrow="Resolution 1-2023" title="Container rules" description="Adopted by the Board of Directors to keep streets clean and safe." />
          <div className="grid gap-4 md:grid-cols-3">
            {RULES.map((r, i) => {
              const Icon = r.icon;
              return (
                <div key={r.title} className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                  <span className="absolute right-5 top-5 text-4xl font-black text-slate-100">{i + 1}</span>
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-bold text-slate-900">{r.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{r.text}</p>
                </div>
              );
            })}
          </div>
          <Link href="/documents?highlight=doc-res-trash-2023" className="inline-block text-sm font-semibold text-emerald-700 hover:underline">
            Read the full Resolution 1-2023 (PDF) →
          </Link>
        </section>

        <section className="space-y-8">
          <SectionHeading eyebrow="Contracted providers" title="Community service providers" />
          {services.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {services.map((service) => (
                <ServiceCard key={service.id} service={service} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No community services are currently listed.
            </div>
          )}
        </section>

        <section className="space-y-8">
          <SectionHeading eyebrow="Public utilities & safety" title="Local utilities & county services" />
          <div className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
            <Siren className="h-5 w-5 shrink-0 text-rose-600" />
            <p>
              For fire, medical or police emergencies, or if you smell gas, call <a href="tel:911" className="font-bold underline">911</a> immediately.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {UTILITIES.map((u) => {
              const Icon = u.icon;
              return (
                <a
                  key={u.name}
                  href={`tel:${u.phone.replace(/\D/g, "")}`}
                  className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-emerald-200 hover:shadow-md"
                >
                  <div className="mb-3 w-fit rounded-xl bg-slate-100 p-2.5 text-emerald-700 transition-colors group-hover:bg-emerald-50">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{u.name}</h3>
                  <p className="text-xs text-slate-500">{u.provider}</p>
                  <span className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-sm font-semibold text-emerald-700">
                    {u.phone}
                    <Phone className="h-4 w-4 text-slate-300 group-hover:text-emerald-600" />
                  </span>
                </a>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}
