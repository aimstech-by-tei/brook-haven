"use client";

import * as React from "react";
import { Download, ExternalLink, X, FileText, Loader2 } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { useDialog } from "@/lib/useDialog";

interface PDFViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentTitle: string;
  documentUrl: string;
  format: "pdf" | "docx" | "csv";
  meta?: string;
  initialPage?: number;
  sectionHeading?: string;
  sectionText?: string;
}

export function PDFViewerModal({
  isOpen,
  onClose,
  documentTitle,
  documentUrl,
  format,
  meta,
  initialPage,
  sectionHeading,
  sectionText,
}: PDFViewerModalProps) {
  const ref = useDialog<HTMLDivElement>(isOpen, onClose);
  const iframeSrc =
    format === "pdf"
      ? `${documentUrl}#${initialPage ? `page=${initialPage}&` : ""}toolbar=1&navpanes=0&view=FitH`
      : documentUrl;
  const [loadedUrl, setLoadedUrl] = React.useState<string | null>(null);
  const loading = loadedUrl !== iframeSrc;
  const titleId = React.useId();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 lg:p-6">
      <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm animate-fade-in" onClick={onClose} aria-hidden />

      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative z-10 flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-zoom-in"
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="shrink-0 rounded-lg bg-emerald-100 p-2 text-emerald-800">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 id={titleId} className="truncate text-sm font-semibold text-slate-900 sm:text-base">
                {documentTitle}
              </h3>
              <p className="text-xs text-slate-500">{meta ?? (format === "pdf" ? "PDF document" : "Word document")}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <a href={documentUrl} download className={buttonVariants({ size: "sm" })}>
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Download</span>
            </a>
            {format === "pdf" && (
              <a
                href={initialPage ? `${documentUrl}#page=${initialPage}` : documentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-800"
                title="Open in new tab"
                aria-label="Open in new tab"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-700"
              aria-label="Close viewer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="relative w-full flex-1 overflow-hidden bg-slate-100">
          {format === "pdf" ? (
            <>
              {loading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-sm text-slate-500">
                  <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
                  Loading document…
                </div>
              )}
              <iframe
                key={iframeSrc}
                src={iframeSrc}
                className="relative h-full w-full border-none"
                title={documentTitle}
                onLoad={() => setLoadedUrl(iframeSrc)}
              />
            </>
          ) : sectionText ? (
            <div className="h-full overflow-y-auto bg-white p-6 sm:p-8">
              <div className="mx-auto max-w-3xl space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                      Extracted Section Preview
                    </p>
                    {sectionHeading && (
                      <h4 className="mt-1 text-lg font-semibold text-slate-900">{sectionHeading}</h4>
                    )}
                  </div>
                  <a href={documentUrl} download className={buttonVariants({ size: "sm", variant: "outline" })}>
                    <Download className="h-4 w-4" /> Download .{format}
                  </a>
                </div>
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{sectionText}</p>
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center bg-white p-8 text-center">
              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                <FileText className="h-8 w-8" />
              </div>
              <h4 className="mb-2 text-lg font-semibold text-slate-900">Word document (.docx)</h4>
              <p className="mb-6 max-w-md text-sm text-slate-600">
                Browsers can&apos;t preview Word files. Download it to open in Microsoft Word, Google Docs, Pages or LibreOffice.
              </p>
              <a href={documentUrl} download className={buttonVariants({ size: "lg" })}>
                <Download className="h-5 w-5" /> Download file
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
