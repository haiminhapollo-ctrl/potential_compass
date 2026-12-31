import { CONTRASTING_DOMAINS, type ExplorationTask } from "../work-samples/types";

// ============================================================================
// 2 BAI `deep` CON THIEU DE DU 8/8 NHOM LINH VUC:
//   1) NONG_LAM_NGU_MOI_TRUONG (`task_nong_lam_tuoi_tieu_doi`)
//   2) THE_CHAT_THU_CONG (`task_the_chat_khung_kho_mai_ton`)
// ============================================================================

export const HILLSIDE_IRRIGATION_TASK: ExplorationTask = {
  id: "task_nong_lam_tuoi_tieu_doi",
  version: 1,
  active: true,
  format: "deep",
  domainCode: "NONG_LAM_NGU_MOI_TRUONG",
  subDomainTag: "ky_thuat_nong_lam_mua_kho",
  track: "shared",
  estimatedMinutes: 12,
  title: "Chia nước tưới mùa khô cho đồi chè & cam",
  coreFriction:
    "Tính toán định mức nước thực tế từ bể chứa có hạn, ưu tiên cứu cây theo giai đoạn sinh trưởng và thẳng thắn nói không với yêu cầu tưới tràn gây cạn nguồn của hộ trên đỉnh dốc.",
  openingFraming:
    "Bài này không chấm điểm đúng sai. Em thử làm kỹ thuật viên khuyến nông trong 12 phút: mùa khô còn 10 ngày nữa mới có mưa dự báo, bể chứa của tổ hợp tác chỉ còn 18.000 lít. Em sẽ chia nước thế nào để cả 3 mảnh vườn không bị chết cây?",
  safetyDisclaimer: null,
  scenarioIntro:
    "Bể chứa đầu dốc còn 18.000 lít nước (không thể bơm bổ sung trong 4 ngày tới vì suối cạn). Tổ hợp tác có 3 khu vườn cần cứu ngay, mỗi khu ở giai đoạn sinh trưởng và mức chịu hạn khác nhau.",
  contrastingDomainCodes: CONTRASTING_DOMAINS.NONG_LAM_NGU_MOI_TRUONG,
  dataBlocks: [
    {
      type: "rule_card",
      title: "Thông số nguồn nước & nguyên tắc tiết kiệm",
      items: [
        "Tổng nước khả dụng trong bể: 18.000 lít (phải giữ tối thiểu 1.500 lít đáy bể để tránh bùn tắc van).",
        "Tưới nhỏ giọt/ủ gốc rơm rạ giảm ~30% lượng nước bốc hơi so với tưới vòi tràn buổi trưa.",
        "Quy tắc khuyến nông: ưu tiên cây đang ra hoa/đậu quả non hoặc cây con mới trồng (dễ chết hẳn), cây trưởng thành chịu hạn được lâu hơn.",
      ],
    },
    {
      type: "table",
      title: "Bảng nhu cầu nước tối thiểu 4 ngày tới",
      headers: ["Khu vườn", "Số gốc", "Giai đoạn", "Tưới tràn (lít/4 ngày)", "Tưới nhỏ giọt/ủ gốc"],
      rows: [
        ["A. Cam non mới trồng", "100 gốc", "Rễ nông, lá đã héo rũ", "6.000 L", "4.200 L"],
        ["B. Chè kinh doanh 5 năm", "500 gốc", "Vừa đốn cành, sắp mưa", "8.000 L", "5.600 L"],
        ["C. Cam đang đậu quả non", "120 gốc", "Rụng quả nếu thiếu nước", "9.600 L", "6.700 L"],
      ],
    },
  ],
  steps: [
    {
      id: "step_1_usable_water",
      order: 1,
      title: "Tính lượng nước thực sự được phép chia",
      prompt: "Sau khi trừ 1.500 lít dự trữ đáy bể, bể còn bao nhiêu lít nước để chia cho 3 khu vườn?",
      inputType: "number_calc",
      unit: "lít",
      hint: "Lấy tổng nước khả dụng trừ phần giữ đáy bể chống tắc van.",
      modelAnswer: {
        summary: "Lượng nước thực tế chia được là 16.500 lít.",
        exactValue: 16500,
        tolerance: 0,
        expertReasoning:
          "18.000 - 1.500 = 16.500 lít. Người làm kỹ thuật nông lâm luôn tính phần dự phòng hệ thống (cặn, bốc hơi, van) trước khi chia.",
        commonMistake: "Chia sạch cả 18.000 lít làm bơm/van hút bùn tắc ống tưới.",
      },
    },
    {
      id: "step_2_sum_drip",
      order: 2,
      title: "So tổng nhu cầu tưới tiết kiệm với nước có sẵn",
      prompt:
        "Nếu cả 3 khu đều chuyển sang tưới nhỏ giọt/ủ gốc trong 4 ngày tới, tổng lượng nước cần là bao nhiêu lít?",
      inputType: "number_calc",
      unit: "lít",
      hint: "Cộng 3 số ở cột cuối cùng 'Tưới nhỏ giọt/ủ gốc'.",
      modelAnswer: {
        summary: "Tổng nhu cầu tưới tiết kiệm là 16.500 lít — vừa khít lượng nước an toàn.",
        exactValue: 16500,
        tolerance: 0,
        expertReasoning:
          "4.200 + 5.600 + 6.700 = 16.500 lít. So với tưới tràn (23.600 lít, vượt bể tới 7.100 lít!), đổi kỹ thuật giúp cứu đủ cả 3 vườn mà không bỏ rơi hộ nào.",
        commonMistake: "Cộng nhầm cột tưới tràn rồi kết luận phải chặt bỏ bớt 1 vườn.",
      },
    },
    {
      id: "step_3_conflict_sjt",
      order: 3,
      title: "Xử lý yêu cầu tưới tràn từ chủ vườn B",
      prompt:
        "Bác chủ vườn B (chè 5 năm) nói: 'Ủ rơm mất công lắm, trưa nay chú mở van cho bác tưới vòi tràn đủ 8.000 lít cho xong'. Em chọn phương án nào?",
      inputType: "single_choice",
      hint: "Hãy nhìn lại bảng giai đoạn sinh trưởng: vườn nào dễ chết hẳn nếu mất nước?",
      options: [
        { id: "allow_b", label: "Mở cho bác B tưới tràn trước vì bác là thành viên lớn tuổi nhất tổ." },
        {
          id: "refuse_with_plan",
          label:
            "Từ chối tưới tràn vì thiếu nước cho cả tổ; đề nghị cả tổ phụ ủ rơm cho vườn B vào chiều mát để cả 3 vườn cùng đủ 16.500 lít.",
        },
        { id: "cut_a", label: "Cắt bớt nước vườn cam non A để nhường phần dư cho bác B tưới tràn." },
      ],
      modelAnswer: {
        summary: "Từ chối tưới tràn bằng số liệu cụ thể và tổ chức ủ gốc chiều mát.",
        exactValue: "refuse_with_plan",
        expertReasoning:
          "Cam non A và cam đậu quả C mất nước là thiệt hại nặng cả năm/nhiều năm; trong khi đổi sang tưới gốc chiều mát giúp giữ lại đúng 7.100 lít cho toàn tổ.",
        commonMistake: "Chiều theo áp lực cá nhân làm cả tổ hụt nước giữa mùa khô.",
      },
    },
    {
      id: "step_4_field_note",
      order: 4,
      title: "Viết lịch tưới ngắn gửi tổ hợp tác",
      prompt:
        "Viết 1–2 câu thông báo lịch tưới trong 4 ngày tới (ghi rõ giờ tưới, cách tưới và lượng nước mỗi khu) để bà con làm thống nhất.",
      inputType: "short_text",
      minChars: 40,
      maxChars: 240,
      hint: "Nêu giờ tưới mát (sáng sớm/chiều muộn), mức 4.200L – 5.600L – 6.700L và giữ đáy 1.500L.",
      modelAnswer: {
        summary:
          "Tưới nhỏ giọt/ủ gốc vào sáng sớm hoặc chiều mát: cam non A 4.200L, chè B 5.600L, cam quả C 6.700L (tổng 16.500L). Giữ nguyên 1.500L đáy bể bảo vệ van và không tưới tràn buổi trưa.",
        expertReasoning:
          "Thông báo khuyến nông hiệu quả phải rõ số, rõ thời điểm và dễ nhớ để bà con làm theo ngay ngoài đồi.",
        commonMistake: "Chỉ nhắc chung chung 'mọi người tưới tiết kiệm nhé' không kèm định mức.",
        rubricChecks: [
          { id: "rc_amounts", label: "Có ghi rõ định mức lít hoặc tổng 16.500L cho các khu không?" },
          { id: "rc_time", label: "Có nêu tưới vào lúc mát / tránh tưới tràn buổi trưa không?" },
          { id: "rc_reserve", label: "Có nhắc giữ 1.500L đáy bể an toàn không?" },
        ],
      },
    },
  ],
  frictionPrompt:
    "Khi phải ngồi tính từng lít nước, cắt phương án làm nhanh tốn công và thuyết phục bà con đổi thói quen tưới, em thấy sao?",
  frictionPolarChoices: {
    positiveLabel: "Thích bài toán giữ cây & nguồn nước này",
    negativeLabel: "Thấy nặng đầu chuyện tính toán & thuyết phục",
  },
  postTaskLoop: {
    disconfirmationInsight:
      "Làm nông lâm kỹ thuật không chỉ là ra đồng chăm cây mà còn là bài toán chia nguồn lực hạn chế và giải thích để bà con cùng làm theo. Nếu thấy phần tính nước và điều phối quá áp lực, em thử so sánh với một nhóm thiên về kỹ thuật điện hoặc sáng tạo xem sao.",
    microNextStep:
      "Trong tuần này, thử quan sát 1 vườn rau hoặc cây quanh nhà xem buổi trưa và chiều mát đất khô khác nhau thế nào.",
    pathwayBridge: {
      vocationalPath: "Trung cấp / Cao đẳng kỹ thuật nông nghiệp, khuyến nông, lâm nghiệp hoặc thú y (2–3 năm).",
      academicPath: "THPT -> Đại học Nông - Lâm, Thủy lợi, Quản lý tài nguyên môi trường (4 năm).",
      localJobExamples: [
        "Kỹ thuật viên hợp tác xã nông sản sạch",
        "Cán bộ khuyến nông / bảo vệ thực vật xã",
        "Kỹ thuật viên lâm nghiệp & phòng cháy rừng",
      ],
      keyFoundationSkills: [
        "Tính toán định mức & dự phòng rủi ro thời tiết",
        "Quan sát giai đoạn sinh trưởng cây trồng",
        "Thuyết phục bằng lợi ích rõ ràng",
      ],
    },
    parentSummarySnippet:
      "Con vừa thử vai trò kỹ thuật viên khuyến nông: tính chia 16.500 lít nước tưới mùa khô cho 3 khu vườn để cứu cây mà không cạn bể. Nếu con hợp với bài toán tài nguyên và cây trồng, các hướng nông nghiệp công nghệ cao hoặc lâm nghiệp rất phù hợp.",
  },
};

export const ROOF_TRUSS_TASK: ExplorationTask = {
  id: "task_the_chat_khung_kho_mai_ton",
  version: 1,
  active: true,
  format: "deep",
  domainCode: "THE_CHAT_THU_CONG",
  subDomainTag: "xay_dung_co_khi_nong_thon",
  track: "shared",
  estimatedMinutes: 12,
  title: "Kiểm tra khung mái kho nông sản chống gió giật",
  coreFriction:
    "Đo đạc chính xác từng thanh vật tư, tính dư hao hụt cắt ghép, kiểm tra điểm yếu kết cấu và kiên quyết không bớt sắt/bu-lông để hạ giá.",
  openingFraming:
    "Bài này không chấm điểm. Em thử làm thợ cơ khí – xây dựng cùng chú Hai kiểm tra lại bản dự toán khung mái tôn cho kho sấy thảo quả ở xã trước mùa mưa bão.",
  safetyDisclaimer:
    "Lưu ý an toàn: Mọi số liệu chỉ dùng cho mô phỏng trên giấy. Không tự ý leo mái cao, dùng máy hàn hoặc máy cắt sắt khi không có người có chuyên môn và đồ bảo hộ.",
  scenarioIntro:
    "Kho nông sản dài 8 m, rộng 4 m ở sườn đồi thoáng gió. Thợ phụ vừa lập danh sách vật tư nhanh, nhưng chú Hai nghi ngờ có sai sót kích thước và thiếu giằng chống bão.",
  contrastingDomainCodes: CONTRASTING_DOMAINS.THE_CHAT_THU_CONG,
  dataBlocks: [
    {
      type: "rule_card",
      title: "Tiêu chuẩn an toàn tối thiểu cho mái vùng gió lớn",
      items: [
        "Thanh xà gồ sắt hộp tiêu chuẩn ngoài tiệm dài 6 m / cây.",
        "Kho dài 8 m cần nối xà gồ dọc chiều dài; mối nối PHẢI nằm đúng trên kèo chịu lực, không treo lơ lửng giữa hai kèo.",
        "Mỗi vị trí vì kèo phải có giằng chéo / bản mã bắt bu-lông chắc chắn và tính thêm ~10% hao hụt cắt nối.",
      ],
    },
    {
      type: "table",
      title: "Danh sách vật tư thợ phụ đề xuất",
      headers: ["Hạng mục", "Số lượng đề xuất", "Ghi chú thực tế"],
      rows: [
        ["Xà gồ dọc mái (4 đường × 8 m)", "5 cây (loại 6 m)", "Tổng 30 m cho nhu cầu 32 m"],
        ["Vít bắn tôn chống bão", "Loại thường, không long-đen cao su", "Dễ dột và tốc mái khi gió giật"],
        ["Giằng chéo giữa các kèo", "Bỏ qua để tiết kiệm 450.000đ", "Đồi thoáng, mùa mưa có gió xoáy"],
      ],
    },
  ],
  steps: [
    {
      id: "step_1_purlin_length",
      order: 1,
      title: "Tính tổng chiều dài xà gồ cần dùng",
      prompt: "Kho dài 8 m và cần 4 đường xà gồ chạy dọc mái. Tổng số mét xà gồ cần thiết (chưa tính hao hụt) là bao nhiêu?",
      inputType: "number_calc",
      unit: "m",
      hint: "Lấy số đường xà gồ × chiều dài kho.",
      modelAnswer: {
        summary: "Cần ít nhất 32 m xà gồ (chưa tính hao hụt).",
        exactValue: 32,
        tolerance: 0,
        expertReasoning:
          "4 × 8 = 32 m. Thợ phụ chỉ đặt 5 cây 6 m = 30 m nên chắc chắn bị thiếu 2 m ngay khi lên khung.",
        commonMistake: "Tính theo chiều rộng 4 m thay vì chiều dài 8 m của mái.",
      },
    },
    {
      id: "step_2_bars_needed",
      order: 2,
      title: "Quy đổi sang số cây sắt hộp 6 m phải mua",
      prompt: "Mỗi cây sắt hộp dài 6 m. Cần mua tối thiểu bao nhiêu cây nguyên để đủ ít nhất 32 m (không thiếu)?",
      inputType: "number_calc",
      unit: "cây",
      hint: "Chia 32 cho 6 rồi làm tròn lên số cây nguyên.",
      modelAnswer: {
        summary: "Cần mua tối thiểu 6 cây sắt hộp 6 m (= 36 m).",
        exactValue: 6,
        tolerance: 0,
        expertReasoning:
          "32 / 6 = 5,33 -> bắt buộc mua 6 cây (36 m), phần dư ~4 m dùng cho đoạn nối chồng trên kèo hoặc thanh chống góc.",
        commonMistake: "Làm tròn xuống thành 5 cây vì thấy sát 5,3.",
      },
    },
    {
      id: "step_3_safety_tradeoff",
      order: 3,
      title: "Quyết định khi chủ kho muốn cắt bớt để giảm giá",
      prompt:
        "Chủ kho bảo: 'Thôi bỏ giằng chéo với dùng vít thường cho đỡ gần 600 nghìn, kho chứa thảo quả chứ có phải nhà ở đâu'. Em xử lý thế nào?",
      inputType: "single_choice",
      hint: "Hãy nghĩ đến hậu quả khi gió giật làm tốc mái cả mùa nông sản.",
      options: [
        { id: "cut_cost", label: "Làm theo ý chủ kho cho nhanh chốt việc và đỡ mất lòng." },
        {
          id: "hold_line",
          label:
            "Giải thích rõ rủi ro tốc mái/dột hỏng cả kho thảo quả trị giá chục triệu; giữ giằng chéo và vít long-đen, chỉ gợi ý tối ưu hao hụt cắt sắt.",
        },
        { id: "do_silently", label: "Im lặng cứ mua đủ đồ tốt rồi lúc xong tự cộng tiền thêm vào hóa đơn." },
      ],
      modelAnswer: {
        summary: "Kiên quyết giữ hạng mục an toàn và giải thích bằng thiệt hại thực tế.",
        exactValue: "hold_line",
        expertReasoning:
          "Người thợ có uy tín không đánh đổi kết cấu chịu lực để hạ báo giá, mà chỉ cho khách thấy 600 nghìn bảo vệ cả mùa thảo quả và an toàn người ra vào.",
        commonMistake: "Tự ý bỏ giằng chéo hoặc tự tăng tiền sau khi xong việc mà không báo trước.",
      },
    },
    {
      id: "step_4_check_list",
      order: 4,
      title: "Viết 3 gạch đầu dòng nghiệm thu trước khi lợp tôn",
      prompt:
        "Viết 2–3 gạch đầu dòng những điểm phải soi kỹ trước khi leo lên lợp tôn mái kho (vd: vị trí mối nối, giằng chéo, loại vít).",
      inputType: "short_text",
      minChars: 40,
      maxChars: 240,
      hint: "Nhắc đủ 3 rủi ro chính từ bảng vật tư.",
      modelAnswer: {
        summary:
          "1) Mối nối xà gồ nằm đúng trên vì kèo chịu lực, đủ 6 cây (36 m). 2) Có đầy đủ giằng chéo và bản mã bắt chặt. 3) Dùng vít có long-đen cao su chống dột và siết đủ điểm chịu gió.",
        expertReasoning:
          "Danh sách kiểm tra ngắn gọn tại hiện trường giúp bắt lỗi trước khi hoàn thiện, đỡ phải tháo dỡ tốn gấp đôi công.",
        commonMistake: "Chỉ ghi chung chung 'kiểm tra kỹ khung chắc chắn'.",
        rubricChecks: [
          { id: "rc_joint", label: "Có nhắc mối nối xà gồ nằm trên kèo hoặc đủ 6 cây không?" },
          { id: "rc_brace", label: "Có kiểm tra giằng chéo chống gió giật không?" },
          { id: "rc_screw", label: "Có nhắc loại vít long-đen cao su chống dột không?" },
        ],
      },
    },
  ],
  frictionPrompt:
    "Khi phải đo tính sát từng thanh sắt, soi mối nối và giữ chuẩn an toàn dù khách muốn bớt tiền, em thấy cuốn hay thấy áp lực?",
  frictionPolarChoices: {
    positiveLabel: "Thích cảm giác làm chắc & chuẩn kỹ thuật",
    negativeLabel: "Thấy gò bó chuyện đo đạc & kèo nài giá",
  },
  postTaskLoop: {
    disconfirmationInsight:
      "Nghề xây dựng và cơ khí đòi hỏi mắt đo chính xác và bản lĩnh không làm ẩu trước sức ép giá rẻ. Nếu em thấy thích nhìn công trình đứng vững nhờ tính đúng từng thanh sắt, đây là tín hiệu rất đáng thử tiếp.",
    microNextStep:
      "Trong tuần này, thử quan sát khung mái tôn hoặc giàn phơi quanh nhà xem thanh giằng chéo được đặt ở đâu và vì sao.",
    pathwayBridge: {
      vocationalPath: "Trung cấp / Cao đẳng kỹ thuật hàn - cơ khí, xây dựng dân dụng, mộc và thủ công mỹ nghệ (2–3 năm).",
      academicPath: "THPT -> Đại học Xây dựng, Cầu đường, Cơ khí chế tạo (4 năm).",
      localJobExamples: [
        "Thợ cơ khí hàn khung mái, nhà thép tiền chế",
        "Thợ xây / đội trưởng thi công công trình dân dụng bản",
        "Thợ mộc, đan lát & đồ thủ công truyền thống",
      ],
      keyFoundationSkills: [
        "Tính kích thước & hao hụt vật tư",
        "Đọc sơ đồ chịu lực cơ bản",
        "Kỷ luật an toàn và trung thực báo giá",
      ],
    },
    parentSummarySnippet:
      "Con vừa thử vai trò thợ cơ khí – xây dựng: tính vật tư sắt hộp và bắt lỗi an toàn trên mái kho nông sản chống gió giật. Nếu con hợp với việc đo đạc, tính chắc tay và làm sản phẩm thật, các nghề cơ khí, xây dựng hoặc mộc rất đáng cân nhắc.",
  },
};

export const BATCH_3_EXPLORATION_TASKS: ExplorationTask[] = [
  HILLSIDE_IRRIGATION_TASK,
  ROOF_TRUSS_TASK,
];
