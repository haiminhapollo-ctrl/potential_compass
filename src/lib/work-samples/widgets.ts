import type { WorkSampleWidgetConfig } from "./contracts";
import type { ExplorationTask, TableDataBlock } from "./types";

// ============================================================================
// MICRO-WIDGET REGISTRY BUILDER (Pure — zero server-only, zero answer keys!)
// ----------------------------------------------------------------------------
// Xay dung cau hinh micro-widget tu du lieu cong khai (`dataBlocks`) cua nhiem vu.
// TUYET DOI KHONG gan co `isAnswer`, `isFaulty`, hay `exactValue` vao config.
// Dung chung 8 linh vuc; pilot `task_khoa_hoc_rain_log` dung `anomaly_bar_table`.
// ============================================================================

function parseNumericCell(raw: string): number | null {
  const cleaned = raw.trim().replace(/[^\d.,-]/g, "").replace(",", ".");
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

/**
 * Tu dong sinh widget `anomaly_bar_table` cho bai `task_khoa_hoc_rain_log`
 * tu bang so lieu cong khai dau tien (`dataBlocks[0]`).
 */
export function buildWidgetsForTask(
  task: Pick<ExplorationTask, "id" | "dataBlocks" | "steps">
): Record<string, WorkSampleWidgetConfig> {
  if (task.id === "task_khoa_hoc_rain_log") {
    const tableBlock = task.dataBlocks.find((b): b is TableDataBlock => b.type === "table");
    const step1 = task.steps.find((s) => s.id === "step_1_faulty_day");
    if (!tableBlock) return {};

    // Map nhan ngay ("Ngày 3" -> optionId "d3") CHI tu danh sach `step1.options` cong khai
    const optionIdByLabel = new Map<string, string>();
    for (const opt of step1?.options ?? []) {
      optionIdByLabel.set(opt.label.trim().toLowerCase(), opt.id);
    }

    const series = tableBlock.rows
      .map((row) => {
        const label = row[0] ?? "";
        const value = parseNumericCell(row[1] ?? "");
        if (value === null) return null;
        const streamNote = row[2] ?? "";
        const fieldNote = row[3] ?? "";
        const optionId = optionIdByLabel.get(label.trim().toLowerCase());
        return {
          label,
          value,
          unit: "mm",
          note: [streamNote, fieldNote].filter(Boolean).join(" · "),
          ...(optionId ? { optionId } : {}),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    if (series.length > 0) {
      return {
        step_1_faulty_day: {
          widgetType: "anomaly_bar_table",
          title: "Biểu đồ lượng mưa máy đo 7 ngày (mm)",
          unit: "mm",
          series,
          linkedStepId: "step_1_faulty_day",
        },
      };
    }
  }

  return {};
}
