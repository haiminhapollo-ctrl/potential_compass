import Link from "next/link";
import { getDomain } from "@/lib/domains";
import type { Activity } from "@/lib/types";

export function ExtraActivityLinks({ activities }: { activities: Activity[] }) {
  return (
    <ul className="mt-3 space-y-2">
      {activities.map((a) => {
        const d = getDomain(a.domain);
        return (
          <li key={a.id}>
            <Link
              href={`/hoc-sinh/hoat-dong/${a.id}`}
              className="focus-ring flex min-h-[48px] items-center justify-between gap-3 rounded border border-border-interactive bg-surface-card px-4 py-3 hover:bg-surface-sunken"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-ink-900">{a.title}</span>
                <span className="block truncate text-xs text-ink-500">{d?.name}</span>
              </span>
              <span className="shrink-0 text-sm font-semibold text-brand-600" aria-hidden="true">
                →
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
