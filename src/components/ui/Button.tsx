import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "light" | "outline-dark";
type Variant = ButtonVariant;
type Size = "sm" | "md" | "lg";

const variantStyles: Record<Variant, string> = {
  primary:
    "bg-emerald-700 text-white hover:bg-emerald-800 active:bg-emerald-900 shadow-sm shadow-emerald-900/10",
  secondary: "bg-slate-800 text-white hover:bg-slate-900 shadow-sm",
  outline:
    "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 hover:border-slate-400",
  ghost: "text-slate-700 hover:bg-slate-100",
  danger: "bg-rose-600 text-white hover:bg-rose-700",
  light: "bg-white text-slate-900 hover:bg-emerald-50 shadow-sm",
  "outline-dark":
    "border border-white/20 bg-white/5 text-white hover:bg-white/10 hover:border-white/30 backdrop-blur-sm",
};

const sizeStyles: Record<Size, string> = {
  sm: "text-xs px-3 h-8 rounded-lg gap-1.5",
  md: "text-sm px-4 h-10 rounded-lg gap-2",
  lg: "text-sm sm:text-base px-5 h-12 rounded-xl gap-2.5",
};

/** Shared class builder so links and buttons look identical without nesting. */
export function buttonVariants({
  variant = "primary",
  size = "md",
  className,
}: { variant?: Variant; size?: Size; className?: string } = {}) {
  return cn(
    "inline-flex items-center justify-center font-semibold whitespace-nowrap transition-all duration-150 select-none cursor-pointer",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600",
    "disabled:opacity-50 disabled:pointer-events-none",
    variantStyles[variant],
    sizeStyles[size],
    className
  );
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={buttonVariants({ variant, size, className })}
      {...props}
    />
  )
);
Button.displayName = "Button";

interface ButtonLinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  href: string;
  variant?: Variant;
  size?: Size;
}

/**
 * A link styled as a button. Internal paths use next/link; external URLs,
 * mailto:, tel: and file downloads use a plain anchor.
 */
export function ButtonLink({ href, variant, size, className, ...props }: ButtonLinkProps) {
  const classes = buttonVariants({ variant, size, className });
  const isPlainAnchor =
    /^(https?:|mailto:|tel:)/.test(href) || href.startsWith("/documents/") || props.download !== undefined;

  if (isPlainAnchor) {
    const external = /^https?:/.test(href);
    return (
      <a
        href={href}
        className={classes}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        {...props}
      />
    );
  }
  return <Link href={href} className={classes} {...props} />;
}
