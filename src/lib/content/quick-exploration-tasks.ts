import { CONTRASTING_DOMAINS, type ExplorationTask } from "../work-samples/types";

// ============================================================================
// 16 BAI NGAN (`dilemma` & `spot_flaw`, 3-4 phut, phan hoi tuc thi offline)
// ----------------------------------------------------------------------------
// Du 8/8 nhom linh vuc x 2 dinh dang (`1 dilemma` + `1 spot_flaw` moi nhom)
// de hoc sinh co the vuot cong xac nhan cheo >= 2 nguon ngay tu tang nhanh
// hoac ket hop voi `pairwise` / `deep`.
// ============================================================================

export const QUICK_EXPLORATION_TASKS: ExplorationTask[] = [
  // ---------- 1. KHOA_HOC_KHAM_PHA ----------
  {
    id: "quick_khoa_hoc_dilemma",
    version: 1,
    active: true,
    format: "dilemma",
    domainCode: "KHOA_HOC_KHAM_PHA",
    subDomainTag: "kiem_nghiem_nuoc",
    track: "shared",
    estimatedMinutes: 3,
    title: "Mẫu nước suối đục bất thường sát giờ nộp",
    coreFriction: "Chọn giữa nộp báo cáo đúng hạn bằng số chưa chắc chắn hay báo thiếu bằng chứng dù bị thúc.",
    openingFraming: "Tình huống 3 phút · Không có đáp án lấy điểm. Chọn cách em sẽ làm thật nếu đứng ở vị trí đó.",
    safetyDisclaimer: null,
    scenarioIntro:
      "Em phụ lấy mẫu nước sinh hoạt cho 3 xóm. 4 giờ chiều phải nộp báo cáo, nhưng mẫu của xóm 3 bị rơi mất nắp trong lúc đi đường nên có thể đã nhiễm bụi đất. Anh phụ trách nhắn giục gửi ngay cho kịp họp xã.",
    contrastingDomainCodes: CONTRASTING_DOMAINS.KHOA_HOC_KHAM_PHA,
    dataBlocks: [],
    extraExample: "Trong kiểm nghiệm thực tế, 1 mẫu nước bị nhiễm bẩn khi vận chuyển có thể khiến xã hiểu nhầm là nguồn nước cả xóm bị ô nhiễm (hoặc ngược lại bỏ sót nguy cơ thật).",
    steps: [
      {
        id: "q_kh_d_1",
        order: 1,
        title: "Em xử lý báo cáo xóm 3 thế nào?",
        prompt: "Chọn 1 cách xử lý em thấy hợp lý nhất:",
        inputType: "single_choice",
        options: [
          { id: "copy_x2", label: "Lấy tạm số liệu xóm 2 kế bên điền vào cho đủ bảng, họp xong đi đo lại." },
          { id: "report_gap", label: "Gửi kết quả xóm 1–2, ghi rõ mẫu xóm 3 bị hỏng cần lấy lại sáng mai dù bị nhắc chậm." },
          { id: "send_dirty", label: "Vẫn đem mẫu đó đi đo và nộp kết quả bình thường, không ghi chú sự cố." },
        ],
        modelAnswer: { summary: "Ghi nhận trung thực sự cố mẫu hỏng.", exactValue: "report_gap", expertReasoning: "Tính toàn vẹn mẫu quan trọng hơn tốc độ nộp bảng.", commonMistake: "Sợ bị mắng nên lấp chỗ trống." },
      },
    ],
    optionFeedback: {
      copy_x2: {
        headline: "Đủ bảng đúng giờ, nhưng số liệu giả có thể che mất nguồn nước bẩn thật",
        consequence: "Nếu xóm 3 đang bị rò nước thải mà báo sạch theo xóm 2, cả xóm có thể dùng nước kém an toàn mà không biết.",
        tradeOff: "Cái giá của việc làm đẹp báo cáo là đánh mất độ tin cậy của toàn bộ đợt đo.",
      },
      report_gap: {
        headline: "Bị nhắc vì thiếu 1 dòng, nhưng bảo vệ được sự thật của số liệu",
        consequence: "Người họp xã biết rõ chỉ tiêu xóm 1–2 đã xong và chủ động hoãn kết luận riêng xóm 3 đến khi có mẫu sạch.",
        tradeOff: "Trong nghề kiểm nghiệm, em thường xuyên phải chịu áp lực thúc giục nhưng không được phép đoán bù.",
      },
      send_dirty: {
        headline: "Nộp đủ số thật từ máy, nhưng lại là số của bụi đất ngoài đường",
        consequence: "Chỉ số nhiễm khuẩn tăng vọt giả tạo khiến xã tốn công kiểm tra nhầm và bà con hoang mang.",
        tradeOff: "Đo bằng mẫu lỗi còn tệ hơn chưa đo vì nó tạo ra bằng chứng sai.",
      },
    },
    frictionPrompt: "Phải chịu nhắc nhở để giữ đúng câu 'chưa có bằng chứng thì không kết luận' — em thấy sao?",
    frictionPolarChoices: {
      positiveLabel: "Em thích sự rõ ràng, sòng phẳng đó",
      negativeLabel: "Thấy áp lực khi phải làm trái ý người giục",
    },
    postTaskLoop: {
      disconfirmationInsight: "Nghề kiểm nghiệm – quan trắc thường đối mặt với áp lực nộp nhanh nhưng vẫn đòi hỏi giữ nguyên tắc bằng chứng.",
      microNextStep: "Thử bài kiểm nghiệm thực tế sâu hơn về nhật ký trạm đo mưa để xem em có hợp không.",
      pathwayBridge: { vocationalPath: "CĐ/TC Kiểm nghiệm, Trắc địa, Quan trắc.", academicPath: "ĐH Khoa học môi trường, Hóa phân tích.", localJobExamples: ["Kỹ thuật viên nước sạch", "Quan trắc khí tượng"], keyFoundationSkills: ["Trung thực số liệu", "Ghi chú sai số"] },
      parentSummarySnippet: "Con vừa thử tình huống đạo đức số liệu trong kiểm nghiệm nước sinh hoạt.",
    },
  },
  {
    id: "quick_khoa_hoc_spot",
    version: 1,
    active: true,
    format: "spot_flaw",
    domainCode: "KHOA_HOC_KHAM_PHA",
    subDomainTag: "quan_trac_dat",
    track: "shared",
    estimatedMinutes: 3,
    title: "Soi bảng ghi độ ẩm đất trước khi trồng",
    coreFriction: "Nhận ra kết luận bị lệch do bỏ sót điều kiện đo khác nhau giữa các dòng.",
    openingFraming: "Giải đố nhanh 3 phút · Có 1 điểm bất hợp lý trong bảng đo dưới đây.",
    safetyDisclaimer: null,
    scenarioIntro: "Một nhóm đi đo độ ẩm đất ở 4 thửa để chọn giống ngô. Chỉ nhìn bảng dưới đây, kết luận 'Thửa 3 giữ nước tốt nhất' có lỗ hổng nào?",
    contrastingDomainCodes: CONTRASTING_DOMAINS.KHOA_HOC_KHAM_PHA,
    dataBlocks: [
      {
        type: "table",
        title: "Nhật ký đo độ ẩm đất",
        headers: ["Thửa", "Giờ đo", "Độ ẩm", "Ghi chú"],
        rows: [
          ["Thửa 1", "11:30 trưa", "35%", "Nắng gắt"],
          ["Thửa 2", "11:45 trưa", "38%", "Nắng gắt"],
          ["Thửa 3", "06:30 sáng", "52%", "Vừa mưa phùn đêm qua"],
          ["Thửa 4", "12:00 trưa", "33%", "Nắng gắt"],
        ],
      },
    ],
    extraExample: "Khi so sánh 2 giống cây hoặc 2 mảnh đất, người làm nghiên cứu phải giữ các yếu tố phụ (giờ đo, thời tiết) càng giống nhau càng tốt.",
    steps: [
      {
        id: "q_kh_s_1",
        order: 1,
        title: "Điểm sai lớn nhất của bảng này là gì?",
        prompt: "Chọn lỗ hổng quan trọng nhất:",
        inputType: "single_choice",
        options: [
          { id: "time_weather", label: "Thửa 3 đo lúc sáng sớm sau mưa phùn, không cùng điều kiện nắng trưa với 3 thửa kia." },
          { id: "low_pct", label: "Độ ẩm Thửa 4 chỉ 33% là số máy đo bị hỏng chắc chắn." },
          { id: "four_plots", label: "Chỉ đo 4 thửa là số chẵn nên không tính trung bình được." },
        ],
        modelAnswer: { summary: "Điều kiện đo Thửa 3 khác hẳn 3 thửa còn lại.", exactValue: "time_weather", expertReasoning: "Không so sánh táo với cam trong thí nghiệm.", commonMistake: "Chỉ nhìn con số lớn nhất 52%." },
      },
    ],
    optionFeedback: {
      time_weather: {
        headline: "Soi chuẩn! Thửa 3 thắng do điều kiện đo khác, chưa chắc do đất tốt",
        consequence: "Nếu vội kết luận rồi dồn giống tốt vào Thửa 3, vụ sau có thể mất mùa vì đất thực chất giữ nước bình thường.",
        tradeOff: "Muốn chắc chắn phải đo lại tất cả cùng khung giờ, hơi tốn công nhưng không bị số liệu đánh lừa.",
      },
      low_pct: {
        headline: "33% vẫn bình thường dưới nắng trưa gắt",
        consequence: "Nếu đổ lỗi cho máy hỏng mà bỏ qua giờ đo, em vẫn giữ nguyên kết luận sai về Thửa 3.",
        tradeOff: "Trước khi nghi máy hỏng, người làm khoa học luôn kiểm tra bối cảnh đo trước.",
      },
      four_plots: {
        headline: "Số chẵn hay lẻ không ảnh hưởng phép tính trung bình",
        consequence: "Lỗ hổng thật nằm ở việc Thửa 3 đo sau mưa lúc sáng sớm trong khi 3 thửa kia đo giữa trưa.",
        tradeOff: "Bám vào chi tiết sai khiến vấn đề thật bị lọt qua.",
      },
    },
    frictionPrompt: "Ngồi soi xem dữ liệu có bị 'lừa' bởi chi tiết nhỏ ở cột ghi chú như vậy — em thấy cuốn hay mệt?",
    frictionPolarChoices: {
      positiveLabel: "Thích kiểu bắt lỗi logic này",
      negativeLabel: "Thấy hơi rối và tẻ nhạt",
    },
    postTaskLoop: {
      disconfirmationInsight: "Công việc phân tích & kiểm nghiệm dành rất nhiều thời gian kiểm tra xem điều kiện đo có công bằng không.",
      microNextStep: "Thử bài đo mưa dài hơn nếu em thích cảm giác bắt lỗi dữ liệu.",
      pathwayBridge: { vocationalPath: "CĐ Kiểm nghiệm / Trắc địa.", academicPath: "ĐH Khoa học tự nhiên, Môi trường.", localJobExamples: ["Nhân viên kiểm soát chất lượng", "Kỹ thuật viên đất - nước"], keyFoundationSkills: ["So sánh công bằng", "Đọc ghi chú bối cảnh"] },
      parentSummarySnippet: "Con vừa thử bắt lỗi điều kiện đo trong một bảng số liệu đất trồng.",
    },
  },

  // ---------- 2. KY_THUAT_CONG_NGHE ----------
  {
    id: "quick_ky_thuat_dilemma",
    version: 1,
    active: true,
    format: "dilemma",
    domainCode: "KY_THUAT_CONG_NGHE",
    subDomainTag: "sua_xe_dien",
    track: "shared",
    estimatedMinutes: 3,
    title: "Khách nhờ đấu tắt pin xe đạp điện cho kịp đi chợ",
    coreFriction: "Cân nhắc giữa làm hài lòng khách ngay lập tức hay kiên quyết giữ mạch bảo vệ an toàn.",
    openingFraming: "Tình huống 3 phút · Chọn cách em sẽ làm thật nếu đứng ở tiệm sửa xe.",
    safetyDisclaimer: "Lưu ý: Không tự tháo lắp ắc-quy hoặc đấu tắt mạch điện tại nhà.",
    scenarioIntro:
      "Xe đạp điện của một bác khách bị hỏng mạch bảo vệ chống quá dòng trên bộ pin. Bác cần xe chở hàng đi chợ sáng sớm nên bảo: 'Cháu đấu thẳng qua mạch cho chạy tạm, mai bác quay lại thay'.",
    contrastingDomainCodes: CONTRASTING_DOMAINS.KY_THUAT_CONG_NGHE,
    dataBlocks: [],
    extraExample: "Mạch bảo vệ (BMS) trên pin xe điện ngăn chập cháy khi quá tải hoặc khi sạc đầy — bỏ qua mạch có thể khiến pin phồng nóng nhanh.",
    steps: [
      {
        id: "q_kt_d_1",
        order: 1,
        title: "Em quyết định thế nào?",
        prompt: "Chọn 1 hướng xử lý:",
        inputType: "single_choice",
        options: [
          { id: "bypass", label: "Đấu tắt chạy tạm cho bác kịp buổi chợ, dặn bác nhớ sạc canh giờ." },
          { id: "refuse_temp", label: "Từ chối đấu tắt vì nguy cơ cháy pin; chấp nhận mất lượt sửa nhanh hoặc đề xuất đổi tạm bộ ắc-quy dự phòng nếu có." },
          { id: "silent_patch", label: "Tự cắt dây cho chạy và lấy tiền công rẻ hơn mà không nói rõ rủi ro." },
        ],
        modelAnswer: { summary: "Không đấu tắt mạch bảo vệ pin.", exactValue: "refuse_temp", expertReasoning: "Rủi ro cháy nổ lớn hơn sự bất tiện 1 buổi chợ.", commonMistake: "Nể khách quen nên làm ẩu." },
      },
    ],
    optionFeedback: {
      bypass: {
        headline: "Khách vui sáng nay, nhưng rủi ro cháy pin nằm ở nhà bác",
        consequence: "Nếu pin quá nhiệt khi leo dốc chở nặng hoặc sạc qua đêm quên rút, thiệt hại vượt xa một buổi chợ.",
        tradeOff: "Làm thợ dễ dãi lấy lòng ngắn hạn rất dễ mang trách nhiệm lớn khi sự cố xảy ra.",
      },
      refuse_temp: {
        headline: "Khách có thể bực ngay lúc đó, nhưng an toàn và uy tín tiệm được giữ",
        consequence: "Nhiều khách sau khi hiểu rõ nguy cơ cháy nổ sẽ quay lại tin tưởng tiệm vì làm ăn có nguyên tắc.",
        tradeOff: "Nghề kỹ thuật luôn phải quen với việc nói 'không làm được kiểu đó' dù mất tiền công ngay trước mắt.",
      },
      silent_patch: {
        headline: "Rủi ro cao nhất: khách tưởng xe đã sửa xong hoàn toàn",
        consequence: "Vì không biết mạch bảo vệ đã mất, khách cứ chạy nặng và sạc như bình thường — cực kỳ nguy hiểm.",
        tradeOff: "Giấu rủi ro kỹ thuật với người dùng là lỗi đạo đức nghề nặng nhất.",
      },
    },
    frictionPrompt: "Phải giữ cứng nguyên tắc an toàn ngay cả khi khách giục và chấp nhận mất khách — em thấy sao?",
    frictionPolarChoices: {
      positiveLabel: "Em thấy yên tâm khi làm đúng chuẩn",
      negativeLabel: "Thấy khó chịu khi phải từ chối khách",
    },
    postTaskLoop: {
      disconfirmationInsight: "Thợ điện/xe điện giỏi không chỉ khéo tay mà còn phải dám từ chối các kiểu sửa tắt nguy hiểm.",
      microNextStep: "Thử bài sâu hơn về nhảy át-tô-mát xưởng may để kiểm tra tư duy tính tải.",
      pathwayBridge: { vocationalPath: "TC/CĐ Điện dân dụng, Sửa xe điện, Điện mặt trời.", academicPath: "ĐH Kỹ thuật điện, Tự động hóa.", localJobExamples: ["Tiệm sửa xe điện", "Thợ điện mặt trời"], keyFoundationSkills: ["Nguyên tắc an toàn mạch", "Giải thích rủi ro dễ hiểu"] },
      parentSummarySnippet: "Con vừa xử lý tình huống an toàn pin xe điện trong nghề kỹ thuật.",
    },
  },
  {
    id: "quick_ky_thuat_spot",
    version: 1,
    active: true,
    format: "spot_flaw",
    domainCode: "KY_THUAT_CONG_NGHE",
    subDomainTag: "an_toan_o_cam",
    track: "shared",
    estimatedMinutes: 3,
    title: "Soi ổ cắm dùng chung ở gian bếp",
    coreFriction: "Nhìn nhanh thông số công suất và phát hiện thiết bị gây quá tải ổ nối.",
    openingFraming: "Giải đố nhanh 3 phút · Tìm điểm nguy hiểm nhất trên ổ cắm nối dài.",
    safetyDisclaimer: "Lưu ý: Không tự thử cắm quá tải thiết bị điện thật.",
    scenarioIntro: "Một ổ cắm nối dài dây nhỏ chịu tải tối đa 2.200 W đang cắm đồng thời 3 món dưới đây. Cặp nào bật cùng lúc sẽ quá tải ngay?",
    contrastingDomainCodes: CONTRASTING_DOMAINS.KY_THUAT_CONG_NGHE,
    dataBlocks: [
      {
        type: "table",
        title: "Thiết bị trên ổ cắm (giới hạn 2.200 W)",
        headers: ["Thiết bị", "Công suất ghi trên tem"],
        rows: [
          ["Ấm siêu tốc", "1.800 W"],
          ["Bếp từ mini", "1.500 W"],
          ["Sạc điện thoại", "20 W"],
        ],
      },
    ],
    extraExample: "Với nguồn điện lưới gia đình, các thiết bị tỏa nhiệt (ấm điện, bàn là, bếp từ) thường ngốn điện gấp hàng chục lần sạc điện thoại hoặc đèn LED.",
    steps: [
      {
        id: "q_kt_s_1",
        order: 1,
        title: "Tình huống nào làm ổ cắm nóng chảy nhanh nhất?",
        prompt: "Chọn phương án đúng:",
        inputType: "single_choice",
        options: [
          { id: "kettle_stove", label: "Bật ấm siêu tốc + bếp từ mini cùng lúc (3.300 W > 2.200 W)." },
          { id: "kettle_charger", label: "Bật ấm siêu tốc + sạc điện thoại cùng lúc (1.820 W)." },
          { id: "stove_charger", label: "Bật bếp từ mini + sạc điện thoại cùng lúc (1.520 W)." },
        ],
        modelAnswer: { summary: "Ấm siêu tốc + bếp từ mini = 3.300 W, vượt xa 2.200 W.", exactValue: "kettle_stove", expertReasoning: "1.800 + 1.500 = 3.300 W, vượt 50% giới hạn ổ cắm.", commonMistake: "Sợ sạc điện thoại cắm chung làm chập." },
      },
    ],
    optionFeedback: {
      kettle_stove: {
        headline: "Đúng điểm nóng! Hai thiết bị sinh nhiệt cộng lại tới 3.300 W",
        consequence: "Dây nối nhỏ nóng rất nhanh, có thể chảy lớp vỏ nhựa ngay trong vài phút đun nước.",
        tradeOff: "Chịu khó đọc con số nhỏ trên tem thiết bị cứu cả nhà khỏi sự cố cháy chập.",
      },
      kettle_charger: {
        headline: "Chưa vượt ngưỡng: 1.820 W vẫn thấp hơn 2.200 W",
        consequence: "Sạc điện thoại chỉ 20 W nên không phải thủ phạm chính gây quá tải nhiệt.",
        tradeOff: "Nghề điện dựa vào cộng đúng công suất thay vì đoán theo cảm giác.",
      },
      stove_charger: {
        headline: "Chưa vượt ngưỡng: 1.520 W vẫn an toàn so với 2.200 W",
        consequence: "Điểm nguy hiểm thật nằm ở cặp 2 thiết bị tỏa nhiệt lớn chạy song song.",
        tradeOff: "Phải phân biệt được món ngốn điện lớn với món dùng ít điện.",
      },
    },
    frictionPrompt: "Đọc mấy con số công suất khô khan trên tem thiết bị để phòng rủi ro — em thấy hứng thú hay oải?",
    frictionPolarChoices: {
      positiveLabel: "Thích soi số kỹ thuật thực tế",
      negativeLabel: "Thấy khô khan và dễ nhầm",
    },
    postTaskLoop: {
      disconfirmationInsight: "Cơ sở của nghề điện là tính tải nhanh từ tem thông số nhỏ xíu.",
      microNextStep: "Thử bài tính tải xưởng may để trải nghiệm sâu hơn.",
      pathwayBridge: { vocationalPath: "TC/CĐ Điện dân dụng, Điện công nghiệp.", academicPath: "ĐH Kỹ thuật điện.", localJobExamples: ["Thợ điện dân dụng", "Lắp đặt điện mặt trời"], keyFoundationSkills: ["Đọc tem W/A/V", "Cộng tải nhanh"] },
      parentSummarySnippet: "Con vừa thử bài bắt lỗi quá tải ổ cắm điện theo thông số W.",
    },
  },

  // ---------- 3. NONG_LAM_NGU_MOI_TRUONG ----------
  {
    id: "quick_nong_lam_dilemma",
    version: 1,
    active: true,
    format: "dilemma",
    domainCode: "NONG_LAM_NGU_MOI_TRUONG",
    subDomainTag: "phong_sau_benh",
    track: "shared",
    estimatedMinutes: 3,
    title: "Phun thuốc gấp trước ngày hái hay chấp nhận giảm sản lượng",
    coreFriction: "Chọn giữa cứu vẻ đẹp/sản lượng lô rau trước mắt hay giữ thời gian cách ly an toàn.",
    openingFraming: "Tình huống 3 phút · Đặt mình vào vai chủ vườn rau bán cho bếp ăn trường học.",
    safetyDisclaimer: null,
    scenarioIntro:
      "Còn 3 ngày nữa là giao lô rau cải sạch cho bếp ăn bán trú. Sáng nay em thấy sâu róm cắn thủng khoảng 20% số lá ngoài. Hàng xóm bảo phun loại thuốc mạnh cho đẹp lá ngay, nhưng thuốc đó cần cách ly 7 ngày.",
    contrastingDomainCodes: CONTRASTING_DOMAINS.NONG_LAM_NGU_MOI_TRUONG,
    dataBlocks: [],
    extraExample: "Thời gian cách ly là số ngày tối thiểu sau khi phun để lượng thuốc giảm về mức an toàn cho người ăn.",
    steps: [
      {
        id: "q_nl_d_1",
        order: 1,
        title: "Em chọn hướng nào?",
        prompt: "Chọn 1 cách xử lý:",
        inputType: "single_choice",
        options: [
          { id: "spray_strong", label: "Phun thuốc mạnh ngay cho lá hết sâu, giao đủ số lượng đúng ngày." },
          { id: "accept_loss", label: "Không phun thuốc quá hạn cách ly; bắt tay + tỉa bỏ lá sâu, báo trước trường có thể thiếu ~20%." },
          { id: "mix_half", label: "Pha loãng một nửa liều thuốc mạnh rồi phun, hy vọng thuốc bay hết sớm." },
        ],
        modelAnswer: { summary: "Không phun thuốc vi phạm thời gian cách ly.", exactValue: "accept_loss", expertReasoning: "An toàn học sinh và uy tín vườn rau dài hạn quan trọng hơn 1 lô hàng.", commonMistake: "Tự ý pha loãng thuốc tưởng là hết dư lượng." },
      },
    ],
    optionFeedback: {
      spray_strong: {
        headline: "Đủ ký rau hôm nay, nhưng dư lượng thuốc còn trên lá giao thẳng cho học sinh",
        consequence: "Nếu kiểm tra an toàn thực phẩm phát hiện, vườn mất hợp đồng cả năm học và ảnh hưởng sức khỏe người ăn.",
        tradeOff: "Chạy theo mã đẹp ngắn hạn đánh mất thứ quý nhất của nông sản sạch: niềm tin.",
      },
      accept_loss: {
        headline: "Hụt 20% tiền lô này và tốn công nhặt sâu, nhưng giữ trọn uy tín",
        consequence: "Trường biết vườn trung thực và thường đặt mua lâu dài hoặc cho giao bù lứa sau.",
        tradeOff: "Người làm nông nghiệp sạch phải chấp nhận lỗ nhỏ khi thời tiết/sâu bệnh ập tới.",
      },
      mix_half: {
        headline: "Vừa không diệt hết sâu, vừa vẫn dính dư lượng thuốc",
        consequence: "Pha liều tùy tiện làm sâu dễ kháng thuốc hơn mà vẫn vi phạm quy tắc cách ly 7 ngày.",
        tradeOff: "Nước đôi trong kỹ thuật nông nghiệp thường nhận cả 2 hậu quả xấu.",
      },
    },
    frictionPrompt: "Chấp nhận hụt 20% doanh thu trước mắt và ra vườn nhặt lá sâu bằng tay để giữ chuẩn sạch — em thấy sao?",
    frictionPolarChoices: {
      positiveLabel: "Thấy đáng làm vì giữ cây & sức khỏe lâu dài",
      negativeLabel: "Thấy xót tiền và quá cực",
    },
    postTaskLoop: {
      disconfirmationInsight: "Làm nông nghiệp chất lượng cao đòi hỏi kiên nhẫn chấp nhận hao hụt tự nhiên thay vì dùng mẹo ngắn hạn.",
      microNextStep: "Thử bài chia nước tưới mùa khô để trải nghiệm thêm mặt tính toán của ngành.",
      pathwayBridge: { vocationalPath: "TC/CĐ Nông nghiệp công nghệ cao, Bảo vệ thực vật.", academicPath: "ĐH Nông - Lâm, An toàn thực phẩm.", localJobExamples: ["Chủ vườn rau sạch", "Kỹ thuật viên hợp tác xã"], keyFoundationSkills: ["Tuân thủ quy trình cách ly", "Báo trước sản lượng"] },
      parentSummarySnippet: "Con vừa thử tình huống chọn giữa sản lượng trước mắt và an toàn nông sản sạch.",
    },
  },
  {
    id: "quick_nong_lam_spot",
    version: 1,
    active: true,
    format: "spot_flaw",
    domainCode: "NONG_LAM_NGU_MOI_TRUONG",
    subDomainTag: "phong_chay_rung",
    track: "shared",
    estimatedMinutes: 3,
    title: "Soi rủi ro đốt nương sát ngày gió hanh",
    coreFriction: "Nhận ra lỗ hổng phòng cháy trước khi trời nổi gió Lào/hanh khô.",
    openingFraming: "Giải đố nhanh 3 phút · Tìm chi tiết nguy hiểm nhất trong kế hoạch phát dọn nương.",
    safetyDisclaimer: null,
    scenarioIntro: "Một tổ muốn đốt dọn thực bì sau khi làm cỏ nương cạnh bìa rừng thông vào cuối mùa khô. Kế hoạch ghi 3 điều dưới đây — chi tiết nào dễ gây cháy lan nhất?",
    contrastingDomainCodes: CONTRASTING_DOMAINS.NONG_LAM_NGU_MOI_TRUONG,
    dataBlocks: [
      {
        type: "rule_card",
        title: "Kế hoạch dự kiến",
        items: [
          "Thời điểm: 13:00 trưa ngày trời hanh khô, có gió thổi về phía bìa rừng.",
          "Đường băng cản lửa: phát rộng 1 m phía dưới dốc.",
          "Dụng cụ mang theo: 2 bình nước xịt tay và cành cây xanh.",
        ],
      },
    ],
    extraExample: "Ở vùng núi, lửa cháy ngược lên dốc nhanh gấp nhiều lần so với đi xuống, và giữa trưa là lúc cỏ khô giòn nhất.",
    steps: [
      {
        id: "q_nl_s_1",
        order: 1,
        title: "Lỗ hổng nguy hiểm nhất nằm ở đâu?",
        prompt: "Chọn rủi ro lớn nhất:",
        inputType: "single_choice",
        options: [
          { id: "noon_wind", label: "Đốt lúc 13:00 trưa hanh khô khi gió thổi thẳng về phía rừng thông + thiếu đường băng phía trên dốc." },
          { id: "two_sprayers", label: "Chỉ có 2 bình nước là quá ít vì màu bình không phải màu đỏ." },
          { id: "green_branch", label: "Dùng cành cây xanh không đúng quy định vì nặng." },
        ],
        modelAnswer: { summary: "Giờ đốt, hướng gió và hướng lửa lên dốc cực kỳ nguy hiểm.", exactValue: "noon_wind", expertReasoning: "Lửa leo dốc cộng gió đẩy về bìa rừng thông sẽ bùng phát trong vài phút.", commonMistake: "Bỏ qua yếu tố thời điểm và hướng gió." },
      },
    ],
    optionFeedback: {
      noon_wind: {
        headline: "Bắt lỗi chuẩn! Đốt trưa hanh + gió thổi vào rừng = nguy cơ cháy lan cực cao",
        consequence: "Đường băng cản lửa hẹp 1 m ở dưới dốc cũng không chặn được tàn lửa bay theo gió lên rừng thông.",
        tradeOff: "Làm lâm nghiệp luôn phải đọc thời tiết và địa hình trước khi chạm vào lửa.",
      },
      two_sprayers: {
        headline: "2 bình nước đúng là quá ít, nhưng màu bình không phải vấn đề",
        consequence: "Nguy cơ gốc nằm ở việc đốt lúc 13:00 nắng hanh và gió thổi thẳng vào rừng thông.",
        tradeOff: "Phải xử lý nguyên nhân gốc (giờ đốt, hướng gió) chứ không chỉ bắt lỗi hình thức.",
      },
      green_branch: {
        headline: "Cành cây xanh là dụng cụ dập lửa truyền thống hữu ích",
        consequence: "Vấn đề chí mạng là thời điểm giữa trưa gió lớn, đẩy tàn lửa bay thẳng sang tán thông.",
        tradeOff: "Cần hiểu điều kiện tự nhiên trước khi bàn đến dụng cụ.",
      },
    },
    frictionPrompt: "Phải nghĩ kỹ đến gió, độ dốc và rủi ro môi trường trước khi bắt tay làm — em thấy hợp hay nặng nề?",
    frictionPolarChoices: {
      positiveLabel: "Em thích kiểu quan sát tự nhiên thực tế này",
      negativeLabel: "Thấy nhiều biến số khó kiểm soát",
    },
    postTaskLoop: {
      disconfirmationInsight: "Cán bộ lâm nghiệp – môi trường phải luôn dự đoán trước thời tiết và địa hình để chặn sự cố trước khi xảy ra.",
      microNextStep: "Thử bài chia nước tưới mùa khô để đào sâu nhóm Nông - Lâm.",
      pathwayBridge: { vocationalPath: "TC/CĐ Lâm nghiệp, Bảo vệ rừng.", academicPath: "ĐH Quản lý tài nguyên rừng, Môi trường.", localJobExamples: ["Kiểm lâm / bảo vệ rừng", "Kỹ thuật viên hợp tác xã lâm nghiệp"], keyFoundationSkills: ["Đánh giá rủi ro địa hình", "Đọc hướng gió & thời tiết"] },
      parentSummarySnippet: "Con vừa thử bài phát hiện rủi ro cháy lan khi làm nương sát rừng.",
    },
  },

  // ---------- 4. KINH_DOANH_DICH_VU ----------
  {
    id: "quick_kinh_doanh_dilemma",
    version: 1,
    active: true,
    format: "dilemma",
    domainCode: "KINH_DOANH_DICH_VU",
    subDomainTag: "quan_ly_von_nho",
    track: "shared",
    estimatedMinutes: 3,
    title: "Khách quen xin mua chịu đúng lúc sắp cạn vốn nhập hàng",
    coreFriction: "Giữ lòng khách quen mà không làm đứt dòng tiền quay vòng của quầy hàng.",
    openingFraming: "Tình huống 3 phút · Đặt mình vào chủ quầy đặc sản / tạp hóa nhỏ.",
    safetyDisclaimer: null,
    scenarioIntro:
      "Em bán mật ong & tạp hóa ở chợ. Một cô khách quen hay mua nhiều xin lấy chịu 250.000đ đến cuối tháng trả. Nhưng sáng mai em cần đúng 250.000đ đó để nhập thêm thùng hàng đang bán chạy nhất.",
    contrastingDomainCodes: CONTRASTING_DOMAINS.KINH_DOANH_DICH_VU,
    dataBlocks: [],
    extraExample: "Nhiều quầy hàng nhỏ không lỗ vì bán ế, mà đóng cửa vì 'kẹt vốn' ở sổ ghi nợ của khách quen.",
    steps: [
      {
        id: "q_kd_d_1",
        order: 1,
        title: "Em xử lý sao với cô khách quen?",
        prompt: "Chọn 1 cách:",
        inputType: "single_choice",
        options: [
          { id: "allow_full", label: "Cho chịu đủ 250.000đ giữ tình cảm, sáng mai tạm bỏ không nhập hàng." },
          { id: "partial_clear", label: "Nói rõ sáng mai cần vốn nhập hàng; đề nghị cô trả trước 1 nửa hoặc hẹn ngày lấy hàng rồi ghi sổ hạn trả rõ." },
          { id: "hard_refuse", label: "Từ chối thẳng thừng: 'Quầy cháu không bán chịu cho ai hết' để khỏi rắc rối." },
        ],
        modelAnswer: { summary: "Thẳng thắn về dòng tiền nhưng giữ cách nói mềm mỏng.", exactValue: "partial_clear", expertReasoning: "Cân bằng giữa vòng quay vốn và mối quan hệ khách hàng.", commonMistake: "Nể nang cho chịu sạch vốn." },
      },
    ],
    optionFeedback: {
      allow_full: {
        headline: "Cô khách vui, nhưng mai quầy hết món bán chạy nhất",
        consequence: "Em mất doanh thu của nhiều khách khác chỉ vì kẹt tiền trong 1 món nợ.",
        tradeOff: "Chiều 1 người bằng vốn quay vòng có thể làm cả quầy bị hụt hơi.",
      },
      partial_clear: {
        headline: "Hơi ngại lúc mở lời, nhưng giữ được cả vốn lẫn khách",
        consequence: "Nói rõ lý do nhập hàng khiến đa số khách quen thông cảm; thỏa thuận hạn trả giúp sổ sách rành mạch.",
        tradeOff: "Người bán hàng giỏi phải khéo thương lượng cả chuyện tiền nong lẫn chuyện tình cảm.",
      },
      hard_refuse: {
        headline: "An toàn tuyệt đối cho vốn, nhưng có nguy cơ mất luôn khách quen",
        consequence: "Nếu cô khách tự ái chuyển sang tiệm kế bên, em mất doanh thu lặp lại mỗi tuần.",
        tradeOff: "Cứng nhắc quá cũng làm thu hẹp tệp khách hàng trung thành.",
      },
    },
    frictionPrompt: "Vừa phải tính chắc vòng quay tiền vốn vừa khéo giữ lòng khách quen — em thấy cuốn hay áp lực?",
    frictionPolarChoices: {
      positiveLabel: "Thích cảm giác xoay vốn & thương lượng khéo",
      negativeLabel: "Ngại nhất chuyện từ chối hoặc nhắc tiền",
    },
    postTaskLoop: {
      disconfirmationInsight: "Kinh doanh ở bản khó nhất là tách bạch tình cảm hàng xóm với kỷ luật dòng tiền.",
      microNextStep: "Thử bài dự toán gian hàng hội trại để xem em có hợp tính lời lỗ & chi phí ẩn không.",
      pathwayBridge: { vocationalPath: "TC/CĐ Bán hàng, Du lịch - Lễ tân, Nấu ăn.", academicPath: "CĐ/ĐH Kinh tế nông nghiệp, Du lịch, Kế toán.", localJobExamples: ["Chủ quầy đặc sản online", "Homestay bản địa"], keyFoundationSkills: ["Quản lý dòng tiền", "Giao tiếp thương lượng"] },
      parentSummarySnippet: "Con vừa thử xử lý tình huống khách quen mua chịu và giữ vốn quay vòng.",
    },
  },
  {
    id: "quick_kinh_doanh_spot",
    version: 1,
    active: true,
    format: "spot_flaw",
    domainCode: "KINH_DOANH_DICH_VU",
    subDomainTag: "tinh_gia_ban",
    track: "shared",
    estimatedMinutes: 3,
    title: "Soi bảng tính lãi bán măng khô online",
    coreFriction: "Bắt được chi phí ẩn làm 'lãi trên giấy' biến thành lỗ thật.",
    openingFraming: "Giải đố nhanh 3 phút · Tìm khoản thiếu trong bảng tính lãi 1 gói măng khô.",
    safetyDisclaimer: null,
    scenarioIntro: "Một bạn nhập măng khô từ bản giá 70.000đ/gói, rao bán online 90.000đ/gói và tính chắc mẩm lãi 20.000đ/gói. Nhìn chi phí thực tế bên dưới, kết luận đó sai ở đâu?",
    contrastingDomainCodes: CONTRASTING_DOMAINS.KINH_DOANH_DICH_VU,
    dataBlocks: [
      {
        type: "table",
        title: "Chi phí thực mỗi gói gửi đi xa",
        headers: ["Khoản mục", "Số tiền"],
        rows: [
          ["Giá nhập măng", "70.000đ"],
          ["Túi hút chân không + hộp carton", "8.000đ"],
          ["Phí sàn / chuyển khoản + hỗ trợ ship", "14.000đ"],
        ],
      },
    ],
    extraExample: "Người bán hàng online mới hay quên cộng hộp gói, băng keo, phí sàn và tỷ lệ khách boom hàng nên càng bán nhiều càng âm vốn.",
    steps: [
      {
        id: "q_kd_s_1",
        order: 1,
        title: "Thật sự mỗi gói đang lãi hay lỗ bao nhiêu?",
        prompt: "Chọn kết quả đúng:",
        inputType: "single_choice",
        options: [
          { id: "loss_2k", label: "Lỗ 2.000đ/gói vì tổng chi phí thực là 92.000đ (> 90.000đ)." },
          { id: "profit_20k", label: "Vẫn lãi 20.000đ vì túi và phí ship là tiền nhỏ." },
          { id: "profit_12k", label: "Lãi 12.000đ vì chỉ trừ tiền hộp, không cần trừ phí ship." },
        ],
        modelAnswer: { summary: "Bán 90.000đ nhưng tổng chi phí 92.000đ nên lỗ 2.000đ/gói.", exactValue: "loss_2k", expertReasoning: "70k + 8k + 14k = 92k > 90k.", commonMistake: "Chỉ lấy giá bán trừ giá nhập." },
      },
    ],
    optionFeedback: {
      loss_2k: {
        headline: "Tính chuẩn! Càng bán chạy gói này càng hụt vốn",
        consequence: "Bán 100 gói tưởng lãi 2 triệu nhưng thật ra âm 200.000đ chưa kể công đóng gói.",
        tradeOff: "Chịu khó bóc từng nghìn chi phí ẩn giúp kinh doanh sống khỏe thay vì 'làm giàu ảo'.",
      },
      profit_20k: {
        headline: "22.000đ phí gói + ship nuốt trọn khoản lãi 20.000đ",
        consequence: "Coi thường chi phí nhỏ là lý do số 1 khiến các bạn mới bán online bị cụt vốn.",
        tradeOff: "Kinh doanh thật không được phép làm tròn bỏ qua phí ẩn.",
      },
      profit_12k: {
        headline: "Quên mất 14.000đ phí sàn/ship là tiền ra thật từ túi em",
        consequence: "Khi cộng lại đủ mọi hóa đơn cuối tháng, số dư tài khoản vẫn thiếu 2.000đ mỗi gói.",
        tradeOff: "Mọi khoản mình trả thay cho khách đều phải tính vào giá vốn.",
      },
    },
    frictionPrompt: "Bóc từng nghìn tiền túi, hộp, phí ship để không bị 'lãi ảo' — em thấy hứng thú hay đau đầu?",
    frictionPolarChoices: {
      positiveLabel: "Thích soi số kỹ để bán có lãi thật",
      negativeLabel: "Thấy vụn vặt và dễ sót khoản",
    },
    postTaskLoop: {
      disconfirmationInsight: "Bán hàng giỏi không chỉ là đăng bài hay, mà là không bao giờ để phí ẩn ăn mòn lợi nhuận.",
      microNextStep: "Thử bài dự toán gian hàng hội trại để thực hành thêm.",
      pathwayBridge: { vocationalPath: "TC/CĐ Bán hàng, Thương mại điện tử cơ bản.", academicPath: "CĐ/ĐH Kế toán, Kinh tế, Thương mại.", localJobExamples: ["Bán nông sản online", "Kế toán hợp tác xã"], keyFoundationSkills: ["Tính giá vốn đủ phí ẩn", "Định giá có biên an toàn"] },
      parentSummarySnippet: "Con vừa thử bài bắt lỗi chi phí ẩn khi tính lãi bán nông sản online.",
    },
  },

  // ---------- 5. SUC_KHOE_CONG_DONG ----------
  {
    id: "quick_suc_khoe_dilemma",
    version: 1,
    active: true,
    format: "dilemma",
    domainCode: "SUC_KHOE_CONG_DONG",
    subDomainTag: "truc_tram_y_te",
    track: "academic_only",
    estimatedMinutes: 3,
    title: "Người nhà xin kê thuốc kháng sinh nhanh cho khỏi sốt",
    coreFriction: "Giữ đúng chuyên môn an toàn trước tâm lý nóng ruột của người nhà bệnh nhân.",
    openingFraming: "Tình huống 3 phút · Lộ trình ngành Y yêu cầu học hết THPT và CĐ/ĐH.",
    safetyDisclaimer: "Lưu ý y tế: Nội dung chỉ dùng cho mô phỏng hướng nghiệp, tuyệt đối không dùng để tự chẩn đoán hoặc kê thuốc tại nhà.",
    scenarioIntro:
      "Tại bàn đón tiếp trạm y tế, một bác dẫn con sốt nhẹ 1 ngày, chưa có dấu hiệu nhiễm khuẩn rõ. Bác giục: 'Bán cho bác vỉ kháng sinh liều mạnh cho nó nhanh khỏi đi học, lần trước uống vậy thấy đỡ'.",
    contrastingDomainCodes: CONTRASTING_DOMAINS.SUC_KHOE_CONG_DONG,
    dataBlocks: [],
    extraExample: "Dùng kháng sinh bừa bãi khi bị cảm virus không giúp mau khỏi mà làm vi khuẩn kháng thuốc, lần bệnh nặng sau thuốc không còn tác dụng.",
    steps: [
      {
        id: "q_sk_d_1",
        order: 1,
        title: "Em ứng xử sao khi bác nóng ruột?",
        prompt: "Chọn 1 cách:",
        inputType: "single_choice",
        options: [
          { id: "give_anyway", label: "Kê theo ý bác cho yên chuyện vì bác năn nỉ quá." },
          { id: "explain_and_check", label: "Bình tĩnh lắng nghe, mời bác sỹ/y sỹ khám trực tiếp và giải thích vì sao cảm virus không cần kháng sinh." },
          { id: "cold_refuse", label: "Quát bác thiếu hiểu biết rồi bảo đi về khi sốt chưa cao." },
        ],
        modelAnswer: { summary: "Giải thích bình tĩnh và để bác sĩ/y sĩ khám đánh giá.", exactValue: "explain_and_check", expertReasoning: "An toàn người bệnh kết hợp giao tiếp tôn trọng.", commonMistake: "Chiều lòng bệnh nhân hoặc cáu gắt." },
      },
    ],
    optionFeedback: {
      give_anyway: {
        headline: "Bác hài lòng lúc đó, nhưng cháu bé gánh rủi ro tác dụng phụ và kháng thuốc",
        consequence: "Nhân viên y tế đánh đổi kiến thức chuẩn lấy sự dễ chịu nhất thời.",
        tradeOff: "Trong ngành Y, chiều sai ý người nhà có thể trả giá bằng sức khỏe người bệnh.",
      },
      explain_and_check: {
        headline: "Tốn thêm 5 phút giải thích nhẹ nhàng, nhưng giữ được cả chuyên môn lẫn niềm tin",
        consequence: "Người nhà hiểu dấu hiệu cần quay lại theo dõi thay vì tự mua thuốc ngoài.",
        tradeOff: "Nghề Y vừa đòi hỏi kiến thức vững vừa đòi hỏi kiên nhẫn trước người đang lo lắng.",
      },
      cold_refuse: {
        headline: "Đúng nguyên tắc thuốc nhưng làm người bệnh sợ hỏi và dễ tự đi mua bậy ngoài quầy",
        consequence: "Bác có thể bỏ đi mua kháng sinh ở chỗ không hỏi han gì, nguy hiểm hơn.",
        tradeOff: "Đúng chuyên môn mà thiếu sự thấu cảm sẽ làm giảm hiệu quả chăm sóc cộng đồng.",
      },
    },
    frictionPrompt: "Phải giữ bình tĩnh, không cáu gắt nhưng cũng không chiều sai trước người nhà đang lo — em thấy sao?",
    frictionPolarChoices: {
      positiveLabel: "Thấy có ý nghĩa, mình kiên nhẫn được",
      negativeLabel: "Thấy quá căng thẳng về cảm xúc & trách nhiệm",
    },
    postTaskLoop: {
      disconfirmationInsight: "Nghề Y đòi hỏi song song đầu óc khoa học và sự bình tĩnh trước lo âu của bệnh nhân.",
      microNextStep: "Thử bài sâu về ca trực phòng y tế trường học nếu em quan tâm nhóm này.",
      pathwayBridge: { vocationalPath: null, academicPath: "Học hết THPT -> CĐ/ĐH Y, Dược, Điều dưỡng.", localJobExamples: ["Điều dưỡng", "Bác sĩ / Y sĩ trạm y tế xã", "Dược sĩ"], keyFoundationSkills: ["Bình tĩnh giải thích", "Không tự ý dùng thuốc"] },
      parentSummarySnippet: "Con vừa thử tình huống giao tiếp chuyên môn tại trạm y tế xã.",
    },
  },
  {
    id: "quick_suc_khoe_spot",
    version: 1,
    active: true,
    format: "spot_flaw",
    domainCode: "SUC_KHOE_CONG_DONG",
    subDomainTag: "theo_doi_benh_nhan",
    track: "academic_only",
    estimatedMinutes: 3,
    title: "Soi phiếu bàn giao ca trực phòng y tế",
    coreFriction: "Nhận ra dấu hiệu cảnh báo sớm bị bỏ sót trong một ghi chép sơ sài.",
    openingFraming: "Giải đố nhanh 3 phút · Lộ trình ngành Y bắt buộc THPT + CĐ/ĐH.",
    safetyDisclaimer: "Lưu ý y tế: Bài mô phỏng nhận diện dữ kiện, không thay thế hướng dẫn y khoa thật.",
    scenarioIntro: "Một bạn ghi nhanh phiếu bàn giao theo dõi cho ca sau. Thông tin nào đang THIẾU NGHIÊM TRỌNG nhất khiến ca sau không biết học sinh đang nặng lên hay đỡ?",
    contrastingDomainCodes: CONTRASTING_DOMAINS.SUC_KHOE_CONG_DONG,
    dataBlocks: [
      {
        type: "rule_card",
        title: "Phiếu bàn giao hiện tại",
        items: [
          "Tên: Em M. · Lớp 8B.",
          "Ghi chú: Đau bụng, nhìn mệt, đã cho nằm nghỉ và uống nước ấm.",
          "Dặn ca sau: Theo dõi tiếp nhé.",
        ],
      },
    ],
    extraExample: "Trong điều dưỡng/y tế, ghi 'thấy đỡ' hoặc 'hơi mệt' là quá mơ hồ — luôn cần mốc giờ, dấu hiệu sinh tồn đo được và lúc nào phải báo phụ huynh/chuyển tuyến.",
    steps: [
      {
        id: "q_sk_s_1",
        order: 1,
        title: "Thiếu sót nghiêm trọng nhất của phiếu bàn giao là gì?",
        prompt: "Chọn ý đúng nhất:",
        inputType: "single_choice",
        options: [
          { id: "missing_vitals", label: "Thiếu giờ bắt đầu, nhiệt độ/chỉ số đo được và vị trí/mức độ đau để ca sau so sánh." },
          { id: "missing_font", label: "Chữ ghi hơi ngắn, thiếu lời chúc mau khỏe." },
          { id: "missing_score", label: "Thiếu điểm học tập môn Thể dục của học sinh." },
        ],
        modelAnswer: { summary: "Thiếu mốc giờ và chỉ số quan sát cụ thể.", exactValue: "missing_vitals", expertReasoning: "Không có mốc so sánh thì ca sau không phát hiện kịp diễn biến xấu.", commonMistake: "Ghi theo cảm tính 'nhìn mệt'." },
      },
    ],
    optionFeedback: {
      missing_vitals: {
        headline: "Soi chuẩn! Không có giờ và chỉ số cụ thể thì không thể theo dõi diễn biến",
        consequence: "Nếu đau tăng hoặc sốt vọt lên sau 30 phút, ca sau không có mốc ban đầu để quyết định chuyển tuyến kịp thời.",
        tradeOff: "Nghề Y cực kỳ khắt khe chuyện ghi chép đầy đủ dù đang mệt cuối ca.",
      },
      missing_font: {
        headline: "Lời chúc dễ thương nhưng không cứu được thông tin chuyên môn",
        consequence: "Người nhận ca vẫn mù mờ về nhiệt độ, thời điểm đau và mức độ thay đổi.",
        tradeOff: "Trong bàn giao y tế, chính xác và ngắn gọn luôn đi trước.",
      },
      missing_score: {
        headline: "Điểm học tập không liên quan tới đánh giá y tế",
        consequence: "Thứ ca sau cần gấp là thời gian bắt đầu triệu chứng và các chỉ số đo được.",
        tradeOff: "Phải lọc nhanh đúng thông tin thiết yếu nhất.",
      },
    },
    frictionPrompt: "Giữ kỷ luật ghi chép chi tiết từng mốc giờ & chỉ số khi theo dõi người mệt — em thấy hợp hay quá gò bó?",
    frictionPolarChoices: {
      positiveLabel: "Thích sự cẩn thận để bảo vệ người bệnh",
      negativeLabel: "Thấy áp lực từng chi tiết nhỏ",
    },
    postTaskLoop: {
      disconfirmationInsight: "Hồ sơ điều dưỡng – y tế tốt phải giúp người vào ca sau đọc 10 giây hiểu ngay rủi ro.",
      microNextStep: "Thử bài sâu phòng y tế trường học nếu em muốn kiểm tra thêm.",
      pathwayBridge: { vocationalPath: null, academicPath: "Học hết THPT -> CĐ/ĐH Y, Dược, Điều dưỡng.", localJobExamples: ["Điều dưỡng viên", "Bác sĩ đa khoa"], keyFoundationSkills: ["Ghi nhận mốc giờ & triệu chứng", "Bàn giao mạch lạc"] },
      parentSummarySnippet: "Con vừa thử bài kiểm tra lỗi thiếu thông tin khi bàn giao ca trực y tế.",
    },
  },

  // ---------- 6. NGHE_THUAT_SANG_TAO ----------
  {
    id: "quick_nghe_thuat_dilemma",
    version: 1,
    active: true,
    format: "dilemma",
    domainCode: "NGHE_THUAT_SANG_TAO",
    subDomainTag: "quay_dung_su_kien",
    track: "shared",
    estimatedMinutes: 3,
    title: "Cắt bỏ cảnh quay công phu để video ngắn dễ xem trên điện thoại",
    coreFriction: "Dám hy sinh ý tưởng 'đẹp mắt mình thích' để phục vụ mục tiêu người xem.",
    openingFraming: "Tình huống 3 phút · Đặt mình vào người dựng video quảng bá lễ hội xã.",
    safetyDisclaimer: null,
    scenarioIntro:
      "Em quay được 1 đoạn phong cảnh mở đầu 25 giây rất đẹp lúc bình minh. Nhưng video đăng Zalo/TikTok cần người xem nắm ngay giờ và địa điểm lễ hội trong 5 giây đầu kẻo họ lướt qua mất.",
    contrastingDomainCodes: CONTRASTING_DOMAINS.NGHE_THUAT_SANG_TAO,
    dataBlocks: [],
    extraExample: "Trong dựng phim/truyền thông thực tế, 'giết đứa con tinh thần' (cắt bỏ cảnh đẹp nhưng thừa) là kỹ năng phân biệt làm nghệ thuật cho mình và làm sản phẩm cho người xem.",
    steps: [
      {
        id: "q_nt_d_1",
        order: 1,
        title: "Em chọn dựng thế nào?",
        prompt: "Chọn 1 hướng:",
        inputType: "single_choice",
        options: [
          { id: "keep_long", label: "Giữ nguyên 25 giây bình minh mở đầu vì quay rất cực và hình quá đẹp." },
          { id: "cut_hook", label: "Cắt xuống 3 giây đẹp nhất kèm chữ to giờ/địa điểm ngay đầu; giữ cảnh dài để đăng clip hậu trường riêng." },
          { id: "speed_up", label: "Tua nhanh gấp 5 lần toàn bộ 25 giây cho khỏi bỏ mất cảnh nào." },
        ],
        modelAnswer: { summary: "Rút ngắn phần mở để đưa thông tin chính lên ngay 3 giây đầu.", exactValue: "cut_hook", expertReasoning: "Ưu tiên mục tiêu truyền thông của sản phẩm thay vì tiếc công quay.", commonMistake: "Giữ đoạn mở lê thê vì tiếc công." },
      },
    ],
    optionFeedback: {
      keep_long: {
        headline: "Đẹp theo gu của em, nhưng phần lớn người xem lướt qua trước giây thứ 10",
        consequence: "Thông tin giờ và địa điểm lễ hội không kịp đến với bà con.",
        tradeOff: "Làm sản phẩm cho cộng đồng không thể chỉ chiều cảm xúc người dựng.",
      },
      cut_hook: {
        headline: "Hơi tiếc cảnh quay công phu, nhưng video đạt đúng mục tiêu truyền tin",
        consequence: "Người lướt Zalo thấy ngay hình đẹp + lịch lễ hội trong 3 giây đầu.",
        tradeOff: "Dân sáng tạo chuyên nghiệp phải quen cắt bỏ ý tưởng mình thích khi nó cản trở người xem.",
      },
      speed_up: {
        headline: "Khung hình giật chóng mặt và chữ khó đọc trên máy màn nhỏ",
        consequence: "Không ai cảm nhận được vẻ đẹp của bình minh mà thông tin chính vẫn bị chìm.",
        tradeOff: "Tham giữ hết mọi thứ thường khiến sản phẩm mất cả tính thẩm mỹ lẫn rõ ràng.",
      },
    },
    frictionPrompt: "Phải cắt bỏ phần hình ảnh công phu mình rất thích chỉ vì người xem lướt nhanh — em thấy sao?",
    frictionPolarChoices: {
      positiveLabel: "Thấy thú vị khi tối ưu cho người xem",
      negativeLabel: "Thấy hụt hẫng, gò bó sáng tạo",
    },
    postTaskLoop: {
      disconfirmationInsight: "Sáng tạo đa phương tiện không chỉ là 'tự do thể hiện', mà là giải bài toán thu hút đúng người xem.",
      microNextStep: "Thử bài sâu thiết kế tờ rơi đen trắng để trải nghiệm thêm áp lực cắt chữ thừa.",
      pathwayBridge: { vocationalPath: "TC/CĐ Quay dựng video, Âm thanh - Ánh sáng sự kiện.", academicPath: "ĐH Truyền thông đa phương tiện, Thiết kế đồ họa.", localJobExamples: ["Quay dựng quảng bá đặc sản", "Kỹ thuật âm thanh sân khấu"], keyFoundationSkills: ["Chọn lọc cảnh đắt", "Đọc dễ trên màn nhỏ"] },
      parentSummarySnippet: "Con vừa thử tình huống cắt gọn cảnh quay đẹp để phục vụ người xem trên điện thoại.",
    },
  },
  {
    id: "quick_nghe_thuat_spot",
    version: 1,
    active: true,
    format: "spot_flaw",
    domainCode: "NGHE_THUAT_SANG_TAO",
    subDomainTag: "am_thanh_anh_sang",
    track: "shared",
    estimatedMinutes: 3,
    title: "Soi lỗi sân khấu văn nghệ buổi tối",
    coreFriction: "Bắt nhanh lỗi kỹ thuật ánh sáng/âm thanh ảnh hưởng trực tiếp tới khán giả.",
    openingFraming: "Giải đố nhanh 3 phút · Tìm lỗi sẽ làm buổi diễn bị hỏng ngay khi mở màn.",
    safetyDisclaimer: null,
    scenarioIntro: "Trước giờ văn nghệ trường buổi tối, em chạy thử thấy cấu hình bên dưới. Điểm nào chắc chắn sẽ gây sự cố khó chịu nhất cho người xem?",
    contrastingDomainCodes: CONTRASTING_DOMAINS.NGHE_THUAT_SANG_TAO,
    dataBlocks: [
      {
        type: "rule_card",
        title: "Kiểm tra nhanh 3 hạng mục",
        items: [
          "Micro ca sĩ đặt ngay trước loa chính và hướng thẳng vào màng loa.",
          "Đèn chiếu mặt ca sĩ màu trắng ấm, đặt cao chếch 45 độ.",
          "Dây điện dưới đất đã dán băng keo cố định sát mép sân khấu.",
        ],
      },
    ],
    extraExample: "Khi micro chĩa thẳng vào loa chính, âm thanh lặp vòng liên tục tạo tiếng hú rít chói tai (feedback).",
    steps: [
      {
        id: "q_nt_s_1",
        order: 1,
        title: "Lỗi nào sẽ làm hỏng tiết mục đầu tiên?",
        prompt: "Chọn lỗi đúng:",
        inputType: "single_choice",
        options: [
          { id: "mic_feedback", label: "Micro chĩa thẳng vào loa chính sẽ gây hú rít chói tai ngay khi bật." },
          { id: "warm_light", label: "Đèn trắng ấm chếch 45 độ là đặt sai hẳn." },
          { id: "taped_cable", label: "Dán dây điện sát mép là không được phép." },
        ],
        modelAnswer: { summary: "Micro hướng thẳng vào loa gây hú rít (feedback).", exactValue: "mic_feedback", expertReasoning: "Phải đặt loa phía trước người cầm micro hoặc lệch góc để tránh lặp âm.", commonMistake: "Chỉ nhìn dây hay đèn mà quên hướng micro." },
      },
    ],
    optionFeedback: {
      mic_feedback: {
        headline: "Bắt lỗi chuẩn! Tiếng hú rít sẽ phá nát cảm xúc ngay giây mở màn",
        consequence: "Đẩy loa ra trước hoặc đổi góc micro sẽ giải quyết gọn trong 2 phút tổng duyệt.",
        tradeOff: "Làm kỹ thuật sự kiện luôn phải chạy thử tỉ mỉ trước giờ G thay vì chỉ 'đợi lên sân khấu rồi chỉnh'.",
      },
      warm_light: {
        headline: "Đèn trắng ấm chếch 45 độ thực ra là góc chiếu tự nhiên rất đẹp",
        consequence: "Lỗi nghiêm trọng thật nằm ở hướng micro đối diện trực tiếp loa chính.",
        tradeOff: "Cần nắm kiến thức nền để không sửa nhầm chỗ đang ổn.",
      },
      taped_cable: {
        headline: "Dán băng keo sát mép là cách làm đúng để tránh vấp ngã",
        consequence: "Sự cố chắc chắn xảy ra là tiếng hú từ micro chĩa thẳng vào loa.",
        tradeOff: "Kỹ thuật sân khấu luôn kiểm âm thanh & an toàn song song.",
      },
    },
    frictionPrompt: "Ngồi soi từng góc loa, hướng đèn và chạy thử trước giờ diễn thay vì chỉ xem sân khấu đẹp — em thấy sao?",
    frictionPolarChoices: {
      positiveLabel: "Thích cảm giác làm hậu trường chuẩn xác",
      negativeLabel: "Thấy lích kích và căng trước giờ G",
    },
    postTaskLoop: {
      disconfirmationInsight: "Phần lớn nghề sân khấu diễn ra ở hậu trường với dây cáp, kiểm âm và căn góc đèn.",
      microNextStep: "Thử bài sâu thiết kế tờ rơi in đen trắng của nhóm Đa phương tiện.",
      pathwayBridge: { vocationalPath: "TC/CĐ Kỹ thuật âm thanh - ánh sáng, Dựng sân khấu.", academicPath: "ĐH Truyền thông, Đạo diễn sự kiện.", localJobExamples: ["Kỹ thuật âm thanh đám cưới/lễ hội", "Dựng sân khấu xã"], keyFoundationSkills: ["Kiểm tra vòng lặp âm thanh", "Sắp đặt dây an toàn"] },
      parentSummarySnippet: "Con vừa thử bắt lỗi hú micro trong kiểm tra hậu trường sân khấu.",
    },
  },

  // ---------- 7. XA_HOI_GIAO_DUC_NHAN_VAN ----------
  {
    id: "quick_xa_hoi_dilemma",
    version: 1,
    active: true,
    format: "dilemma",
    domainCode: "XA_HOI_GIAO_DUC_NHAN_VAN",
    subDomainTag: "su_pham_ho_tro",
    track: "academic_only",
    estimatedMinutes: 3,
    title: "Kèm 1 em lớp 6 đọc chậm khi cả nhóm đang giục nhanh",
    coreFriction: "Cân bằng giữa sự kiên nhẫn với người yếu hơn và tiến độ chung của tập thể.",
    openingFraming: "Tình huống 3 phút · Lộ trình ngành Sư phạm bắt buộc học hết THPT và CĐ/ĐH.",
    safetyDisclaimer: null,
    scenarioIntro:
      "Em làm phụ đạo sau giờ học cho 1 nhóm 6 bạn lớp 6. Có 1 em đọc rất chậm và hay ngập ngừng nên 4 bạn khác bắt đầu sốt ruột, đòi bỏ qua cho xong bài sớm để về chơi.",
    contrastingDomainCodes: CONTRASTING_DOMAINS.XA_HOI_GIAO_DUC_NHAN_VAN,
    dataBlocks: [],
    extraExample: "Người dạy học thật không chỉ giảng cho bạn giỏi nhất hiểu nhanh, mà phải nghĩ ra cách giữ cả lớp không chán lẫn không bỏ rơi bạn chậm.",
    steps: [
      {
        id: "q_xh_d_1",
        order: 1,
        title: "Em xử lý lúc nhóm đang mất kiên nhẫn thế nào?",
        prompt: "Chọn 1 hướng:",
        inputType: "single_choice",
        options: [
          { id: "skip_slow", label: "Cho bạn đọc chậm dừng lại cho nhanh để các bạn khác khỏi phàn nàn." },
          { id: "split_pair", label: "Giao 4 bạn kia bài tập nhóm nâng cao 5 phút, em ngồi riêng 5 phút chia câu ngắn cùng bạn đọc chậm." },
          { id: "scold_all", label: "Mắng cả 4 bạn kia ích kỷ và bắt cả nhóm ngồi im chờ cho tới khi đọc xong." },
        ],
        modelAnswer: { summary: "Chia hoạt động song song để giữ nhịp cho cả hai phía.", exactValue: "split_pair", expertReasoning: "Phân hóa nhẹ giúp bạn giỏi không chán và bạn chậm không xấu hổ.", commonMistake: "Mắng học sinh hoặc bỏ rơi bạn yếu." },
      },
    ],
    optionFeedback: {
      skip_slow: {
        headline: "Nhóm xong bài sớm, nhưng bạn đọc chậm càng thu mình lại",
        consequence: "Lần sau em ấy sẽ không dám giơ tay hay đi học phụ đạo nữa.",
        tradeOff: "Chạy theo tiến độ bề mặt khiến đúng người cần giúp nhất lại bị rớt lại.",
      },
      split_pair: {
        headline: "Em tốn thêm sức điều phối 2 nhịp cùng lúc, nhưng không ai bị bỏ lại",
        consequence: "4 bạn nhanh có việc để làm đỡ chán, còn bạn chậm đọc được từng câu ngắn đỡ áp lực bị nhìn chằm chằm.",
        tradeOff: "Làm sư phạm rất hao năng lượng vì luôn phải xoay 2–3 mức độ khác nhau trong cùng 1 phòng.",
      },
      scold_all: {
        headline: "Không khí căng thẳng khiến bạn đọc chậm càng run và vấp hơn",
        consequence: "4 bạn còn lại dễ quay sang bực bội ngược với chính bạn đọc chậm.",
        tradeOff: "Dùng quyền uy ép ngồi im không tạo ra sự tôn trọng thật.",
      },
    },
    frictionPrompt: "Phải liên tục giữ bình tĩnh và xoay 2 mức độ cùng lúc cho nhóm học sinh — em thấy cuốn hay hao sức?",
    frictionPolarChoices: {
      positiveLabel: "Thích cảm giác giúp người chậm tiến lên",
      negativeLabel: "Thấy quá tốn kiên nhẫn và mệt",
    },
    postTaskLoop: {
      disconfirmationInsight: "Nghề giáo viên & công tác xã hội đòi hỏi khả năng phân hóa kiên nhẫn hằng ngày, không chỉ là thích nói chuyện.",
      microNextStep: "Thử bài sâu hòa giải lịch sân đa năng để trải nghiệm thêm áp lực giữ trung lập.",
      pathwayBridge: { vocationalPath: null, academicPath: "Học hết THPT -> CĐ/ĐH Sư phạm, Công tác xã hội.", localJobExamples: ["Giáo viên cắm bản", "Cán bộ công tác xã hội"], keyFoundationSkills: ["Kiên nhẫn phân hóa", "Giữ không khí an toàn"] },
      parentSummarySnippet: "Con vừa thử tình huống điều phối nhóm phụ đạo có bạn đọc chậm.",
    },
  },
  {
    id: "quick_xa_hoi_spot",
    version: 1,
    active: true,
    format: "spot_flaw",
    domainCode: "XA_HOI_GIAO_DUC_NHAN_VAN",
    subDomainTag: "hoa_giai_thong_bao",
    track: "academic_only",
    estimatedMinutes: 3,
    title: "Soi câu nhắc nhở dễ làm phụ huynh tự ái",
    coreFriction: "Nhận ra lời nói vô tình mang tính quy chụp dù ý tốt.",
    openingFraming: "Giải đố nhanh 3 phút · Tìm câu chữ làm cuộc trò chuyện bế tắc ngay từ đầu.",
    safetyDisclaimer: null,
    scenarioIntro: "Một giáo viên muốn nhắn tin mời phụ huynh phối hợp vì học sinh hay ngủ gật trên lớp. Câu nhắn dưới đây có lỗ hổng giao tiếp nào khiến phụ huynh dễ phản ứng ngược?",
    contrastingDomainCodes: CONTRASTING_DOMAINS.XA_HOI_GIAO_DUC_NHAN_VAN,
    dataBlocks: [
      {
        type: "callout",
        tone: "info",
        title: "Tin nhắn dự kiến",
        body: "“Gia đình dạo này không quản lý con gì cả, để cháu thức khuya nên lên lớp toàn ngủ gật, ảnh hưởng cả tập thể.”",
      },
    ],
    extraExample: "Ở vùng cao, nhiều học sinh ngủ gật vì phải dậy sớm đi làm rẫy hoặc nhà xa đường đèo — quy chụp lỗi gia đình sẽ đóng chặt cánh cửa hợp tác.",
    steps: [
      {
        id: "q_xh_s_1",
        order: 1,
        title: "Lỗi giao tiếp lớn nhất của tin nhắn trên là gì?",
        prompt: "Chọn ý đúng:",
        inputType: "single_choice",
        options: [
          { id: "blame", label: "Vội quy chụp 'gia đình không quản lý' và dùng từ 'toàn ngủ gật' thay vì hỏi nguyên nhân trước." },
          { id: "too_short", label: "Tin nhắn quá ngắn, cần viết dài hơn 2 trang mới nghiêm túc." },
          { id: "no_emoji", label: "Thiếu biểu tượng mặt cười nên đọc hơi khô." },
        ],
        modelAnswer: { summary: "Quy chụp lỗi khi chưa hỏi rõ hoàn cảnh thật.", exactValue: "blame", expertReasoning: "Mô tả hiện tượng cụ thể + hỏi thăm hoàn cảnh giúp phụ huynh mở lòng hợp tác.", commonMistake: "Phán xét trước khi lắng nghe." },
      },
    ],
    optionFeedback: {
      blame: {
        headline: "Soi chuẩn! Đổ lỗi ngay câu đầu khiến phụ huynh lập tức phòng thủ",
        consequence: "Thay bằng 'Dạo này trên lớp cháu hay buồn ngủ giờ sáng, không rõ ở nhà cháu có bận hoặc mệt gì không?', phụ huynh dễ chia sẻ thật hơn.",
        tradeOff: "Chậm lại chọn từng câu chữ mất công hơn buông lời trách, nhưng giải quyết được gốc rễ.",
      },
      too_short: {
        headline: "Viết dài mà vẫn quy chụp thì càng làm người đọc mệt mỏi",
        consequence: "Chất lượng giao tiếp nằm ở thái độ tôn trọng, không ở số dòng.",
        tradeOff: "Tin nhắn ngắn gọn, không phán xét luôn hiệu quả hơn.",
      },
      no_emoji: {
        headline: "Mặt cười không xóa được câu 'không quản lý con gì cả'",
        consequence: "Người đọc vẫn cảm thấy bị trách móc và không muốn hợp tác.",
        tradeOff: "Sửa nội dung gốc quan trọng hơn trang trí câu chữ.",
      },
    },
    frictionPrompt: "Phải lựa từng câu chữ để không quy chụp khi bản thân cũng đang sốt ruột — em thấy hợp hay nặng nề?",
    frictionPolarChoices: {
      positiveLabel: "Em thích kiểu giao tiếp tinh tế này",
      negativeLabel: "Thấy gò bó khi cứ phải uốn nắn lời nói",
    },
    postTaskLoop: {
      disconfirmationInsight: "Giao tiếp nghề xã hội & sư phạm là quan sát khách quan trước khi đưa ra đánh giá.",
      microNextStep: "Thử bài sâu hòa giải lịch sân đa năng nếu em thấy mình hợp.",
      pathwayBridge: { vocationalPath: null, academicPath: "Học hết THPT -> CĐ/ĐH Sư phạm, Công tác xã hội.", localJobExamples: ["Giáo viên", "Cán bộ công tác xã hội", "Tư vấn học đường"], keyFoundationSkills: ["Tách mô tả khỏi phán xét", "Lắng nghe hoàn cảnh"] },
      parentSummarySnippet: "Con vừa thử bài phát hiện câu chữ dễ gây tự ái trong giao tiếp giáo dục.",
    },
  },

  // ---------- 8. THE_CHAT_THU_CONG ----------
  {
    id: "quick_the_chat_dilemma",
    version: 1,
    active: true,
    format: "dilemma",
    domainCode: "THE_CHAT_THU_CONG",
    subDomainTag: "nghe_moc_thu_cong",
    track: "shared",
    estimatedMinutes: 3,
    title: "Giao đúng hẹn bằng gỗ hơi cong hay xin lùi 2 ngày làm lại",
    coreFriction: "Chọn giữa tốc độ giao hàng hay độ bền và uy tín tay nghề lâu dài.",
    openingFraming: "Tình huống 3 phút · Đặt mình vào thợ mộc / đan lát làm đồ đặt cho khách.",
    safetyDisclaimer: null,
    scenarioIntro:
      "Em nhận đóng chiếc bàn học gỗ nhỏ cho khách ở xã bên, hẹn sáng mai giao. Lúc ráp xong tối nay, em thấy 1 thanh chân bàn bị vênh nhẹ làm bàn hơi cập kênh — xử lý tạm bằng nêm giấy thì hết lắc ngay nhưng dùng vài tháng có thể lỏng.",
    contrastingDomainCodes: CONTRASTING_DOMAINS.THE_CHAT_THU_CONG,
    dataBlocks: [],
    extraExample: "Đồ thủ công, mộc hay cơ khí mang tên xưởng nhà mình: một món lỗi nhỏ đi qua vài năm sẽ thành lời truyền miệng xấu cả bản.",
    steps: [
      {
        id: "q_tc_d_1",
        order: 1,
        title: "Em chọn cách nào tối nay?",
        prompt: "Chọn 1 hướng:",
        inputType: "single_choice",
        options: [
          { id: "shim_deliver", label: "Nêm keo mùn cưa + giấy dưới chân cho hết lắc rồi sáng mai giao đúng hẹn." },
          { id: "delay_fix", label: "Nhắn ngay báo lỗi thật, xin lùi 2 ngày thay thanh gỗ thẳng chuẩn rồi mới giao." },
          { id: "deliver_blame", label: "Vẫn giao đúng hẹn, đợi khách dùng thấy lắc mới bảo 'chắc tại nền nhà anh không phẳng'." },
        ],
        modelAnswer: { summary: "Báo lỗi thật và xin lùi để thay thanh gỗ chuẩn.", exactValue: "delay_fix", expertReasoning: "Độ bền và uy tín tay nghề giữ được khách lâu dài.", commonMistake: "Sợ bị trừ tiền giao trễ nên che lỗi." },
      },
    ],
    optionFeedback: {
      shim_deliver: {
        headline: "Đúng hẹn sáng mai, nhưng vài tháng sau chân bàn lỏng lại",
        consequence: "Khách sửa mất công và nhớ mãi cái bàn 'mới mua đã ọp ẹp' của xưởng em.",
        tradeOff: "Che lỗi nhỏ bằng mẹo tạm luôn làm rớt giá trị công sức cả chiếc bàn.",
      },
      delay_fix: {
        headline: "Khách hơi buồn vì phải chờ thêm 2 ngày, nhưng yên tâm tuyệt đối khi nhận đồ",
        consequence: "Xưởng chịu tốn công thay gỗ nhưng giữ được tiếng lành về tay nghề chắc chắn.",
        tradeOff: "Nghề thủ công/xây dựng phải chịu được áp lực làm lại khi mình chưa ưng chất lượng.",
      },
      deliver_blame: {
        headline: "Tránh được việc làm lại ngay lúc đó, nhưng mất hẳn uy tín",
        consequence: "Đặt thử sang nền khác vẫn lắc — khách biết mình cố tình né trách nhiệm.",
        tradeOff: "Đổ lỗi cho khách là cách nhanh nhất để hết việc làm ở địa phương.",
      },
    },
    frictionPrompt: "Thức thêm hoặc chịu xin lùi lịch để thay cho chuẩn thay vì giấu lỗi bằng mẹo — em thấy sao?",
    frictionPolarChoices: {
      positiveLabel: "Thích làm kỹ, sản phẩm ra phải thật chắc",
      negativeLabel: "Thấy tốn công quá, lỡ hẹn rất ngại",
    },
    postTaskLoop: {
      disconfirmationInsight: "Người làm nghề mộc – cơ khí – xây dựng sống bằng chất lượng thực của từng món đồ giao đi.",
      microNextStep: "Thử bài sâu kiểm tra khung mái kho nông sản chống gió giật để trải nghiệm thêm.",
      pathwayBridge: { vocationalPath: "TC/CĐ Mộc, Hàn - Cơ khí, Xây dựng, Thủ công mỹ nghệ.", academicPath: "ĐH Xây dựng, Cơ khí.", localJobExamples: ["Xưởng mộc địa phương", "Thợ hàn cơ khí", "Nghề đan lát - dệt"], keyFoundationSkills: ["Tự kiểm tra độ chuẩn", "Trung thực với lỗi vật tư"] },
      parentSummarySnippet: "Con vừa thử tình huống giữ chất lượng tay nghề khi sản phẩm mộc bị vênh nhẹ.",
    },
  },
  {
    id: "quick_the_chat_spot",
    version: 1,
    active: true,
    format: "spot_flaw",
    domainCode: "THE_CHAT_THU_CONG",
    subDomainTag: "vat_tu_xay_dung",
    track: "shared",
    estimatedMinutes: 3,
    title: "Soi cách trộn vữa trát tường bị nứt chân chim",
    coreFriction: "Nhận ra lỗi thao tác và tỷ lệ vật liệu làm hỏng công trình dù nhìn bề ngoài mới xong rất đẹp.",
    openingFraming: "Giải đố nhanh 3 phút · Tìm nguyên nhân làm tường mới trát mau nứt.",
    safetyDisclaimer: null,
    scenarioIntro: "Một đội vừa trát xong bức tường kho giữa trưa nắng gắt nhưng 2 ngày sau bề mặt xuất hiện nhiều vết nứt chân chim li ti. Ghi chú thao tác bên dưới sai ở đâu?",
    contrastingDomainCodes: CONTRASTING_DOMAINS.THE_CHAT_THU_CONG,
    dataBlocks: [
      {
        type: "rule_card",
        title: "Ghi chú buổi làm hôm đó",
        items: [
          "Nhiệt độ ngoài trời: 35°C, tường gạch khô cong chưa tưới ẩm trước khi trát.",
          "Đội trộn nhiều xi măng hơn bình thường cho 'tường thật cứng'.",
          "Xong buổi chiều bỏ mặc dưới nắng, không tưới dưỡng ẩm.",
        ],
      },
    ],
    extraExample: "Trong xây dựng, gạch khô sẽ hút mất nước trong vữa quá nhanh và vữa quá giàu xi măng lại càng dễ co ngót gây nứt bề mặt.",
    steps: [
      {
        id: "q_tc_s_1",
        order: 1,
        title: "Nguyên nhân chính làm tường nứt chân chim là gì?",
        prompt: "Chọn ý đúng:",
        inputType: "single_choice",
        options: [
          { id: "dry_rich", label: "Tường gạch chưa tưới ẩm + trộn quá giàu xi măng + không dưỡng ẩm làm vữa mất nước và co ngót nhanh." },
          { id: "paint_color", label: "Do chưa quét vôi màu xanh ngay khi vữa còn ướt." },
          { id: "too_slow", label: "Do đội thợ làm chậm hơn bình thường 10 phút." },
        ],
        modelAnswer: { summary: "Mất nước nhanh và thừa xi măng khiến vữa co ngót nứt.", exactValue: "dry_rich", expertReasoning: "Phải tưới ẩm gạch trước, trộn đúng tỷ lệ và bảo dưỡng ẩm sau trát.", commonMistake: "Tưởng càng nhiều xi măng càng tốt." },
      },
    ],
    optionFeedback: {
      dry_rich: {
        headline: "Soi chuẩn! Cả 3 thao tác đều đẩy vữa mất nước đột ngột",
        consequence: "Tường mới nhìn cứng nhưng rạn nứt li ti, mùa mưa thấm ẩm bong mảng rất nhanh.",
        tradeOff: "Làm thợ chuẩn là tuân thủ đúng tỷ lệ và bước tưới ẩm tốn công, không dựa vào cảm tính 'càng đặc càng chắc'.",
      },
      paint_color: {
        headline: "Quét vôi lúc vữa còn ướt không cứu được hiện tượng co ngót",
        consequence: "Vết nứt nằm sâu trong lớp vữa chứ không phải lỗi màu sắc bên ngoài.",
        tradeOff: "Cần sửa từ khâu vật liệu và dưỡng ẩm.",
      },
      too_slow: {
        headline: "Chậm 10 phút không phải nguyên nhân gây nứt toàn bộ tường",
        consequence: "Gốc rễ là thiếu nước dưỡng và tỷ lệ xi măng quá cao giữa trời 35°C.",
        tradeOff: "Trong nghề xây dựng phải hiểu tính chất vật liệu chứ không đổ lỗi cho tốc độ.",
      },
    },
    frictionPrompt: "Làm tay chân nhưng vẫn phải nắm kỹ tỷ lệ vật liệu và các bước dưỡng ẩm khô khan — em thấy sao?",
    frictionPolarChoices: {
      positiveLabel: "Thích hiểu rõ nguyên lý vật liệu làm chắc",
      negativeLabel: "Thấy nhiều công đoạn vặt mệt người",
    },
    postTaskLoop: {
      disconfirmationInsight: "Nghề xây dựng – cơ khí bền vững nhờ làm đúng quy trình vật liệu từng chút một.",
      microNextStep: "Thử bài sâu kiểm tra khung mái kho nông sản nếu em muốn đào sâu.",
      pathwayBridge: { vocationalPath: "TC/CĐ Xây dựng, Cơ khí, Hàn, Mộc.", academicPath: "ĐH Xây dựng, Vật liệu xây dựng.", localJobExamples: ["Thợ xây lành nghề", "Đội trưởng thi công bản"], keyFoundationSkills: ["Tỷ lệ trộn chuẩn", "Quy trình dưỡng ẩm"] },
      parentSummarySnippet: "Con vừa thử bài bắt lỗi thao tác khiến tường trát mới bị nứt chân chim.",
    },
  },
];
