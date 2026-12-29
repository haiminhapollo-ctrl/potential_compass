import { getDomain } from "@/lib/domains";
import type { DomainScore } from "@/lib/types";

// Flat HTML/CSS horizontal bar chart using single-hue civic navy (#1E3A5F) for notable domains
// and neutral slate (#64748B) for remaining domains. Text rank labels, zero emojis, zero motion.
export function DomainScoreChart({
  scores,
  activityCount,
  title = "Hồ sơ sở thích theo 8 nhóm lĩnh vực",
  subtitle,
}: {
  scores: DomainScore[];
  activityCount: number;
  title?: string;
  subtitle?: string;
}) {
  const sorted = [...scores].sort((a, b) => a.rank - b.rank);
  const labelled = sorted.length > 0 && sorted.every((s) => s.notable !== undefined);
  const anyNotable = sorted.some((s) => s.notable);

  return (
    <div className="panel p-5">
      <div className="mb-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          {title ? (
            <h3 className="font-serif text-lg font-semibold leading-[1.3] text-ink-900">{title}</h3>
          ) : (
            <span />
          )}
          <span className="text-xs font-semibold text-ink-500">
            0–100 · vạch giữa = 50
          </span>
        </div>
        {subtitle && <p className="mt-1 text-sm leading-[1.6] text-ink-500">{subtitle}</p>}
        {labelled && !anyNotable && (
          <p className="panel-sunken mt-3 px-3.5 py-2.5 text-sm leading-[1.6] text-ink-700">
            {activityCount === 0
              ? "Đây là hồ sơ ban đầu nên chưa có nhóm nào nổi bật hẳn. Em làm thêm vài hoạt động ở nhiều nhóm, hồ sơ sẽ rõ hơn."
              : "Hồ sơ chưa phân biệt rõ: chưa nhóm nào cao hơn hẳn các nhóm khác. Em thử thêm hoạt động ở nhiều nhóm khác nhau."}
          </p>
        )}
      </div>

      <ol className="space-y-3.5">
        {sorted.map((s) => {
          const domain = getDomain(s.domain);
          if (!domain) return null;
          const isTop = s.notable === true;
          return (
            <li key={s.domain} className="space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <span className="min-w-0 text-sm font-semibold text-ink-900">
                  <span className="nums mr-1.5 text-xs font-semibold text-ink-500">
                    #{s.rank}
                  </span>
                  {domain.name}
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  {isTop && (
                    <span className="rounded-sm border border-brand-600 bg-brand-50 px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-brand-700">
                      Nổi bật
                    </span>
                  )}
                  <span className="nums text-sm font-semibold text-ink-900">{s.score}</span>
                </span>
              </div>

              <div
                className="relative h-5 w-full overflow-hidden rounded-sm border border-border-passive bg-chart-track"
                role="img"
                aria-label={`${domain.name}: ${s.score} trên 100${isTop ? ", nổi bật" : ""}`}
                title={`${domain.name}: ${s.score}/100`}
              >
                <div
                  className={`h-full ${isTop ? "bg-chart-primary" : "bg-chart-secondary"}`}
                  style={{ width: `${Math.max(s.score, 2)}%` }}
                />
                <div
                  className="absolute inset-y-0 left-1/2 w-px bg-ink-600/40"
                  aria-hidden="true"
                />
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
