import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "neutral" | "ghost" | "danger";
export type ButtonSize = "md" | "sm";

// Single definite Apple-website pill button system:
// - Primary: Solid Apple Blue (#1E3A5F, hover #162D4A, white text)
// - Secondary: Transparent pill with Apple Blue border (#1E3A5F, fills blue on hover)
// - Neutral: Solid near-black (#1D1D1F, hover #333336, white text) for utility/nav actions
// - Ghost: Crisp inline text action (#1E3A5F, underline on hover)
// - Danger: Solid destructive pill for irreversible actions
const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "border border-transparent bg-[#1E3A5F] font-medium text-white " +
    "hover:bg-[#162D4A] active:bg-[#1E3A5F] " +
    "disabled:bg-[#D2D2D7] disabled:text-[#6E6E73]",
  secondary:
    "border border-[#1E3A5F] bg-transparent font-medium text-[#1E3A5F] " +
    "hover:bg-[#1E3A5F] hover:text-white active:bg-[#1E3A5F] active:border-[#1E3A5F] " +
    "disabled:border-[#D2D2D7] disabled:bg-transparent disabled:text-[#6E6E73]",
  neutral:
    "border border-transparent bg-[#1D1D1F] font-medium text-white " +
    "hover:bg-[#333336] active:bg-[#1D1D1F] " +
    "disabled:bg-[#D2D2D7] disabled:text-[#6E6E73]",
  ghost:
    "border border-transparent bg-transparent font-normal text-[#1E3A5F] " +
    "hover:underline underline-offset-4 active:text-[#0F2036] " +
    "disabled:text-[#6E6E73] disabled:no-underline",
  danger:
    "border border-transparent bg-status-error font-medium text-white " +
    "hover:bg-status-error-deep disabled:bg-[#D2D2D7] disabled:text-[#6E6E73]",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: "min-h-[44px] px-6 py-2.5 text-sm",
  sm: "min-h-[36px] px-4 py-1.5 text-xs",
};

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-full " +
  "transition-all duration-200 focus-ring disabled:cursor-not-allowed disabled:opacity-70";

export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  className = "",
): string {
  return `${BASE} ${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]} ${className}`.trim();
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: ButtonProps) {
  return (
    <button className={buttonClasses(variant, size, className)} {...props}>
      {children}
    </button>
  );
}

interface LinkButtonProps {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
}

export function LinkButton({
  href,
  variant = "primary",
  size = "md",
  className = "",
  children,
}: LinkButtonProps) {
  return (
    <Link href={href} className={buttonClasses(variant, size, className)}>
      {children}
    </Link>
  );
}
