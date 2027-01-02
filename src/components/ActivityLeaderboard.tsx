"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardTitle } from "@/components/ui/Card";
import type { LeaderboardBundle, LeaderboardPeriod, LeaderboardRow } from "@/lib/leaderboard";

interface ActivityLeaderboardProps {
  bundle: LeaderboardBundle;
  title?: string;
  description?: string;
  showClassName?: boolean;
  emptyAllText?: string;
  emptyWeekText?: string;
}

export function ActivityLeaderboard({
  bundle,
  title = "Bảng xếp hạng hoàn thành hoạt động",
  description = "Tính cả hoạt động hằng ngày (3–5 phút) và bài trải nghiệm nghề sâu đã nộp.",
  showClassName = false,
  emptyAllText = "Chưa có em nào hoàn thành hoạt động.",
  emptyWeekText = "Chưa có em nào hoàn thành hoạt động trong tuần này.",
}: ActivityLeaderboardProps) {
  const [period, setPeriod] = useState<LeaderboardPeriod>("all");
  const data = period === "all" ? bundle.all : bundle.week;
  const formattedWeekStart = formatShortDateVN(bundle.weekStartDate);
  const currentInTop = data.entries.some((row) => row.isCurrentStudent);
  const showFooterSelf = Boolean(data.currentStudentRow && !currentInTop);

  return (
    <Card>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <CardTitle>{title}</CardTitle>
          <p className="mt-1 text-sm text-ink-500">{description}</p>
        </div>

        <div
          role="tablist"
          aria-label="Chọn khoảng thời gian xếp hạng"
          className="inline-flex shrink-0 self-start rounded-full border border-[#D2D2D7]/80 bg-[#F5F5F7] p-1"
        >
          <PeriodTab
            active={period === "all"}
            label="Tổng tích lũy"
            onClick={() => setPeriod("all")}
          />
          <PeriodTab
            active={period === "week"}
            label="Tuần này"
            onClick={() => setPeriod("week")}
          />
        </div>
      </div>

      <p className="mt-4 text-xs font-medium text-[#6E6E73]">
        {period === "all" ? (
          <>Top 10 · {data.totalActive} em đã có hoạt động</>
        ) : (
          <>Top 10 tuần từ {formattedWeekStart} · {data.totalActive} em đã có hoạt động</>
        )}
      </p>

      {data.entries.length === 0 ? (
        <p className="panel-sunken mt-4 px-5 py-5 text-center text-sm text-[#6E6E73]">
          {period === "all" ? emptyAllText : emptyWeekText}
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#D2D2D7]/80 text-xs font-medium uppercase tracking-wider text-[#6E6E73]">
                <th className="w-12 py-2.5 pr-2">Hạng</th>
                <th className="py-2.5 pr-2">Học sinh</th>
                <th className="hidden py-2.5 pr-2 text-right sm:table-cell">Hằng ngày</th>
                <th className="hidden py-2.5 pr-2 text-right sm:table-cell">Trải nghiệm sâu</th>
                <th className="py-2.5 text-right">Tổng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D2D2D7]/60">
              {data.entries.map((row, idx) => (
                <LeaderboardTableRow
                  key={`${period}-${row.rank}-${row.displayName}-${idx}`}
                  row={row}
                  showClassName={showClassName}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showFooterSelf && data.currentStudentRow && (
        <div className="panel-sunken mt-4 px-5 py-3.5 text-sm text-[#1D1D1F]">
          {data.currentStudentRow.totalCount > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">
                Vị trí của em: <span className="nums text-[#0071E3]">Hạng #{data.currentStudentRow.rank}</span>
              </p>
              <p className="nums text-xs font-medium text-[#6E6E73]">
                {data.currentStudentRow.totalCount} hoạt động ({data.currentStudentRow.dailyCount} hằng ngày ·{" "}
                {data.currentStudentRow.workSampleCount} trải nghiệm sâu)
              </p>
            </div>
          ) : (
            <p className="text-[#6E6E73]">
              {period === "all"
                ? "Em chưa hoàn thành hoạt động nào. Thử một hoạt động ngắn để bắt đầu hành trình khám phá nhé."
                : "Tuần này em chưa hoàn thành hoạt động nào. Làm một hoạt động ngắn để góp mặt trên bảng nhé."}
            </p>
          )}
        </div>
      )}

      {data.totalActive > data.entries.length && (
        <p className="mt-3 text-xs text-[#6E6E73]">
          Đang hiển thị {data.entries.length}/{data.totalActive} em có hoạt động. Các em bằng số hoạt động được xếp cùng hạng.
        </p>
      )}
    </Card>
  );
}

function PeriodTab({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`focus-ring min-h-[34px] whitespace-nowrap rounded-full px-4 py-1 text-xs font-medium transition-all duration-200 ${
        active
          ? "bg-[#0071E3] text-white"
          : "text-[#1D1D1F] hover:text-[#0071E3]"
      }`}
    >
      {label}
    </button>
  );
}

function LeaderboardTableRow({
  row,
  showClassName,
}: {
  row: LeaderboardRow;
  showClassName: boolean;
}) {
  return (
    <tr className={row.isCurrentStudent ? "bg-[#0071E3]/[0.05]" : undefined}>
      <td className="py-3 pr-2 align-middle">
        <RankBadge rank={row.rank} />
      </td>
      <td className="py-3 pr-2 align-middle">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {row.href ? (
              <Link
                href={row.href}
                className="focus-ring rounded-full font-medium text-[#1D1D1F] transition-colors duration-200 hover:text-[#0066CC] hover:underline"
              >
                {row.displayName}
              </Link>
            ) : (
              <span className={`font-medium ${row.isCurrentStudent ? "text-[#0071E3]" : "text-[#1D1D1F]"}`}>
                {row.displayName}
              </span>
            )}
            {row.isCurrentStudent && (
              <span className="inline-flex items-center rounded-full bg-[#0071E3] px-2 py-0.5 text-[11px] font-medium leading-none text-white">
                Em
              </span>
            )}
          </div>
          <p
            className={`mt-0.5 text-xs text-[#6E6E73] ${
              showClassName && row.className ? "" : "sm:hidden"
            }`}
          >
            {showClassName && row.className ? <span>Lớp {row.className}</span> : null}
            <span className="sm:hidden">
              {showClassName && row.className ? " · " : ""}
              {row.dailyCount} hằng ngày · {row.workSampleCount} trải nghiệm sâu
            </span>
          </p>
        </div>
      </td>
      <td className="nums hidden py-3 pr-2 text-right align-middle text-[#6E6E73] sm:table-cell">
        {row.dailyCount}
      </td>
      <td className="nums hidden py-3 pr-2 text-right align-middle text-[#6E6E73] sm:table-cell">
        {row.workSampleCount}
      </td>
      <td className="nums py-3 text-right align-middle text-base font-semibold text-[#1D1D1F]">
        {row.totalCount}
      </td>
    </tr>
  );
}

function RankBadge({ rank }: { rank: number }) {
  let tone = "border-[#D2D2D7]/80 bg-[#F5F5F7] text-[#1D1D1F]";
  if (rank === 1) {
    tone = "border-transparent bg-[#0071E3] text-white";
  } else if (rank === 2) {
    tone = "border-transparent bg-[#1D1D1F] text-white";
  } else if (rank === 3) {
    tone = "border-[#D2D2D7] bg-[#FFFFFF] text-[#1D1D1F]";
  }
  return (
    <span
      className={`nums inline-flex h-7 w-7 items-center justify-center rounded-full border text-xs font-semibold ${tone}`}
      aria-label={`Hạng ${rank}`}
    >
      {rank}
    </span>
  );
}

function formatShortDateVN(isoDate: string): string {
  const [y, m, d] = isoDate.split("-");
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}`;
}
