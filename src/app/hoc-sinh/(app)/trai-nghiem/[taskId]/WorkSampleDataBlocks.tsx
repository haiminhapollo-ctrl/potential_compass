"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import type { DataBlock, ExplorationTask } from "@/lib/work-samples/types";

export function WorkSampleFramingAndData({
  task,
  defaultExpanded = true,
}: {
  task: ExplorationTask;
  defaultExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <div className="space-y-4">
      {task.safetyDisclaimer && (
        <div
          role="alert"
          className="rounded-clay border border-terracotta-600 bg-terracotta-50 p-4 text-sm font-semibold leading-relaxed text-terracotta-700"
        >
          {task.safetyDisclaimer}
        </div>
      )}

      <Card className="bg-brand-50 p-4">
        <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-brand-700">
          Không chấm điểm đậu / trượt
        </p>
        <p className="pretty mt-1 text-sm font-semibold leading-relaxed text-ink-800">
          {task.openingFraming}
        </p>
        <div className="mt-3 rounded-clay-sm border border-clay-line bg-clay-surface px-3.5 py-2.5">
          <p className="text-xs font-extrabold uppercase tracking-[0.06em] text-ink-500">
            Độ khó đặc trưng của nghề này
          </p>
          <p className="pretty mt-0.5 text-sm font-medium text-ink-700">{task.coreFriction}</p>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-ink-500">
              Bối cảnh & Dữ liệu làm việc
            </p>
            <p className="pretty mt-1.5 text-sm font-medium leading-relaxed text-ink-800">
              {task.scenarioIntro}
            </p>
          </div>
        </div>

        {task.dataBlocks.length > 0 && (
          <div className="mt-4 border-t border-clay-line pt-3">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              className="focus-ring flex w-full items-center justify-between rounded-clay-sm bg-clay-sunken px-3.5 py-2.5 text-left text-sm font-bold text-ink-800 hover:bg-brand-50"
            >
              <span>📊 Bảng số liệu & Quy định ({task.dataBlocks.length} mục)</span>
              <span className="text-xs font-extrabold text-brand-700">
                {expanded ? "Thu gọn ▲" : "Mở xem ▼"}
              </span>
            </button>

            {expanded && (
              <div className="mt-3 space-y-4">
                {task.dataBlocks.map((block, idx) => (
                  <DataBlockView key={`${block.type}_${idx}`} block={block} />
                ))}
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
      <div className="rounded-clay-sm border border-clay-line bg-clay-surface">
        <div className="border-b border-clay-line bg-clay-sunken px-3.5 py-2.5">
          <h3 className="text-sm font-extrabold text-ink-900">{block.title}</h3>
          <p className="text-xs font-medium text-ink-500">
            Vuốt ngang bảng nếu màn hình hẹp để xem hết các cột
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-clay-line bg-clay-bg">
                {block.headers.map((header, i) => (
                  <th
                    key={i}
                    className="px-3 py-2.5 text-xs font-extrabold uppercase tracking-[0.04em] text-ink-700"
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
                  className="border-b border-clay-line last:border-b-0 odd:bg-clay-surface even:bg-clay-bg"
                >
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className={`px-3 py-2.5 align-top leading-snug ${
                        cIdx === 0
                          ? "whitespace-nowrap font-bold text-ink-900"
                          : cIdx === 1
                            ? "nums whitespace-nowrap font-extrabold text-brand-700"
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
      <div className="rounded-clay-sm border border-ochre-600 bg-status-warning-wash p-4">
        <h3 className="text-sm font-extrabold text-status-warning">📋 {block.title}</h3>
        <ul className="mt-2 space-y-2">
          {block.items.map((item, i) => (
            <li key={i} className="pretty flex gap-2 text-sm font-semibold leading-relaxed text-ink-900">
              <span className="shrink-0 font-extrabold text-status-warning">•</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="rounded-clay-sm border border-clay-line bg-clay-sunken p-4">
      <h3 className="text-sm font-extrabold text-ink-900">{block.title}</h3>
      <p className="pretty mt-1 text-sm font-medium leading-relaxed text-ink-700">{block.body}</p>
    </div>
  );
}
