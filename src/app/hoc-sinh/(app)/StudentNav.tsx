"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BackChevron } from "@/components/ui/Motifs";

/**
 * Simple hub-and-back navigation for inner student screens.
 * On the student home hub (/hoc-sinh/trai-nghiem), hub links render directly in the page.
 * On inner student screens, renders a pill "← Trang chính" utility button.
 */
export function StudentNav() {
  const pathname = usePathname();
  const isHome = pathname === "/hoc-sinh/trai-nghiem";
  if (isHome) return null;

  return (
    <nav aria-label="Quay lại trang chính" className="mx-auto w-full max-w-lg px-4 pt-5 sm:px-5 md:max-w-2xl lg:max-w-3xl">
      <Link
        href="/hoc-sinh/trai-nghiem"
        className="focus-ring inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#1D1D1F] px-5 py-2 text-sm font-medium text-white transition-all duration-200 hover:bg-[#333336]"
      >
        <BackChevron className="h-3.5 w-3.5 shrink-0" />
        Trang chính
      </Link>
    </nav>
  );
}
