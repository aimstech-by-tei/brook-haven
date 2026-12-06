"use client";

import * as React from "react";
import { FileText, Download, Eye, Calendar, Check, Link2 } from "lucide-react";
import { DocumentItem } from "@/types";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export const CATEGORY_LABELS: Record<DocumentItem["category"], string> = {
  governance: "Governance & Bylaws",
  resolutions: "Resolution",
  arc: "Architectural (ARC)",
  minutes: "Meeting Minutes",
  "floor-plans": "Floor Plan",
};

const CATEGORY_BADGE: Record<DocumentItem["category"], "slate" | "info" | "success" | "warning" | "default"> = {
  governance: "slate",
  resolutions: "info",
  arc: "success",
  "floor-plans": "warning",
  minutes: "default",
};

interface DocumentCardProps {
  document: DocumentItem;
  onPreview: (doc: DocumentItem) => void;
  isHighlighted?: boolean;
  view?: "grid" | "list";
}

function FormatIcon({ format }: { format: DocumentItem["format"] }) {
  return (
    <div
      className={cn(
        "relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
        format === "pdf" ? "bg-rose-50 text-rose-600" : "bg-blue-50 text-blue-600"
      )}
    >
      <FileText className="h-5 w-5" />
      <span
        className={cn(
          "absolute -bottom-1 -right-1 rounded px-1 text-[9px] font-bold uppercase text-white",
          format === "pdf" ? "bg-rose-600" : "bg-blue-600"
        )}
      >
        {format}
      </span>
    </div>
  );
}

export function DocumentCard({ document: doc, onPreview, isHighlighted, view = "grid" }: DocumentCardProps) {
  const [copied, setCopied] = React.useState(false);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/documents?highlight=${doc.id}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  const actions = (
    <div className={cn("flex items-center gap-2", view === "grid" && "mt-5 border-t border-slate-100 pt-4")}>
      <button
        type="button"
        onClick={() => onPreview(doc)}
        className={buttonVariants({ variant: "outline", size: "sm", className: view === "grid" ? "flex-1" : "" })}
      >
        <Eye className="h-4 w-4 text-slate-500" />
        {doc.format === "pdf" ? "Preview" : "Details"}
      </button>
      <a
        href={doc.filePath}
        download
        className={buttonVariants({ size: "sm", className: view === "grid" ? "flex-1" : "" })}
        aria-label={`Download ${doc.title}`}
      >
        <Download className="h-4 w-4" />
        Download
      </a>
      <button
        type="button"
        onClick={copyLink}
        className={buttonVariants({ variant: "ghost", size: "sm", className: "px-2" })}
        aria-label={copied ? "Link copied" : `Copy link to ${doc.title}`}
        title={copied ? "Link copied" : "Copy link"}
      >
        {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Link2 className="h-4 w-4" />}
      </button>
    </div>
  );

  if (view === "list") {
    return (
      <div
        id={doc.id}
        className={cn(
          "flex flex-col gap-4 p-4 transition-colors sm:flex-row sm:items-center sm:p-5",
          isHighlighted ? "bg-emerald-50/70" : "hover:bg-slate-50/70"
        )}
      >
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <FormatIcon format={doc.format} />
          <div className="min-w-0">
            <h3 className="font-semibold text-slate-900">{doc.title}</h3>
            <p className="mt-0.5 line-clamp-1 text-sm text-slate-500">{doc.description}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
              <Badge variant={CATEGORY_BADGE[doc.category]} className="text-[10px]">
                {CATEGORY_LABELS[doc.category]}
              </Badge>
              <span>{doc.date}</span>
              <span>{doc.fileSizeFormatted}</span>
            </div>
          </div>
        </div>
        <div className="shrink-0 pl-[3.75rem] sm:pl-0">{actions}</div>
      </div>
    );
  }

  return (
    <div
      id={doc.id}
      className={cn(
        "flex flex-col rounded-2xl border bg-white p-5 shadow-xs transition-all",
        isHighlighted
          ? "border-emerald-400 ring-4 ring-emerald-500/15"
          : "border-slate-200 hover:border-slate-300 hover:shadow-md"
      )}
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <Badge variant={CATEGORY_BADGE[doc.category]}>{CATEGORY_LABELS[doc.category]}</Badge>
        {isHighlighted && <span className="text-[11px] font-semibold text-emerald-700">Linked document</span>}
      </div>

      <div className="flex items-start gap-3.5">
        <FormatIcon format={doc.format} />
        <div className="min-w-0">
          <h3 className="font-semibold leading-snug text-slate-900">{doc.title}</h3>
          <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            <span>{doc.date}</span>
            <span aria-hidden>·</span>
            <span>{doc.fileSizeFormatted}</span>
          </div>
        </div>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-slate-600">{doc.description}</p>

      {doc.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {doc.tags.slice(0, 4).map((tag) => (
            <span key={tag} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
              #{tag}
            </span>
          ))}
        </div>
      )}

      <div className="mt-auto">{actions}</div>
    </div>
  );
}
