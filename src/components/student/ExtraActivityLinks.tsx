import Link from "next/link";
import { getDomain } from "@/lib/domains";
import type { Activity } from "@/lib/types";

export function ExtraActivityLinks({ activities }: { activities: Activity[] }) {
  return (
    <ul className="mt-4 space-y-2.5">
      {activities.map((a) => {
        const d = getDomain(a.domain);
        return (
          <li key={a.id}>
            <Link
              href={`/hoc-sinh/hoat-dong/${a.id}`}
              className="focus-ring flex min-h-[48px] items-center justify-between gap-3 rounded-2xl border border-[#D2D2D7]/80 bg-[#FFFFFF] px-4 py-3 transition-all duration-200 hover:border-[#0071E3] hover:bg-[#F5F5F7]/60"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-[#1D1D1F]">{a.title}</span>
                <span className="block truncate text-xs text-[#6E6E73]">{d?.name}</span>
              </span>
              <span className="shrink-0 text-sm font-medium text-[#0071E3]" aria-hidden="true">
                →
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
