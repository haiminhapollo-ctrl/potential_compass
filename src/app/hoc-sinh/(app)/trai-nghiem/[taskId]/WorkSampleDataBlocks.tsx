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
          className="notice-error font-medium leading-relaxed"
        >
          {task.safetyDisclaimer}
        </div>
      )}

      <Card className="rounded-3xl p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#1E3A5F]">
          Không chấm điểm đậu / trượt
        </p>
        <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#1D1D1F]">
          {task.openingFraming}
        </p>
        <div className="mt-4 rounded-2xl border border-[#D2D2D7]/60 bg-[#F5F5F7] px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#6E6E73]">
            Độ khó đặc trưng của nghề này
          </p>
          <p className="mt-1 text-sm text-[#1D1D1F]">{task.coreFriction}</p>
        </div>
      </Card>

      <Card className="rounded-3xl p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#6E6E73]">
              Bối cảnh & Dữ liệu làm việc
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#1D1D1F]">
              {task.scenarioIntro}
            </p>
          </div>
        </div>

        {task.dataBlocks.length > 0 && (
          <div className="mt-4 border-t border-[#D2D2D7]/60 pt-4">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              className="focus-ring flex w-full items-center justify-between rounded-full bg-[#1D1D1F] px-5 py-2.5 text-left text-sm font-medium text-white transition-all duration-200 hover:bg-[#333336]"
            >
              <span>
                📊 Dữ liệu & Kết quả đã mở ({visibleBlocks.length}
                {lockedCount > 0 ? ` · còn ${lockedCount} ẩn` : ""})
              </span>
              <span className="text-xs font-medium text-white/80">
                {expanded ? "Thu gọn ▲" : "Mở xem ▼"}
              </span>
            </button>

            {expanded && (
              <div className="mt-4 space-y-4">
                {visibleBlocks.map((block, idx) => (
                  <DataBlockView key={`${block.id ?? block.type}_${idx}`} block={block} />
                ))}
                {lockedCount > 0 && (
                  <p className="rounded-2xl border border-dashed border-[#D2D2D7] bg-[#F5F5F7] px-4 py-3 text-xs text-[#6E6E73]">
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
      <div className="overflow-hidden rounded-2xl border border-[#D2D2D7]/80 bg-[#FFFFFF]">
        <div className="border-b border-[#D2D2D7]/60 bg-[#F5F5F7] px-4 py-3">
          <h3 className="text-sm font-semibold text-[#1D1D1F]">{block.title}</h3>
          <p className="text-xs text-[#6E6E73]">
            Vuốt ngang bảng nếu màn hình hẹp để xem hết các cột
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#D2D2D7]/60 bg-[#F5F5F7]/60">
                {block.headers.map((header, i) => (
                  <th
                    key={i}
                    className="px-3.5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#6E6E73]"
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
                  className="border-b border-[#D2D2D7]/60 last:border-b-0 odd:bg-[#FFFFFF] even:bg-[#F5F5F7]/40"
                >
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className={`px-3.5 py-2.5 align-top leading-snug ${
                        cIdx === 0
                          ? "whitespace-nowrap font-semibold text-[#1D1D1F]"
                          : cIdx === 1
                            ? "nums whitespace-nowrap font-semibold text-[#1E3A5F]"
                            : "text-[#1D1D1F]"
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
      <div className="rounded-2xl border border-status-warning/40 bg-status-warning-wash p-4">
        <h3 className="text-sm font-semibold text-status-warning">📋 {block.title}</h3>
        <ul className="mt-2 space-y-2">
          {block.items.map((item, i) => (
            <li key={i} className="flex gap-2 text-sm font-medium leading-relaxed text-[#1D1D1F]">
              <span className="shrink-0 font-semibold text-status-warning">•</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#D2D2D7]/60 bg-[#F5F5F7] p-4">
      <h3 className="text-sm font-semibold text-[#1D1D1F]">{block.title}</h3>
      <p className="mt-1 text-sm leading-relaxed text-[#6E6E73]">{block.body}</p>
    </div>
  );
}
