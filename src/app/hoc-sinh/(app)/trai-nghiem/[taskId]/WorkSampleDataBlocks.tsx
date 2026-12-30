"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import type { PublicExplorationTask } from "@/lib/work-samples/contracts";
import type { DataBlock } from "@/lib/work-samples/types";

export function WorkSampleFramingAndData({
  task,
  defaultExpanded = true,
  unlockedBlockIds = [],
}: {
  task: PublicExplorationTask;
  defaultExpanded?: boolean;
  unlockedBlockIds?: string[];
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const unlockedSet = new Set(unlockedBlockIds);
  const visibleBlocks = task.dataBlocks.filter(
    (b) => !b.hiddenUntilUnlocked || (b.id && unlockedSet.has(b.id))
  );
  const lockedCount = task.dataBlocks.length - visibleBlocks.length;

  return (
    <div className="space-y-4">
      {task.safetyDisclaimer && (
        <div
          role="alert"
          className="rounded border border-status-error bg-status-error-wash p-4 text-sm font-semibold leading-relaxed text-status-error-deep"
        >
          {task.safetyDisclaimer}
        </div>
      )}

      <Card className="bg-brand-50 p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-brand-700">
          Không chấm điểm đậu / trượt
        </p>
        <p className="mt-1 text-sm font-semibold leading-relaxed text-ink-800">
          {task.openingFraming}
        </p>
        <div className="mt-3 rounded border border-border-interactive bg-surface-card px-3.5 py-2.5">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-500">
            Độ khó đặc trưng của nghề này
          </p>
          <p className="mt-0.5 text-sm font-medium text-ink-700">{task.coreFriction}</p>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-500">
              Bối cảnh & Dữ liệu làm việc
            </p>
            <p className="mt-1.5 text-sm font-medium leading-relaxed text-ink-800">
              {task.scenarioIntro}
            </p>
          </div>
        </div>

        {task.dataBlocks.length > 0 && (
          <div className="mt-4 border-t border-border-passive pt-3">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              className="focus-ring flex w-full items-center justify-between rounded bg-surface-sunken px-3.5 py-2.5 text-left text-sm font-semibold text-ink-800 hover:bg-brand-50"
            >
              <span>
                📊 Dữ liệu & Kết quả đã mở ({visibleBlocks.length}
                {lockedCount > 0 ? ` · còn ${lockedCount} ẩn` : ""})
              </span>
              <span className="text-xs font-semibold text-brand-700">
                {expanded ? "Thu gọn ▲" : "Mở xem ▼"}
              </span>
            </button>

            {expanded && (
              <div className="mt-3 space-y-4">
                {visibleBlocks.map((block, idx) => (
                  <DataBlockView key={`${block.id ?? block.type}_${idx}`} block={block} />
                ))}
                {lockedCount > 0 && (
                  <p className="rounded border border-dashed border-border-interactive bg-surface-page px-3.5 py-2.5 text-xs text-ink-600">
                    Còn {lockedCount} kết quả đo/kiểm tra đang khóa. Hãy chọn điểm kiểm tra ở bước
                    Thu thập thông tin để mở dữ liệu tương ứng.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}

function DataBlockView({ block }: { block: DataBlock }) {
  if (block.type === "table") {
    return (
      <div className="rounded border border-border-passive bg-surface-card">
        <div className="border-b border-border-passive bg-surface-sunken px-3.5 py-2.5">
          <h3 className="text-sm font-semibold text-ink-900">{block.title}</h3>
          <p className="text-xs font-medium text-ink-500">
            Vuốt ngang bảng nếu màn hình hẹp để xem hết các cột
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border-passive bg-surface-page">
                {block.headers.map((header, i) => (
                  <th
                    key={i}
                    className="px-3 py-2.5 text-xs font-semibold uppercase tracking-[0.04em] text-ink-700"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rIdx) => (
                <tr
                  key={rIdx}
                  className="border-b border-border-passive last:border-b-0 odd:bg-surface-card even:bg-surface-page"
                >
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className={`px-3 py-2.5 align-top leading-snug ${
                        cIdx === 0
                          ? "whitespace-nowrap font-semibold text-ink-900"
                          : cIdx === 1
                            ? "nums whitespace-nowrap font-semibold text-brand-700"
                            : "font-medium text-ink-700"
                      }`}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (block.type === "rule_card") {
    return (
      <div className="rounded border border-status-warning bg-status-warning-wash p-4">
        <h3 className="text-sm font-semibold text-status-warning">📋 {block.title}</h3>
        <ul className="mt-2 space-y-2">
          {block.items.map((item, i) => (
            <li key={i} className="flex gap-2 text-sm font-semibold leading-relaxed text-ink-900">
              <span className="shrink-0 font-semibold text-status-warning">•</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="rounded border border-border-passive bg-surface-sunken p-4">
      <h3 className="text-sm font-semibold text-ink-900">{block.title}</h3>
      <p className="mt-1 text-sm font-medium leading-relaxed text-ink-700">{block.body}</p>
    </div>
  );
}
