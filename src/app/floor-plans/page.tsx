"use client";

import * as React from "react";
import { Building, Download, Eye, CheckCircle2, ShieldCheck, BedDouble, Bath, Ruler } from "lucide-react";
import { floorPlansData } from "@/data/floorPlans";
import { FloorPlanItem } from "@/types";
import { PDFViewerModal } from "@/components/documents/PDFViewerModal";
import { Button, ButtonLink, buttonVariants } from "@/components/ui/Button";
import { PageHeader, SectionHeading } from "@/components/layout/PageHeader";

/** Pull "3 - 4 Bedrooms, 3.5 Bathrooms" apart for the comparison table. */
function specs(plan: FloorPlanItem) {
  const rooms = plan.highlights[0] ?? "";
  const [beds = "—", baths = "—"] = rooms.split(",").map((s) => s.replace(/Bedrooms|Bathrooms/g, "").trim());
  return { beds, baths, size: plan.sizeEstimate.replace("Approx. ", "") };
}

export default function FloorPlansPage() {
  const [active, setActive] = React.useState<FloorPlanItem | null>(null);

  return (
    <>
      <PageHeader
        eyebrow="Builder architectural schematics"
        icon={Building}
        title="Townhome floor plans"
        description="Original builder layouts for each townhome model in Brook Haven — preview online or download the PDF."
        breadcrumbs={[{ label: "Community" }, { label: "Floor Plans" }]}
      />

      <div className="mx-auto max-w-7xl space-y-16 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {floorPlansData.map((plan) => {
            const s = specs(plan);
            return (
              <article key={plan.id} className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all hover:shadow-xl hover:shadow-slate-900/5">
                <button
                  type="button"
                  onClick={() => setActive(plan)}
                  className="relative h-48 cursor-pointer overflow-hidden bg-slate-950 p-6 text-left text-white"
                  aria-label={`Preview ${plan.model} blueprint`}
                >
                  {/* Blueprint-style backdrop */}
                  <div aria-hidden className="absolute inset-0 opacity-30 [background-image:linear-gradient(to_right,#10b98155_1px,transparent_1px),linear-gradient(to_bottom,#10b98155_1px,transparent_1px)] [background-size:22px_22px]" />
                  <svg aria-hidden viewBox="0 0 200 120" className="absolute -right-4 bottom-0 h-40 w-64 text-emerald-400/40 transition-transform duration-500 group-hover:scale-105">
                    <g fill="none" stroke="currentColor" strokeWidth="1.5">
                      <rect x="20" y="10" width="160" height="100" />
                      <line x1="90" y1="10" x2="90" y2="70" />
                      <line x1="20" y1="70" x2="140" y2="70" />
                      <line x1="140" y1="40" x2="140" y2="110" />
                      <path d="M90 50 a12 12 0 0 1 12 12" />
                      <path d="M140 85 a12 12 0 0 0 -12 12" />
                    </g>
                  </svg>
                  <div className="relative flex h-full flex-col justify-between">
                    <span className="w-fit rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                      Official model
                    </span>
                    <div>
                      <h2 className="text-2xl font-bold tracking-tight">{plan.model}</h2>
                      <span className="text-sm text-emerald-300">{plan.sizeEstimate}</span>
                    </div>
                  </div>
                  <span className="absolute inset-0 flex items-center justify-center bg-slate-950/60 opacity-0 transition-opacity group-hover:opacity-100">
                    <span className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-900">
                      <Eye className="h-4 w-4" /> Preview blueprint
                    </span>
                  </span>
                </button>

                <div className="grid grid-cols-3 divide-x divide-slate-100 border-b border-slate-100 text-center text-xs">
                  {[
                    [BedDouble, s.beds, "Beds"],
                    [Bath, s.baths, "Baths"],
                    [Ruler, s.size.replace(" sq.ft.", ""), "Sq. ft."],
                  ].map(([Icon, value, label]) => {
                    const I = Icon as React.ElementType;
                    return (
                      <div key={label as string} className="px-2 py-3">
                        <I className="mx-auto mb-1 h-4 w-4 text-slate-400" />
                        <p className="font-semibold text-slate-900">{value as string}</p>
                        <p className="text-slate-400">{label as string}</p>
                      </div>
                    );
                  })}
                </div>

                <div className="flex-1 space-y-4 p-6">
                  <p className="text-sm leading-relaxed text-slate-600">{plan.description}</p>
                  <ul className="space-y-2 text-sm text-slate-600">
                    {plan.highlights.slice(1).map((h) => (
                      <li key={h} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        {h}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex gap-2 p-6 pt-0">
                  <Button variant="outline" onClick={() => setActive(plan)} className="flex-1">
                    <Eye className="h-4 w-4" /> Preview
                  </Button>
                  <a href={plan.filePath} download className={buttonVariants({ className: "flex-1" })}>
                    <Download className="h-4 w-4" /> Download
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        <section className="space-y-6">
          <SectionHeading eyebrow="At a glance" title="Compare models" />
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">Model</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Bedrooms</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Bathrooms</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Size</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Signature feature</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {floorPlansData.map((plan) => {
                  const s = specs(plan);
                  return (
                    <tr key={plan.id} className="hover:bg-slate-50/60">
                      <th scope="row" className="px-5 py-4 font-semibold text-slate-900">{plan.model}</th>
                      <td className="px-5 py-4 text-slate-600">{s.beds}</td>
                      <td className="px-5 py-4 text-slate-600">{s.baths}</td>
                      <td className="px-5 py-4 text-slate-600">{s.size}</td>
                      <td className="px-5 py-4 text-slate-600">{plan.highlights[1]}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6 md:flex-row md:items-center">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 font-bold text-slate-900">
              <ShieldCheck className="h-5 w-5 text-emerald-700" /> Planning an alteration?
            </h2>
            <p className="max-w-2xl text-sm text-slate-600">
              Review the Architectural Standards before adding a deck, fence or patio walkout, or changing structural elements.
            </p>
          </div>
          <ButtonLink href="/contact#arc" className="shrink-0">
            Start an ARC request
          </ButtonLink>
        </div>
      </div>

      <PDFViewerModal
        isOpen={!!active}
        onClose={() => setActive(null)}
        documentTitle={active ? `${active.model} floor plan` : ""}
        documentUrl={active?.filePath ?? ""}
        format="pdf"
        meta={active?.sizeEstimate}
      />
    </>
  );
}
