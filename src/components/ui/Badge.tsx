import type { ReactNode } from "react";

// Text-first monochrome badge with passive border (no rainbow/earth dots).
export function Badge({
  children,
  className = "",
}: {
  children: ReactNode;
  colorHex?: string;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-sm border border-border-passive bg-surface-sunken px-2.5 py-1
                  text-xs font-semibold text-ink-700 ${className}`}
    >
      {children}
    </span>
  );
}
