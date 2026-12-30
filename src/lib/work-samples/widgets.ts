import type { WorkSampleWidgetConfig } from "./contracts";
import type { CalloutDataBlock, ExplorationTask, RuleCardDataBlock, TableDataBlock } from "./types";

// ============================================================================
// MICRO-WIDGET REGISTRY BUILDER (Pure — zero server-only, zero answer keys!)
// ----------------------------------------------------------------------------
// Xay dung cau hinh 5 micro-widget dung chung tu du lieu cong khai (`dataBlocks`)
// cua tung nhiem vu. TUYET DOI KHONG gan co `isAnswer`, `isFaulty`, hay `exactValue`.
// ============================================================================

function parseNumericCell(raw: string): number | null {
  const cleaned = raw.trim().replace(/[^\d.,-]/g, "").replace(",", ".");
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

/**
 * Tu dong sinh cau hinh widget phu hop cho tung buoc dau cua nhiem vu tu du lieu cong khai.
 */
export function buildWidgetsForTask(
  task: Pick<ExplorationTask, "id" | "dataBlocks" | "steps">
): Record<string, WorkSampleWidgetConfig> {
  // ---- Pilot: KHOA_HOC_KHAM_PHA (Nhat ky tram do mua) ----
  if (task.id === "task_khoa_hoc_rain_log") {
    const tableBlock = task.dataBlocks.find((b): b is TableDataBlock => b.type === "table");
    const step1 = task.steps.find((s) => s.id === "step_1_faulty_day");
    if (!tableBlock) return {};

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

  // ---- Bai 1: SUC_KHOE_CONG_DONG (Phong Y te truong) ----
  if (task.id === "task_suc_khoe_phong_y_te") {
    const tableBlock = task.dataBlocks.find((b): b is TableDataBlock => b.type === "table");
    if (!tableBlock) return {};
    return {
      step_1_triage_order: {
        widgetType: "diagnostic_checklist",
        title: "4 ca đang chờ sàng lọc lúc 10:15",
        subtitle: "So sánh đầy đủ biểu hiện, nhiệt độ và mạch trước khi xếp thứ tự.",
        items: tableBlock.rows.map((row, idx) => ({
          id: `ca_${idx + 1}`,
          badge: row[0] ?? `Ca ${idx + 1}`,
          title: row[1] ?? "",
          description: row[2] ?? "",
          metrics: [
            { label: "Nhiệt độ", value: row[3] ?? "—" },
            { label: "Mạch", value: row[4] ?? "—" },
          ],
        })),
        linkedStepId: "step_1_triage_order",
      },
    };
  }

  // ---- Bai 2: KY_THUAT_CONG_NGHE (Nhay CB xuong may) ----
  if (task.id === "task_ky_thuat_cb_xuong_may") {
    return {
      step_1_total_power: {
        widgetType: "data_table_svg_bar",
        title: "So sánh công suất từng nhóm thiết bị (W)",
        unit: "W",
        referenceLine: 4400,
        referenceLabel: "Ngưỡng CB 20A: 4.400 W",
        series: [
          {
            label: "Máy may (×4)",
            value: 1400,
            unit: "W",
            note: "4 máy × 350 W/máy, chạy liên tục",
          },
          {
            label: "Bàn là (×1)",
            value: 1800,
            unit: "W",
            note: "1,8 kW (ổ cắm bị chảy nhựa nhẹ)",
          },
          {
            label: "Điều hòa (×1)",
            value: 1100,
            unit: "W",
            note: "Điện tiêu thụ 1.100 W (12.000 BTU là công suất lạnh)",
          },
          {
            label: "Đèn + Quạt",
            value: 300,
            unit: "W",
            note: "8 đèn × 25 W + 2 quạt × 50 W",
          },
        ],
        linkedStepId: "step_1_total_power",
      },
    };
  }

  // ---- Bai 4: KINH_DOANH_DICH_VU (Du toan Hoi trai 26/3) ----
  if (task.id === "task_kinh_doanh_du_toan_hoi_trai") {
    return {
      step_2_best_quotes: {
        widgetType: "budget_allocator",
        title: "Mô phỏng tổng chi phí thực tế (đã gồm phí ẩn)",
        unit: "k",
        totalBudget: 1500,
        ceilingBudget: 1350,
        reserveLabel: "Dự phòng bắt buộc ≥ 10% (150k)",
        items: [
          { id: "A", group: "Khung bạt", label: "NCC A — Tự khiêng (ship 0k)", cost: 480, optionId: "A" },
          { id: "B", group: "Khung bạt", label: "NCC B — 450k + ship 60k", cost: 510, optionId: "B" },
          { id: "C", group: "Nước uống", label: "NCC A — 36 chai × 4,5k", cost: 162, optionId: "C" },
          { id: "D", group: "Nước uống", label: "NCC B — 2 thùng 24 chai", cost: 170, optionId: "D" },
          { id: "E", group: "Đồ ăn trưa", label: "NCC A — 36 × 15k (freeship)", cost: 540, optionId: "E" },
          { id: "F", group: "Đồ ăn trưa", label: "NCC B — 36 × 14k + ship 50k", cost: 554, optionId: "F" },
        ],
        linkedStepId: "step_2_best_quotes",
      },
    };
  }

  // ---- Bai 5: NGHE_THUAT_SANG_TAO (To roi A4 den trang) ----
  if (task.id === "task_nghe_thuat_to_roi_den_trang") {
    const rule = task.dataBlocks.find((b): b is RuleCardDataBlock => b.type === "rule_card");
    const callout = task.dataBlocks.find((b): b is CalloutDataBlock => b.type === "callout");
    if (!rule || !callout) return {};
    return {
      step_1_critical_bugs: {
        widgetType: "doc_rule_compare",
        title: "Đối chiếu bản nháp & tin nhắn chốt lịch",
        tabs: [
          {
            id: "draft",
            label: "Bản nháp cũ",
            title: rule.title,
            lines: rule.items,
          },
          {
            id: "teacher_msg",
            label: "Tin nhắn Cô TPT",
            title: callout.title,
            lines: [callout.body],
          },
        ],
        linkedStepId: "step_1_critical_bugs",
      },
    };
  }

  // ---- Bai 6: XA_HOI_GIAO_DUC_NHAN_VAN (Hoa giai san da nang) ----
  if (task.id === "task_xa_hoi_hoa_giai_san") {
    const rule = task.dataBlocks.find((b): b is RuleCardDataBlock => b.type === "rule_card");
    const callouts = task.dataBlocks.filter((b): b is CalloutDataBlock => b.type === "callout");
    if (!rule || callouts.length === 0) return {};
    return {
      step_1_root_cause: {
        widgetType: "doc_rule_compare",
        title: "Đối chiếu nội quy & lời trình bày hai bên",
        tabs: [
          {
            id: "rules",
            label: "Nội quy & Sổ",
            title: rule.title,
            lines: rule.items,
          },
          ...callouts.map((c, idx) => ({
            id: `msg_${idx + 1}`,
            label: idx === 0 ? "Đội 9B" : "Nhóm 8A",
            title: c.title,
            lines: [c.body],
          })),
        ],
        linkedStepId: "step_1_root_cause",
      },
    };
  }

  // ---- Bai #4 v2: NONG_LAM_NGU_MOI_TRUONG (O nhiem kenh nuoc - svg_grid_toggle) ----
  if (task.id === "task_nong_lam_o_nhiem_kenh") {
    return {
      s1_probe_points: {
        widgetType: "svg_grid_toggle",
        title: "Sơ đồ kênh nước (dòng chảy trái → phải)",
        interactionMode: "select_cells",
        cols: 6,
        rows: 3,
        maxSelect: 2,
        legend: [
          { type: "water", label: "Kênh nước", fill: "#DBEAFE", symbol: "~" },
          { type: "hazard", label: "Cơ sở ven bờ", fill: "#FEF3C7", symbol: "!" },
          { type: "probe", label: "Điểm lấy mẫu", fill: "#FFFFFF", symbol: "?" },
        ],
        cells: [
          { x: 0, y: 1, type: "water", label: "Đầu", locked: true, meta: "Đầu nguồn sạch chảy từ trên đồi." },
          { x: 1, y: 0, type: "hazard", label: "X.Mộc", locked: true, meta: "Xưởng mộc nhỏ ven kênh (có ít mùn cưa)." },
          {
            x: 1,
            y: 1,
            type: "probe",
            id: "pt_1",
            label: "M1",
            unlocksBlockId: "sample_m1",
            meta: "Ngay sau xưởng mộc.",
          },
          {
            x: 2,
            y: 1,
            type: "probe",
            id: "pt_2",
            label: "M2",
            unlocksBlockId: "sample_m2",
            meta: "Điểm giữa xưởng mộc và trại chăn nuôi.",
          },
          { x: 3, y: 0, type: "hazard", label: "Trại", locked: true, meta: "Trại chăn nuôi gia súc có cống thoát." },
          {
            x: 3,
            y: 1,
            type: "probe",
            id: "pt_3",
            label: "M3",
            unlocksBlockId: "sample_m3",
            meta: "Ngay sau cống thoát trại chăn nuôi.",
          },
          {
            x: 4,
            y: 1,
            type: "probe",
            id: "pt_4",
            label: "M4",
            unlocksBlockId: "sample_m4",
            meta: "Đoạn trước khu cá chết.",
          },
          { x: 5, y: 1, type: "water", label: "Cá!", locked: true, meta: "Cuối xóm — nơi phát hiện cá chết nổi." },
        ],
        linkedStepId: "s1_probe_points",
      },
    };
  }

  return {};
}
