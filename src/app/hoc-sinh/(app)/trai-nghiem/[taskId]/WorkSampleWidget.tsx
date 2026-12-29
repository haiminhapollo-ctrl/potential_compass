"use client";

import type { AnomalyBarTableWidgetConfig, WorkSampleWidgetConfig } from "@/lib/work-samples/contracts";

/**
 * Registry renderer cho cac micro-widget dung chung 8 linh vuc.
 * Hien tai trien khai day du `anomaly_bar_table` (bang + bieu do cot SVG <2KB)
 * cho bai mau `task_khoa_hoc_rain_log`. TUYET DOI khong hien dap an/goi y dung sai.
 */
export function WorkSampleWidget({
  config,
  selectedOptionId,
  disabled,
  onSelectOption,
}: {
  config: WorkSampleWidgetConfig;
  selectedOptionId: string | null;
  disabled?: boolean;
  onSelectOption?: (optionId: string) => void;
}) {
  if (config.widgetType === "anomaly_bar_table") {
    return (
      <AnomalyBarTableWidget
        config={config}
        selectedOptionId={selectedOptionId}
        disabled={disabled}
        onSelectOption={onSelectOption}
      />
    );
  }

  return null;
}

function AnomalyBarTableWidget({
  config,
  selectedOptionId,
  disabled,
  onSelectOption,
}: {
  config: AnomalyBarTableWidgetConfig;
  selectedOptionId: string | null;
  disabled?: boolean;
  onSelectOption?: (optionId: string) => void;
}) {
  const maxVal = Math.max(10, ...config.series.map((s) => s.value));
  const chartW = 312;
  const chartH = 128;
  const padB = 26;
  const padT = 18;
  const innerH = chartH - padT - padB;
  const slotW = chartW / Math.max(1, config.series.length);
  const barW = Math.min(28, slotW - 10);

  const selectedItem =
    config.series.find((s) => s.optionId && s.optionId === selectedOptionId) ?? null;

  return (
    <div className="space-y-2.5 rounded border border-border-passive bg-surface-page p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-700">
          {config.title}
        </p>
        <p className="text-xs text-ink-500">Chạm vào cột có ngày nghi ngờ</p>
      </div>

      {/* Inline SVG bar chart (<2KB, zero animation, zero answer hints) */}
      <svg
        viewBox={`0 0 ${chartW} ${chartH}`}
        role="img"
        aria-label={config.title}
        className="block h-auto w-full rounded border border-border-passive bg-surface-card"
      >
        <line
          x1={8}
          x2={chartW - 8}
          y1={chartH - padB}
          y2={chartH - padB}
          stroke="#CBD5E1"
          strokeWidth={1}
        />
        {config.series.map((item, i) => {
          const h = Math.max(4, Math.round((item.value / maxVal) * innerH));
          const x = Math.round(i * slotW + (slotW - barW) / 2);
          const y = chartH - padB - h;
          const isSelected = Boolean(item.optionId && item.optionId === selectedOptionId);
          const canTap = Boolean(item.optionId && !disabled && onSelectOption);
          const shortLabel = item.label.replace(/^Ngày\s+/i, "N");
          return (
            <g
              key={item.label}
              onClick={canTap && item.optionId ? () => onSelectOption?.(item.optionId!) : undefined}
              className={canTap ? "cursor-pointer" : ""}
              role={canTap ? "button" : undefined}
              aria-label={canTap ? `Chọn ${item.label}: ${item.value} ${item.unit ?? config.unit}` : undefined}
            >
              <rect
                x={x - 3}
                y={padT - 4}
                width={barW + 6}
                height={innerH + padB}
                fill="transparent"
              />
              <rect
                x={x}
                y={y}
                width={barW}
                height={h}
                rx={2}
                fill={isSelected ? "#92400E" : item.optionId ? "#1E3A5F" : "#94A3B8"}
              />
              <text
                x={x + barW / 2}
                y={y - 4}
                textAnchor="middle"
                fontSize={10}
                fontWeight={600}
                fill={isSelected ? "#92400E" : "#18181B"}
              >
                {item.value}
              </text>
              <text
                x={x + barW / 2}
                y={chartH - 9}
                textAnchor="middle"
                fontSize={10}
                fontWeight={isSelected ? 600 : 400}
                fill={isSelected ? "#92400E" : "#3F3F46"}
              >
                {shortLabel}
              </text>
            </g>
          );
        })}
      </svg>

      {selectedItem ? (
        <div className="rounded border border-status-warning bg-status-warning-wash px-3 py-2 text-xs text-status-warning">
          <span className="font-semibold">
            Đang chọn {selectedItem.label} ({selectedItem.value} {selectedItem.unit ?? config.unit}):
          </span>{" "}
          <span>{selectedItem.note}</span>
        </div>
      ) : (
        <p className="text-xs text-ink-500">
          Màu xanh đậm là các ngày có thể chọn ở bước này ({config.series.filter((s) => s.optionId).map((s) => s.label).join(", ")}).
        </p>
      )}
    </div>
  );
}
