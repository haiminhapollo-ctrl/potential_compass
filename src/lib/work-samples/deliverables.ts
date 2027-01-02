import type { PublicExplorationTask, PublicTaskStep } from "./contracts";
import type { StepResponseValue, TaskAttempt } from "./types";

// ============================================================================
// DELIVERABLE CARD BUILDER (Pure — zero modelAnswer, zero server-only!)
// ----------------------------------------------------------------------------
// Dong goi cau tra loi CUA CHINH HOC SINH thanh "san pham cam ve" HTML/CSS phang
// (dung duoc ngay ca khi mat mang / syncedAt === null).
// TUYET DOI KHONG hien dap an mau hay ket qua dung/sai truoc khi mo cong debrief.
// ============================================================================

export interface DeliverableField {
  label: string;
  value: string;
  multiline?: boolean;
}

export interface DeliverableCardSpec {
  eyebrow: string;
  title: string;
  disclaimer?: string;
  fields: DeliverableField[];
  plainText: string;
}

const DELIVERABLE_META: Record<string, { eyebrow: string; title: string; disclaimer?: string }> = {
  task_khoa_hoc_rain_log: {
    eyebrow: "Sản phẩm thực hành · Bản lưu tại máy",
    title: "Phiếu cảnh báo sạt lở gửi Trưởng bản",
  },
  task_suc_khoe_phong_y_te: {
    eyebrow: "Sản phẩm thực hành · Mô phỏng y tế học đường",
    title: "Phiếu bàn giao sàng lọc SBAR — Phòng Y tế Trường THCS",
    disclaimer:
      "Lưu ý: Phiếu mô phỏng định hướng nghề nghiệp — không thay thế xử trí y tế thật hay cấp cứu 115.",
  },
  task_ky_thuat_cb_xuong_may: {
    eyebrow: "Sản phẩm thực hành · Mô phỏng an toàn điện",
    title: "Phiếu Kiểm Tra Tải & Khuyến Nghị An Toàn Điện — Xưởng May Bác Tám",
    disclaimer: "Không tự ý thao tác bảng điện 220V thật khi không có chuyên môn.",
  },
  task_kinh_doanh_du_toan_hoi_trai: {
    eyebrow: "Sản phẩm thực hành · Dự toán ngân sách",
    title: "Bảng Dự Toán Hội Trại 26/3 — Lớp 9A",
  },
  task_nghe_thuat_to_roi_den_trang: {
    eyebrow: "Sản phẩm thực hành · Chế độ in đen trắng",
    title: "Bản Đặc Tả Ấn Phẩm Tờ Rơi A4 (Ngày hội Đổi sách)",
  },
  task_xa_hoi_hoa_giai_san: {
    eyebrow: "Sản phẩm thực hành · Điều phối cộng đồng",
    title: "Biên Bản Thỏa Thuận Dùng Sân Đa Năng (Thứ Tư 16:30–17:30)",
  },
  task_nong_lam_o_nhiem_kenh: {
    eyebrow: "Sản phẩm thực hành · Quan trắc môi trường nông thôn",
    title: "Phiếu Truy Tìm Nguồn Ô Nhiễm Kênh Nước & Đề Xuất Lấy Mẫu",
  },
  task_nong_lam_tuoi_tieu_doi: {
    eyebrow: "Sản phẩm thực hành · Thủy nông mùa khô",
    title: "Lịch Điều Phối Nước Tưới 4 Ngày — Tổ Hợp Tác Đồi Chè & Cam",
  },
  task_the_chat_khung_kho_mai_ton: {
    eyebrow: "Sản phẩm thực hành · Cơ khí – Mộc công trình",
    title: "Phiếu Vật Tư & Nghiệm Thu An Toàn Khung Mái Kho Nông Sản",
    disclaimer:
      "Lưu ý an toàn: Chỉ dùng cho mô phỏng học tập — không tự ý leo mái cao hay vận hành máy cắt/máy hàn khi không có người hướng dẫn và đồ bảo hộ.",
  },
};

function formatStudentStepValue(step: PublicTaskStep, value: StepResponseValue): string {
  if (value === null || value === undefined || value === "") return "(Chưa ghi)";
  if (typeof value === "object" && !Array.isArray(value)) {
    const selected = value.selectedOptionIds ?? [];
    if (selected.length === 0) return "(Chưa chọn điểm kiểm tra)";
    return selected
      .map((id) => step.options?.find((o) => o.id === id)?.label ?? id)
      .join("; ");
  }
  if (Array.isArray(value) && value.length > 0 && typeof value[0] === "object") {
    return (value as { itemId: string; x: number; y: number }[])
      .map((p) => `${p.itemId} (${p.x},${p.y})`)
      .join(", ");
  }
  if (step.inputType === "single_choice" && typeof value === "string") {
    return step.options?.find((o) => o.id === value)?.label ?? value;
  }
  if (step.inputType === "multi_select" && Array.isArray(value)) {
    if (value.length === 0) return "(Chưa chọn)";
    return (value as string[])
      .map((id) => step.options?.find((o) => o.id === id)?.label ?? id)
      .join("; ");
  }
  if (step.inputType === "ordered_list" && Array.isArray(value)) {
    return (value as string[])
      .map((id, idx) => `${idx + 1}. ${step.options?.find((o) => o.id === id)?.label ?? id}`)
      .join("\n");
  }
  if (step.inputType === "number_calc") {
    return `${value}${step.unit ? ` ${step.unit}` : ""}`;
  }
  if (step.inputType === "offline_paper_confirm") {
    return value === true ? "Đã hoàn thành phác thảo trên giấy nháp" : "Chưa xác nhận";
  }
  return String(value).trim() || "(Chưa ghi)";
}

export function buildDeliverableCard(
  task: PublicExplorationTask,
  attempt: Pick<TaskAttempt, "stepResponses" | "totalActiveSec">,
  studentCode: string
): DeliverableCardSpec {
  const meta = DELIVERABLE_META[task.id] ?? {
    eyebrow: "Sản phẩm thực hành · Bản lưu tại máy",
    title: `Phiếu kết quả — ${task.title}`,
  };

  const fields: DeliverableField[] = task.steps.map((step) => {
    const val = formatStudentStepValue(step, attempt.stepResponses[step.id] ?? null);
    return {
      label: `${step.order}. ${step.title}`,
      value: val,
      multiline: step.inputType === "short_text" || step.inputType === "ordered_list",
    };
  });

  const plainText = [
    meta.title.toUpperCase(),
    `Mã học sinh: ${studentCode}`,
    ...(meta.disclaimer ? [meta.disclaimer] : []),
    ...fields.map((f) => `- ${f.label}: ${f.value}`),
  ].join("\n");

  return {
    eyebrow: meta.eyebrow,
    title: meta.title,
    disclaimer: meta.disclaimer,
    fields,
    plainText,
  };
}
