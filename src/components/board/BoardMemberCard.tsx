import * as React from "react";
import { Mail, UserCheck } from "lucide-react";
import { BoardMember } from "@/types";
import { buttonVariants } from "@/components/ui/Button";

interface BoardMemberCardProps {
  member: BoardMember;
}

/** Term progress is computed from the January start/end years. */
function termProgress(member: BoardMember, year: number) {
  const start = parseInt(member.termStart.match(/\d{4}/)?.[0] ?? "", 10);
  const end = parseInt(member.termEnd.match(/\d{4}/)?.[0] ?? "", 10);
  if (!start || !end || end <= start) return null;
  return Math.min(100, Math.max(0, ((year - start) / (end - start)) * 100));
}

export function BoardMemberCard({ member, year }: BoardMemberCardProps & { year: number }) {
  const initials = member.name
    .split(" ")
    .map((n) => n[0])
    .join("");
  const progress = termProgress(member, year);

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all hover:border-slate-300 hover:shadow-md">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-slate-900 text-lg font-bold text-white shadow-md">
          {initials}
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
          <UserCheck className="h-3 w-3" /> Active
        </span>
      </div>

      <h3 className="text-lg font-bold text-slate-900">{member.name}</h3>
      <p className="mt-0.5 text-xs font-semibold uppercase tracking-wider text-emerald-700">{member.title}</p>

      <div className="mt-5 rounded-xl bg-slate-50 p-4">
        <div className="flex justify-between text-xs text-slate-500">
          <span>{member.termStart}</span>
          <span>{member.termEnd}</span>
        </div>
        {progress !== null && (
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} aria-label="Term elapsed">
            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${progress}%` }} />
          </div>
        )}
        <p className="mt-2 text-xs font-medium text-slate-600">Term expires {member.termEnd}</p>
      </div>

      <a
        href={`mailto:${member.email}?subject=${encodeURIComponent(`Attn: ${member.name} – Brook Haven HOA`)}`}
        className={buttonVariants({ variant: "outline", size: "sm", className: "mt-5 w-full" })}
      >
        <Mail className="h-4 w-4 text-emerald-700" /> Contact {member.name.split(" ")[0]}
      </a>
    </div>
  );
}
