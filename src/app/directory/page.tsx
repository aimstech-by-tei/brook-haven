import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { Users, Mail, Download, CheckCircle2, CalendarClock, Scale } from "lucide-react";
import { getBoardMembers, getManagementCompany } from "@/lib/cms";
import { BoardMemberCard } from "@/components/board/BoardMemberCard";
import { ButtonLink } from "@/components/ui/Button";
import { PageHeader, SectionHeading } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  title: "Board of Directors",
  description: "Meet the Brook Haven HOA Board of Directors, see term dates and learn how to run for the board.",
};

async function getCurrentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

const ELECTION_FACTS = [
  { icon: CheckCircle2, title: "Eligibility", text: "Any deeded homeowner in good standing — current on dues and covenant-compliant — may run." },
  { icon: CalendarClock, title: "Term length", text: "Directors serve staggered 3-year terms to keep continuity in community operations." },
  { icon: Scale, title: "Responsibilities", text: "Monthly meetings to review finances, vendor performance and architectural requests." },
];

export default async function BoardDirectoryPage() {
  const [year, allMembers, management] = await Promise.all([
    getCurrentYear(),
    getBoardMembers(),
    getManagementCompany(),
  ]);
  const activeMembers = allMembers.filter((m) => m.active !== false);

  return (
    <>
      <PageHeader
        eyebrow="Governance & leadership"
        icon={Users}
        title="Board of Directors"
        description="Brook Haven is governed by an elected, volunteer Board dedicated to community stewardship, financial oversight and protecting property values."
        breadcrumbs={[{ label: "Community" }, { label: "Board Directory" }]}
        actions={
          management?.boardEmail ? (
            <ButtonLink href={`mailto:${management.boardEmail}?subject=Brook%20Haven%20Resident%20Inquiry`} size="lg">
              <Mail className="h-4 w-4" /> Email the board
            </ButtonLink>
          ) : undefined
        }
      />

      <div className="mx-auto max-w-7xl space-y-16 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <section className="space-y-8">
          <SectionHeading eyebrow="Current board" title="Directors & term expirations" />
          {activeMembers.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {activeMembers.map((member) => (
                <BoardMemberCard key={member.id} member={member} year={year} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No active board directors are currently listed.
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs">
          <div className="grid lg:grid-cols-5">
            <div className="space-y-4 bg-slate-950 p-8 text-white lg:col-span-2 lg:p-10">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">Annual election</span>
              <h2 className="text-2xl font-bold">Running for the Board</h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Elections are held each January at the annual membership meeting. Submit the candidate form to the board
                ahead of the meeting to appear on the ballot.
              </p>
              <ButtonLink href="/documents/BHHOA Jan 2018 Candidate Form.docx" download variant="light">
                <Download className="h-4 w-4" /> Candidate form (.docx)
              </ButtonLink>
            </div>
            <div className="grid gap-6 p-8 sm:grid-cols-3 lg:col-span-3 lg:p-10">
              {ELECTION_FACTS.map((f) => {
                const Icon = f.icon;
                return (
                  <div key={f.title} className="space-y-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-semibold text-slate-900">{f.title}</h3>
                    <p className="text-sm leading-relaxed text-slate-600">{f.text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
