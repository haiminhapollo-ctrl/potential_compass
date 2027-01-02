import { getDomain } from "@/lib/domains";
import type { DomainScore } from "@/lib/types";

// Apple-inspired horizontal bar chart using Apple Blue (#1E3A5F) for notable domains
// and neutral gray (#6E6E73) for remaining domains.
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
    <div className="panel rounded-3xl p-6 md:p-8">
      <div className="mb-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          {title ? (
            <h3 className="text-xl font-semibold tracking-tight text-[#1D1D1F] md:text-2xl">{title}</h3>
          ) : (
            <span />
          )}
          <span className="text-xs font-medium text-[#6E6E73]">
            0–100 · vạch giữa = 50
          </span>
        </div>
        {subtitle && <p className="mt-1.5 text-sm leading-relaxed text-[#6E6E73]">{subtitle}</p>}
        {labelled && !anyNotable && (
          <p className="panel-sunken mt-4 px-4 py-3 text-sm leading-relaxed text-[#1D1D1F]">
            {activityCount === 0
              ? "Đây là hồ sơ ban đầu nên chưa có nhóm nào nổi bật hẳn. Em làm thêm vài hoạt động ở nhiều nhóm, hồ sơ sẽ rõ hơn."
              : "Hồ sơ chưa phân biệt rõ: chưa nhóm nào cao hơn hẳn các nhóm khác. Em thử thêm hoạt động ở nhiều nhóm khác nhau."}
          </p>
        )}
      </div>

      <ol className="space-y-4">
        {sorted.map((s) => {
          const domain = getDomain(s.domain);
          if (!domain) return null;
          const isTop = s.notable === true;
          return (
            <li key={s.domain} className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="min-w-0 text-sm font-medium text-[#1D1D1F]">
                  <span className="nums mr-1.5 text-xs font-medium text-[#6E6E73]">
                    #{s.rank}
                  </span>
                  {domain.name}
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  {isTop && (
                    <span className="rounded-full border border-[#B45309]/30 bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-semibold text-[#92400E]">
                      Nổi bật
                    </span>
                  )}
                  <span className="nums text-sm font-semibold text-[#1D1D1F]">{s.score}</span>
                </span>
              </div>

              <div
                className="relative h-3 w-full overflow-hidden rounded-full bg-[#E8E8ED]"
                role="img"
                aria-label={`${domain.name}: ${s.score} trên 100${isTop ? ", nổi bật" : ""}`}
                title={`${domain.name}: ${s.score}/100`}
              >
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    isTop ? "bg-[#B45309]" : "bg-[#1E3A5F]"
                  }`}
                  style={{ width: `${Math.max(s.score, 2)}%` }}
                />
                <div
                  className="absolute inset-y-0 left-1/2 w-px bg-[#1D1D1F]/20"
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
