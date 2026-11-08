"use client";

import * as React from "react";
import { Check, Printer, Share2 } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";

/** Native share sheet where available, otherwise copy link. Plus print. */
export function ShareActions({ title }: { title: string }) {
  const [copied, setCopied] = React.useState(false);

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        /* cancelled – fall through to copy */
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <div className="no-print flex items-center gap-2">
      <button type="button" onClick={share} className={buttonVariants({ variant: "outline", size: "sm" })}>
        {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
        {copied ? "Link copied" : "Share"}
      </button>
      <button type="button" onClick={() => window.print()} className={buttonVariants({ variant: "ghost", size: "sm" })}>
        <Printer className="h-4 w-4" /> Print
      </button>
    </div>
  );
}
