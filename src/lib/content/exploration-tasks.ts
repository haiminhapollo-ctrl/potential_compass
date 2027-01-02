import { CONTRASTING_DOMAINS, type ExplorationTask } from "../work-samples/types";
import { BATCH_2_EXPLORATION_TASKS } from "./exploration-tasks-batch2";
import { V2_PILOT_TASKS } from "./exploration-tasks-v2";
import { BATCH_3_EXPLORATION_TASKS } from "./exploration-tasks-batch3";
import { V32_BATCH1_TASKS } from "./exploration-tasks-v32-batch1";
import { V32_BATCH2A_TASKS } from "./exploration-tasks-v32-batch2a";
import { V32_BATCH2B_TASKS } from "./exploration-tasks-v32-batch2b";
import { QUICK_EXPLORATION_TASKS } from "./quick-exploration-tasks";

// ============================================================================
// NOI DUNG EXPLORATION TASKS (Spec v3.0 — 8 `deep` + 16 `dilemma`/`spot_flaw`)
// ----------------------------------------------------------------------------
// - 8 bai `deep` (10-12 phut, giu cong giao vien `debrief gate`)
// - 16 bai ngan (`1 dilemma` + `1 spot_flaw` moi nhom, 3-4 phut, phan hoi tuc thi)
//
// QUY TAC BAT BIEN PHIEN BAN (Immutable Versioning):
// Khi thay doi noi dung bai da phat hanh, TANG `version` thay vi sua de ban cu.
// ============================================================================

export const PILOT_RAIN_LOG_TASK: ExplorationTask = {
  id: "task_khoa_hoc_rain_log",
  version: 2,
  active: true,
  format: "deep",
  domainCode: "KHOA_HOC_KHAM_PHA",
  subDomainTag: "environmental_monitoring",
  track: "shared",
  estimatedMinutes: 12,
  title: "Nhật ký trạm đo mưa & cảnh báo sạt lở",
  coreFriction:
    "Phát hiện bất thường nhỏ trong dữ liệu thô lặp đi lặp lại và kiên quyết không suy đoán hay bịa số liệu khi thiếu bằng chứng.",
  openingFraming:
    "Đây không phải bài kiểm tra lấy điểm. Hãy coi như bạn đang làm thử vai trò người ghi chép trạm đo mưa ở bản trong 10 phút để xem kiểu công việc tỉ mỉ, bám sát số liệu này có hợp với mình không.",
  safetyDisclaimer: null,
  scenarioIntro:
    "Bạn đang trực ghi chép dữ liệu 7 ngày mưa lớn tại một bản vùng cao. Trạm đo mưa tự động đặt gần bìa rừng nên có thể bị lá rụng làm tắc một phần. Hãy kiểm tra bảng số liệu, đối chiếu quy định cảnh báo và đưa ra quyết định báo tin.",
  contrastingDomainCodes: CONTRASTING_DOMAINS.KHOA_HOC_KHAM_PHA,
  dataBlocks: [
    {
      type: "table",
      title: "Số liệu quan trắc 7 ngày (Tháng 8)",
      headers: [
        "Ngày",
        "Lượng mưa máy đo (mm)",
        "Nước suối",
        "Ghi nhận thực địa sườn dốc",
      ],
      rows: [
        ["Ngày 1", "30", "Trong, mức bình thường", "Đất khô"],
        ["Ngày 2", "45", "Hơi đục", "Đất ẩm"],
        ["Ngày 3", "65", "Đục nhẹ, dâng 20 cm", "Mưa đều từ chiều"],
        [
          "Ngày 4",
          "12",
          "Đục đỏ, dâng nhanh 60 cm",
          "Mưa rất to suốt đêm, nhiều lá rụng quanh trạm đo",
        ],
        [
          "Ngày 5",
          "75",
          "Đục đỏ, dâng 70 cm",
          "Cây ven taluy nghiêng nhẹ, vết nứt đất rộng 2 cm",
        ],
        [
          "Ngày 6",
          "90",
          "Đục đỏ, chảy xiết",
          "Vết nứt mở rộng lên 4 cm, đất lở vụn xuống rãnh",
        ],
        [
          "Ngày 7",
          "35",
          "Đục vừa, rút chậm",
          "Trời tạnh dần, vết nứt giữ nguyên 4 cm",
        ],
      ],
    },
    {
      type: "rule_card",
      title: "Quy định ngưỡng cảnh báo của huyện",
      items: [
        "Cảnh báo Vàng (Theo dõi sát): Tổng lượng mưa 3 ngày liên tiếp >= 150 mm HOẶC xuất hiện vết nứt đất mới.",
        "Cảnh báo Đỏ (Khuyến nghị di dời): Tổng lượng mưa 3 ngày liên tiếp >= 200 mm KÈM dấu hiệu biến dạng sườn dốc (vết nứt mở rộng, cây nghiêng hoặc đất lở vụn).",
      ],
    },
  ],
  steps: [
    {
      id: "step_1_faulty_day",
      order: 1,
      title: "Bắt lỗi cảm biến trong bảng số liệu",
      prompt:
        "Ngày nào máy đo mưa có khả năng cao bị tắc lá cây và ghi sai số liệu thực tế?",
      inputType: "single_choice",
      hint: "Hãy so sánh cột 'Lượng mưa máy đo' với 2 cột bên phải ('Nước suối' và 'Ghi nhận thực địa') xem ngày nào số máy và thực tế trái ngược nhau.",
      options: [
        { id: "d3", label: "Ngày 3" },
        { id: "d4", label: "Ngày 4" },
        { id: "d5", label: "Ngày 5" },
        { id: "d7", label: "Ngày 7" },
      ],
      modelAnswer: {
        summary: "Ngày 4 có dấu hiệu máy đo bị tắc một phần.",
        exactValue: "d4",
        expertReasoning:
          "Thực địa ghi nhận mưa rất to suốt đêm, nước suối đục đỏ dâng nhanh 60 cm và có nhiều lá rụng quanh trạm, nhưng máy chỉ báo 12 mm (thấp hơn cả ngày mưa nhỏ). Người làm quan trắc luôn đối chiếu chéo nhiều cột thay vì tin tuyệt đối một con số.",
        commonMistake:
          "Chọn Ngày 7 vì thấy số giảm xuống 35 mm mà quên rằng Ngày 7 thực tế trời đã tạnh dần và nước rút chậm.",
      },
    },
    {
      id: "step_2_cumulative_threshold",
      order: 2,
      title: "Kiểm tra ngưỡng mưa tích lũy",
      prompt:
        "Không tính Ngày 4 bị lỗi, hãy cộng tổng lượng mưa máy đo được của 3 ngày liên tiếp từ Ngày 5 đến Ngày 7 (nhập con số theo đơn vị mm).",
      inputType: "number_calc",
      unit: "mm",
      hint: "Lấy số ở cột 'Lượng mưa máy đo' của Ngày 5 + Ngày 6 + Ngày 7.",
      modelAnswer: {
        summary:
          "Tổng lượng mưa 3 ngày (Ngày 5–7) là 200 mm — đã chạm ngưỡng Cảnh báo Đỏ.",
        exactValue: 200,
        tolerance: 0,
        expertReasoning:
          "75 + 90 + 35 = 200 mm. Kèm theo dấu hiệu vết nứt mở rộng từ 2 cm lên 4 cm và đất lở vụn, tình huống đã đủ điều kiện Cảnh báo Đỏ mà không cần phải đoán mò hay tự sửa số liệu Ngày 4.",
        commonMistake:
          "Cộng nhầm sang Ngày 4 hoặc nghĩ rằng vì thiếu số liệu Ngày 4 nên không đủ căn cứ kết luận.",
      },
    },
    {
      id: "step_3_tradeoff_sjt",
      order: 3,
      title: "Xử lý tình huống đánh đổi",
      prompt:
        "Sáng Ngày 7, trời đã tạnh dần. Trưởng bản băn khoăn: 'Nếu báo động đỏ di dời 6 hộ dân mà đồi không sạt thì bà con mất công phàn nàn, hay đợi xem tối nay có mưa lại không?'. Với vai trò người quan trắc, bạn chọn cách xử lý nào?",
      inputType: "single_choice",
      hint: "Hãy kiểm tra lại điều kiện Cảnh báo Đỏ trong thẻ quy định và nhớ nguyên tắc trung thực dữ liệu.",
      options: [
        {
          id: "opt_wait",
          label:
            "Đồng ý đợi thêm 1 ngày vì trời đã tạnh, tránh gây phiền hà nếu báo động giả.",
        },
        {
          id: "opt_exaggerate",
          label:
            "Khẳng định chắc chắn tối nay đồi sẽ sạt lở lớn để bà con sợ và chịu đi ngay.",
        },
        {
          id: "opt_evidence",
          label:
            "Giữ nguyên khuyến nghị Cảnh báo Đỏ dựa trên tổng mưa 200 mm và vết nứt 4 cm, giải thích đất đã ngậm nước có thể sạt trễ kể cả khi trời tạnh.",
        },
        {
          id: "opt_fabricate",
          label:
            "Tự ước lượng ghi thêm 100 mm vào Ngày 4 cho tổng mưa cao hẳn lên để trưởng bản dễ tin.",
        },
      ],
      modelAnswer: {
        summary:
          "Chọn phương án giữ nguyên khuyến nghị Cảnh báo Đỏ dựa trên bằng chứng đo được.",
        exactValue: "opt_evidence",
        expertReasoning:
          "Sạt lở đất thường xảy ra có độ trễ sau khi đất đã bão hòa nước dù trời đã ngớt mưa. Người làm khoa học/quan trắc không tự bịa số liệu (sai đạo đức nghề), không hù dọa phóng đại, mà trình bày đúng dữ kiện vượt ngưỡng để người chỉ huy quyết định kịp thời.",
        commonMistake:
          "Chọn cách hù dọa cho chắc ăn hoặc tự sửa số liệu Ngày 4 để báo cáo trông thuyết phục hơn.",
      },
    },
    {
      id: "step_4_alert_msg",
      order: 4,
      title: "Viết tin báo động thuần dữ kiện",
      prompt:
        "Viết tối đa 2 câu tin nhắn gửi trưởng bản vào sáng Ngày 7: chỉ nêu đúng con số và dấu hiệu quan sát được kèm mức cảnh báo, không suy đoán cảm tính.",
      inputType: "short_text",
      minChars: 40,
      maxChars: 240,
      hint: "Một tin báo chuẩn gồm 3 ý: (1) Con số mưa/vết nứt đo được, (2) Mức cảnh báo theo quy định, (3) Đề nghị hành động ngắn gọn.",
      modelAnswer: {
        summary:
          "Tổng mưa Ngày 5–7 đạt 200 mm và vết nứt sườn dốc đã mở rộng từ 2 cm lên 4 cm kèm đất lở vụn, chạm mức Cảnh báo Đỏ. Đề nghị bản kiểm tra và di dời phòng ngừa các hộ dưới chân dốc dù trời đang tạnh.",
        expertReasoning:
          "Đây là một cách viết chuẩn của người làm quan trắc (không phải mẫu câu duy nhất đúng): ngắn gọn, có số liệu kiểm chứng được để người đọc ra quyết định ngay.",
        commonMistake:
          "Viết chung chung kiểu 'mưa to quá, chắc sắp sạt lở rồi' mà thiếu số liệu cụ thể (200 mm, vết nứt 4 cm).",
        rubricChecks: [
          {
            id: "rc_numbers",
            label:
              "Tin nhắn của bạn có nêu ít nhất 1 con số cụ thể từ bảng (như 200 mm hoặc vết nứt 4 cm) không?",
          },
          {
            id: "rc_alert_level",
            label:
              "Bạn có nêu rõ mức Cảnh báo Đỏ hoặc đề nghị di dời/kiểm tra an toàn không?",
          },
          {
            id: "rc_no_guess",
            label:
              "Bạn có tránh các câu suy đoán cảm tính hoặc khẳng định chắc chắn sẽ sạt lở không?",
          },
        ],
      },
    },
  ],
  frictionPrompt:
    "Khi phải ngồi đối chiếu từng dòng số liệu, tính cộng dồn và viết báo cáo bám sát bằng chứng mà không được đoán mò, bạn thấy thế nào?",
  frictionPolarChoices: {
    positiveLabel: "Thích sự tỉ mỉ, bám sát bằng chứng",
    negativeLabel: "Thấy ngột ngạt khi soi từng dòng số",
  },
  postTaskLoop: {
    disconfirmationInsight:
      "Nếu việc soi từng dòng số liệu và giữ mình không đoán mò khiến bạn thấy ngột ngạt, đó là một phát hiện rất có giá trị: bạn vừa tránh được những công việc kiểm nghiệm/quan trắc đòi hỏi kỷ luật dữ liệu cao. Hãy thử một nghề thiên về tương tác con người hoặc sáng tạo để so sánh cảm giác.",
    microNextStep:
      "Trong tuần này, thử ghi chép nhiệt độ hoặc thời tiết 3 ngày liên tiếp vào một bảng nhỏ và kiểm tra xem bạn có thích việc theo dõi số liệu lặp lại không.",
    pathwayBridge: {
      vocationalPath:
        "Trung cấp / Cao đẳng kỹ thuật khí tượng thủy văn, trắc địa, kỹ thuật xét nghiệm hoặc kiểm định chất lượng nông sản (2–3 năm).",
      academicPath:
        "THPT (chú trọng Toán, Lý/Hóa/Sinh) -> Đại học các ngành Khoa học môi trường, Địa chất, Khí tượng, Kiểm nghiệm thực phẩm (4 năm).",
      localJobExamples: [
        "Kỹ thuật viên trạm khí tượng thủy văn huyện/tỉnh",
        "Nhân viên kiểm nghiệm mẫu nước/đất/nông sản",
        "Cán bộ quan trắc công trình giao thông miền núi",
      ],
      keyFoundationSkills: [
        "Đọc bảng biểu và đối chiếu chéo",
        "Tính cộng dồn chính xác",
        "Ghi chép khách quan không suy diễn",
      ],
    },
    parentSummarySnippet:
      "Con vừa thử làm công việc của người quan trắc thiên tai: soi bảng số liệu 7 ngày tìm lỗi máy đo và viết tin cảnh báo sạt lở. Nếu con thấy hứng thú với kiểu việc tỉ mỉ, bám sát bằng chứng này, các nghề kiểm nghiệm, trắc địa hoặc quan trắc môi trường ở tỉnh rất phù hợp.",
  },
};

export const EXPLORATION_TASKS: ExplorationTask[] = [
  PILOT_RAIN_LOG_TASK,
  ...BATCH_2_EXPLORATION_TASKS,
  ...V2_PILOT_TASKS,
  ...BATCH_3_EXPLORATION_TASKS,
  ...V32_BATCH1_TASKS,
  ...V32_BATCH2A_TASKS,
  ...V32_BATCH2B_TASKS,
  ...QUICK_EXPLORATION_TASKS,
];
