import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "neutral" | "ghost" | "danger";

// Apple-inspired strict pill button hierarchy with smooth 200ms transitions and 44px min touch target.
const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "border border-transparent bg-[#0071E3] px-6 py-2.5 font-medium text-white " +
    "hover:bg-[#0077ED] active:bg-[#0066CC] " +
    "disabled:bg-[#D2D2D7] disabled:text-[#6E6E73]",
  secondary:
    "border border-[#0071E3] bg-transparent px-6 py-2.5 font-medium text-[#0071E3] " +
    "hover:bg-[#0071E3] hover:text-white active:bg-[#0066CC] active:border-[#0066CC] " +
    "disabled:border-[#D2D2D7] disabled:bg-transparent disabled:text-[#6E6E73]",
  neutral:
    "border border-transparent bg-[#1D1D1F] px-5 py-2 font-medium text-white " +
    "hover:bg-[#333336] active:bg-[#1D1D1F] " +
    "disabled:bg-[#D2D2D7] disabled:text-[#6E6E73]",
  ghost:
    "border border-transparent bg-transparent px-4 py-2 font-normal text-[#1D1D1F] " +
    "hover:text-[#0071E3] active:text-[#0066CC] " +
    "disabled:text-[#6E6E73]",
  danger:
    "border border-transparent bg-status-error px-5 py-2 font-medium text-white " +
    "hover:bg-status-error-deep disabled:bg-[#D2D2D7] disabled:text-[#6E6E73]",
};

const BASE =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full text-sm " +
  "transition-all duration-200 focus-ring disabled:cursor-not-allowed disabled:opacity-70";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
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
  variant?: ButtonVariant;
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
