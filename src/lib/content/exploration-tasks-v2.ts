import { CONTRASTING_DOMAINS, type ExplorationTask } from "../work-samples/types";

// ============================================================================
// NOI DUNG WORK SAMPLES v2 — Co che moi (Information Gathering + Trade-off + Grid)
// ----------------------------------------------------------------------------
// Bai #4: task_nong_lam_o_nhiem_kenh (NONG_LAM_NGU_MOI_TRUONG)
// Lap nhom linh vuc dang trong -> nang tong so len 7/8 nhom!
// Test dong thoi:
//   - Co che 1: `info_probe` (chon dung 2/4 diem lay mau M1-M4 de mo ket qua offline)
//   - Co che 2: `scoringMode: "tradeoff"` + `tradeoff_map` (khong co dung/sai)
//   - Co che 3: `svg_grid_toggle` mode `select_cells` (6x4, <2KB, vung cham >=44px)
//   - Nang cap: `frictionConfig` 3 muc (`energized` / `neutral` / `drained`)
// ============================================================================

export const CHANNEL_POLLUTION_V2_TASK: ExplorationTask = {
  id: "task_nong_lam_o_nhiem_kenh",
  version: 1,
  active: true,
  format: "deep",
  schemaVersion: 2,
  cognitiveMode: "information_gathering",
  domainCode: "NONG_LAM_NGU_MOI_TRUONG",
  subDomainTag: "quan_trac_nguon_nuoc_nong_thon",
  track: "shared",
  estimatedMinutes: 12,
  title: "Truy tìm nguồn ô nhiễm kênh nước cuối xóm",
  coreFriction:
    "Chỉ có đủ vật tư lấy mẫu nước hạn chế nên phải chọn đúng điểm đo theo chiều dòng chảy thay vì lấy bừa, đối chiếu kết quả thực tế (không kết luận vội theo mùi hay lời đồn) và cân nhắc giữa bảo vệ nguồn nước với sinh kế của các hộ ven kênh.",
  openingFraming:
    "Sáng nay cuối kênh tưới có cá nổi chết rải rác. Em đi cùng cán bộ khuyến nông xã kiểm tra nguồn nước. Đội chỉ còn đúng 2 bộ test nhanh nên phải chọn vị trí lấy mẫu thật thông minh dọc theo dòng chảy từ trái sang phải. Bài không chấm điểm — mình thử cách suy luận của người làm nông lâm & môi trường thực tế nhé.",
  safetyDisclaimer: null,
  scenarioIntro:
    "Dòng kênh chảy từ Trái (đầu nguồn) sang Phải (cuối xóm, nơi phát hiện cá chết). Dọc bờ kênh có 2 cơ sở: Xưởng mộc nhỏ gần M1 và Trại chăn nuôi gia súc gần M3. Có 4 điểm có thể lấy mẫu: M1, M2, M3, M4.",
  contrastingDomainCodes: CONTRASTING_DOMAINS.NONG_LAM_NGU_MOI_TRUONG,
  dataBlocks: [
    {
      id: "brief_base",
      type: "rule_card",
      title: "Thông tin ban đầu tại hiện trường",
      hiddenUntilUnlocked: false,
      items: [
        "Hướng dòng chảy: Từ trái sang phải (Đầu nguồn → M1 → M2 → M3 → M4 → Khu cá chết).",
        "Ngân sách test nhanh: Chỉ đủ lấy mẫu tối đa 2 điểm (không được lấy thêm sau khi bấm kiểm tra).",
        "Ngưỡng an toàn tham khảo: pH 6,5–8,0 | Độ đục < 25 NTU | Oxy hòa tan (DO) >= 5 mg/L.",
      ],
    },
    {
      id: "sample_m1",
      type: "callout",
      tone: "info",
      title: "Kết quả mẫu nước M1 (Ngay sau xưởng mộc)",
      hiddenUntilUnlocked: true,
      body: "pH: 7,1 (bình thường) | Độ đục: 18 NTU (hơi có mùn cưa) | Oxy hòa tan DO: 6,4 mg/L (tốt, cá sống khỏe). Nước không có váng hay mùi khai.",
    },
    {
      id: "sample_m2",
      type: "callout",
      tone: "info",
      title: "Kết quả mẫu nước M2 (Giữa xưởng mộc và trại chăn nuôi)",
      hiddenUntilUnlocked: true,
      body: "pH: 7,0 (bình thường) | Độ đục: 14 NTU (trong) | Oxy hòa tan DO: 6,2 mg/L (tốt). Chưa phát hiện dấu hiệu ô nhiễm hữu cơ.",
    },
    {
      id: "sample_m3",
      type: "callout",
      tone: "warning",
      title: "Kết quả mẫu nước M3 (Ngay sau cống thoát trại chăn nuôi)",
      hiddenUntilUnlocked: true,
      body: "pH: 5,9 (chua bất thường) | Độ đục: 86 NTU (rất đục, mùi khai nồng) | Oxy hòa tan DO: 2,1 mg/L (thiếu oxy nghiêm trọng khiến cá ngạt chết).",
    },
    {
      id: "sample_m4",
      type: "callout",
      tone: "warning",
      title: "Kết quả mẫu nước M4 (Trước khu cá chết)",
      hiddenUntilUnlocked: true,
      body: "pH: 6,1 (thấp) | Độ đục: 72 NTU (đục nặng) | Oxy hòa tan DO: 2,6 mg/L (rất thấp). Dòng ô nhiễm đang loãng dần khi chảy xuống cuối xóm.",
    },
  ],
  steps: [
    {
      id: "s1_probe_points",
      order: 1,
      title: "Chọn 2 điểm lấy mẫu ưu tiên",
      prompt:
        "Chạm vào sơ đồ kênh nước (hoặc chọn ô bên dưới) để lấy ĐÚNG 2 điểm mẫu quan trọng nhất giúp khoanh vùng nguồn gây cá chết, sau đó bấm Thực hiện kiểm tra.",
      inputType: "info_probe",
      scoringMode: "effort_only",
      minProbes: 2,
      maxProbes: 2,
      lockAfterConfirm: true,
      hint: "Đặt 1 mẫu kiểm chứng phía sau cơ sở thứ nhất (trước cơ sở thứ hai) và 1 mẫu sau cơ sở thứ hai để so sánh sự thay đổi của nước.",
      options: [
        {
          id: "pt_1",
          label: "M1 — Ngay sau xưởng mộc",
          unlocksBlockId: "sample_m1",
          optionSignal: "downstream_workshop",
        },
        {
          id: "pt_2",
          label: "M2 — Giữa xưởng mộc và trại chăn nuôi (điểm cắt)",
          unlocksBlockId: "sample_m2",
          optionSignal: "key_splitter",
        },
        {
          id: "pt_3",
          label: "M3 — Ngay sau cống thoát trại chăn nuôi",
          unlocksBlockId: "sample_m3",
          optionSignal: "key_source",
        },
        {
          id: "pt_4",
          label: "M4 — Trước khu cá chết cuối xóm",
          unlocksBlockId: "sample_m4",
          optionSignal: "redundant_downstream",
        },
      ],
      modelAnswer: {
        summary:
          "Cặp điểm tối ưu nhất là M2 (điểm cắt giữa 2 cơ sở) và M3 (ngay sau trại chăn nuôi) để khoanh vùng nguyên nhân chỉ với 2 bộ test.",
        expertReasoning:
          "Trong quan trắc môi trường (phương pháp chia đôi theo dòng chảy), lấy M2 cho thấy nước sạch hay bẩn trước trại chăn nuôi; lấy M3 khẳng định ngay có phải cống trại là nguồn xả hay không. Nếu lấy M4 sát chỗ cá chết thì đã biết bẩn rồi, ít giá trị loại trừ.",
        commonMistake:
          "Chọn M1 và M4 (sát 2 đầu) khiến ta không biết nguồn bẩn phát sinh ở xưởng mộc hay trại chăn nuôi nếu cả hai đều thay đổi.",
      },
    },
    {
      id: "s2_source_conclusion",
      order: 2,
      title: "Kết luận nguồn gây cá chết",
      prompt:
        "Dựa trên số liệu các điểm mẫu vừa mở khóa và thông tin dòng chảy, đâu là nhận định có căn cứ nhất?",
      inputType: "single_choice",
      scoringMode: "exact",
      hint: "So sánh chỉ số Oxy hòa tan (DO) và độ đục trước/sau trại chăn nuôi (M1/M2 so với M3/M4).",
      options: [
        {
          id: "opt_workshop",
          label: "Xưởng mộc là nguyên nhân chính vì có mùn cưa nổi gần bờ.",
        },
        {
          id: "opt_farm",
          label:
            "Nguồn thải hữu cơ từ trại chăn nuôi quanh M3 là nghi phạm mạnh nhất (DO tụt sâu, độ đục tăng vọt).",
        },
        {
          id: "opt_weather",
          label: "Chỉ do trời nóng nên cá tự chết, không liên quan cơ sở ven kênh.",
        },
        {
          id: "opt_random",
          label: "Không thể khoanh vùng gì vì chưa đo toàn bộ 10 điểm dọc xã.",
        },
      ],
      modelAnswer: {
        summary:
          "Trại chăn nuôi quanh khu vực M3 là nguồn nghi vấn lớn nhất cần kiểm tra hố lắng và cống xả ngay.",
        exactValue: "opt_farm",
        expertReasoning:
          "Tại M1/M2, oxy hòa tan DO vẫn đạt > 6 mg/L và pH trung tính. Ngay khi qua M3, độ đục nhảy vọt lên 86 NTU, pH tụt 5,9 và DO giảm mạnh còn 2,1 mg/L — dấu hiệu điển hình của nước thải hữu cơ làm cá ngạt oxy.",
        commonMistake:
          "Kết luận vội do xưởng mộc chỉ vì nhìn thấy mùn cưa bằng mắt thường mà không xem chỉ số DO/độ đục.",
      },
    },
    {
      id: "s3_solution_tradeoff",
      order: 3,
      title: "Cân nhắc hướng xử lý với hộ chăn nuôi",
      prompt:
        "Chủ trại chăn nuôi thừa nhận hố bioga bị rò nhưng xin thêm 1 tháng nữa mới xây xong hố mới vì hết vốn. Với vai trò cán bộ khuyến nông – môi trường xã, em ưu tiên hướng đề xuất nào?",
      inputType: "single_choice",
      scoringMode: "tradeoff",
      hint: "Không có đáp án hoàn hảo — hãy cân nhắc giữa bảo vệ nguồn nước chung tức thời và khả năng duy trì sinh kế của hộ gia đình.",
      options: [
        {
          id: "opt_strict",
          label:
            "Yêu cầu tạm dừng xả thải ra kênh ngay lập tức cho tới khi sửa xong hố bioga đạt chuẩn (bảo vệ tuyệt đối nguồn nước dưới hạ lưu).",
          valueTag: "STRICT_ENV_PROTECTION",
        },
        {
          id: "opt_phased",
          label:
            "Cho phép gia hạn 14 ngày kèm biện pháp tạm (nạo rãnh lắng tạm, rải men vi sinh, giảm đàn) và tái kiểm tra hàng tuần.",
          valueTag: "BALANCED_TRANSITION",
        },
      ],
      modelAnswer: {
        debriefType: "tradeoff_map",
        summary:
          "Đây là bài toán đánh đổi kinh điển trong quản lý tài nguyên nông thôn: bảo vệ môi trường nghiêm ngặt hay lộ trình chuyển tiếp giữ sinh kế hộ dân.",
        expertReasoning:
          "Cả hai hướng đều xuất phát từ mục tiêu chính đáng nhưng đặt trọng số rủi ro khác nhau tùy quy mô thiệt hại hạ lưu và khả năng giám sát của xã.",
        commonMistake:
          "Nghĩ rằng chỉ có 1 cách đúng duy nhất mà quên tính đến rủi ro tái ô nhiễm hoặc tác động kinh tế với hộ gia đình.",
        valuePaths: [
          {
            optionId: "opt_strict",
            valueLabel: "Ưu tiên bảo vệ nguồn nước chung & kỷ luật môi trường",
            upside: "Chặn đứng ngay nguy cơ ô nhiễm lan sang ao cá và nước tưới rau của cả xóm.",
            downside: "Hộ chăn nuôi chịu thiệt hại kinh tế lớn tức thời, dễ nảy sinh phản ứng hoặc xả lén ban đêm nếu không giám sát.",
            careerSignal: "Gần với vai trò thanh tra môi trường, kiểm định tiêu chuẩn an toàn sinh thái.",
          },
          {
            optionId: "opt_phased",
            valueLabel: "Ưu tiên lộ trình chuyển tiếp & đồng hành kỹ thuật",
            upside: "Giữ được sự hợp tác của người dân, giảm áp lực sinh kế nhưng vẫn hạ bớt tải ô nhiễm bằng giải pháp tạm.",
            downside: "Vẫn còn rủi ro nước kênh bị ô nhiễm nhẹ trong 14 ngày nếu chủ trại không làm nghiêm cam kết.",
            careerSignal: "Gần với vai trò cán bộ khuyến nông, phát triển cộng đồng bền vững.",
          },
        ],
        teacherDiscussionPrompt:
          "Hỏi cả lớp: Nếu nguồn nước kênh này cấp thẳng vào ruộng rau ăn sống của 30 hộ dân phía dưới, các em có đổi sang hướng chặn ngay không?",
      },
    },
    {
      id: "s4_field_note",
      order: 4,
      title: "Ghi nhanh phiếu đề xuất gửi xã",
      prompt:
        "Viết 2–3 câu báo cáo ngắn gửi UBND xã: nêu đúng điểm nghi nguồn ô nhiễm, ít nhất 1 chỉ số đo thực tế và hướng xử lý em vừa chọn.",
      inputType: "short_text",
      scoringMode: "effort_only",
      minChars: 60,
      maxChars: 340,
      hint: "Ghi gọn theo 3 ý: (1) Vị trí điểm đo/nguồn nghi vấn, (2) Chỉ số pH/DO/độ đục, (3) Đề xuất kiểm tra & hướng xử lý.",
      modelAnswer: {
        summary:
          "Qua lấy mẫu nhanh trên kênh cuối xóm, khu vực sau cống trại chăn nuôi (M3) có DO tụt xuống 2,1 mg/L và độ đục 86 NTU (pH 5,9), gây nguy cơ cá chết ngạt. Đề nghị tổ môi trường xã kiểm tra hố lắng bioga của trại và chốt biện pháp xử lý theo cam kết thời hạn.",
        expertReasoning:
          "Báo cáo thực địa cần khách quan, bám vào số liệu đo được thay vì suy đoán cá nhân hay lời đồn trong xóm.",
        commonMistake:
          "Viết chung chung kiểu 'nước bẩn quá, chắc do trại lợn' mà thiếu số liệu DO / độ đục / pH.",
        rubricChecks: [
          {
            id: "rc_location",
            label: "Nêu rõ khu vực hoặc điểm mẫu nghi nguồn thải (M3 / trại chăn nuôi).",
          },
          {
            id: "rc_metric",
            label: "Ghi đúng ít nhất 1 chỉ số từ kết quả test (DO 2,1 / độ đục 86 / pH 5,9).",
          },
          {
            id: "rc_action",
            label: "Có đề xuất bước kiểm tra / xử lý cụ thể gửi xã.",
          },
        ],
      },
    },
  ],
  frictionPrompt:
    "Khi phải tự chọn điểm lấy mẫu khi thiếu dụng cụ và cân nhắc giữa quy định môi trường với sinh kế người dân, em thấy thế nào?",
  frictionConfig: {
    question:
      "Khi phải tự chọn điểm lấy mẫu khi thiếu dụng cụ và cân nhắc giữa bảo vệ môi trường với sinh kế người dân, cảm giác của em lúc đó là gì?",
    options: [
      {
        id: "energized",
        label: "Thấy cuốn và muốn thử giải thêm bài toán môi trường/nông nghiệp thực tế",
        fitWeight: 2,
        mappedTolerance: 5,
      },
      {
        id: "neutral",
        label: "Làm được bình thường nhưng không thấy hứng thú lắm",
        fitWeight: 0,
        mappedTolerance: 3,
      },
      {
        id: "drained",
        label: "Thấy căng thẳng và mệt đầu khi thiếu dữ liệu hoặc phải cân nhắc hai phía",
        fitWeight: -2,
        mappedTolerance: 1,
      },
    ],
  },
  frictionPolarChoices: {
    positiveLabel: "Thích cân bằng môi trường & sinh kế dân bản",
    negativeLabel: "Thấy khó xử khi thiếu dụng cụ & áp lực hai phía",
  },
  postTaskLoop: {
    disconfirmationInsight:
      "Nếu em thấy ngại việc ra ngoài kiểm tra mẫu nước, đọc chỉ số kỹ thuật rồi phải thương lượng với hộ dân, điều đó giúp em hiểu rõ đặc thù nghề nông – lâm – môi trường không chỉ là trồng cây mà còn là quan trắc và giải quyết mâu thuẫn tài nguyên.",
    microNextStep:
      "Trong 15 phút cuối tuần, quan sát 1 rãnh thoát nước hoặc nguồn nước quanh nhà/bản sau cơn mưa và ghi lại 3 dấu hiệu bằng mắt thường (màu nước, mùi, vật trôi).",
    pathwayBridge: {
      vocationalPath:
        "Trung cấp / Cao đẳng 9+ ngành Kỹ thuật nông nghiệp, Lâm nghiệp, Thú y hoặc Bảo vệ thực vật – Tài nguyên nước (2–3 năm).",
      academicPath:
        "THPT (chú trọng Sinh – Hóa – Địa) -> Đại học ngành Khoa học môi trường, Quản lý tài nguyên nước, Nông học hoặc Lâm nghiệp.",
      localJobExamples: [
        "Cán bộ khuyến nông / bảo vệ thực vật tại xã",
        "Kỹ thuật viên quan trắc nước sạch & môi trường nông thôn",
        "Kỹ thuật viên quản lý rừng và phòng cháy chữa cháy rừng",
      ],
      keyFoundationSkills: [
        "Tư duy khoanh vùng nguyên nhân theo dòng chảy",
        "Đọc hiểu các chỉ số chất lượng nước cơ bản",
        "Cân nhắc đa chiều giữa môi trường và sinh kế",
      ],
    },
    parentSummarySnippet:
      "Hôm nay con vừa thử vai cán bộ khuyến nông – môi trường đi tìm nguyên nhân cá chết trên kênh nước. Con học cách chọn đúng 2 điểm lấy mẫu khi thiếu dụng cụ, đọc chỉ số oxy/độ đục và suy nghĩ cả về bảo vệ nguồn nước lẫn đời sống hộ chăn nuôi.",
  },
};

export const V2_PILOT_TASKS: ExplorationTask[] = [CHANNEL_POLLUTION_V2_TASK];
