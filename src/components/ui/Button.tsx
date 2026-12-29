import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

// High-contrast shadowless controls with WCAG 3:1+ borders on secondary buttons and 44px min touch target.
const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    "border border-brand-800 bg-brand-600 text-white hover:bg-brand-700 active:bg-brand-800 " +
    "disabled:border-border-passive disabled:bg-ink-200 disabled:text-ink-400",
  secondary:
    "border border-border-interactive bg-surface-card text-ink-800 hover:bg-surface-sunken active:border-brand-600 " +
    "disabled:border-border-passive disabled:text-ink-400",
  ghost:
    "border border-transparent bg-transparent text-brand-600 underline decoration-border-passive hover:bg-surface-sunken hover:text-brand-800",
  danger:
    "border border-status-error-deep bg-status-error text-white hover:bg-status-error-deep",
};

const BASE =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded px-4 py-2.5 text-sm font-semibold " +
  "focus-ring disabled:cursor-not-allowed disabled:opacity-70";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  children: ReactNode;
}

export function Button({ variant = "primary", className = "", children, ...props }: ButtonProps) {
  return (
    <button className={`${BASE} ${VARIANT_CLASSES[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

interface LinkButtonProps {
  href: string;
  variant?: Variant;
  className?: string;
  children: ReactNode;
}

export function LinkButton({ href, variant = "primary", className = "", children }: LinkButtonProps) {
  return (
    <Link href={href} className={`${BASE} ${VARIANT_CLASSES[variant]} ${className}`}>
      {children}
    </Link>
  );
}
