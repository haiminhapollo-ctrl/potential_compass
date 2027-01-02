import { getDomain } from "@/lib/domains";
import { MIN_N_FOR_CI, type DomainSummary } from "@/lib/recommendation/aggregate";

export function DomainDistributionChart({ summaries, n }: { summaries: DomainSummary[]; n: number }) {
  return (
    <div>
      <p className="mb-5 text-xs text-[#6E6E73]">
        Vùng màu = khoảng giữa 50% học sinh (Q1–Q3) · vạch xanh = trung vị · vạch dọc = 50 · {n} học sinh
        {n >= MIN_N_FOR_CI ? " · KTC95 = khoảng tin cậy 95% của trung vị" : ""}
      </p>
      <div className="space-y-4">
        {summaries.map((s) => {
          const d = getDomain(s.domain);
          if (!d) return null;
          const ci = s.medianCI
            ? `, khoảng tin cậy 95% của trung vị ${Math.round(s.medianCI[0])}–${Math.round(s.medianCI[1])}`
            : "";
          const label = `${d.name}: trung vị ${Math.round(s.median)}, Q1–Q3 ${Math.round(s.q1)}–${Math.round(s.q3)}${ci}, trung bình ${Math.round(s.mean)} (n = ${s.n})`;
          return (
            <div key={s.domain} title={label}>
              <div className="mb-1.5 flex items-start justify-between gap-2 text-sm">
                <span className="min-w-0 font-medium text-[#1D1D1F]">{d.name}</span>
                <span className="nums shrink-0 text-xs font-medium text-[#6E6E73]">
                  <span className="text-sm font-semibold text-[#1D1D1F]">{Math.round(s.median)}</span> (
                  {Math.round(s.q1)}–{Math.round(s.q3)})
                  {s.medianCI && (
                    <span className="ml-1 text-[#6E6E73]">
                      · KTC95 {Math.round(s.medianCI[0])}–{Math.round(s.medianCI[1])}
                    </span>
                  )}
                </span>
              </div>
              <div
                className="relative h-3.5 w-full overflow-hidden rounded-full bg-[#E8E8ED]"
                role="img"
                aria-label={label}
              >
                <div
                  className="absolute inset-y-0 w-px bg-[#1D1D1F]/20"
                  style={{ left: "50%" }}
                  aria-hidden="true"
                />
                <div
                  className="absolute inset-y-0.5 rounded-full bg-[#86868B]/50"
                  style={{
                    left: `${s.q1}%`,
                    width: `${Math.max(s.q3 - s.q1, 1.5)}%`,
                  }}
                  aria-hidden="true"
                />
                <div
                  className="absolute inset-y-0 w-1 -translate-x-1/2 rounded-full bg-[#1E3A5F]"
                  style={{ left: `${s.median}%` }}
                  aria-hidden="true"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
