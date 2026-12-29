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
    <div className="panel p-5">
      <h3 className="font-serif text-lg font-semibold leading-[1.3] text-ink-900">{title}</h3>
      <p className="mt-1 text-sm text-ink-500">Mỗi tuần lưu 1 lần, chốt vào Chủ Nhật.</p>
      <ul className="mt-4 divide-y divide-border-passive rounded border border-border-passive bg-surface-card">
        {rows.map((s) => {
          const top = s.scores.find((x) => x.rank === 1);
          const unclear =
            s.scores.length > 0 && s.scores.every((x) => x.notable !== undefined) && !top?.notable;
          return (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <span className="nums text-xs font-semibold text-ink-500">
                Tuần {new Date(s.weekStartDate).toLocaleDateString("vi-VN")}
                {s.scoringVersion !== SCORING_VERSION && " · công thức cũ"}
              </span>
              <span className="text-sm font-semibold text-ink-900">
                {unclear ? "chưa phân biệt rõ" : (getDomain(s.topDomains[0]!)?.name ?? "—")}
                {top && <span className="nums ml-1.5 text-xs text-ink-500">({top.score})</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
