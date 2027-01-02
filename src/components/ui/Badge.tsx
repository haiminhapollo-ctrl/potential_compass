import type { ReactNode } from "react";

// Clean monochrome Apple pill badge.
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
      className={`inline-flex items-center rounded-full border border-[#D2D2D7]/80 bg-[#F5F5F7] px-3 py-1
                  text-xs font-medium text-[#1D1D1F] ${className}`}
    >
      {children}
    </span>
  );
}
