import type { DomainCode } from "../types";
import { WORKSTATION_SPECS_V32_BATCH1 } from "./workstations-v32-batch1";
import { WORKSTATION_SPECS_V32_BATCH2A } from "./workstations-v32-batch2a";
import { WORKSTATION_SPECS_V32_BATCH2B } from "./workstations-v32-batch2b";

// ============================================================================
// WORKSTATION v3.1 SPECIFICATIONS — TOAN BO 8 NHOM LINH VUC (9 BAI DEEP)
// ----------------------------------------------------------------------------
// Module THUAN (client-safe, ZERO dap an / ZERO modelAnswer / ZERO optionSignal).
//
// Khac phuc 5 khoang trong tam trac hoc:
//   1) Tach bach ket qua chay thu (`workstationMetrics`) voi hung thu nghe.
//   2) Can bang 4 nhip dieu nghe that (Khong gian/He thong, Soi chung cu/Lap,
//      Hoi thoai Con nguoi khong phai puzzle, Van hanh nhieu ngay/Dan trang).
//   3) Phan ra cam xuc theo tung khau (`facets`: cuon nhat vs de nan nhat)
//      + 3 the kham pha tu nguyen (`voluntaryPullCards`: khong bat buoc).
//   4) Man hinh Giai ma thuc te (`realityCheck` - Mat khuat ngoai man hinh)
//      + Ban do re nhanh nghe lan can dong theo khau cuon nhat.
//   5) 100% thao tac cham (`tap-only >= 44px`), CAM keo-tha tu do gay uc che 360px.
// ============================================================================

export type CareerRhythm =
  | "systems_spatial"
  | "forensics_routine"
  | "human_dialogue"
  | "cycle_studio";

export interface WorkstationInboxMessage {
  id: string;
  sender: string;
  role: string;
  timestamp: string;
  subject: string;
  body: string;
  /** 0 = dau ca (08:00), >= 1 = bien co phat sinh giua ca khi sang buoc nay. */
  unlockAtStepIndex: number;
  urgent?: boolean;
}

export interface WorkstationFacet {
  id: string;
  label: string;
  shortTag: string;
  /** Nghe lan can goi mo neu hoc sinh chon khau nay la cuon nhat. */
  adjacentCareers: {
    title: string;
    whyMatch: string;
  }[];
}

export interface WorkstationRealityCheck {
  /** Phan viec man hinh vua mo phong. */
  simulatedSlice: string;
  /** Nhung mat khuat ngoai doi man hinh dien thoai khong truyen tai het. */
  offScreenReality: string[];
  /** Ty le cong viec lap lai (routine) thuc te cua nghe. */
  routineShareNote: string;
  /** Muc thu nhap khoi diem tham khao tai Viet Nam / tinh le (tranh ao tuong). */
  starterIncomeRange: string;
}

export interface VoluntaryPullCard {
  id: "bonus_case" | "day_in_life" | "salary_path";
  title: string;
  subtitle?: string;
  badge: string;
  sections: {
    heading: string;
    lines: string[];
  }[];
}

// ---- 4 Workbench Engine Configs (100% Tap-only, Deterministic Offline) -----

export interface WoodGridPiece {
  id: string;
  label: string;
  w: number;
  h: number;
  color: string;
}

export interface GridStressWorkbenchConfig {
  kind: "wood_grid_stress";
  title: string;
  subtitle: string;
  cols: number;
  rows: number;
  /** Cac o bi loi (vd nut go / khuyet) phai ne khi dat manh. */
  defectCells: { x: number; y: number; label: string }[];
  pieces: WoodGridPiece[];
  maxWastePercent: number;
  twistNote: string;
}

export interface CircuitDeviceItem {
  id: string;
  label: string;
  watts: number;
  /** Cac khung gio hoat dong (index trong hours). */
  activeHours: number[];
  defaultBranchId: string;
  note: string;
}

export interface CircuitBranchSpec {
  id: string;
  label: string;
  maxWatts: number;
  ampLabel: string;
}

export interface CircuitLoadWorkbenchConfig {
  kind: "circuit_load_sim";
  title: string;
  subtitle: string;
  unit: string;
  hours: string[];
  branches: CircuitBranchSpec[];
  devices: CircuitDeviceItem[];
  /** Thiet bi / phu tai phat sinh khi bien co giua ca xuat hien. */
  twistSummary: string;
}

export interface ForensicsDocLine {
  id: string;
  sourceLabel: string;
  text: string;
  /** Neu 2 dong cung chung `contradictionGroup`, cham du ca 2 se phat hien mau thuan. */
  contradictionGroup?: string;
}

export interface ForensicsWorkbenchConfig {
  kind: "document_forensics";
  title: string;
  subtitle: string;
  leftTitle: string;
  rightTitle: string;
  leftLines: ForensicsDocLine[];
  rightLines: ForensicsDocLine[];
  targetContradictions: number;
  contradictionNotes: Record<string, string>;
}

export interface DialogueOption {
  id: string;
  label: string;
  reply: string;
  gaugeADelta: number;
  gaugeBDelta: number;
  toneNote: string;
}

export interface DialogueTurn {
  id: string;
  speaker: string;
  role: string;
  message: string;
  options: DialogueOption[];
}

export interface DialogueWorkbenchConfig {
  kind: "dialogue_sim";
  title: string;
  subtitle: string;
  gaugeALabel: string;
  gaugeBLabel: string;
  initialGaugeA: number;
  initialGaugeB: number;
  turns: DialogueTurn[];
}

export interface CashflowDayScenario {
  day: number;
  title: string;
  weatherNote: string;
  /** So khach tiem nang tai muc gia chuan. */
  baseDemand: number;
  /** Muc gia giup ban chay (nghin dong). */
  sweetPrice: number;
  /** Ty le hong cua hang ton cuoi ngay (0..1). */
  spoilRate: number;
  /** Tin bien co xay ra trong ngay nay. */
  eventAlert: string;
}

export interface CashflowWorkbenchConfig {
  kind: "cashflow_3day_sim";
  title: string;
  subtitle: string;
  startingCashK: number;
  unitCostK: number;
  minOrderQty: number;
  maxOrderQty: number;
  stepQty: number;
  priceChoicesK: number[];
  days: CashflowDayScenario[];
}

export interface PrintStudioWorkbenchConfig {
  kind: "print_studio_sim";
  title: string;
  subtitle: string;
  headlineText: string;
  eventTimeOriginal: string;
  eventTimeTwist: string;
  requiredChecklist: string[];
}

export interface DiagnosticActionOption {
  id: string;
  label: string;
  /** Ket qua do / phan hoi hien ra khi chon hanh dong nay (khong lo dap an). */
  finding: string;
  gaugeADelta: number;
  gaugeBDelta: number;
  gaugeCDelta: number;
  /** Neu true, hanh dong nay gay rui ro an toan nghiem trong -> chan nghiem thu. */
  safetyRisk?: boolean;
}

export interface DiagnosticUnitItem {
  id: string;
  title: string;
  badge: string;
  summary: string;
  /** Cac thong so do / kiem tra duoc lo ra khi cham "Kiem tra". */
  inspectionReading: string;
  actions: DiagnosticActionOption[];
}

export interface DiagnosticLabWorkbenchConfig {
  kind: "diagnostic_lab_sim";
  title: string;
  subtitle: string;
  runButtonLabel: string;
  gaugeALabel: string;
  gaugeBLabel: string;
  gaugeCLabel: string;
  initialGauges: [number, number, number];
  /** Nguong toi thieu cua gaugeA (An toan / Do chuan) de vuot qua kiem thu. */
  passMinGaugeA: number;
  units: DiagnosticUnitItem[];
  twistNote: string;
}

export interface RuleSlotChoice {
  id: string;
  label: string;
  gaugeADelta: number;
  gaugeBDelta: number;
  gaugeCDelta: number;
  feedbackNote: string;
  criticalFailure?: boolean;
}

export interface RuleSlotSpec {
  id: string;
  label: string;
  description: string;
  choices: RuleSlotChoice[];
  defaultChoiceId: string;
}

export interface RuleSchedulerWorkbenchConfig {
  kind: "rule_scheduler_sim";
  title: string;
  subtitle: string;
  runButtonLabel: string;
  gaugeALabel: string;
  gaugeBLabel: string;
  gaugeCLabel: string;
  initialGauges: [number, number, number];
  passMinGaugeA: number;
  passMinGaugeB: number;
  slots: RuleSlotSpec[];
  twistNote: string;
}

export interface AudioChannelSpec {
  id: string;
  label: string;
  defaultVolume: number;
  defaultGain: number;
  nearLeftSpeaker?: boolean;
}

export interface AudioMixerWorkbenchConfig {
  kind: "audio_mixer_sim";
  title: string;
  subtitle: string;
  channels: AudioChannelSpec[];
  twistNote: string;
}

export type WorkstationWorkbenchConfig =
  | GridStressWorkbenchConfig
  | CircuitLoadWorkbenchConfig
  | ForensicsWorkbenchConfig
  | DialogueWorkbenchConfig
  | CashflowWorkbenchConfig
  | PrintStudioWorkbenchConfig
  | DiagnosticLabWorkbenchConfig
  | RuleSchedulerWorkbenchConfig
  | AudioMixerWorkbenchConfig;

export interface WorkstationSpec {
  taskId: string;
  domainCode: DomainCode;
  rhythm: CareerRhythm;
  rhythmLabel: string;
  roleTitle: string;
  /** Nhan phan biet them tren the Hub (vd: "Điện & Động cơ" vs "An toàn phanh"). */
  cardBadge?: string;
  shiftMinutes: number;
  shiftPhases: { label: string; time: string }[];
  inboxMessages: WorkstationInboxMessage[];
  workbench: WorkstationWorkbenchConfig;
  facets: WorkstationFacet[];
  realityCheck: WorkstationRealityCheck;
  voluntaryPullCards: VoluntaryPullCard[];
}

// ============================================================================
// 8 NHOM LINH VUC — DAY DU 9 BAI DEEP DUOC NANG CAP LEN WORKSTATION v3.1
// ============================================================================

export const WORKSTATION_SPECS: Record<string, WorkstationSpec> = {
  // --------------------------------------------------------------------------
  // 1. KHOA_HOC_KHAM_PHA — Nhip 2: Soi chung cu & Quy trinh lap (Forensics)
  // --------------------------------------------------------------------------
  task_khoa_hoc_rain_log: {
    taskId: "task_khoa_hoc_rain_log",
    domainCode: "KHOA_HOC_KHAM_PHA",
    rhythm: "forensics_routine",
    rhythmLabel: "Soi chứng cứ & Kỷ luật dữ liệu",
    roleTitle: "Kỹ thuật viên Trạm quan trắc mưa",
    shiftMinutes: 18,
    shiftPhases: [
      { label: "Chặng 1 · Rà sổ 7 ngày", time: "07:00" },
      { label: "Chặng 2 · Biến cố Trưởng bản hỏi", time: "07:35" },
      { label: "Chặng 3 · Phát tin cảnh báo", time: "08:00" },
    ],
    inboxMessages: [
      {
        id: "rain_init",
        sender: "Anh Hùng",
        role: "Trạm trưởng Khí tượng huyện",
        timestamp: "07:00",
        subject: "Bàn giao ca sáng — Kiểm tra gấp dữ liệu 7 ngày mưa",
        body: "Em đối chiếu bảng máy đo tự động với nhật ký đi thực địa ven suối. Mùa này lá rừng hay rụng bịt phễu đo nên tuyệt đối không cộng mù quáng số máy báo nhé.",
        unlockAtStepIndex: 0,
      },
      {
        id: "rain_twist",
        sender: "Bác Páo",
        role: "Trưởng bản sườn dốc",
        timestamp: "07:35",
        subject: "Khẩn: Trời tạnh nắng nhẹ rồi, có hủy báo động không?",
        body: "6 hộ dưới chân dốc đang định quay về nhà lấy thóc vì thấy sáng nay trời ngớt mưa. Nếu báo động đỏ mà đồi không sạt thì bà con mất công phàn nàn lắm, em chốt sớm giúp bác!",
        unlockAtStepIndex: 2,
        urgent: true,
      },
    ],
    workbench: {
      kind: "document_forensics",
      title: "Bàn đối chiếu chứng cứ: Máy đo tự động ↔ Thực địa",
      subtitle:
        "Chạm 1 dòng bên Máy đo và 1 dòng bên Thực địa nếu thấy hai bên đá nhau để khoanh lỗi dữ liệu.",
      leftTitle: "Sổ máy đo tự động",
      rightTitle: "Nhật ký thực địa suối & taluy",
      leftLines: [
        { id: "l_d2", sourceLabel: "Máy · Ngày 2", text: "Lượng mưa: 45 mm (đều từ chiều)" },
        {
          id: "l_d4",
          sourceLabel: "Máy · Ngày 4",
          text: "Lượng mưa: 12 mm (báo mức mưa rất nhỏ)",
          contradictionGroup: "d4_sensor_clog",
        },
        {
          id: "l_d6",
          sourceLabel: "Máy · Ngày 6",
          text: "Lượng mưa: 90 mm (tích lũy 3 ngày chạm 200 mm)",
          contradictionGroup: "d6_red_alert",
        },
        { id: "l_d7", sourceLabel: "Máy · Ngày 7", text: "Lượng mưa: 35 mm (giảm dần từ sáng)" },
      ],
      rightLines: [
        { id: "r_d2", sourceLabel: "Thực địa · Ngày 2", text: "Suối hơi đục, đất ẩm bình thường." },
        {
          id: "r_d4",
          sourceLabel: "Thực địa · Ngày 4",
          text: "Mưa rất to suốt đêm, suối đục đỏ dâng 60 cm, nhiều lá rụng quanh phễu đo.",
          contradictionGroup: "d4_sensor_clog",
        },
        {
          id: "r_d6",
          sourceLabel: "Thực địa · Ngày 6–7",
          text: "Vết nứt taluy mở rộng từ 2 cm lên 4 cm, đất lở vụn dù sáng Ngày 7 trời tạnh dần.",
          contradictionGroup: "d6_red_alert",
        },
        { id: "r_d7", sourceLabel: "Quy định", text: "Đỏ: >= 200 mm (3 ngày) KÈM biến dạng sườn dốc." },
      ],
      targetContradictions: 2,
      contradictionNotes: {
        d4_sensor_clog:
          "Phát hiện khớp 1: Ngày 4 máy chỉ báo 12 mm nhưng thực địa mưa rất to và lá rụng quanh trạm → nghi phễu đo bị tắc!",
        d6_red_alert:
          "Phát hiện khớp 2: Ngày 5–7 cộng dồn đã đủ 200 mm KÈM vết nứt mở rộng 4 cm → đủ điều kiện Cảnh báo Đỏ bất kể trời tạnh!",
      },
    },
    facets: [
      {
        id: "spot_anomaly",
        label: "Soi bảng số liệu & bắt lỗi cảm biến bất thường",
        shortTag: "Soi bất thường",
        adjacentCareers: [
          {
            title: "Kiểm định chất lượng (QA/QC) & Kiểm nghiệm thực phẩm",
            whyMatch: "Giữ đúng niềm vui phát hiện sai lệch số liệu nhưng làm trong phòng lab sạch, không phải đi rừng mưa.",
          },
          {
            title: "Phân tích dữ liệu / Kiểm toán số liệu",
            whyMatch: "Hợp với tư duy đối chiếu chéo nhiều nguồn để tìm điểm vô lý.",
          },
        ],
      },
      {
        id: "calc_threshold",
        label: "Cộng dồn chính xác & kiểm tra ngưỡng quy định",
        shortTag: "Tính ngưỡng chuẩn",
        adjacentCareers: [
          {
            title: "Kỹ thuật viên trắc địa – bản đồ",
            whyMatch: "Làm việc chặt chẽ với số đo, mốc chuẩn và sai số kỹ thuật.",
          },
          {
            title: "Kế toán kỹ thuật / Thống kê sản xuất",
            whyMatch: "Dựa vào quy tắc rõ ràng và độ chính xác từng con số.",
          },
        ],
      },
      {
        id: "hold_line",
        label: "Giữ vững kết luận khoa học trước áp lực từ bên ngoài",
        shortTag: "Giữ chuẩn dữ liệu",
        adjacentCareers: [
          {
            title: "Thanh tra an toàn lao động / Giám sát công trình",
            whyMatch: "Cần sự khách quan, kiên định với bằng chứng để bảo vệ an toàn cộng đồng.",
          },
          {
            title: "Kỹ sư địa chất – phòng chống thiên tai",
            whyMatch: "Kết hợp chuyên môn khoa học với khuyến nghị ứng phó khẩn cấp.",
          },
        ],
      },
      {
        id: "write_report",
        label: "Viết bản tin cảnh báo ngắn gọn, thuần dữ kiện",
        shortTag: "Báo cáo chuẩn xác",
        adjacentCareers: [
          {
            title: "Biên tập viên khoa học / Truyền thông dữ liệu",
            whyMatch: "Chuyển con số khô khan thành thông tin rõ ràng để người khác quyết định.",
          },
          {
            title: "Điều phối viên thông tin phòng chống thiên tai",
            whyMatch: "Đòi hỏi diễn đạt ngắn gọn, không gây hoang mang nhưng đủ sức cảnh báo.",
          },
        ],
      },
    ],
    realityCheck: {
      simulatedSlice: "Đối chiếu sổ 7 ngày mưa, bắt lỗi phễu đo và viết tin cảnh báo sạt lở.",
      offScreenReality: [
        "Ngoài đời, kỹ thuật viên trạm đo phải dậy đo đúng khung giờ cố định (kể cả 1 giờ sáng hay trời rét buốt, mưa gió) chứ không ngồi trong phòng khô ráo.",
        "Áp lực tâm lý khi báo động nhầm khiến bà con mất công di dời — nhưng chậm báo 1 tiếng có thể gây nguy hiểm tính mạng.",
        "Phần lớn các tháng nắng ráo, công việc là ghi chép đều đặn, vệ sinh cảm biến và nhập bảng lặp đi lặp lại.",
      ],
      routineShareNote: "~75% thời gian trong năm là ghi số liệu định kỳ, bảo trì thiết bị đo và lập báo cáo chuẩn hóa.",
      starterIncomeRange: "6–9 triệu/tháng (kỹ thuật viên trạm khí tượng/kiểm nghiệm mới ra trường tại tỉnh).",
    },
    voluntaryPullCards: [
      {
        id: "bonus_case",
        title: "Thử thêm tình huống nâng cao",
        subtitle: "Nếu trạm mất điện 2 ngày liên tiếp thì xử lý chuỗi số liệu thế nào?",
        badge: "Ca phụ · 2 phút",
        sections: [
          {
            heading: "Tình huống thực tế hay gặp ở vùng cao",
            lines: [
              "Mưa bão làm đứt dây nguồn, máy đo tự động ngừng ghi 48 giờ. Khi có điện lại, phần mềm tự điền số 0 mm cho 2 ngày trống.",
              "Nguyên tắc nghề: Tuyệt đối KHÔNG để số 0 giả (vì 0 nghĩa là không mưa) và KHÔNG tự điền con số ước lượng vào cột chính. Phải đánh dấu mã NA (khuyết dữ liệu) và ghi chú chéo từ thùng đo mưa cơ học hoặc trạm xã bên cạnh.",
            ],
          },
        ],
      },
      {
        id: "day_in_life",
        title: "1 ngày thật của kỹ thuật viên quan trắc",
        subtitle: "Lịch trình thật từ sáng sớm tới chiều tối — cả lúc hay lẫn lúc chán",
        badge: "Người thật · Việc thật",
        sections: [
          {
            heading: "Một ngày bình thường ở trạm huyện",
            lines: [
              "06:45 — Ra vườn khí tượng đọc nhiệt kế, kiểm tra phễu đo mưa xem có lá cây, côn trùng hay rác lọt vào không.",
              "07:15 — Nhập số liệu chuẩn giờ gửi về đài tỉnh. Sai 1 chữ số thập phân phải lập biên bản đính chính.",
              "09:00–11:30 — Bảo dưỡng thiết bị, lau pin mặt trời, đối chiếu lại sổ giấy tuần trước (công việc yên tĩnh, ít giao tiếp).",
              "13:30–16:30 — Tổng hợp biểu đồ tháng. Mùa bão phải trực luân phiên cả đêm để cập nhật lượng mưa theo từng giờ.",
            ],
          },
        ],
      },
      {
        id: "salary_path",
        title: "Thu nhập & đường học tại địa phương",
        subtitle: "So sánh hệ 9+ Trung cấp/Cao đẳng và hệ THPT → Đại học",
        badge: "Lộ trình thật",
        sections: [
          {
            heading: "Con đường vào nghề",
            lines: [
              "Hệ 9+ / Trung cấp – Cao đẳng (2–3 năm): Kỹ thuật trắc địa, kỹ thuật xét nghiệm, kiểm nghiệm nông sản, vận hành trạm đo.",
              "Hệ THPT → Đại học (4 năm): Khí tượng thủy văn, Địa chất, Khoa học môi trường, Khoa học dữ liệu.",
              "Thu nhập tham khảo: Khởi điểm 6–9 triệu ở cơ quan/trạm tỉnh; 11–18 triệu ở doanh nghiệp kiểm định, tư vấn môi trường hoặc trắc địa công trình.",
            ],
          },
        ],
      },
    ],
  },

  // --------------------------------------------------------------------------
  // 2. KY_THUAT_CONG_NGHE — Nhip 1: He thong ky thuat (Live 10-hour Circuit Sim)
  // --------------------------------------------------------------------------
  task_ky_thuat_cb_xuong_may: {
    taskId: "task_ky_thuat_cb_xuong_may",
    domainCode: "KY_THUAT_CONG_NGHE",
    rhythm: "systems_spatial",
    rhythmLabel: "Mô phỏng tải điện & Chạy thử 1 ngày",
    roleTitle: "Kỹ thuật viên điện dân dụng",
    shiftMinutes: 20,
    shiftPhases: [
      { label: "Chặng 1 · Kiểm tra tải 13:30", time: "08:30" },
      { label: "Chặng 2 · Biến cố đơn hàng gấp", time: "13:30" },
      { label: "Chặng 3 · Khuyến nghị an toàn", time: "15:00" },
    ],
    inboxMessages: [
      {
        id: "elec_init",
        sender: "Bác Tám",
        role: "Chủ xưởng may gia đình",
        timestamp: "08:30",
        subject: "Xưởng cứ 13:30 là nhảy át-tô-mát tổng!",
        body: "Cháu qua xem giúp bác tủ điện xưởng. Dây nguồn 2,5mm² và CB tổng 20A cứ trưa nắng bật điều hòa + bàn là là sập nguồn mất hết đơn. Bác tính mua CB 40A về thay cho đỡ nhảy!",
        unlockAtStepIndex: 0,
      },
      {
        id: "elec_twist",
        sender: "Chị Lan",
        role: "Tổ trưởng tổ ủi xưởng bác Tám",
        timestamp: "13:30",
        subject: "Khẩn: Khách giục giao gấp, cần bật thêm 1 bàn là nữa!",
        body: "14:00 xe tải tới lấy hàng rồi, chị định cắm thêm 1 bàn là hơi nữa vào ổ kéo dài chung với máy may. Nhờ em chạy thử trên bảng tải xem chia nhánh thế nào để không cháy dây!",
        unlockAtStepIndex: 2,
        urgent: true,
      },
    ],
    workbench: {
      kind: "circuit_load_sim",
      title: "Tủ điện 3 nhánh CB — Mô phỏng vận hành 07:00–17:00",
      subtitle:
        "Chạm để chuyển thiết bị sang Nhánh 1 / 2 / 3 cho cân tải, rồi bấm 'Chạy mô phỏng 1 ngày' xem khung giờ nào nhảy CB.",
      unit: "W",
      hours: ["08:00", "10:00", "13:30 (Nắng)", "15:30"],
      branches: [
        { id: "b1", label: "Nhánh 1 (Ổ máy)", maxWatts: 2200, ampLabel: "CB 10A · tối đa 2.200W" },
        { id: "b2", label: "Nhánh 2 (Thiết bị lớn)", maxWatts: 2600, ampLabel: "CB 12A · tối đa 2.600W" },
        { id: "b3", label: "Nhánh 3 (Dự phòng)", maxWatts: 2200, ampLabel: "CB 10A · tối đa 2.200W" },
      ],
      devices: [
        {
          id: "sewing4",
          label: "4 máy may (1.400W)",
          watts: 1400,
          activeHours: [0, 1, 2, 3],
          defaultBranchId: "b1",
          note: "Chạy suốt cả ngày làm việc",
        },
        {
          id: "iron1",
          label: "Bàn là hơi số 1 (1.800W)",
          watts: 1800,
          activeHours: [1, 2, 3],
          defaultBranchId: "b1",
          note: "Ổ cắm hiện có dấu hiệu nóng chảy nhựa",
        },
        {
          id: "ac1",
          label: "Điều hòa 12.000 BTU (1.100W)",
          watts: 1100,
          activeHours: [2, 3],
          defaultBranchId: "b1",
          note: "Chỉ bật buổi chiều nắng nóng",
        },
        {
          id: "lights",
          label: "8 đèn + 2 quạt (300W)",
          watts: 300,
          activeHours: [0, 1, 2, 3],
          defaultBranchId: "b1",
          note: "Chạy liên tục phục vụ ánh sáng",
        },
      ],
      twistSummary:
        "Lưu ý: Tổng công suất cả 4 nhóm là 4.600W (> ngưỡng CB tổng 20A = 4.400W), nên dù chia nhánh gọn vẫn cần luân phiên tắt bớt hoặc tách tuyến nguồn chính chuẩn dây 4mm²!",
    },
    facets: [
      {
        id: "calc_physics",
        label: "Tính công suất (W), dòng điện (A) & kiểm tra thông số dây",
        shortTag: "Tính thông số kỹ thuật",
        adjacentCareers: [
          {
            title: "Kỹ sư điện công nghiệp / Tự động hóa",
            whyMatch: "Phát huy thế mạnh tính tải, thiết kế tủ điện và đọc sơ đồ kỹ thuật.",
          },
          {
            title: "Kỹ thuật viên năng lượng mặt trời",
            whyMatch: "Tính toán công suất, dòng điện và cân tải hệ thống thực tế.",
          },
        ],
      },
      {
        id: "balance_system",
        label: "Chạy thử chia tải & sửa lỗi cho hệ thống chạy êm",
        shortTag: "Chạy thử & gỡ lỗi",
        adjacentCareers: [
          {
            title: "Kỹ thuật viên bảo trì hệ thống tòa nhà (MEP)",
            whyMatch: "Hợp kiểu tư duy chẩn đoán sự cố và tối ưu vận hành ổn định.",
          },
          {
            title: "Kỹ thuật viên mạng máy tính / Phần cứng",
            whyMatch: "Cùng kiểu gỡ lỗi hệ thống nhưng môi trường mát mẻ, không đụng điện cao áp.",
          },
        ],
      },
      {
        id: "refuse_unsafe",
        label: "Kiên quyết từ chối cách làm tắt nguy hiểm (thay CB 40A)",
        shortTag: "Giữ kỷ luật an toàn",
        adjacentCareers: [
          {
            title: "Chuyên viên kiểm định an toàn điện / PCCC",
            whyMatch: "Đòi hỏi nguyên tắc chặt chẽ, không nhân nhượng rủi ro cháy nổ.",
          },
          {
            title: "Giám sát thi công cơ điện",
            whyMatch: "Kiểm tra vật tư và đảm bảo thợ làm đúng bản vẽ tiêu chuẩn.",
          },
        ],
      },
      {
        id: "explain_client",
        label: "Giải thích dễ hiểu cho chủ xưởng không rành kỹ thuật",
        shortTag: "Tư vấn kỹ thuật",
        adjacentCareers: [
          {
            title: "Kỹ sư bán hàng kỹ thuật / Tư vấn thiết bị",
            whyMatch: "Kết hợp hiểu biết kỹ thuật với khả năng thuyết phục khách hàng.",
          },
          {
            title: "Giáo viên dạy nghề / Hướng dẫn vận hành",
            whyMatch: "Diễn giải nguyên lý kỹ thuật thành hướng dẫn an toàn dễ áp dụng.",
          },
        ],
      },
    ],
    realityCheck: {
      simulatedSlice: "Tính tải điện, chia nhánh tủ điện trên màn hình và viết khuyến nghị an toàn.",
      offScreenReality: [
        "Ngoài đời, thợ điện phải làm việc ở trần nhà nóng bức, đi dây trong góc hẹp đầy bụi vải và luôn đối mặt rủi ro giật điện nếu quên cắt nguồn.",
        "Khách hàng thường muốn làm nhanh, rẻ và hay ép 'làm tạm cho chạy đã' — áp lực giữ an toàn rất thật.",
        "Khoảng 65–70% công việc là đi dây, đấu nối, kiểm tra định kỳ và sửa những lỗi lặt vặt lặp lại như hỏng ổ cắm, đứt dây nguội.",
      ],
      routineShareNote: "~70% công việc là kéo dây, siết cốt, đo thông mạch và bảo trì định kỳ theo quy trình an toàn.",
      starterIncomeRange: "7–10 triệu/tháng (thợ điện mới ra nghề); 12–20 triệu khi làm tổ trưởng hoặc nhận công trình.",
    },
    voluntaryPullCards: [
      {
        id: "bonus_case",
        title: "Thử thêm tình huống nâng cao",
        subtitle: "Tại sao ổ cắm bàn là lại chảy nhựa trước khi CB tổng nhảy?",
        badge: "Ca phụ · 2 phút",
        sections: [
          {
            heading: "Lỗi tiếp xúc lỏng — nguyên nhân cháy nhà phổ biến nhất",
            lines: [
              "Bàn là hơi 1.800W hút dòng khoảng 8,2A liên tục. Nếu ổ cắm cũ bị lỏng lá đồng bên trong, điện trở tiếp xúc tăng vọt làm chỗ cắm nóng đỏ lên dù dòng tổng chưa hề vượt 20A để CB nhảy.",
              "Bài học thợ nghề: Thiết bị sinh nhiệt (bàn là, ấm siêu tốc, bếp từ) phải dùng ổ cắm chịu tải 16A riêng, không cắm chung qua ổ kéo dài dây mảnh.",
            ],
          },
        ],
      },
      {
        id: "day_in_life",
        title: "1 ngày thật của kỹ thuật viên điện dân dụng",
        subtitle: "Đằng sau chiếc bút thử điện và đồng hồ ampe kìm",
        badge: "Người thật · Việc thật",
        sections: [
          {
            heading: "Nhịp làm việc thực tế",
            lines: [
              "07:30 — Kiểm tra túi đồ nghề: kìm cách điện, ampe kìm, băng dính điện, đầu cốt, găng bảo hộ.",
              "08:00–11:30 — Khảo sát và lắp lại nhánh điện cho hộ dân/xưởng nhỏ. Mất nhiều thời gian nhất là luồn dây gọn và dán nhãn từng nhánh CB.",
              "13:30–16:30 — Đo dòng tải thực tế bằng ampe kìm lúc xưởng chạy cao điểm, kiểm tra nhiệt độ mối nối, bàn giao sơ đồ cho chủ nhà.",
            ],
          },
        ],
      },
      {
        id: "salary_path",
        title: "Thu nhập & đường học tại địa phương",
        subtitle: "Nghề dễ có việc ngay tại huyện/tỉnh hoặc đi khu công nghiệp",
        badge: "Lộ trình thật",
        sections: [
          {
            heading: "Lộ trình đào tạo",
            lines: [
              "Hệ 9+ / Trung cấp – Cao đẳng nghề (2–3 năm): Điện dân dụng, Điện công nghiệp, Cơ điện tử (nhiều trường nghề tỉnh miễn học phí hệ 9+).",
              "Hệ THPT → Đại học (4–5 năm): Kỹ thuật điện, Tự động hóa, Năng lượng tái tạo.",
              "Thu nhập tham khảo: Thợ phụ 6–8 triệu; thợ cứng/bảo trì nhà máy 11–18 triệu/tháng.",
            ],
          },
        ],
      },
    ],
  },

  // --------------------------------------------------------------------------
  // 3a. NONG_LAM_NGU_MOI_TRUONG (Bai #4 v2) — Nhip 2: Lay mau + Soi chung cu
  // --------------------------------------------------------------------------
  task_nong_lam_o_nhiem_kenh: {
    taskId: "task_nong_lam_o_nhiem_kenh",
    domainCode: "NONG_LAM_NGU_MOI_TRUONG",
    rhythm: "forensics_routine",
    rhythmLabel: "Quan trắc thực địa & Đối chiếu chứng cứ",
    roleTitle: "Cán bộ khuyến nông – môi trường xã",
    shiftMinutes: 20,
    shiftPhases: [
      { label: "Chặng 1 · Lấy mẫu theo dòng chảy", time: "08:00" },
      { label: "Chặng 2 · Biến cố mưa & đối chất", time: "10:15" },
      { label: "Chặng 3 · Chốt đề xuất gửi xã", time: "11:00" },
    ],
    inboxMessages: [
      {
        id: "canal_init",
        sender: "Anh Thắng",
        role: "Cán bộ Khuyến nông xã",
        timestamp: "08:00",
        subject: "Cá nổi chết cuối kênh — Chỉ còn 2 bộ test nhanh",
        body: "Đội chỉ còn đúng 2 bộ test nhanh pH/DO/Độ đục. Em chọn thông minh trên sơ đồ dòng chảy (Trái → Phải) rồi đối chiếu lời khai chủ trại nhé.",
        unlockAtStepIndex: 0,
      },
      {
        id: "canal_twist",
        sender: "Chú Sáu",
        role: "Trưởng thôn hạ lưu",
        timestamp: "10:15",
        subject: "Khẩn: Chiều nay dự báo mưa lớn, nước kênh sắp tràn vào 30 ao cá!",
        body: "Chủ trại chăn nuôi vừa gọi nói hố bioga nhà họ 'chỉ hơi rỉ nước sạch' và xin 1 tháng nữa mới sửa. Nhưng dự báo chiều nay mưa rào dễ cuốn thẳng dòng ô nhiễm xuống khu nuôi cá của xóm!",
        unlockAtStepIndex: 2,
        urgent: true,
      },
    ],
    workbench: {
      kind: "document_forensics",
      title: "Đối chiếu thực địa: Lời trình bày ↔ Kết quả test nước",
      subtitle:
        "Chạm 1 dòng bên Lời trình bày và 1 dòng bên Kết quả test để chỉ ra 2 điểm mâu thuẫn cốt lõi.",
      leftTitle: "Lời trình bày ven kênh",
      rightTitle: "Chỉ số đo thực tế tại kênh",
      leftLines: [
        {
          id: "c_l1",
          sourceLabel: "Lời đồn trong xóm",
          text: "Chắc xưởng mộc đổ mùn cưa xuống kênh làm cá ngạt chết.",
          contradictionGroup: "wood_innocent",
        },
        {
          id: "c_l2",
          sourceLabel: "Chủ trại chăn nuôi",
          text: "Hố bioga nhà tôi chỉ hơi rỉ nước trong, không ảnh hưởng oxy trong kênh đâu.",
          contradictionGroup: "farm_guilty",
        },
        {
          id: "c_l3",
          sourceLabel: "Chủ trại chăn nuôi",
          text: "Xin cho gia hạn 1 tháng nữa rồi tôi sửa luôn một thể.",
        },
      ],
      rightLines: [
        {
          id: "c_r1",
          sourceLabel: "Mẫu M1 & M2 (sau xưởng mộc)",
          text: "pH 7,0–7,1; DO đạt 6,2–6,4 mg/L (đủ oxy cho cá sống khỏe), độ đục < 25 NTU.",
          contradictionGroup: "wood_innocent",
        },
        {
          id: "c_r2",
          sourceLabel: "Mẫu M3 (sau cống trại)",
          text: "pH tụt 5,9; Độ đục vọt 86 NTU, mùi khai nồng; DO tụt sâu còn 2,1 mg/L (ngạt cá).",
          contradictionGroup: "farm_guilty",
        },
        {
          id: "c_r3",
          sourceLabel: "Ngưỡng an toàn",
          text: "Oxy hòa tan DO cần >= 5 mg/L; độ đục < 25 NTU.",
        },
      ],
      targetContradictions: 2,
      contradictionNotes: {
        wood_innocent:
          "Gỡ oan cho xưởng mộc: Chỉ số DO tại M1–M2 vẫn > 6 mg/L, nước không thiếu oxy.",
        farm_guilty:
          "Bắt đúng nguồn xả: Ngay sau cống trại M3, DO tụt còn 2,1 mg/L và độ đục nhảy vọt 86 NTU!",
      },
    },
    facets: [
      {
        id: "smart_sampling",
        label: "Lập chiến lược chọn điểm lấy mẫu khi thiếu dụng cụ",
        shortTag: "Chiến lược lấy mẫu",
        adjacentCareers: [
          {
            title: "Kỹ sư thủy lợi / Quản lý tài nguyên nước",
            whyMatch: "Tư duy theo hệ thống dòng chảy và tối ưu nguồn lực đo đạc.",
          },
          {
            title: "Chuyên viên dịch tễ / Điều tra hiện trường",
            whyMatch: "Khoanh vùng nguyên nhân nhanh theo chuỗi lan truyền.",
          },
        ],
      },
      {
        id: "read_env_data",
        label: "Đọc chỉ số pH, DO, độ đục & bắt mâu thuẫn thực địa",
        shortTag: "Phân tích mẫu nước",
        adjacentCareers: [
          {
            title: "Kỹ thuật viên phòng thí nghiệm môi trường",
            whyMatch: "Tập trung phân tích chỉ số hóa – sinh trong phòng lab.",
          },
          {
            title: "Kỹ thuật viên nuôi trồng thủy sản công nghệ cao",
            whyMatch: "Theo dõi sát chất lượng nước (pH, DO) để bảo vệ đàn cá/tôm.",
          },
        ],
      },
      {
        id: "balance_livelihood",
        label: "Cân nhắc giữa luật môi trường và sinh kế hộ dân",
        shortTag: "Cân bằng sinh kế",
        adjacentCareers: [
          {
            title: "Cán bộ phát triển cộng đồng / Hợp tác xã nông nghiệp",
            whyMatch: "Giải quyết hài hòa lợi ích kinh tế và bền vững lâu dài.",
          },
          {
            title: "Chuyên viên chính sách nông thôn / Quản lý đất đai",
            whyMatch: "Xây dựng quy định thực thi được trên thực tế địa phương.",
          },
        ],
      },
      {
        id: "field_report",
        label: "Lập phiếu đề xuất khách quan gửi chính quyền xã",
        shortTag: "Báo cáo hiện trường",
        adjacentCareers: [
          {
            title: "Cán bộ kiểm lâm / Bảo vệ thực vật",
            whyMatch: "Ghi nhận hiện trạng thực địa và đề xuất phương án xử lý kịp thời.",
          },
          {
            title: "Tư vấn chứng nhận nông sản sạch (VietGAP)",
            whyMatch: "Lập hồ sơ giám sát quy chuẩn canh tác và môi trường.",
          },
        ],
      },
    ],
    realityCheck: {
      simulatedSlice: "Chọn 2 điểm lấy mẫu trên sơ đồ, soi chỉ số nước và cân nhắc hướng xử lý.",
      offScreenReality: [
        "Ngoài đời, đi lấy mẫu nước nghĩa là lội bờ mương trơn trượt dưới nắng gắt hoặc mưa, chịu mùi hôi nồng của nước thải chăn nuôi.",
        "Phần khó nhất thường không phải là đo pH mà là nói chuyện với hàng xóm/hộ dân quen biết khi cần yêu cầu họ bỏ tiền sửa hố bioga.",
        "Hầu hết các ngày trong tháng là đi kiểm tra lặp lại các điểm cũ, ghi sổ theo dõi và hướng dẫn kỹ thuật chăn nuôi/trồng trọt cơ bản.",
      ],
      routineShareNote: "~70% công việc là đi kiểm tra định kỳ các hộ/vùng sản xuất, lấy mẫu lặp lại và viết báo cáo xã.",
      starterIncomeRange: "6–9 triệu/tháng (cán bộ khuyến nông/quan trắc mới vào); 10–16 triệu ở trang trại/doanh nghiệp nông nghiệp.",
    },
    voluntaryPullCards: [
      {
        id: "bonus_case",
        title: "Thử thêm tình huống nâng cao",
        subtitle: "Nếu trại xả lén vào ban đêm thì sáng hôm sau đo ở M3 có còn thấy không?",
        badge: "Ca phụ · 2 phút",
        sections: [
          {
            heading: "Kỹ thuật kiểm tra dấu vết tồn lưu",
            lines: [
              "Nước chảy liên tục nên nếu xả lén 2 giờ sáng, đến 9 giờ sáng nước mặt có thể đã loãng bớt.",
              "Người làm quan trắc thật sẽ kiểm tra thêm lớp bùn đáy, váng bám mép cống và đo mẫu bất ngờ theo khung giờ xả chuồng thay vì chỉ đo 1 lần cố định.",
            ],
          },
        ],
      },
      {
        id: "day_in_life",
        title: "1 ngày thật của cán bộ khuyến nông – môi trường",
        subtitle: "Giữa phòng làm việc xã và đôi ủng lội đồng",
        badge: "Người thật · Việc thật",
        sections: [
          {
            heading: "Lịch trình một ngày điển hình",
            lines: [
              "07:30 — Chuẩn bị bộ test nhanh, sổ ghi chép, đi xe máy xuống 2 thôn thăm đồng kiểm tra sâu bệnh và nguồn nước.",
              "10:00 — Trao đổi trực tiếp với hộ chăn nuôi về cách rải men vi sinh xử lý mùi và chống rò rỉ hố ủ.",
              "14:00–16:30 — Về xã nhập số liệu, làm báo cáo tuần và chuẩn bị tài liệu tập huấn bà con vụ mùa mới.",
            ],
          },
        ],
      },
      {
        id: "salary_path",
        title: "Thu nhập & đường học tại địa phương",
        subtitle: "Nhu cầu cao tại vùng nông nghiệp, lâm nghiệp và hợp tác xã",
        badge: "Lộ trình thật",
        sections: [
          {
            heading: "Hướng học phù hợp sau lớp 9",
            lines: [
              "Hệ 9+ / Trung cấp – Cao đẳng (2–3 năm): Kỹ thuật nông nghiệp, Thú y, Lâm nghiệp, Quản lý tài nguyên nước.",
              "Hệ THPT → Đại học (4 năm): Khoa học môi trường, Nông học, Công nghệ sinh học nông nghiệp.",
              "Thu nhập tham khảo: 6–9 triệu ở đơn vị địa phương; 12–20 triệu ở công ty giống cây trồng, thức ăn chăn nuôi hoặc farm xuất khẩu.",
            ],
          },
        ],
      },
    ],
  },

  // --------------------------------------------------------------------------
  // 3b. NONG_LAM_NGU_MOI_TRUONG (Bai chia nuoc tuoi doi che & cam)
  // --------------------------------------------------------------------------
  task_nong_lam_tuoi_tieu_doi: {
    taskId: "task_nong_lam_tuoi_tieu_doi",
    domainCode: "NONG_LAM_NGU_MOI_TRUONG",
    rhythm: "systems_spatial",
    rhythmLabel: "Điều phối tài nguyên & Chạy thử hạn hán",
    roleTitle: "Kỹ thuật viên thủy nông tổ hợp tác",
    shiftMinutes: 18,
    shiftPhases: [
      { label: "Chặng 1 · Kiểm tra bể 18.000L", time: "06:30" },
      { label: "Chặng 2 · Biến cố đòi mở tưới tràn", time: "11:00" },
      { label: "Chặng 3 · Chốt lịch tưới 4 ngày", time: "13:00" },
    ],
    inboxMessages: [
      {
        id: "irri_init",
        sender: "Tổ trưởng Hợp tác xã",
        role: "Đồi chè & cam Sín Chéng",
        timestamp: "06:30",
        subject: "Bể đầu dốc chỉ còn 18.000L cho 4 ngày nắng gắt",
        body: "Em kiểm tra chế độ mở van cho 3 khu vườn A, B, C. Phải chừa tối thiểu 1.500L đáy bể kẻo hút bùn tắc toàn bộ đường ống nhé.",
        unlockAtStepIndex: 0,
      },
      {
        id: "irri_twist",
        sender: "Bác chủ vườn B",
        role: "Hộ trồng 500 gốc chè",
        timestamp: "11:00",
        subject: "Trưa nay cho bác mở vòi tràn 8.000L cho nhanh!",
        body: "Ủ rơm rạ mất công quá, bác lớn tuổi rồi làm không xuể. Chú cứ mở van xả tràn vườn bác trước đi, hai vườn cam tính sau!",
        unlockAtStepIndex: 2,
        urgent: true,
      },
    ],
    workbench: {
      kind: "circuit_load_sim",
      title: "Bảng điều phối van tưới 4 ngày khô hạn (Ngưỡng an toàn: 16.500L)",
      subtitle:
        "Chạm chuyển từng khu vườn giữa 'Tưới tràn' và 'Nhỏ giọt / ủ gốc', rồi bấm Chạy mô phỏng xem bể có cạn xuống đáy bùn không.",
      unit: "L",
      hours: ["Ngày 1", "Ngày 2", "Ngày 3", "Ngày 4"],
      branches: [
        { id: "drip", label: "Nhóm Tưới nhỏ giọt / ủ gốc (Tiết kiệm 30%)", maxWatts: 16500, ampLabel: "Ngưỡng an toàn bể: <= 16.500L" },
        { id: "flood", label: "Nhóm Tưới vòi tràn buổi trưa (Tốn nước)", maxWatts: 5000, ampLabel: "Cảnh báo hao hụt mạnh!" },
      ],
      devices: [
        {
          id: "cam_non",
          label: "A. Cam non 100 gốc (nhỏ giọt 4.200L)",
          watts: 4200,
          activeHours: [0, 1, 2, 3],
          defaultBranchId: "flood",
          note: "Rễ nông, lá đã héo rũ — mất nước dễ chết hẳn",
        },
        {
          id: "che_5y",
          label: "B. Chè 5 năm 500 gốc (nhỏ giọt 5.600L)",
          watts: 5600,
          activeHours: [0, 1, 2, 3],
          defaultBranchId: "flood",
          note: "Vừa đốn cành, chịu hạn khá hơn cây con",
        },
        {
          id: "cam_qua",
          label: "C. Cam đậu quả 120 gốc (nhỏ giọt 6.700L)",
          watts: 6700,
          activeHours: [0, 1, 2, 3],
          defaultBranchId: "drip",
          note: "Thiếu nước sẽ rụng sạch quả non cả vụ",
        },
      ],
      twistSummary:
        "Khi đưa cả 3 khu sang chế độ nhỏ giọt/ủ gốc, tổng nước chỉ còn đúng 16.500L — giữ nguyên 1.500L đáy bể mà cứu đủ cả 3 vườn!",
    },
    facets: [
      {
        id: "water_math",
        label: "Tính toán định mức nước & trừ hao hụt hệ thống",
        shortTag: "Tính định mức",
        adjacentCareers: [
          { title: "Kỹ sư thủy lợi / Tưới tiêu tự động", whyMatch: "Chuyên thiết kế hệ thống cấp nước tiết kiệm cho nông nghiệp." },
          { title: "Kỹ thuật viên quản lý vận hành trạm cấp nước", whyMatch: "Cân đối nguồn nước và dự phòng an toàn hạ tầng." },
        ],
      },
      {
        id: "plant_priority",
        label: "Đọc giai đoạn sinh trưởng cây trồng để xếp ưu tiên",
        shortTag: "Hiểu sinh học cây",
        adjacentCareers: [
          { title: "Kỹ sư nông học / Chăm sóc cây ăn quả", whyMatch: "Áp dụng kiến thức sinh lý thực vật vào mùa vụ thực tế." },
          { title: "Kỹ thuật viên vườn ươm giống", whyMatch: "Chăm sóc kỹ giai đoạn cây con nhạy cảm nhất." },
        ],
      },
      {
        id: "persuade_farmers",
        label: "Thuyết phục bà con bỏ thói quen cũ sang cách tiết kiệm",
        shortTag: "Vận động cộng đồng",
        adjacentCareers: [
          { title: "Cán bộ khuyến nông / Điều phối hợp tác xã", whyMatch: "Giỏi giải thích lợi ích thực tế để bà con tin và làm theo." },
          { title: "Tư vấn vật tư nông nghiệp bền vững", whyMatch: "Kết hợp kỹ thuật trồng trọt và giao tiếp gần gũi." },
        ],
      },
      {
        id: "schedule_broadcast",
        label: "Viết lịch tưới rõ số liệu, dễ làm theo ngoài đồi",
        shortTag: "Lập lịch vận hành",
        adjacentCareers: [
          { title: "Điều phối sản xuất nông trại", whyMatch: "Lập kế hoạch nhân công, vật tư và lịch tưới hằng tuần." },
          { title: "Quản lý kho & chuỗi cung ứng nông sản", whyMatch: "Cần sự rõ ràng, đúng hẹn và bám định mức." },
        ],
      },
    ],
    realityCheck: {
      simulatedSlice: "Tính chia 16.500 lít nước bể cho 3 khu vườn và xử lý yêu cầu tưới tràn.",
      offScreenReality: [
        "Ngoài đời, kỹ thuật viên nông lâm phải leo đồi dốc kiểm tra từng van ống bị rò, làm việc dưới nắng mùa khô 38°C.",
        "Thay đổi thói quen canh tác lâu năm của người lớn tuổi cần kiên nhẫn nhiều tuần, không chỉ nói 1 câu là đồng ý ngay.",
      ],
      routineShareNote: "~70% thời gian là kiểm tra định kỳ độ ẩm đất, sửa ống rò rỉ và theo dõi nhật ký mùa vụ.",
      starterIncomeRange: "6–9 triệu/tháng ở hợp tác xã/xã; 11–17 triệu ở nông trại công nghệ cao.",
    },
    voluntaryPullCards: [
      {
        id: "bonus_case",
        title: "Thử thêm tình huống nâng cao",
        subtitle: "Nếu ống chính bị rò mất 800L/ngày thì cứu khu nào trước?",
        badge: "Ca phụ · 2 phút",
        sections: [
          {
            heading: "Ưu tiên sinh tồn của cây trồng",
            lines: [
              "Cây cam non A rễ nông có nguy cơ chết hẳn (mất trắng cây giống + công trồng lại). Cây cam đậu quả C mất nước sẽ mất mùa năm nay. Chè 5 năm B rễ sâu có thể cầm cự lâu nhất.",
              "Vì vậy thứ tự bảo vệ khẩn cấp là: Vá ống ngay → Giữ ẩm A → Cứu quả C → Tưới cầm chừng cho B.",
            ],
          },
        ],
      },
      {
        id: "day_in_life",
        title: "1 ngày thật của kỹ thuật viên nông trại đồi",
        subtitle: "Bắt đầu từ sáng sớm tinh mơ trước khi nắng lên",
        badge: "Người thật · Việc thật",
        sections: [
          {
            heading: "Nhịp công việc theo thời tiết",
            lines: [
              "05:45 — Mở van tưới sáng sớm để giảm bốc hơi, kiểm tra áp lực đường ống.",
              "08:30–11:00 — Đi kiểm tra lá héo, sâu vẽ bùa và ghi nhật ký sinh trưởng từng lô cây.",
              "14:30–17:00 — Hướng dẫn công nhân ủ gốc giữ ẩm, tổng hợp lượng nước và phân bón đã dùng trong ngày.",
            ],
          },
        ],
      },
      {
        id: "salary_path",
        title: "Thu nhập & đường học tại địa phương",
        subtitle: "Lợi thế lớn cho học sinh vùng nông – lâm nghiệp",
        badge: "Lộ trình thật",
        sections: [
          {
            heading: "Con đường học tập",
            lines: [
              "Hệ 9+ / Trung cấp – Cao đẳng: Nông nghiệp công nghệ cao, Lâm nghiệp, Thủy nông.",
              "Hệ THPT → Đại học: Nông học, Bảo vệ thực vật, Quản lý tài nguyên rừng.",
              "Thu nhập tham khảo: 7–10 triệu khởi điểm; 13–20 triệu khi quản lý vùng trồng hoặc kỹ thuật viên farm xuất khẩu.",
            ],
          },
        ],
      },
    ],
  },

  // --------------------------------------------------------------------------
  // 4. KINH_DOANH_DICH_VU — Nhip 4: Van hanh lap 3 ngay (3-Day Cashflow Sim)
  // --------------------------------------------------------------------------
  task_kinh_doanh_du_toan_hoi_trai: {
    taskId: "task_kinh_doanh_du_toan_hoi_trai",
    domainCode: "KINH_DOANH_DICH_VU",
    rhythm: "cycle_studio",
    rhythmLabel: "Vận hành dòng tiền 3 ngày & Tồn kho",
    roleTitle: "Quản lý tài chính & quầy Hội trại",
    shiftMinutes: 20,
    shiftPhases: [
      { label: "Chặng 1 · Soi phí ẩn & Chốt quỹ", time: "08:00" },
      { label: "Chặng 2 · Mô phỏng 3 ngày bán hàng", time: "10:00" },
      { label: "Chặng 3 · Giải trình giữ dự phòng", time: "14:00" },
    ],
    inboxMessages: [
      {
        id: "biz_init",
        sender: "Ban cán sự lớp 9A",
        role: "Ban tổ chức Hội trại 26/3",
        timestamp: "08:00",
        subject: "Quỹ lớp đúng 1.500k — Tuyệt đối không vỡ quỹ!",
        body: "Em rà kỹ phí ship ẩn trong bảng báo giá (phải giữ tối thiểu 10% = 150k dự phòng). Ngoài ra, thử chạy trước quầy nước gây quỹ 3 ngày để tính lượng nhập hàng kẻo ế hỏng nhé.",
        unlockAtStepIndex: 0,
      },
      {
        id: "biz_twist",
        sender: "Bạn Minh (Tổ hậu cần)",
        role: "Phụ trách trang trí trại",
        timestamp: "11:20",
        subject: "Hay lấy luôn 150k dự phòng mua thêm bóng bay & loa?",
        body: "Mấy bạn trong lớp thấy còn dư hơn 150k đang rủ tiêu nốt cho trại hoành tráng. Nhưng chiều mai dự báo có thể mưa hoặc phát sinh thêm nước cho đội văn nghệ đấy!",
        unlockAtStepIndex: 2,
        urgent: true,
      },
    ],
    workbench: {
      kind: "cashflow_3day_sim",
      title: "Mô phỏng 3 ngày vận hành quầy nước gây quỹ (Vốn: 600k)",
      subtitle:
        "Mỗi ngày chọn số ly nhập (vốn 6k/ly) & giá bán, bấm 'Mở cửa bán' để thấy doanh thu, hàng tồn hỏng và tiền mặt còn lại.",
      startingCashK: 600,
      unitCostK: 6,
      minOrderQty: 20,
      maxOrderQty: 90,
      stepQty: 10,
      priceChoicesK: [10, 12, 15],
      days: [
        {
          day: 1,
          title: "Ngày 1 · Nắng đẹp khai mạc",
          weatherNote: "Trời nắng nhẹ, đông học sinh qua lại sân trường.",
          baseDemand: 65,
          sweetPrice: 12,
          spoilRate: 0.5,
          eventAlert: "Khai mạc đông khách! Giá hợp lý 10k–12k sẽ bán rất chạy; đặt 15k khách ngại mua.",
        },
        {
          day: 2,
          title: "Ngày 2 · Biến cố mưa rào buổi sáng!",
          weatherNote: "Mưa bất ngờ từ 08:30–10:30, khách mua nước lạnh giảm gần một nửa.",
          baseDemand: 38,
          sweetPrice: 10,
          spoilRate: 0.7,
          eventAlert: "Biến cố thời tiết: Nếu nhập quá tay như Ngày 1, 70% nước đá pha sẵn bị hỏng cuối ngày!",
        },
        {
          day: 3,
          title: "Ngày 3 · Đối thủ lớp 9B giảm giá 20%!",
          weatherNote: "Trời tạnh đông khách trở lại, nhưng quầy bên cạnh bán rẻ 10k/ly.",
          baseDemand: 58,
          sweetPrice: 10,
          spoilRate: 0.6,
          eventAlert: "Cạnh tranh giá: Giữ giá 15k sẽ mất phần lớn khách; hạ 10k–12k và nhập vừa sức để bảo toàn lãi.",
        },
      ],
    },
    facets: [
      {
        id: "spot_hidden_cost",
        label: "Soi phí ẩn trong báo giá & tính chi phí thực tế",
        shortTag: "Soi chi phí ẩn",
        adjacentCareers: [
          { title: "Nhân viên thu mua (Procurement) / Kế toán chi phí", whyMatch: "Nhạy bén với đơn giá thực, điều khoản giao hàng và tiết kiệm ngân sách." },
          { title: "Kiểm toán nội bộ", whyMatch: "Rà soát sai lệch số liệu tài chính chặt chẽ." },
        ],
      },
      {
        id: "cashflow_loop",
        label: "Điều chỉnh lượng nhập & giá bán qua 3 ngày biến động",
        shortTag: "Xoay vòng vốn",
        adjacentCareers: [
          { title: "Quản lý cửa hàng / Kinh doanh bán lẻ", whyMatch: "Thích cảm giác điều chỉnh hàng tồn, giá bán theo thời tiết và đối thủ." },
          { title: "Chuyên viên vận hành chuỗi cung ứng", whyMatch: "Dự báo nhu cầu để không thiếu hàng cũng không tồn hỏng." },
        ],
      },
      {
        id: "protect_reserve",
        label: "Giữ kỷ luật quỹ dự phòng trước sức ép tiêu thêm",
        shortTag: "Quản trị rủi ro",
        adjacentCareers: [
          { title: "Chuyên viên quản trị tài chính / Ngân hàng", whyMatch: "Biết giữ vùng an toàn tiền mặt trước bất trắc." },
          { title: "Quản lý dự án (PM)", whyMatch: "Kiểm soát ngân sách dự án không vượt trần." },
        ],
      },
      {
        id: "transparent_pitch",
        label: "Giải trình minh bạch bảng tiền để cả tập thể đồng thuận",
        shortTag: "Thuyết phục minh bạch",
        adjacentCareers: [
          { title: "Tư vấn kinh doanh / Quản lý hợp tác xã", whyMatch: "Biến con số tài chính thành phương án dễ hiểu cho mọi người." },
          { title: "Tổ chức sự kiện", whyMatch: "Vừa tính chi phí sát sao vừa điều phối nhu cầu của nhiều nhóm." },
        ],
      },
    ],
    realityCheck: {
      simulatedSlice: "Soi phí ẩn báo giá, chạy thử 3 ngày vốn/tồn kho và bảo vệ quỹ dự phòng.",
      offScreenReality: [
        "Ngoài đời, kinh doanh không chỉ là ngồi tính lãi trên bảng mà còn là dậy sớm lấy hàng, kiểm kho, đối mặt ngày ế ẩm lỗ vốn thật bằng tiền túi.",
        "Áp lực thu hồi công nợ, hóa đơn thuế và xử lý khách phàn nàn diễn ra hằng ngày.",
        "~70% thời gian của người làm tài chính/vận hành là nhập sổ thu chi, đối chiếu hóa đơn và kiểm đếm tồn kho lặp đi lặp lại.",
      ],
      routineShareNote: "~70% công việc là kiểm kê kho, đối chiếu hóa đơn, cập nhật sổ thu-chi và làm việc với nhà cung cấp.",
      starterIncomeRange: "6–9 triệu/tháng (kế toán/vận hành cửa hàng mới vào); thu nhập kinh doanh tự do biến động mạnh theo mùa.",
    },
    voluntaryPullCards: [
      {
        id: "bonus_case",
        title: "Thử thêm tình huống nâng cao",
        subtitle: "Bán rẻ đông khách nhưng sao cuối tháng vẫn hết tiền mặt?",
        badge: "Ca phụ · 2 phút",
        sections: [
          {
            heading: "Bẫy biên lợi nhuận mỏng & hàng tồn hỏng",
            lines: [
              "Nếu giá vốn 6k, bán 10k thì lãi gộp 4k/ly. Chỉ cần nhập dư 20 ly bị hỏng cuối ngày (mất 120k tiền vốn), bạn phải bán tới 30 ly ngày hôm sau mới hòa lại vốn phần đổ đi!",
              "Đó là lý do người làm kinh doanh thật luôn sợ 'tồn kho hỏng' hơn cả sợ 'bán hơi sớm hết hàng'.",
            ],
          },
        ],
      },
      {
        id: "day_in_life",
        title: "1 ngày thật của quản lý cửa hàng / kế toán vận hành",
        subtitle: "Tiền vào – tiền ra – kiểm kho từng đồng",
        badge: "Người thật · Việc thật",
        sections: [
          {
            heading: "Nhịp làm việc thực tế",
            lines: [
              "07:30 — Nhận hàng từ nhà cung cấp, kiểm đếm số lượng và chất lượng trước khi ký biên bản.",
              "09:00–16:00 — Theo dõi doanh thu theo khung giờ, xử lý đổi trả/khuyến mãi nếu trời mưa vắng khách.",
              "17:30 — Đóng két, đối chiếu tiền mặt + chuyển khoản với sổ bán hàng. Lệch 50.000đ cũng phải rà lại từng hóa đơn.",
            ],
          },
        ],
      },
      {
        id: "salary_path",
        title: "Thu nhập & đường học tại địa phương",
        subtitle: "Rộng cửa ở cả doanh nghiệp địa phương lẫn tự khởi nghiệp nhỏ",
        badge: "Lộ trình thật",
        sections: [
          {
            heading: "Lộ trình học tập",
            lines: [
              "Hệ 9+ / Trung cấp – Cao đẳng (2–3 năm): Kế toán doanh nghiệp, Quản trị bán hàng, Logistics – Kho vận.",
              "Hệ THPT → Đại học (4 năm): Tài chính – Kế toán, Quản trị kinh doanh, Thương mại điện tử.",
              "Thu nhập tham khảo: 7–10 triệu khởi điểm; 13–22 triệu khi lên kế toán tổng hợp hoặc quản lý cửa hàng/chuỗi.",
            ],
          },
        ],
      },
    ],
  },

  // --------------------------------------------------------------------------
  // 5. SUC_KHOE_CONG_DONG (academic_only) — Nhip 3: Hoi thoai Con nguoi (ZERO puzzle!)
  // --------------------------------------------------------------------------
  task_suc_khoe_phong_y_te: {
    taskId: "task_suc_khoe_phong_y_te",
    domainCode: "SUC_KHOE_CONG_DONG",
    rhythm: "human_dialogue",
    rhythmLabel: "Lắng nghe & Hội thoại áp lực cảm xúc",
    roleTitle: "Trợ lý ca trực Phòng Y tế trường",
    shiftMinutes: 20,
    shiftPhases: [
      { label: "Chặng 1 · Sàng lọc 4 ca lúc 10:15", time: "10:15" },
      { label: "Chặng 2 · Biến cố tin nhắn phụ huynh", time: "10:16" },
      { label: "Chặng 3 · Bàn giao SBAR chuẩn y khoa", time: "10:25" },
    ],
    inboxMessages: [
      {
        id: "health_init",
        sender: "Cô Hoa",
        role: "Nhân viên Y tế trường",
        timestamp: "10:15",
        subject: "4 học sinh vào phòng cùng lúc — Sàng lọc ưu tiên ngay!",
        body: "Cô đang gọi xe hỗ trợ ở phòng hiệu bộ 3 phút. Em kiểm tra kỹ sinh hiệu (nhiệt độ, mạch, biểu hiện hô hấp) của 4 ca, tuyệt đối không tự ý cho uống thuốc nhé.",
        unlockAtStepIndex: 0,
      },
      {
        id: "health_twist",
        sender: "Mẹ bạn Hùng (Ca C)",
        role: "Tin nhắn Zalo phụ huynh",
        timestamp: "10:16",
        subject: "Khẩn: Cho cháu uống ngay 1 viên hạ sốt giảm đau giúp chị!",
        body: "Chị đang bận họp ở huyện không về ngay được, Hùng sốt 38,2°C hay co giật lắm (chị lo quá), phòng y tế cho cháu uống ngay 1 viên thuốc giảm đau hạ sốt đi rồi chiều chị đón!",
        unlockAtStepIndex: 2,
        urgent: true,
      },
    ],
    workbench: {
      kind: "dialogue_sim",
      title: "Hội thoại ca trực: Hỏi thăm & Hạ nhiệt phụ huynh (3 lượt)",
      subtitle:
        "Không phải trò chơi đúng/sai. Hãy chọn cách trò chuyện thật để cảm nhận áp lực giữ bình tĩnh, đồng cảm nhưng không phá ranh giới an toàn y khoa.",
      gaugeALabel: "Sự yên tâm của phụ huynh / học sinh",
      gaugeBLabel: "An toàn & chuẩn mực y khoa",
      initialGaugeA: 45,
      initialGaugeB: 80,
      turns: [
        {
          id: "t1_ca_a",
          speaker: "Bạn An (Ca A · Đang thở rít, môi hơi tím)",
          role: "Học sinh lớp 8",
          message: "Em... em khó thở quá, ngực tức sau khi chạy bền, đầu hơi choáng...",
          options: [
            {
              id: "t1_calm",
              label: "Nói chậm, trấn an em ngồi tựa lưng nơi thoáng và gọi ngay cô Y tế + chuẩn bị báo cấp cứu.",
              reply: "An gật đầu nhẹ, bớt hoảng hơn khi thấy có người bình tĩnh ở sát bên và gọi người lớn ngay.",
              gaugeADelta: 20,
              gaugeBDelta: 15,
              toneNote: "Giữ bình tĩnh giúp người bệnh đỡ hoảng loạn (hoảng sẽ làm nhịp thở nhanh hơn).",
            },
            {
              id: "t1_rush",
              label: "Hỏi dồn dập 'Em ăn gì sáng nay? Có hay bị không? Đứng dậy đi lại xem đỡ không?'",
              reply: "An lắc đầu mệt mỏi, càng thở gấp hơn vì không nói nổi thành câu dài.",
              gaugeADelta: -15,
              gaugeBDelta: -20,
              toneNote: "Người đang khó thở không nên bị hỏi dồn hoặc ép đứng dậy vận động.",
            },
          ],
        },
        {
          id: "t2_mom_pressure",
          speaker: "Mẹ bạn Hùng (Ca C · Đang sốt 38,2°C)",
          role: "Phụ huynh nhắn tin gấp",
          message: "Sao phòng y tế chậm thế? Cháu sốt 38,2°C rồi, chị đã đồng ý qua tin nhắn, cứ cho uống viên hạ sốt đi có sao đâu!",
          options: [
            {
              id: "t2_empathy_firm",
              label: "Thể hiện hiểu nỗi lo của mẹ, báo Hùng đang tỉnh táo và được chườm ấm theo dõi, nhưng giải thích rõ phòng y tế không được tự cấp thuốc qua tin nhắn khi chưa rõ tiền sử dị ứng.",
              reply: "Mẹ Hùng dịu giọng: 'Chị lo quá nên nóng ruột. Cảm ơn em theo dõi sát cháu, chị gọi bố cháu qua đón đi khám ngay.'",
              gaugeADelta: 25,
              gaugeBDelta: 10,
              toneNote: "Đồng cảm trước + giữ ranh giới chuyên môn rõ ràng là kỹ năng cốt lõi của ngành Y tế.",
            },
            {
              id: "t2_cold",
              label: "Trả lời cộc lốc: 'Quy định không cho uống thuốc đâu ạ, chị tự về mà đón.'",
              reply: "Mẹ Hùng bực bội nhắn lại liên tục, khiến không khí phòng y tế thêm căng thẳng.",
              gaugeADelta: -25,
              gaugeBDelta: 0,
              toneNote: "Đúng quy định nhưng thiếu đồng cảm dễ làm người nhà mất bình tĩnh.",
            },
            {
              id: "t2_yield",
              label: "Chiều ý mẹ cho Hùng uống nửa viên hạ sốt cho mẹ yên tâm.",
              reply: "Hùng chợt nhớ ra: 'Ơ hình như năm ngoái em uống thuốc này bị nổi mẩn đỏ khắp người...'",
              gaugeADelta: 5,
              gaugeBDelta: -45,
              toneNote: "CẢNH BÁO: Phá vỡ ranh giới an toàn thuốc có thể gây sốc phản vệ nguy hiểm!",
            },
          ],
        },
        {
          id: "t3_ca_d",
          speaker: "Bạn Nam (Ca D · Trầy nhẹ đầu gối)",
          role: "Đang sốt ruột chờ",
          message: "Anh/chị ơi băng đầu gối cho em trước đi, em còn ra đá tiếp trận bóng lớp!",
          options: [
            {
              id: "t3_explain",
              label: "Mỉm cười giải thích ngắn: 'Bạn kia đang khó thở cần xử lý trước 3 phút, em ngồi nghỉ chườm sạch rồi tới lượt em ngay nhé.'",
              reply: "Nam gật đầu ngồi chờ trật tự, không còn chen ngang nữa.",
              gaugeADelta: 15,
              gaugeBDelta: 5,
              toneNote: "Giao tiếp rõ ràng giúp giảm bức xúc khi phân loại ưu tiên (triage).",
            },
            {
              id: "t3_ignore",
              label: "Quát Nam ra ngoài chờ, không giải thích.",
              reply: "Nam phụng phịu bỏ về lớp không rửa vết trầy.",
              gaugeADelta: -15,
              gaugeBDelta: -5,
              toneNote: "Giải thích 1 câu ngắn hiệu quả hơn ra lệnh khi trực đông người.",
            },
          ],
        },
      ],
    },
    facets: [
      {
        id: "triage_signs",
        label: "Đọc nhanh sinh hiệu & phát hiện dấu hiệu cờ đỏ nguy hiểm",
        shortTag: "Nhận diện cờ đỏ",
        adjacentCareers: [
          { title: "Bác sĩ cấp cứu / Điều dưỡng hồi sức", whyMatch: "Nhạy bén với dấu hiệu sinh tồn và quyết định thứ tự ưu tiên chuẩn." },
          { title: "Kỹ thuật viên xét nghiệm / Chẩn đoán hình ảnh", whyMatch: "Đọc chỉ số y khoa chính xác nhưng ít chịu áp lực giao tiếp đám đông." },
        ],
      },
      {
        id: "calm_empathy",
        label: "Giữ bình tĩnh & xoa dịu học sinh, phụ huynh đang hoảng loạn",
        shortTag: "Đồng cảm dưới áp lực",
        adjacentCareers: [
          { title: "Điều dưỡng đa khoa / Y tế học đường", whyMatch: "Kết hợp chuyên môn chăm sóc với khả năng trấn an người bệnh." },
          { title: "Chuyên viên tâm lý sức khỏe / Công tác xã hội bệnh viện", whyMatch: "Nâng đỡ tinh thần cho bệnh nhân và gia đình." },
        ],
      },
      {
        id: "safety_boundary",
        label: "Kiên quyết giữ ranh giới an toàn thuốc không thỏa hiệp",
        shortTag: "Kỷ luật an toàn",
        adjacentCareers: [
          { title: "Dược sĩ lâm sàng / Kiểm nghiệm dược phẩm", whyMatch: "Đặt độ chính xác liều lượng và chống chỉ định lên hàng đầu." },
          { title: "Quản lý chất lượng bệnh viện", whyMatch: "Bảo vệ quy trình an toàn người bệnh không sai sót." },
        ],
      },
      {
        id: "sbar_handover",
        label: "Ghi phiếu bàn giao SBAR ngắn gọn, không bỏ sót chi tiết",
        shortTag: "Bàn giao chuẩn y khoa",
        adjacentCareers: [
          { title: "Y tế công cộng / Điều phối dịch tễ", whyMatch: "Tổng hợp hồ sơ sức khỏe rõ ràng, có hệ thống." },
          { title: "Thư ký y khoa / Quản trị hồ sơ bệnh án", whyMatch: "Cẩn trọng với thông tin y tế và hỗ trợ bác sĩ vận hành trơn tru." },
        ],
      },
    ],
    realityCheck: {
      simulatedSlice: "Sàng lọc 4 ca, trò chuyện trấn an phụ huynh và ghi phiếu bàn giao SBAR.",
      offScreenReality: [
        "Ngành Y tế bắt buộc học THPT → Cao đẳng/Đại học (không có hệ học nghề thẳng sau lớp 9), thời gian học dài 4–6 năm và học suốt đời.",
        "Ngoài đời phải trực đêm, tiếp xúc trực tiếp với máu, vết thương, mùi bệnh viện và chịu áp lực cảm xúc rất lớn từ gia đình người bệnh.",
        "Khoảng 65% thời gian làm việc là đo sinh hiệu định kỳ, cập nhật bệnh án tỉ mỉ và theo dõi các ca nhẹ lặp lại hằng ngày.",
      ],
      routineShareNote: "~65–70% ca trực là ghi chép hồ sơ, kiểm tra sinh hiệu định kỳ và tư vấn chăm sóc lặp lại.",
      starterIncomeRange: "7–11 triệu/tháng (điều dưỡng/y sĩ mới ra trường); tăng theo thâm niên, trực đêm và chuyên khoa.",
    },
    voluntaryPullCards: [
      {
        id: "bonus_case",
        title: "Thử thêm tình huống nâng cao",
        subtitle: "Tại sao Ca B (ngất nhẹ sau chào cờ) vẫn cần nằm theo dõi dù đã tỉnh?",
        badge: "Ca phụ · 2 phút",
        sections: [
          {
            heading: "Nguyên tắc không thả về lớp quá sớm",
            lines: [
              "Học sinh ngất do đứng nắng hoặc hạ đường huyết có thể tỉnh lại sau 2 phút, nhưng nếu cho đứng dậy đi ngay dễ tụt huyết áp ngất lại lần 2 và đập đầu nguy hiểm.",
              "Quy trình chuẩn: Cho nằm đầu thấp chân hơi cao ở nơi thoáng, kiểm tra lại mạch/nhịp thở sau 10–15 phút và báo giáo viên + phụ huynh.",
            ],
          },
        ],
      },
      {
        id: "day_in_life",
        title: "1 ngày thật của điều dưỡng / nhân viên y tế",
        subtitle: "Không chỉ có những phút cấp cứu kịch tính",
        badge: "Người thật · Việc thật",
        sections: [
          {
            heading: "Nhịp ca trực thực tế",
            lines: [
              "07:00 — Giao ban đầu ca, kiểm tra tủ thuốc cấp cứu, hạn dùng và nhiệt độ tủ bảo quản vắc-xin.",
              "08:00–11:30 — Đo nhiệt độ, huyết áp, phát thuốc đúng toa, thay băng và ghi hồ sơ cho từng người bệnh.",
              "13:30–17:00 — Tư vấn dinh dưỡng/vệ sinh phòng bệnh, xử lý các ca phát sinh và bàn giao SBAR cho ca sau.",
            ],
          },
        ],
      },
      {
        id: "salary_path",
        title: "Lộ trình bắt buộc & thu nhập ngành Y tế",
        subtitle: "Lưu ý quan trọng: Nhóm ngành khóa cứng hệ THPT + CĐ/ĐH",
        badge: "Lộ trình thật",
        sections: [
          {
            heading: "Bắt buộc hoàn thành THPT",
            lines: [
              "Không có hệ nghề 9+ cho khám chữa bệnh. Cần hoàn thành THPT (chú trọng Sinh – Hóa – Toán).",
              "Cao đẳng Điều dưỡng / Dược / Xét nghiệm (3 năm) hoặc Đại học Y khoa / Dược / Y tế công cộng (4–6 năm + thực hành chứng chỉ hành nghề).",
              "Thu nhập khởi điểm: 7–11 triệu tại bệnh viện công/trạm y tế; cao hơn ở bệnh viện tư hoặc bác sĩ chuyên khoa sau 5–8 năm.",
            ],
          },
        ],
      },
    ],
  },

  // --------------------------------------------------------------------------
  // 6. NGHE_THUAT_SANG_TAO — Nhip 4: Studio dan trang & Photocopy 1-bit
  // --------------------------------------------------------------------------
  task_nghe_thuat_to_roi_den_trang: {
    taskId: "task_nghe_thuat_to_roi_den_trang",
    domainCode: "NGHE_THUAT_SANG_TAO",
    rhythm: "cycle_studio",
    rhythmLabel: "Dàn trang thực tế & Kiểm định bản in",
    roleTitle: "Nhân viên thiết kế & chế bản in ấn",
    shiftMinutes: 18,
    shiftPhases: [
      { label: "Chặng 1 · Bắt lỗi bản nháp", time: "09:00" },
      { label: "Chặng 2 · Biến cố đổi địa điểm sát giờ in", time: "10:15" },
      { label: "Chặng 3 · Chốt bản in Photocopy", time: "11:00" },
    ],
    inboxMessages: [
      {
        id: "art_init",
        sender: "CLB Sách trường",
        role: "Nhóm tổ chức Ngày hội Đổi sách",
        timestamp: "09:00",
        subject: "Nhờ sửa gấp tờ rơi trước khi mang đi in photo 200 tờ!",
        body: "Trường chỉ có máy photocopy đen trắng nên bản màu vàng-xanh cũ in ra bị mờ tịt. Em chỉnh lại bố cục trên bàn dàn trang rồi bật chế độ xem Photocopy kiểm tra giúp CLB nhé.",
        unlockAtStepIndex: 0,
      },
      {
        id: "art_twist",
        sender: "Cô Tổng phụ trách",
        role: "Ban giám hiệu duyệt nội dung",
        timestamp: "10:15",
        subject: "Khẩn: Đổi sang Nhà đa năng & thêm 1 dòng lưu ý bắt buộc!",
        body: "Sân trường sáng thứ Bảy có thể mưa nên chuyển vào Nhà đa năng, bắt đầu sớm hơn lúc 07:30 và thêm dòng 'Mang tối đa 3 cuốn sách sạch, không rách bìa'. Em sửa lại mà vẫn phải đọc rõ từ xa 1 mét nhé!",
        unlockAtStepIndex: 2,
        urgent: true,
      },
    ],
    workbench: {
      kind: "print_studio_sim",
      title: "Bàn dàn trang tờ rơi A4 + Bộ lọc Photocopy đen trắng thật",
      subtitle:
        "Chạm đổi độ tương phản, thứ tự tiêu đề và độ gọn chữ, rồi bật công tắc 'Xem thử máy Photocopy đen trắng' để tự kiểm chứng khả năng đọc.",
      headlineText: "NGÀY HỘI ĐỔI SÁCH CŨ",
      eventTimeOriginal: "08:00 Thứ Bảy · Sân trường",
      eventTimeTwist: "07:30 Thứ Bảy · Nhà đa năng (đã cập nhật!) · Tối đa 3 cuốn sạch",
      requiredChecklist: [
        "Đủ độ tương phản khi in photocopy đen trắng (không dùng chữ vàng nhạt trên nền trắng)",
        "Tiêu đề + Thời gian/Địa điểm nổi bật ở 1/3 trên để đọc được từ xa 1 mét",
        "Nội dung gọn <= 4 gạch đầu dòng, có khoảng trắng thoáng mắt",
      ],
    },
    facets: [
      {
        id: "visual_hierarchy",
        label: "Sắp xếp phân cấp thị giác để nhìn 3 giây là hiểu ngay",
        shortTag: "Phân cấp thị giác",
        adjacentCareers: [
          { title: "Thiết kế đồ họa / UI-UX sản phẩm số", whyMatch: "Tổ chức thông tin rõ ràng, dẫn mắt người xem tự nhiên." },
          { title: "Thiết kế slide thuyết trình / Infographic", whyMatch: "Biến văn bản dài thành bố cục trực quan dễ nhớ." },
        ],
      },
      {
        id: "print_craft",
        label: "Kiểm định bản in photocopy & sửa lỗi kỹ thuật chế bản",
        shortTag: "Kỹ thuật in ấn",
        adjacentCareers: [
          { title: "Kỹ thuật viên chế bản & vận hành xưởng in", whyMatch: "Chú trọng độ nét, lề cắt, độ tương phản thực tế khi ra giấy." },
          { title: "Thiết kế bao bì sản phẩm địa phương", whyMatch: "Vừa cần thẩm mỹ vừa bám sát vật liệu và chi phí in thật." },
        ],
      },
      {
        id: "adapt_brief",
        label: "Sửa bản thiết kế nhanh khi khách đổi yêu cầu phút chót",
        shortTag: "Xử lý sửa brief",
        adjacentCareers: [
          { title: "Chuyên viên truyền thông sự kiện / Content", whyMatch: "Linh hoạt cập nhật thông tin chuẩn xác sát giờ chạy chương trình." },
          { title: "Dựng video / Hậu kỳ nội dung", whyMatch: "Thường xuyên chỉnh sửa nhanh nhiều phiên bản theo góp ý." },
        ],
      },
      {
        id: "copy_edit",
        label: "Cắt gọn câu chữ rườm rà thành thông điệp ngắn sắc nét",
        shortTag: "Biên tập chữ gọn",
        adjacentCareers: [
          { title: "Người viết nội dung (Copywriter) / Truyền thông", whyMatch: "Giỏi cô đọng ý chính đúng đối tượng đọc." },
          { title: "Biên tập viên xuất bản / Báo chí học đường", whyMatch: "Chăm chút từng câu chữ và lỗi chính tả." },
        ],
      },
    ],
    realityCheck: {
      simulatedSlice: "Sửa bố cục tờ rơi, bật bộ lọc photocopy đen trắng và rút gọn nội dung theo yêu cầu mới.",
      offScreenReality: [
        "Ngoài đời, người làm thiết kế không được vẽ theo ý thích cá nhân — 80% thời gian là làm theo yêu cầu khách hàng và sửa đi sửa lại 4–5 lần ('sửa chữ to lên tí, đổi màu lại như bản cũ').",
        "Ngồi máy tính lâu dễ mỏi mắt, đau lưng và thường xuyên gặp deadline gấp sát giờ in/đăng bài.",
        "Phần việc lặp lại chiếm đa số: căn lề, đổi kích thước cho nhiều khổ giấy/ảnh, kiểm tra lỗi chính tả từng dòng.",
      ],
      routineShareNote: "~70% công việc thiết kế là chỉnh sửa theo góp ý khách hàng, căn chỉnh lưới và kiểm tra lỗi file in.",
      starterIncomeRange: "7–10 triệu/tháng (thiết kế/chế bản mới vào nghề); 13–25 triệu khi làm chuyên sâu thương hiệu hoặc UI/UX.",
    },
    voluntaryPullCards: [
      {
        id: "bonus_case",
        title: "Thử thêm tình huống nâng cao",
        subtitle: "Vì sao ảnh chụp màu rất đẹp trên điện thoại lại biến thành mảng đen xì khi photo?",
        badge: "Ca phụ · 2 phút",
        sections: [
          {
            heading: "Độ sáng (Luminance) khác với Màu sắc (Hue)",
            lines: [
              "Màu đỏ đậm và xanh dương đậm đứng cạnh nhau trên màn hình rất nổi, nhưng khi chuyển sang đen trắng cả hai đều có độ tối gần như nhau → in photo ra dính liền thành một mảng xám đen không đọc được chữ!",
              "Mẹo nhà nghề: Luôn chuyển bản thiết kế sang chế độ đen trắng (Grayscale) để kiểm tra độ tương phản sáng–tối trước khi chốt.",
            ],
          },
        ],
      },
      {
        id: "day_in_life",
        title: "1 ngày thật của nhân viên thiết kế đồ họa / in ấn",
        subtitle: "Phía sau một tấm áp-phích nhìn tưởng rất đơn giản",
        badge: "Người thật · Việc thật",
        sections: [
          {
            heading: "Một ngày điển hình tại tiệm in / phòng truyền thông",
            lines: [
              "08:00 — Nhận yêu cầu mới, hỏi kỹ kích thước in, ngân sách và đối tượng xem (tránh làm xong mới biết in đen trắng).",
              "09:00–11:30 — Phác thảo 2 phương án bố cục, sắp chữ, căn lề và gửi khách duyệt.",
              "14:00–17:00 — Sửa theo 3 lượt góp ý của khách, rà lỗi chính tả, xuất file in chuẩn độ phân giải và in thử 1 bản kiểm tra màu.",
            ],
          },
        ],
      },
      {
        id: "salary_path",
        title: "Thu nhập & đường học tại địa phương",
        subtitle: "Có thể bắt đầu từ kỹ năng thực hành + bộ sản phẩm mẫu (portfolio)",
        badge: "Lộ trình thật",
        sections: [
          {
            heading: "Lộ trình vào nghề",
            lines: [
              "Hệ 9+ / Trung cấp – Cao đẳng (2–3 năm): Thiết kế đồ họa, Công nghệ in ấn – chế bản, Truyền thông đa phương tiện.",
              "Hệ THPT → Đại học (4 năm): Thiết kế đồ họa, Mỹ thuật ứng dụng, Thiết kế sản phẩm số.",
              "Thu nhập tham khảo: 7–10 triệu khởi điểm tại xưởng in/công ty địa phương; có thể làm thêm thiết kế từ xa nếu vững tay nghề.",
            ],
          },
        ],
      },
    ],
  },

  // --------------------------------------------------------------------------
  // 7. XA_HOI_GIAO_DUC_NHAN_VAN (academic_only) — Nhip 3: Hoi thoai Hoa giai
  // --------------------------------------------------------------------------
  task_xa_hoi_hoa_giai_san: {
    taskId: "task_xa_hoi_hoa_giai_san",
    domainCode: "XA_HOI_GIAO_DUC_NHAN_VAN",
    rhythm: "human_dialogue",
    rhythmLabel: "Lắng nghe & Hòa giải nhiều lượt",
    roleTitle: "Điều phối viên hoạt động học sinh",
    shiftMinutes: 18,
    shiftPhases: [
      { label: "Chặng 1 · Nghe hai bên & Soi sổ", time: "16:15" },
      { label: "Chặng 2 · Biến cố trời chuyển mưa", time: "16:28" },
      { label: "Chặng 3 · Chốt thỏa thuận giữ hòa khí", time: "16:35" },
    ],
    inboxMessages: [
      {
        id: "soc_init",
        sender: "Thầy Bí thư Đoàn trường",
        role: "Phụ trách hoạt động ngoại khóa",
        timestamp: "16:15",
        subject: "Đội bóng 9B và nhóm nhảy 8A đang cãi to ngoài sân!",
        body: "Hai nhóm đều nói mình có quyền dùng sân Thứ Tư 16:30–17:30. Em xuống lắng nghe từng bên, đối chiếu Sổ bác bảo vệ và tìm cách điều phối công bằng giúp thầy nhé.",
        unlockAtStepIndex: 0,
      },
      {
        id: "soc_twist",
        sender: "Bác Bảo vệ trường",
        role: "Phụ trách sân đa năng",
        timestamp: "16:28",
        subject: "Khẩn: Trời kéo mây đen, 17:20 có thể mưa dông!",
        body: "Nếu cứ đôi co thêm 10 phút nữa thì chẳng đội nào tập được đâu! Cả hai nhóm chỉ còn khoảng 45 phút khô ráo thôi — hai bên lại đang giận nhau không chịu nhường.",
        unlockAtStepIndex: 2,
        urgent: true,
      },
    ],
    workbench: {
      kind: "dialogue_sim",
      title: "Phòng hòa giải: Đối thoại 3 lượt với 9B & 8A",
      subtitle:
        "Không có mẹo giải đố — mỗi lời bạn nói sẽ trực tiếp làm tăng hoặc giảm thiện chí hợp tác của hai bên đang nóng nảy.",
      gaugeALabel: "Thiện chí đội bóng 9B (Minh)",
      gaugeBLabel: "Thiện chí nhóm nhảy 8A (Vy)",
      initialGaugeA: 35,
      initialGaugeB: 35,
      turns: [
        {
          id: "m1_open",
          speaker: "Minh (9B) & Vy (8A) cùng nói xen nhau",
          role: "Đang tranh cãi gắt",
          message: "Minh: 'Tụi em đá ở đây cả tháng rồi!' — Vy: 'Bọn em đã đăng ký sổ bảo vệ trước, anh chị đừng bắt nạt lớp dưới!'",
          options: [
            {
              id: "m1_neutral",
              label: "Dừng cả hai nhẹ nhàng: 'Mình thấy cả hai đội đều cần tập cho giải/hội diễn tuần này. Cho mỗi nhóm 1 phút nói hết rồi mình cùng mở sổ bác bảo vệ xem nhé.'",
              reply: "Cả Minh và Vy đều hạ giọng, không còn nói đè lên nhau nữa.",
              gaugeADelta: 25,
              gaugeBDelta: 25,
              toneNote: "Công nhận mục tiêu chính đáng của cả hai bên giúp hạ nhiệt ngay lập tức.",
            },
            {
              id: "m1_scold",
              label: "Quát lớn: 'Cả hai đội im hết! Cãi nhau thế này thì nghỉ tập cả đôi đi!'",
              reply: "Minh bực bội đá trái bóng ra góc sân, Vy cũng khoanh tay khó chịu.",
              gaugeADelta: -15,
              gaugeBDelta: -15,
              toneNote: "Dùng quyền lực dọa dẫm thường khiến cả hai bên chống đối ngầm.",
            },
            {
              id: "m1_side_9b",
              label: "Nói với Vy: 'Anh chị lớp 9 sắp thi giải rồi, lớp 8 nhường hôm nay đi.'",
              reply: "Vy bật khóc ấm ức: 'Thế tụi em đăng ký đúng quy định làm gì cho mất công!'",
              gaugeADelta: 10,
              gaugeBDelta: -30,
              toneNote: "Thiên vị trước khi nghe đủ dữ kiện làm mất hoàn toàn uy tín người hòa giải.",
            },
          ],
        },
        {
          id: "m2_fact",
          speaker: "Bác Bảo vệ mở sổ trực",
          role: "Dữ kiện khách quan",
          message: "Sổ ghi rõ: Nhóm nhảy 8A đã đăng ký 16:30–17:30 từ sáng Thứ Hai. Đội bóng 9B chưa ghi sổ nhưng đúng là tuần trước đá vào giờ này.",
          options: [
            {
              id: "m2_fact_fair",
              label: "Nêu rõ dữ kiện sổ mà không đổ lỗi: 'Theo quy định trường, 8A đã đăng ký trước nên có quyền ưu tiên hôm nay. Tuy nhiên 9B cũng cần khởi động, mình bàn cách chia sân hoặc chia giờ nhé.'",
              reply: "Minh dịu lại: 'Tại tụi em quên ghi sổ thật... Nếu có chỗ khởi động 20 phút thì tụi em cũng đỡ.' Vy gật đầu: 'Nhóm em cần mặt sân phẳng 30 phút ráp đội hình thôi.'",
              gaugeADelta: 20,
              gaugeBDelta: 25,
              toneNote: "Bám vào quy định chung thay vì chỉ trích cá nhân mở ra cửa thương lượng.",
            },
            {
              id: "m2_blame",
              label: "Chỉ mặt Minh: 'Đấy nhé, 9B sai hoàn toàn vì không chịu ghi sổ, tự rút kinh nghiệm đi!'",
              reply: "Minh đỏ mặt xấu hổ trước cả đội bóng và tuyên bố không cần tập chung nữa.",
              gaugeADelta: -25,
              gaugeBDelta: 10,
              toneNote: "Làm một bên mất thể diện trước đám đông sẽ phá hỏng hòa khí lâu dài.",
            },
          ],
        },
        {
          id: "m3_rain_twist",
          speaker: "Vy (8A) nhìn lên trời mây đen",
          role: "Biến cố thời tiết lúc 16:30",
          message: "Trời sắp mưa rồi, nếu chia giờ thì đội sau sợ dính mưa không kịp tập!",
          options: [
            {
              id: "m3_split_space",
              label: "Đề xuất chia không gian song song 40 phút: 8A dùng 1/3 sân phía hành lang (có loa nhỏ, gần mái che), 9B tập chuyền bóng nhẹ ở 2/3 sân còn lại (cấm sút mạnh về phía 8A), và hẹn 9B đăng ký sổ cho Thứ Sáu.",
              reply: "Cả Minh và Vy đều đồng ý bắt tay: vừa giữ an toàn, vừa kịp tập trước khi mưa!",
              gaugeADelta: 20,
              gaugeBDelta: 20,
              toneNote: "Giải pháp khả thi theo ràng buộc thực tế (an toàn + thời tiết + quy định).",
            },
            {
              id: "m3_coin",
              label: "Tung đồng xu xem đội nào thắng lấy cả sân 40 phút.",
              reply: "Đội thua ấm ức ra về, mâu thuẫn chưa được giải quyết gốc rễ.",
              gaugeADelta: -10,
              gaugeBDelta: -10,
              toneNote: "May rủi không phải hòa giải chuyên nghiệp và bỏ qua quy định đã đăng ký.",
            },
          ],
        },
      ],
    },
    facets: [
      {
        id: "deep_listening",
        label: "Kiên nhẫn lắng nghe cả hai phía đang bức xúc mà không cắt lời",
        shortTag: "Lắng nghe công tâm",
        adjacentCareers: [
          { title: "Chuyên viên tham vấn học đường / Tâm lý học", whyMatch: "Tạo không gian an toàn để mọi người nói thật cảm xúc." },
          { title: "Nhân viên công tác xã hội", whyMatch: "Đồng hành tháo gỡ xung đột gia đình và cộng đồng." },
        ],
      },
      {
        id: "objective_rule",
        label: "Đối chiếu nội quy & dữ kiện khách quan để không thiên vị",
        shortTag: "Công bằng theo luật",
        adjacentCareers: [
          { title: "Luật sư hòa giải / Pháp chế", whyMatch: "Giải quyết tranh chấp dựa trên chứng cứ và quy định minh bạch." },
          { title: "Chuyên viên Nhân sự (HR)", whyMatch: "Xử lý quy chế nội bộ và hài hòa quyền lợi tập thể." },
        ],
      },
      {
        id: "creative_winwin",
        label: "Nghĩ phương án chia sân thực tế dưới áp lực thời tiết",
        shortTag: "Thương lượng giải pháp",
        adjacentCareers: [
          { title: "Giáo viên / Cán bộ quản lý giáo dục", whyMatch: "Điều phối nhiều nhóm học sinh với nhu cầu khác nhau mỗi ngày." },
          { title: "Điều phối viên dự án cộng đồng", whyMatch: "Linh hoạt tìm giải pháp dung hòa nguồn lực chung hạn chế." },
        ],
      },
      {
        id: "diplomatic_msg",
        label: "Viết tin nhắn chốt lịch rõ ràng mà giữ được thể diện hai bên",
        shortTag: "Giao tiếp giữ hòa khí",
        adjacentCareers: [
          { title: "Chuyên viên truyền thông nội bộ / Quan hệ công chúng", whyMatch: "Sử dụng ngôn từ tinh tế để gắn kết tập thể." },
          { title: "Báo chí / Biên tập xã hội", whyMatch: "Trình bày vấn đề đa chiều, khách quan và nhân văn." },
        ],
      },
    ],
    realityCheck: {
      simulatedSlice: "Hòa giải tranh chấp sân qua 3 lượt đối thoại và chốt lịch thỏa thuận.",
      offScreenReality: [
        "Nhóm nghề Giáo dục, Tâm lý, Luật, Công tác xã hội yêu cầu hoàn thành THPT và Cao đẳng/Đại học (không có hệ học nghề thẳng sau lớp 9).",
        "Ngoài đời, có những cuộc xung đột kéo dài nhiều tuần, đối phương không chịu nhượng bộ và bạn phải chịu sức ép cảm xúc (bị hiểu nhầm là thiên vị) dù đã cố hết sức.",
        "~70% công việc hằng ngày là soạn giáo án/biên bản, theo dõi hồ sơ từng cá nhân và làm việc hành chính thầm lặng.",
      ],
      routineShareNote: "~70% công việc là chuẩn bị tài liệu, ghi biên bản theo dõi và những cuộc trao đổi kiên nhẫn lặp đi lặp lại.",
      starterIncomeRange: "6–10 triệu/tháng (giáo viên/công tác xã hội/HR mới vào); tăng theo thâm niên và vị trí chuyên môn.",
    },
    voluntaryPullCards: [
      {
        id: "bonus_case",
        title: "Thử thêm tình huống nâng cao",
        subtitle: "Nếu 1 tuần sau đội 9B lại quên ghi sổ lần nữa thì xử lý sao?",
        badge: "Ca phụ · 2 phút",
        sections: [
          {
            heading: "Cân bằng giữa thấu cảm và kỷ luật nhất quán",
            lines: [
              "Lần đầu quên có thể linh hoạt hỗ trợ chia sân; nhưng nếu tái phạm mà vẫn chia như cũ thì quy định đăng ký sẽ mất tác dụng và gây bất công cho các lớp làm đúng.",
              "Cách làm chuyên nghiệp: Giữ đúng nguyên tắc ưu tiên lớp đã đăng ký, đồng thời dán bảng lịch đăng ký tuần ngay trước cửa phòng bảo vệ để ai cũng dễ nhớ.",
            ],
          },
        ],
      },
      {
        id: "day_in_life",
        title: "1 ngày thật của giáo viên / nhân viên tham vấn học đường",
        subtitle: "Nghe nhiều hơn nói và rất cần giữ năng lượng cảm xúc",
        badge: "Người thật · Việc thật",
        sections: [
          {
            heading: "Nhịp công việc thực tế",
            lines: [
              "07:15 — Đón học sinh, nắm nhanh tình hình các lớp và chuẩn bị nội dung sinh hoạt/giảng dạy.",
              "09:00–11:30 — Trao đổi riêng 1-1 với học sinh gặp khó khăn, ghi chép bảo mật hồ sơ theo dõi.",
              "14:00–16:30 — Phối hợp với giáo viên chủ nhiệm, phụ huynh để thống nhất cách hỗ trợ; soạn kế hoạch tuần tới.",
            ],
          },
        ],
      },
      {
        id: "salary_path",
        title: "Lộ trình bắt buộc & cơ hội nghề nghiệp",
        subtitle: "Nhóm ngành khóa cứng hệ THPT → Cao đẳng / Đại học",
        badge: "Lộ trình thật",
        sections: [
          {
            heading: "Định hướng sau lớp 9",
            lines: [
              "Bắt buộc học THPT (chú trọng Văn – Sử – Địa – Giáo dục công dân hoặc Tiếng Anh).",
              "Đại học các ngành: Sư phạm, Tâm lý học, Công tác xã hội, Luật, Quản trị nhân lực, Truyền thông.",
              "Thu nhập tham khảo: 6–10 triệu khởi điểm khối công lập/tổ chức xã hội; 11–20 triệu ở khối nhân sự doanh nghiệp, đào tạo hoặc pháp chế.",
            ],
          },
        ],
      },
    ],
  },

  // --------------------------------------------------------------------------
  // 8. THE_CHAT_THU_CONG — Nhip 1: Khong gian & Cat vat tu (Tap-to-Place Grid!)
  // --------------------------------------------------------------------------
  task_the_chat_khung_kho_mai_ton: {
    taskId: "task_the_chat_khung_kho_mai_ton",
    domainCode: "THE_CHAT_THU_CONG",
    rhythm: "systems_spatial",
    rhythmLabel: "Bố trí không gian & Kiểm thử kết cấu",
    roleTitle: "Thợ kỹ thuật cơ khí – mộc công trình",
    shiftMinutes: 20,
    shiftPhases: [
      { label: "Chặng 1 · Kiểm vật tư & Xếp cắt", time: "07:30" },
      { label: "Chặng 2 · Biến cố vật tư lỗi góc", time: "09:15" },
      { label: "Chặng 3 · Chốt phiếu vật tư an toàn", time: "10:30" },
    ],
    inboxMessages: [
      {
        id: "craft_init",
        sender: "Chú Hai",
        role: "Thợ cả xưởng cơ khí – mộc xã",
        timestamp: "07:30",
        subject: "Rà gấp sơ đồ cắt ván & khung mái kho thảo quả!",
        body: "Thợ phụ mới lập dự toán thiếu mét xà gồ mà còn định bỏ giằng chéo cho rẻ. Em thử xếp sơ đồ cắt các tấm ván/bản mã trên lưới 6×4 để tối ưu vật tư trước khi ra xưởng nhé.",
        unlockAtStepIndex: 0,
      },
      {
        id: "craft_twist",
        sender: "Chủ kho nông sản",
        role: "Khách đặt làm kho trên đồi",
        timestamp: "09:15",
        subject: "Khẩn: 1 tấm ván lót mới giao bị nứt 2 ô góc + xin bớt 450k giằng chéo!",
        body: "Tấm ván giao lên đồi bị nứt ở góc phải (không dùng được 2 ô lỗi), lại còn sắp hết ngân sách nên bác muốn bỏ giằng chéo giữa các kèo. Em xếp né vùng nứt và trả lời bác chuyện giằng chéo nhé!",
        unlockAtStepIndex: 2,
        urgent: true,
      },
    ],
    workbench: {
      kind: "wood_grid_stress",
      title: "Bàn cắt tấm vật tư 6×4 (Tap-to-Place · Không kéo thả)",
      subtitle:
        "1) Chạm chọn mảnh cần cắt → 2) Bấm 'Xoay 90°' nếu cần → 3) Chạm ô trên tấm 6×4 để đặt (né 2 ô Nứt!). Xong bấm 'Chạy máy cắt thử'.",
      cols: 6,
      rows: 4,
      defectCells: [
        { x: 5, y: 0, label: "Nứt" },
        { x: 5, y: 1, label: "Nứt" },
      ],
      pieces: [
        { id: "p_mat", label: "Mặt bàn thao tác (3×2)", w: 3, h: 2, color: "#0071E3" },
        { id: "p_vach", label: "Vách chắn gió (2×2)", w: 2, h: 2, color: "#0F766E" },
        { id: "p_ke", label: "Thanh kệ dài (4×1)", w: 4, h: 1, color: "#B45309" },
        { id: "p_banma", label: "Bản mã giằng (2×1)", w: 2, h: 1, color: "#6D28D9" },
        { id: "p_nep", label: "Nẹp giữ tôn (2×1)", w: 2, h: 1, color: "#1D4ED8" },
      ],
      maxWastePercent: 25,
      twistNote:
        "Mẹo thợ mộc – cơ khí: Chú ý né 2 ô nứt màu đỏ ở cột phải và thử xoay mảnh 90° để tận dụng tối đa phần vật tư lành lặn!",
    },
    facets: [
      {
        id: "spatial_cut",
        label: "Xếp sơ đồ cắt ghép trên lưới để giảm hao hụt vật tư",
        shortTag: "Tối ưu cắt ghép",
        adjacentCareers: [
          { title: "Thiết kế nội thất (CAD) / Kiến trúc", whyMatch: "Phát huy tư duy hình học không gian trong môi trường văn phòng sạch sẽ." },
          { title: "Kỹ sư tối ưu sản xuất (IE) / Quản lý kho Logistics", whyMatch: "Chuyên tối ưu xếp dỡ, đóng gói và giảm lãng phí vật tư." },
        ],
      },
      {
        id: "material_calc",
        label: "Đo đạc kích thước & tính số lượng cây sắt/vít chuẩn xác",
        shortTag: "Đo đạc dự toán",
        adjacentCareers: [
          { title: "Kỹ sư dự toán xây dựng (QS)", whyMatch: "Tính khối lượng vật tư công trình chính xác từng thanh, từng mét." },
          { title: "Kỹ thuật viên gia công CNC", whyMatch: "Làm việc với bản vẽ kích thước chính xác bằng máy tự động." },
        ],
      },
      {
        id: "structural_safety",
        label: "Kiên quyết giữ giằng chống bão & vít cao su không bớt xén",
        shortTag: "Giữ chuẩn kết cấu",
        adjacentCareers: [
          { title: "Giám sát chất lượng công trình xây dựng", whyMatch: "Kiểm tra an toàn chịu lực và nghiệm thu từng hạng mục." },
          { title: "Kỹ sư kết cấu / Cơ khí chế tạo", whyMatch: "Thiết kế công trình bền vững chịu được thời tiết khắc nghiệt." },
        ],
      },
      {
        id: "hands_on_build",
        label: "Cảm giác tự tay tạo ra khung kho / sản phẩm thật bền chắc",
        shortTag: "Tạo thành phẩm thật",
        adjacentCareers: [
          { title: "Thợ mộc mỹ nghệ / Cơ khí dân dụng tay nghề cao", whyMatch: "Thấy rõ thành quả vật lý sau mỗi ngày lao động." },
          { title: "Kỹ thuật viên bảo trì – sửa chữa ô tô, xe máy", whyMatch: "Công việc tay nghề trực quan, sửa xong thấy máy chạy êm ngay." },
        ],
      },
    ],
    realityCheck: {
      simulatedSlice: "Xếp sơ đồ cắt tấm vật tư trên màn hình, kiểm tra thiếu mét sắt và bảo vệ giằng chống bão.",
      offScreenReality: [
        "Màn hình điện thoại không có bụi gỗ, tiếng máy cắt sắt chói tai, tia lửa hàn hay cái nắng rát khi làm mái ngoài đồi.",
        "Nghề xây dựng, cơ khí, mộc đòi hỏi sức bền thể lực (đứng và mang vác 6–8 tiếng/ngày) và tuân thủ nghiêm đồ bảo hộ lao động.",
        "~70% công việc là đo lặp lại, cắt, mài bavia, bắt hàng trăm con vít đều tay theo đúng bản vẽ.",
      ],
      routineShareNote: "~70% thời gian ở xưởng/công trình là đo đạc, cắt gọt, mài nhẵn và lắp ghép lặp lại đòi hỏi sự tỉ mỉ.",
      starterIncomeRange: "7–10 triệu/tháng (thợ phụ mới ra nghề); 13–22 triệu khi thành thợ chính hoặc nhận thầu xưởng nhỏ.",
    },
    voluntaryPullCards: [
      {
        id: "bonus_case",
        title: "Thử thêm tình huống nâng cao",
        subtitle: "Tại sao cắt sắt/gỗ ngoài đời luôn phải cộng thêm khe lưỡi cưa (kerf) & hao hụt 10%?",
        badge: "Ca phụ · 2 phút",
        sections: [
          {
            heading: "Sai số 3mm nhân lên thành hụt cả thanh",
            lines: [
              "Mỗi đường lưỡi cưa gỗ hoặc đá cắt sắt làm mất đi khoảng 2–3mm vật liệu thành mùn/mạt. Cắt 10 đoạn là hụt mất 3cm!",
              "Nếu mua khít 32m cho nhu cầu 32m mà không tính đoạn thừa đầu cây 6m và hao hụt 10%, chắc chắn phải dừng công trình đi mua lẻ tốn thêm tiền xe.",
            ],
          },
        ],
      },
      {
        id: "day_in_life",
        title: "1 ngày thật của thợ cơ khí – mộc lành nghề",
        subtitle: "Vất vả tay chân nhưng thu nhập rõ ràng và không sợ thất nghiệp",
        badge: "Người thật · Việc thật",
        sections: [
          {
            heading: "Nhịp làm việc ở xưởng & công trình",
            lines: [
              "07:00 — Đọc bản vẽ kích thước trong ngày, kiểm tra máy cắt, kính bảo hộ, găng tay.",
              "07:30–11:30 — Đo vạch dấu (nguyên tắc 'đo hai lần, cắt một lần'), cắt ghép khung và kiểm tra góc vuông.",
              "13:30–17:00 — Lắp dựng tại hiện trường, siết bu-lông giằng chéo, dọn dẹp phế liệu và kiểm đếm vật tư tồn cho hôm sau.",
            ],
          },
        ],
      },
      {
        id: "salary_path",
        title: "Thu nhập & đường học nghề thực tế",
        subtitle: "Nhóm nghề học nhanh, ra làm sớm và dễ mở xưởng riêng tại quê",
        badge: "Lộ trình thật",
        sections: [
          {
            heading: "Lộ trình đào tạo",
            lines: [
              "Hệ 9+ / Trung cấp – Cao đẳng nghề (2–3 năm): Cơ khí chế tạo, Hàn công nghệ cao, Chế biến gỗ – nội thất, Xây dựng dân dụng.",
              "Hệ THPT → Đại học (4–5 năm): Kỹ thuật xây dựng, Cơ khí, Kiến trúc nội thất.",
              "Thu nhập tham khảo: Thợ phụ 7–9 triệu; thợ chính lành nghề / vận hành CNC 13–22 triệu/tháng.",
            ],
          },
        ],
      },
    ],
  },
};

const ALL_WORKSTATION_SPECS: Record<string, WorkstationSpec> = {
  ...WORKSTATION_SPECS,
  ...WORKSTATION_SPECS_V32_BATCH1,
  ...WORKSTATION_SPECS_V32_BATCH2A,
  ...WORKSTATION_SPECS_V32_BATCH2B,
};

export function getWorkstationSpec(taskId: string): WorkstationSpec | null {
  return ALL_WORKSTATION_SPECS[taskId] ?? null;
}

export function listAllWorkstationSpecs(): WorkstationSpec[] {
  return Object.values(ALL_WORKSTATION_SPECS);
}
