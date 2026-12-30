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
          className="inline-flex shrink-0 self-start rounded border border-border-interactive bg-surface-sunken p-0.5"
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

      <p className="mt-3 text-xs font-semibold text-ink-500">
        {period === "all" ? (
          <>Top 10 · {data.totalActive} em đã có hoạt động</>
        ) : (
          <>Top 10 tuần từ {formattedWeekStart} · {data.totalActive} em đã có hoạt động</>
        )}
      </p>

      {data.entries.length === 0 ? (
        <p className="panel-sunken mt-3 px-4 py-4 text-center text-sm text-ink-500">
          {period === "all" ? emptyAllText : emptyWeekText}
        </p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border-passive text-xs font-semibold uppercase tracking-[0.05em] text-ink-400">
                <th className="w-12 py-2 pr-2">Hạng</th>
                <th className="py-2 pr-2">Học sinh</th>
                <th className="hidden py-2 pr-2 text-right sm:table-cell">Hằng ngày</th>
                <th className="hidden py-2 pr-2 text-right sm:table-cell">Trải nghiệm sâu</th>
                <th className="py-2 text-right">Tổng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-passive">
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
        <div className="panel-sunken mt-3 px-4 py-3 text-sm text-ink-800">
          {data.currentStudentRow.totalCount > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">
                Vị trí của em: <span className="nums text-brand-700">Hạng #{data.currentStudentRow.rank}</span>
              </p>
              <p className="nums text-xs font-semibold text-ink-600">
                {data.currentStudentRow.totalCount} hoạt động ({data.currentStudentRow.dailyCount} hằng ngày ·{" "}
                {data.currentStudentRow.workSampleCount} trải nghiệm sâu)
              </p>
            </div>
          ) : (
            <p className="text-ink-600">
              {period === "all"
                ? "Em chưa hoàn thành hoạt động nào. Thử một hoạt động ngắn để bắt đầu hành trình khám phá nhé."
                : "Tuần này em chưa hoàn thành hoạt động nào. Làm một hoạt động ngắn để góp mặt trên bảng nhé."}
            </p>
          )}
        </div>
      )}

      {data.totalActive > data.entries.length && (
        <p className="mt-2.5 text-xs text-ink-400">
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
      className={`focus-ring min-h-[38px] whitespace-nowrap rounded-sm px-3 py-1.5 text-xs font-semibold ${
        active
          ? "bg-brand-600 text-white"
          : "text-ink-600 hover:bg-surface-card hover:text-ink-900"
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
    <tr className={row.isCurrentStudent ? "bg-brand-50" : undefined}>
      <td className="py-2.5 pr-2 align-middle">
        <RankBadge rank={row.rank} />
      </td>
      <td className="py-2.5 pr-2 align-middle">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {row.href ? (
              <Link
                href={row.href}
                className="focus-ring rounded font-semibold text-ink-900 hover:text-brand-700 hover:underline"
              >
                {row.displayName}
              </Link>
            ) : (
              <span className={`font-semibold ${row.isCurrentStudent ? "text-brand-800" : "text-ink-900"}`}>
                {row.displayName}
              </span>
            )}
            {row.isCurrentStudent && (
              <span className="inline-flex items-center rounded-sm border border-brand-600 bg-surface-card px-1.5 py-0.5 text-[11px] font-semibold leading-none text-brand-700">
                Em
              </span>
            )}
          </div>
          <p
            className={`mt-0.5 text-xs text-ink-500 ${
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
      <td className="nums hidden py-2.5 pr-2 text-right align-middle text-ink-600 sm:table-cell">
        {row.dailyCount}
      </td>
      <td className="nums hidden py-2.5 pr-2 text-right align-middle text-ink-600 sm:table-cell">
        {row.workSampleCount}
      </td>
      <td className="nums py-2.5 text-right align-middle font-serif text-lg font-semibold text-ink-900">
        {row.totalCount}
      </td>
    </tr>
  );
}

function RankBadge({ rank }: { rank: number }) {
  let tone = "border-border-passive bg-surface-sunken text-ink-700";
  if (rank === 1) {
    tone = "border-brand-800 bg-brand-600 text-white";
  } else if (rank === 2) {
    tone = "border-border-interactive bg-brand-100 text-brand-800";
  } else if (rank === 3) {
    tone = "border-status-warning bg-status-warning-wash text-status-warning";
  }
  return (
    <span
      className={`nums inline-flex h-7 w-7 items-center justify-center rounded-sm border text-xs font-semibold ${tone}`}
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
