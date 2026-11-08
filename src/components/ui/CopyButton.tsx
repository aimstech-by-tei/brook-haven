"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";
import { buttonVariants, type ButtonVariant } from "@/components/ui/Button";

export function CopyButton({
  text,
  label = "Copy",
  className,
  variant = "outline",
}: {
  text: string;
  label?: string;
  className?: string;
  variant?: ButtonVariant;
}) {
  const [copied, setCopied] = React.useState(false);
  return (
    <button
      type="button"
      className={buttonVariants({ variant, size: "sm", className })}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          /* clipboard blocked */
        }
      }}
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Copied" : label}
    </button>
  );
}
