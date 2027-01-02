import { getDomain } from "@/lib/domains";
import { SCORING_VERSION } from "@/lib/recommendation/scoring";
import type { ProfileSnapshot } from "@/lib/types";

export function ProfileHistory({
  snapshots,
  title = "Hồ sơ qua các tuần",
}: {
  snapshots: ProfileSnapshot[];
  title?: string;
}) {
  const rows = [...snapshots]
    .sort((a, b) => b.weekStartDate.localeCompare(a.weekStartDate))
    .slice(0, 8);
  if (rows.length === 0) return null;

  return (
    <div className="panel rounded-3xl p-6 md:p-8">
      <h3 className="text-xl font-semibold tracking-tight text-[#1D1D1F]">{title}</h3>
      <p className="mt-1 text-sm text-[#6E6E73]">Mỗi tuần lưu 1 lần, chốt vào Chủ Nhật.</p>
      <ul className="mt-4 divide-y divide-[#D2D2D7]/60 rounded-2xl border border-[#D2D2D7]/60 bg-[#F5F5F7]">
        {rows.map((s) => {
          const top = s.scores.find((x) => x.rank === 1);
          const unclear =
            s.scores.length > 0 && s.scores.every((x) => x.notable !== undefined) && !top?.notable;
          return (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5">
              <span className="nums text-xs font-medium text-[#6E6E73]">
                Tuần {new Date(s.weekStartDate).toLocaleDateString("vi-VN")}
                {s.scoringVersion !== SCORING_VERSION && " · công thức cũ"}
              </span>
              <span className="text-sm font-semibold text-[#1D1D1F]">
                {unclear ? "chưa phân biệt rõ" : (getDomain(s.topDomains[0]!)?.name ?? "—")}
                {top && <span className="nums ml-1.5 text-xs font-normal text-[#6E6E73]">({top.score})</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
