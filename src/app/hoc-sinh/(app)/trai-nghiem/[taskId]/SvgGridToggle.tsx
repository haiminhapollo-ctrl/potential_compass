"use client";

import { useState } from "react";
import type { SvgGridToggleWidgetConfig } from "@/lib/work-samples/contracts";
import type {
  InfoProbeResponseValue,
  PlacedGridItem,
  StepResponseValue,
} from "@/lib/work-samples/types";

/**
 * Widget khong gian SVG thuan (< 2 KB, cols <= 6, vung cham >= 44px tren man 360px).
 * Ho tro du 3 mode trong 1 component duy nhat:
 *   1) select_cells  — cham chon o / ket hop truc tiep `info_probe`
 *   2) ordered_path  — cham lan luot de noi tuyen 1 -> 2 -> 3 bang <polyline>
 *   3) place_items   — chon chip do vat roi cham o tren luoi de dat/di chuyen
 */
export function SvgGridToggle({
  config,
  value,
  disabled,
  onChangeValue,
}: {
  config: SvgGridToggleWidgetConfig;
  value: StepResponseValue;
  disabled?: boolean;
  onChangeValue?: (next: StepResponseValue) => void;
}) {
  const [inspectedMeta, setInspectedMeta] = useState<string | null>(null);
  const [activePlaceItemId, setActivePlaceItemId] = useState<string | null>(
    config.placeableItems?.[0]?.itemId ?? null
  );

  const cols = Math.min(6, Math.max(1, config.cols));
  const rows = Math.max(1, config.rows);
  const viewW = 328;
  const gap = 4;
  const cellW = Math.floor((viewW - gap * (cols + 1)) / cols);
  const cellH = Math.max(44, Math.round(cellW * (config.cellAspect ?? 1)));
  const viewH = rows * cellH + gap * (rows + 1);

  const legendMap = new Map((config.legend ?? []).map((l) => [l.type, l]));
  const cellByCoord = new Map((config.cells ?? []).map((c) => [`${c.x},${c.y}`, c]));
  const staticByCoord = new Map((config.staticFeatures ?? []).map((f) => [`${f.x},${f.y}`, f]));

  const isProbeObj =
    Boolean(value) &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Array.isArray((value as InfoProbeResponseValue).selectedOptionIds);

  const selectedIds: string[] = isProbeObj
    ? (value as InfoProbeResponseValue).selectedOptionIds
    : Array.isArray(value) && value.every((v) => typeof v === "string")
      ? (value as string[])
      : [];

  const placedItems: PlacedGridItem[] =
    Array.isArray(value) &&
    value.every((v) => Boolean(v) && typeof v === "object" && "itemId" in v)
      ? (value as PlacedGridItem[])
      : [];

  function handleCellTap(x: number, y: number) {
    const defined = cellByCoord.get(`${x},${y}`);
    const staticFeat = staticByCoord.get(`${x},${y}`);

    if (defined?.meta) setInspectedMeta(`${defined.label}: ${defined.meta}`);
    else if (staticFeat) setInspectedMeta(staticFeat.label);

    if (disabled || !onChangeValue) return;

    if (config.interactionMode === "place_items") {
      if (staticFeat?.blocked || !activePlaceItemId) return;
      const spec = config.placeableItems?.find((it) => it.itemId === activePlaceItemId);
      if (!spec) return;
      if (x + spec.spanCols > cols || y + spec.spanRows > rows) return;
      const others = placedItems.filter((p) => p.itemId !== activePlaceItemId);
      onChangeValue([...others, { itemId: activePlaceItemId, x, y }]);
      return;
    }

    if (!defined?.id || defined.locked) return;

    if (config.interactionMode === "ordered_path") {
      const id = defined.id;
      if (selectedIds.includes(id)) {
        onChangeValue(selectedIds.filter((s) => s !== id));
      } else {
        if (config.maxSelect && selectedIds.length >= config.maxSelect) return;
        onChangeValue([...selectedIds, id]);
      }
      return;
    }

    // select_cells (ho tro ca mang string[] thuong va InfoProbeResponseValue)
    const id = defined.id;
    let nextIds: string[];
    if (selectedIds.includes(id)) {
      nextIds = selectedIds.filter((s) => s !== id);
    } else {
      if (config.maxSelect && selectedIds.length >= config.maxSelect) return;
      nextIds = [...selectedIds, id];
    }

    if (isProbeObj || config.cells?.some((c) => Boolean(c.unlocksBlockId))) {
      const unlocked = (config.cells ?? [])
        .filter((c) => c.id && nextIds.includes(c.id) && c.unlocksBlockId)
        .map((c) => c.unlocksBlockId!);
      onChangeValue({
        selectedOptionIds: nextIds,
        unlockedBlockIds: Array.from(new Set(unlocked)),
      });
    } else {
      onChangeValue(nextIds);
    }
  }

  // Build polyline points for ordered_path
  const pathPoints: string[] = [];
  if (config.interactionMode === "ordered_path") {
    const startCell = config.startCellId
      ? (config.cells ?? []).find((c) => c.id === config.startCellId)
      : null;
    const centerOf = (x: number, y: number) =>
      `${gap + x * (cellW + gap) + cellW / 2},${gap + y * (cellH + gap) + cellH / 2}`;
    if (startCell) pathPoints.push(centerOf(startCell.x, startCell.y));
    for (const id of selectedIds) {
      const c = (config.cells ?? []).find((cell) => cell.id === id);
      if (c) pathPoints.push(centerOf(c.x, c.y));
    }
  }

  return (
    <div className="space-y-2.5 rounded-xl border border-[#D2D2D7]/80 bg-surface-page p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-700">
          {config.title}
        </p>
        {config.maxSelect && config.interactionMode !== "place_items" && (
          <span className="nums text-xs font-semibold text-brand-700">
            Đã chọn: {selectedIds.length}/{config.maxSelect}
          </span>
        )}
      </div>

      {config.scaleNote && <p className="text-xs text-ink-500">{config.scaleNote}</p>}

      <svg
        viewBox={`0 0 ${viewW} ${viewH}`}
        role="img"
        aria-label={config.title}
        className="block h-auto w-full rounded-xl border border-[#D2D2D7]/80 bg-surface-card"
      >
        {/* Grid cells */}
        {Array.from({ length: rows }).map((_, y) =>
          Array.from({ length: cols }).map((__, x) => {
            const defined = cellByCoord.get(`${x},${y}`);
            const staticFeat = staticByCoord.get(`${x},${y}`);
            const legend = defined ? legendMap.get(defined.type) : undefined;
            const px = gap + x * (cellW + gap);
            const py = gap + y * (cellH + gap);

            const orderIdx = defined?.id ? selectedIds.indexOf(defined.id) : -1;
            const isSelected = orderIdx >= 0;
            const interactive =
              !disabled &&
              ((config.interactionMode === "place_items" && !staticFeat?.blocked) ||
                Boolean(defined?.id && !defined.locked));

            const fill = isSelected
              ? "#1E3A5F"
              : staticFeat
                ? staticFeat.blocked
                  ? "#D2D2D7"
                  : "#FEF3C7"
                : legend?.fill ?? "#F5F5F7";
            const stroke = isSelected
              ? "#0F2036"
              : defined?.id && !defined.locked
                ? "#1E3A5F"
                : "#D2D2D7";
            const textColor = isSelected ? "#FFFFFF" : "#18181B";
            const symbol = isSelected
              ? config.interactionMode === "ordered_path"
                ? String(orderIdx + 1)
                : "✓"
              : legend?.symbol ?? "";
            const labelText = defined?.label ?? staticFeat?.label.slice(0, 6) ?? "";

            return (
              <g
                key={`${x}_${y}`}
                onClick={() => handleCellTap(x, y)}
                className={interactive ? "cursor-pointer" : ""}
                role={interactive ? "button" : undefined}
                aria-label={defined ? `${defined.label} ${defined.meta ?? ""}` : `Ô ${x + 1},${y + 1}`}
              >
                <rect
                  x={px}
                  y={py}
                  width={cellW}
                  height={cellH}
                  rx={3}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected ? 2 : defined?.id && !defined.locked ? 1.5 : 1}
                  strokeDasharray={defined?.type === "probe" && !isSelected ? "3 2" : undefined}
                />
                {symbol && (
                  <text
                    x={px + cellW / 2}
                    y={py + 15}
                    textAnchor="middle"
                    fontSize={10}
                    fontWeight={600}
                    fill={isSelected ? "#FEF3C7" : "#52525B"}
                  >
                    {symbol}
                  </text>
                )}
                {labelText && (
                  <text
                    x={px + cellW / 2}
                    y={py + (symbol ? 31 : Math.round(cellH / 2) + 4)}
                    textAnchor="middle"
                    fontSize={10}
                    fontWeight={600}
                    fill={textColor}
                  >
                    {labelText.slice(0, 6)}
                  </text>
                )}
              </g>
            );
          })
        )}

        {/* Ordered path polyline */}
        {pathPoints.length >= 2 && (
          <polyline
            points={pathPoints.join(" ")}
            fill="none"
            stroke="#92400E"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Placed items overlay (mode place_items) */}
        {config.interactionMode === "place_items" &&
          placedItems.map((placed) => {
            const spec = config.placeableItems?.find((it) => it.itemId === placed.itemId);
            if (!spec) return null;
            const px = gap + placed.x * (cellW + gap);
            const py = gap + placed.y * (cellH + gap);
            const pw = spec.spanCols * cellW + (spec.spanCols - 1) * gap;
            const ph = spec.spanRows * cellH + (spec.spanRows - 1) * gap;
            return (
              <g key={placed.itemId} pointerEvents="none">
                <rect
                  x={px + 1}
                  y={py + 1}
                  width={pw - 2}
                  height={ph - 2}
                  rx={3}
                  fill="#1E3A5F"
                  stroke="#0F2036"
                  strokeWidth={1.5}
                />
                <text
                  x={px + pw / 2}
                  y={py + ph / 2 + 4}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={600}
                  fill="#FFFFFF"
                >
                  {spec.label.slice(0, 10)}
                </text>
              </g>
            );
          })}
      </svg>

      {/* Chip selector for mode place_items */}
      {config.interactionMode === "place_items" && config.placeableItems && (
        <div className="flex flex-wrap gap-1.5">
          {config.placeableItems.map((item) => {
            const active = activePlaceItemId === item.itemId;
            return (
              <button
                key={item.itemId}
                type="button"
                disabled={disabled}
                onClick={() => setActivePlaceItemId(item.itemId)}
                className={`focus-ring rounded-xl border px-2.5 py-2 text-xs font-semibold ${
                  active
                    ? "border-[#1E3A5F] bg-[#1E3A5F] text-white hover:bg-[#162D4A]"
                    : "border-[#D2D2D7] bg-surface-card text-ink-800"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Legend (color + symbol, accessible) */}
      {config.legend && config.legend.length > 0 && (
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-600">
          {config.legend.map((l) => (
            <span key={l.type} className="inline-flex items-center gap-1">
              <span
                className="inline-grid h-4 w-4 place-items-center rounded-xl border border-[#D2D2D7] text-[10px] font-semibold text-ink-900"
                style={{ backgroundColor: l.fill }}
                aria-hidden
              >
                {l.symbol}
              </span>
              <span>{l.label}</span>
            </span>
          ))}
        </div>
      )}

      {inspectedMeta && (
        <p className="rounded-xl border border-[#D2D2D7]/80 bg-surface-card px-2.5 py-2 text-xs text-ink-800">
          {inspectedMeta}
        </p>
      )}
    </div>
  );
}
