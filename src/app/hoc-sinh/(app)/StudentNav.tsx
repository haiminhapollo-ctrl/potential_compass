"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BackChevron } from "@/components/ui/Motifs";

/**
 * Simple hub-and-back navigation (zero fixed overlays, zero sticky stacking on 360px screens).
 * On the student home hub (/hoc-sinh/trai-nghiem), hub links render directly in the page.
 * On inner student screens, renders a single static "← Trang chính" link bar.
 */
export function StudentNav() {
  const pathname = usePathname();
  const isHome = pathname === "/hoc-sinh/trai-nghiem";
  if (isHome) return null;

  return (
    <nav aria-label="Quay lại trang chính" className="mx-auto w-full max-w-lg px-4 pt-3 md:max-w-2xl lg:max-w-3xl">
      <Link
        href="/hoc-sinh/trai-nghiem"
        className="focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded border border-border-interactive bg-surface-card px-3 text-sm font-semibold text-brand-600 hover:bg-surface-sunken"
      >
        <BackChevron className="h-3.5 w-3.5 shrink-0" />
        Trang chính
      </Link>
    </nav>
  );
}
