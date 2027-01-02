"use client";

import { useMemo, useState } from "react";
import type {
  BudgetAllocatorWidgetConfig,
  DataTableSvgBarWidgetConfig,
  DiagnosticChecklistWidgetConfig,
  DocRuleCompareWidgetConfig,
  FilterCardsTableWidgetConfig,
  WorkSampleWidgetConfig,
} from "@/lib/work-samples/contracts";
import type { StepResponseValue } from "@/lib/work-samples/types";
import { SvgGridToggle } from "./SvgGridToggle";

/**
 * Registry renderer cho 6 micro-widget dung chung 8 linh vuc:
 *   1) data_table_svg_bar (alias anomaly_bar_table)
 *   2) diagnostic_checklist
 *   3) filter_cards_table
 *   4) budget_allocator
 *   5) doc_rule_compare
 *   6) svg_grid_toggle (select_cells / ordered_path / place_items)
 * Thiet ke phang cho man hinh 360px, zero animation, zero answer hints.
 */
export function WorkSampleWidget({
  config,
  selectedOptionId,
  value,
  disabled,
  onSelectOption,
  onChangeValue,
}: {
  config: WorkSampleWidgetConfig;
  selectedOptionId: string | null;
  value?: StepResponseValue;
  disabled?: boolean;
  onSelectOption?: (optionId: string) => void;
  onChangeValue?: (next: StepResponseValue) => void;
}) {
  switch (config.widgetType) {
    case "data_table_svg_bar":
    case "anomaly_bar_table":
      return (
        <DataTableSvgBarWidget
          config={config}
          selectedOptionId={selectedOptionId}
          disabled={disabled}
          onSelectOption={onSelectOption}
        />
      );
    case "diagnostic_checklist":
      return <DiagnosticChecklistWidget config={config} />;
    case "filter_cards_table":
      return <FilterCardsTableWidget config={config} />;
    case "budget_allocator":
      return (
        <BudgetAllocatorWidget
          config={config}
          value={value ?? null}
          disabled={disabled}
          onChangeValue={onChangeValue}
        />
      );
    case "doc_rule_compare":
      return <DocRuleCompareWidget config={config} />;
    case "svg_grid_toggle":
      return (
        <SvgGridToggle
          config={config}
          value={value ?? null}
          disabled={disabled}
          onChangeValue={onChangeValue}
        />
      );
  }
}

// ---- 1) data_table_svg_bar / anomaly_bar_table (Inline SVG <2KB) -----------

function DataTableSvgBarWidget({
  config,
  selectedOptionId,
  disabled,
  onSelectOption,
}: {
  config: DataTableSvgBarWidgetConfig;
  selectedOptionId: string | null;
  disabled?: boolean;
  onSelectOption?: (optionId: string) => void;
}) {
  const maxVal = Math.max(
    10,
    config.referenceLine ?? 0,
    ...config.series.map((s) => s.value)
  );
  const chartW = 312;
  const chartH = 136;
  const padB = 28;
  const padT = 22;
  const innerH = chartH - padT - padB;
  const slotW = chartW / Math.max(1, config.series.length);
  const barW = Math.min(36, slotW - 10);
  const hasInteractive = config.series.some((s) => Boolean(s.optionId));

  const refY =
    config.referenceLine !== undefined
      ? Math.round(chartH - padB - (config.referenceLine / maxVal) * innerH)
      : null;

  const selectedItem =
    config.series.find((s) => s.optionId && s.optionId === selectedOptionId) ?? null;

  return (
    <div className="space-y-2.5 rounded-xl border border-[#D2D2D7]/80 bg-surface-page p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-700">
          {config.title}
        </p>
        {hasInteractive && (
          <p className="text-xs text-ink-500">Chạm cột để chọn</p>
        )}
      </div>

      <svg
        viewBox={`0 0 ${chartW} ${chartH}`}
        role="img"
        aria-label={config.title}
        className="block h-auto w-full rounded-xl border border-[#D2D2D7]/80 bg-surface-card"
      >
        <line
          x1={8}
          x2={chartW - 8}
          y1={chartH - padB}
          y2={chartH - padB}
          stroke="#D2D2D7"
          strokeWidth={1}
        />
        {refY !== null && (
          <g>
            <line
              x1={8}
              x2={chartW - 8}
              y1={refY}
              y2={refY}
              stroke="#92400E"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
            {config.referenceLabel && (
              <text
                x={chartW - 10}
                y={Math.max(11, refY - 4)}
                textAnchor="end"
                fontSize={9}
                fontWeight={600}
                fill="#92400E"
              >
                {config.referenceLabel}
              </text>
            )}
          </g>
        )}
        {config.series.map((item, i) => {
          const h = Math.max(4, Math.round((item.value / maxVal) * innerH));
          const x = Math.round(i * slotW + (slotW - barW) / 2);
          const y = chartH - padB - h;
          const isSelected = Boolean(item.optionId && item.optionId === selectedOptionId);
          const canTap = Boolean(item.optionId && !disabled && onSelectOption);
          const shortLabel = item.label
            .replace(/^Ngày\s+/i, "N")
            .replace(/\s+\(×\d+\)$/i, "");
          return (
            <g
              key={item.label}
              onClick={canTap && item.optionId ? () => onSelectOption?.(item.optionId!) : undefined}
              className={canTap ? "cursor-pointer" : ""}
              role={canTap ? "button" : undefined}
              aria-label={`${item.label}: ${item.value} ${item.unit ?? config.unit}`}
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
                fill={
                  isSelected
                    ? "#92400E"
                    : !hasInteractive || item.optionId
                      ? "#1E3A5F"
                      : "#94A3B8"
                }
              />
              <text
                x={x + barW / 2}
                y={y - 4}
                textAnchor="middle"
                fontSize={9.5}
                fontWeight={600}
                fill={isSelected ? "#92400E" : "#18181B"}
              >
                {item.value}
              </text>
              <text
                x={x + barW / 2}
                y={chartH - 9}
                textAnchor="middle"
                fontSize={9.5}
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
        <div className="rounded-xl border border-status-warning bg-status-warning-wash px-3 py-2 text-xs text-status-warning">
          <span className="font-semibold">
            Đang chọn {selectedItem.label} ({selectedItem.value} {selectedItem.unit ?? config.unit}):
          </span>{" "}
          <span>{selectedItem.note}</span>
        </div>
      ) : hasInteractive ? (
        <p className="text-xs text-ink-500">
          Cột xanh đậm là các lựa chọn có thể bấm trực tiếp (
          {config.series
            .filter((s) => s.optionId)
            .map((s) => s.label)
            .join(", ")}
          ).
        </p>
      ) : (
        <ul className="space-y-1 text-xs text-ink-600">
          {config.series.map((s) => (
            <li key={s.label}>
              <span className="font-semibold text-ink-800">
                {s.label} ({s.value} {s.unit ?? config.unit}):
              </span>{" "}
              {s.note}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ---- 2) diagnostic_checklist (Stacked 360px cards) -------------------------

function DiagnosticChecklistWidget({ config }: { config: DiagnosticChecklistWidgetConfig }) {
  return (
    <div className="space-y-2.5 rounded-xl border border-[#D2D2D7]/80 bg-surface-page p-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-700">
          {config.title}
        </p>
        {config.subtitle && <p className="mt-0.5 text-xs text-ink-500">{config.subtitle}</p>}
      </div>

      <div className="space-y-2">
        {config.items.map((item) => (
          <div
            key={item.id}
            className="space-y-1.5 rounded-xl border border-[#D2D2D7]/80 bg-surface-card p-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-semibold text-brand-800">
                {item.badge}
              </span>
              <span className="text-xs font-semibold text-ink-900">{item.title}</span>
            </div>
            <p className="text-xs leading-relaxed text-ink-700">{item.description}</p>
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {item.metrics.map((m) => (
                <span
                  key={m.label}
                  className="nums rounded-full border border-[#D2D2D7]/80 bg-surface-sunken px-2 py-0.5 text-xs font-semibold text-ink-800"
                >
                  {m.label}: {m.value}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---- 3) filter_cards_table (Quick filter chips + compact table) ------------

function FilterCardsTableWidget({ config }: { config: FilterCardsTableWidgetConfig }) {
  const [activeFilters, setActiveFilters] = useState<Record<number, string>>({});

  const filterGroups = useMemo(
    () =>
      config.filterColumnIndices.map((colIdx) => {
        const vals = Array.from(new Set(config.rows.map((r) => r[colIdx] ?? "").filter(Boolean)));
        return { colIdx, label: config.headers[colIdx] ?? `Cột ${colIdx + 1}`, values: vals };
      }),
    [config.filterColumnIndices, config.headers, config.rows]
  );

  const visibleRows = useMemo(
    () =>
      config.rows.filter((row) =>
        Object.entries(activeFilters).every(([colStr, selectedVal]) => {
          if (!selectedVal) return true;
          return row[Number(colStr)] === selectedVal;
        })
      ),
    [activeFilters, config.rows]
  );

  return (
    <div className="space-y-2.5 rounded-xl border border-[#D2D2D7]/80 bg-surface-page p-3">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-700">
          {config.title}
        </p>
        <span className="nums text-xs text-ink-500">
          {visibleRows.length}/{config.rows.length} dòng
        </span>
      </div>

      {filterGroups.map((group) => (
        <div key={group.colIdx} className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-ink-500">{group.label}:</span>
          <button
            type="button"
            onClick={() => setActiveFilters((prev) => ({ ...prev, [group.colIdx]: "" }))}
            className={`focus-ring rounded-full border px-2 py-1 text-xs font-semibold ${
              !activeFilters[group.colIdx]
                ? "border-[#1E3A5F] bg-[#1E3A5F] text-white hover:bg-[#162D4A]"
                : "border-[#D2D2D7] bg-surface-card text-ink-700"
            }`}
          >
            Tất cả
          </button>
          {group.values.map((val) => {
            const active = activeFilters[group.colIdx] === val;
            return (
              <button
                key={val}
                type="button"
                onClick={() =>
                  setActiveFilters((prev) => ({
                    ...prev,
                    [group.colIdx]: active ? "" : val,
                  }))
                }
                className={`focus-ring rounded-full border px-2 py-1 text-xs font-semibold ${
                  active
                    ? "border-[#1E3A5F] bg-[#1E3A5F] text-white hover:bg-[#162D4A]"
                    : "border-[#D2D2D7] bg-surface-card text-ink-700"
                }`}
              >
                {val}
              </button>
            );
          })}
        </div>
      ))}

      <div className="overflow-x-auto rounded-xl border border-[#D2D2D7]/80 bg-surface-card">
        <table className="w-full min-w-[420px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#D2D2D7]/80 bg-surface-sunken">
              {config.headers.map((h) => (
                <th key={h} className="px-2.5 py-2 font-semibold text-ink-700">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row, idx) => (
              <tr key={idx} className="border-b border-[#D2D2D7]/80 last:border-b-0">
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="px-2.5 py-2 text-ink-800">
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

// ---- 4) budget_allocator (Inline SVG stacked budget bar <2KB) --------------

function BudgetAllocatorWidget({
  config,
  value,
  disabled,
  onChangeValue,
}: {
  config: BudgetAllocatorWidgetConfig;
  value: StepResponseValue;
  disabled?: boolean;
  onChangeValue?: (next: StepResponseValue) => void;
}) {
  const selectedIds: string[] =
    Array.isArray(value) && value.every((x) => typeof x === "string") ? value : [];
  const spent = config.items
    .filter((item) => item.optionId && selectedIds.includes(item.optionId))
    .reduce((sum, item) => sum + item.cost, 0);

  const overCeiling = spent > config.ceilingBudget;
  const overTotal = spent > config.totalBudget;
  const barW = 300;
  const spentW = Math.min(barW, Math.round((spent / Math.max(1, config.totalBudget)) * barW));
  const ceilingX = Math.round((config.ceilingBudget / Math.max(1, config.totalBudget)) * barW);

  const toggleItem = (optId: string) => {
    if (disabled || !onChangeValue) return;
    if (selectedIds.includes(optId)) {
      onChangeValue(selectedIds.filter((id) => id !== optId));
    } else {
      onChangeValue([...selectedIds, optId]);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-[#D2D2D7]/80 bg-surface-page p-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-700">
          {config.title}
        </p>
        <p className="nums mt-0.5 text-xs text-ink-600">
          Đã chọn: <span className="font-semibold text-ink-900">{spent}{config.unit}</span> / Trần:{" "}
          <span className="font-semibold text-ink-900">{config.ceilingBudget}{config.unit}</span> (
          {config.reserveLabel})
        </p>
      </div>

      {/* Inline SVG progress bar (<2KB) */}
      <svg
        viewBox={`0 0 ${barW} 28`}
        role="img"
        aria-label={`Đã chọn ${spent}${config.unit} trên tổng quỹ ${config.totalBudget}${config.unit}`}
        className="block h-auto w-full"
      >
        <rect x={0} y={6} width={barW} height={14} rx={2} fill="#E8E8ED" />
        <rect x={ceilingX} y={6} width={Math.max(0, barW - ceilingX)} height={14} rx={2} fill="#FEF3C7" />
        <rect
          x={0}
          y={6}
          width={spentW}
          height={14}
          rx={2}
          fill={overTotal ? "#B91C1C" : overCeiling ? "#92400E" : "#1E3A5F"}
        />
        <line x1={ceilingX} x2={ceilingX} y1={2} y2={24} stroke="#92400E" strokeWidth={1.5} strokeDasharray="3 2" />
      </svg>

      {overCeiling && (
        <p className="rounded-full border border-status-warning bg-status-warning-wash px-2.5 py-1.5 text-xs font-semibold text-status-warning">
          {overTotal
            ? `Đang vượt tổng quỹ ${config.totalBudget}${config.unit} (${spent - config.totalBudget}${config.unit}).`
            : `Đang lấn vào vùng dự phòng bắt buộc (${spent - config.ceilingBudget}${config.unit}).`}
        </p>
      )}

      <div className="space-y-1.5">
        {config.items.map((item) => {
          const checked = Boolean(item.optionId && selectedIds.includes(item.optionId));
          return (
            <button
              key={item.id}
              type="button"
              disabled={disabled || !item.optionId}
              onClick={() => item.optionId && toggleItem(item.optionId)}
              className={`focus-ring flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs ${
                checked
                  ? "border-[#1E3A5F] bg-[#1E3A5F]/[0.06] text-[#1D1D1F]"
                  : "border-[#D2D2D7]/80 bg-surface-card text-ink-800"
              }`}
            >
              <span className="min-w-0">
                <span className="block font-semibold">{item.group}</span>
                <span className="block text-ink-600">{item.label}</span>
              </span>
              <span className="nums shrink-0 font-semibold">
                {item.cost}{config.unit}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---- 5) doc_rule_compare (Compact 360px tabbed comparison) -----------------

function DocRuleCompareWidget({ config }: { config: DocRuleCompareWidgetConfig }) {
  const [activeTabId, setActiveTabId] = useState(config.tabs[0]?.id ?? "");
  const activeTab = config.tabs.find((t) => t.id === activeTabId) ?? config.tabs[0];

  if (!activeTab) return null;

  return (
    <div className="space-y-2.5 rounded-xl border border-[#D2D2D7]/80 bg-surface-page p-3">
      <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-700">
        {config.title}
      </p>

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={config.title}>
        {config.tabs.map((tab) => {
          const isActive = tab.id === activeTab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTabId(tab.id)}
              className={`focus-ring flex-1 rounded-xl border px-2.5 py-2 text-xs font-semibold ${
                isActive
                  ? "border-[#1E3A5F] bg-[#1E3A5F] text-white hover:bg-[#162D4A]"
                  : "border-[#D2D2D7] bg-surface-card text-ink-800"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="space-y-1.5 rounded-xl border border-[#D2D2D7]/80 bg-surface-card p-3">
        <p className="text-xs font-semibold text-brand-800">{activeTab.title}</p>
        {activeTab.lines.map((line, i) => (
          <p key={i} className="text-xs leading-relaxed text-ink-800">
            {activeTab.lines.length > 1 ? `• ${line}` : line}
          </p>
        ))}
      </div>
    </div>
  );
}
