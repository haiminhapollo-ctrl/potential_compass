import type { ExplorationTask } from "../work-samples/types";
import { buildV32DeepTask } from "./v32-task-builder";

// ============================================================================
// WORKSTATION v3.2 — DOT 2A (7 CA: #01, #02, #04, #05, #11, #12, #13)
// ============================================================================

export const V32_BATCH2A_TASKS: ExplorationTask[] = [
  // ---- #01: KHOA_HOC_KHAM_PHA — Thiet ke doi chung cay heo -----------------
  buildV32DeepTask({
    id: "task_v32_01_doi_chung_cay_heo",
    domainCode: "KHOA_HOC_KHAM_PHA",
    subDomainTag: "thuc_nghiem_sinh_hoc_doi_chung",
    cognitiveMode: "rule_scheduler",
    estimatedMinutes: 18,
    title: "Phòng thí nghiệm sinh học: Thiết kế đối chứng tìm nguyên nhân cây héo",
    coreFriction:
      "Thiết lập 6 chậu cây sao cho mỗi cặp chỉ đổi đúng 1 biến số (loại biến nhiễu), và giữ trung thực khoa học khi bạn cùng nhóm tưới nhầm chậu đối chứng sát hạn nộp.",
    openingFraming:
      "Em làm trợ lý phòng thí nghiệm sinh học tìm nguyên nhân lô cây giống bị héo lá. Muốn kết luận có căn cứ, mỗi cặp thí nghiệm chỉ được thay đổi đúng 1 biến số duy nhất!",
    safetyDisclaimer: null,
    scenarioIntro:
      "Có 4 yếu tố nghi ngờ: ánh sáng, lượng nước, phân bón và pH đất. Trước hạn nộp báo cáo 1 ngày, bạn cùng nhóm lỡ tưới nhầm gấp đôi nước vào chậu đối chứng số 1.",
    dataBlocks: [
      {
        type: "rule_card",
        title: "Nguyên tắc thiết kế thí nghiệm đối chứng",
        items: [
          "Muốn kiểm tra 1 yếu tố (ví dụ pH đất), chậu Thí nghiệm và chậu Đối chứng phải GIỐNG NHAU hoàn toàn ở 3 yếu tố còn lại.",
          "Nếu đổi cùng lúc 2 yếu tố (vừa tăng nước vừa đổi phân), kết quả bị nhiễu (confounding) — không thể kết luận yếu tố nào làm cây héo.",
          "Đạo đức khoa học: Khi chậu đối chứng bị nhiễm lỗi thao tác, tuyệt đối không giấu lỗi hay tự sửa số liệu.",
        ],
      },
    ],
    steps: [
      {
        id: "s1_valid_pair",
        order: 1,
        title: "Loại biến nhiễu trong cặp thí nghiệm",
        prompt: "Để kiểm tra xem ĐỘ pH ĐẤT CHUA có phải nguyên nhân làm cây héo không, em phải giữ cố định những yếu tố nào giữa chậu Thí nghiệm và chậu Đối chứng?",
        inputType: "single_choice",
        options: [
          { id: "fix_3", label: "Giữ giống hệt nhau cả 3 yếu tố: ánh sáng, lượng nước và phân bón — chỉ thay đổi duy nhất pH đất" },
          { id: "change_2", label: "Đổi cả pH đất lẫn tăng thêm phân bón để cây phản ứng nhanh hơn" },
          { id: "change_all", label: "Đổi cả 4 yếu tố cùng lúc cho tiết kiệm chậu cây" },
        ],
        modelAnswer: {
          summary: "Chỉ thay đổi duy nhất pH đất và giữ cố định 3 biến còn lại (ánh sáng, nước, phân bón).",
          exactValue: "fix_3",
          expertReasoning: "Đổi nhiều hơn 1 biến tạo ra biến nhiễu (confounding variable), khiến kết quả thí nghiệm mất hoàn toàn giá trị chứng minh.",
          commonMistake: "Thay đổi 2–3 biến cùng lúc cho nhanh.",
        },
      },
      {
        id: "s2_spot_confound",
        order: 2,
        title: "Bắt lỗi chậu đối chứng bị tưới nhầm",
        prompt: "Khi bạn cùng nhóm lỡ tưới gấp đôi nước vào chậu đối chứng trước ngày nộp 1 hôm, điều gì xảy ra với lô dữ liệu?",
        inputType: "single_choice",
        options: [
          { id: "invalid_ctrl", label: "Chậu đối chứng mất tính chuẩn đối chiếu ở ngày cuối → không thể khẳng định chắc chắn kết luận nếu không ghi nhận sai số" },
          { id: "no_problem", label: "Không sao cả, tưới thêm nước cây càng tốt nên cứ giữ nguyên bảng số liệu" },
          { id: "fake_water", label: "Đổ thêm nước vào tất cả các chậu khác rồi giấu không ghi vào sổ" },
        ],
        modelAnswer: {
          summary: "Chậu đối chứng bị hỏng chuẩn đối chiếu ở ngày cuối, bắt buộc minh bạch sai số hoặc lặp lại thí nghiệm.",
          exactValue: "invalid_ctrl",
          expertReasoning: "Trong khoa học thực nghiệm, một sai số không được ghi nhận nguy hiểm hơn việc chưa ra kết quả.",
          commonMistake: "Giấu lỗi tưới nhầm để báo cáo trông đẹp mắt.",
        },
      },
      {
        id: "s3_tradeoff",
        order: 3,
        title: "Đánh đổi trung thực khoa học trước hạn nộp 1 ngày",
        prompt: "Ngày mai phải nộp báo cáo cho giáo viên hướng dẫn. Em chọn hướng xử lý nào?",
        inputType: "single_choice",
        scoringMode: "tradeoff",
        options: [
          { id: "redo_clean", label: "Hủy lô dữ liệu lỗi, xin gia hạn để chạy lại chu kỳ 7 ngày sạch sẽ 100%", valueTag: "RIGOR_FIRST" },
          { id: "transparent_limit", label: "Nộp đúng hạn bằng dữ liệu 6 ngày đầu còn sạch, công bố minh bạch sự cố ngày 7 và thu hẹp kết luận kèm kế hoạch kiểm chứng lại", valueTag: "TRANSPARENT_REPORT" },
        ],
        modelAnswer: {
          debriefType: "tradeoff_map",
          summary: "Cả hai lựa chọn đều giữ trọn đạo đức trung thực khoa học (không gian lận số liệu), khác nhau ở cách quản lý tiến độ và phạm vi kết luận.",
          expertReasoning: "Nhà khoa học thật không bao giờ bịa dữ liệu; họ hoặc lặp lại thí nghiệm hoặc công bố rõ giới hạn mẫu (limitations).",
          commonMistake: "Xóa dòng ghi chú tưới nhầm để lấy điểm cao.",
          valuePaths: [
            { optionId: "redo_clean", valueLabel: "Độ chặt tuyệt đối của thực nghiệm", upside: "Dữ liệu 7 ngày trọn vẹn, kết luận vững chắc.", downside: "Trễ hạn nộp báo cáo 1 tuần.", careerSignal: "Hợp Nghiên cứu sinh học, Kiểm nghiệm chuẩn GLP." },
            { optionId: "transparent_limit", valueLabel: "Minh bạch giới hạn & đúng tiến độ", upside: "Giữ tiến độ báo cáo và thể hiện bản lĩnh trung thực nghề nghiệp.", downside: "Kết luận phải thận trọng hơn, chưa thể chốt tuyệt đối.", careerSignal: "Hợp Chuyên viên R&D, Phân tích dữ liệu thực nghiệm." },
          ],
          teacherDiscussionPrompt: "Hỏi cả lớp: Tại sao trong khoa học, một báo cáo 'chưa kết luận được vì lỗi thí nghiệm' lại có giá trị hơn một báo cáo 'kết luận đẹp nhưng giấu sai số'?",
        },
      },
      {
        id: "s4_lab_note",
        order: 4,
        title: "Viết mục 'Giới hạn thí nghiệm' trong sổ lab",
        prompt: "Viết 2 câu trung thực ghi vào sổ phòng lab về sự cố tưới nhầm chậu đối chứng và đề xuất bước kiểm chứng tiếp theo.",
        inputType: "short_text",
        minChars: 45,
        maxChars: 280,
        modelAnswer: {
          summary: "Ngày 6 xảy ra sai số thao tác (tưới nhầm gấp đôi nước vào chậu đối chứng #1), nên nhóm chỉ dùng dữ liệu ngày 1–5 và thu hẹp kết luận sơ bộ. Đề xuất chạy lặp lại cặp đối chứng pH trong 7 ngày tới.",
          expertReasoning: "Ghi nhận sai số trung thực là chuẩn mực cốt lõi của sổ tay phòng thí nghiệm.",
          commonMistake: "Đổ lỗi cá nhân cho bạn cùng nhóm thay vì ghi nhận sự kiện kỹ thuật khách quan.",
          rubricChecks: [
            { id: "rc_fact", label: "Nêu trung thực sự cố tưới nhầm chậu đối chứng." },
            { id: "rc_scope", label: "Có thu hẹp kết luận hoặc tách dữ liệu bị ảnh hưởng." },
            { id: "rc_next", label: "Có đề xuất bước lặp lại / kiểm chứng." },
          ],
        },
      },
    ],
    frictionQuestion: "Khi phải giữ chặt từng biến số, kiên nhẫn chạy thí nghiệm đối chứng và trung thực nhận sai số dù sát hạn, em thấy thế nào?",
    positivePolar: "Thích tư duy thực nghiệm chặt chẽ & trung thực dữ liệu",
    negativePolar: "Thấy gò bó khi phải kiểm soát từng biến và dễ phải làm lại",
    energizedLabel: "Cuốn khi thiết kế được cặp thí nghiệm sạch biến nhiễu",
    drainedLabel: "Ngán quy trình thí nghiệm lặp lại và rủi ro hỏng mẫu phải làm lại",
    disconfirmationInsight: "Nghiên cứu thực nghiệm ngoài đời phần lớn là những lần thất bại, lặp lại mẫu và ghi chép tỉ mỉ từng thay đổi nhỏ.",
    microNextStep: "Thử thiết kế trên giấy 1 thí nghiệm 2 cốc đậu xanh để kiểm chứng ảnh hưởng của ánh sáng (chỉ đổi đúng 1 biến).",
    pathwayBridge: {
      vocationalPath: "Cao đẳng Công nghệ sinh học ứng dụng, Kỹ thuật nông nghiệp thực nghiệm (2,5–3 năm).",
      academicPath: "THPT (Sinh – Hóa) → Đại học Sinh học, Công nghệ sinh học, Nông học (4 năm).",
      localJobExamples: ["Trợ lý phòng thí nghiệm sinh học/nông nghiệp", "KTV nhân giống cây trồng in-vitro", "Chuyên viên R&D giống cây"],
      keyFoundationSkills: ["Thiết kế thí nghiệm đối chứng", "Loại trừ biến nhiễu", "Trung thực khoa học"],
    },
    parentSummarySnippet: "Con vừa thử vai trợ lý phòng thí nghiệm sinh học: thiết kế 6 chậu đối chứng loại biến nhiễu và xử lý trung thực khi mẫu đối chứng gặp sai số.",
  }),

  // ---- #02: KHOA_HOC_KHAM_PHA — Dich te loc tuong quan ao ------------------
  buildV32DeepTask({
    id: "task_v32_02_dich_te_tuong_quan",
    domainCode: "KHOA_HOC_KHAM_PHA",
    subDomainTag: "phan_tich_du_lieu_dich_te",
    cognitiveMode: "document_forensics",
    estimatedMinutes: 18,
    title: "Phân tích dữ liệu dịch tễ: Lọc bẫy tương quan ảo sốt xuất huyết",
    coreFriction:
      "Tách nguyên nhân thật (lượng mưa tạo ổ lăng quăng có độ trễ 2 tuần) khỏi bẫy tương quan ảo (doanh số nước giải khát cùng tăng mùa nóng), từ chối giật gân số liệu.",
    openingFraming:
      "Em làm trợ lý phân tích dữ liệu dịch tễ địa phương. Có người nhìn bảng số liệu rồi kết luận 'uống nhiều nước giải khát gây sốt xuất huyết'! Hãy dùng Bàn đối chiếu để tách nhân–quả thật khỏi trùng hợp nhé.",
    safetyDisclaimer: null,
    scenarioIntro:
      "Bảng 4 lớp dữ liệu (Nhiệt độ, Lượng mưa, Ca sốt xuất huyết, Doanh số nước giải khát) đều tăng vào mùa hè. Tuy nhiên ca sốt xuất huyết luôn đạt đỉnh SAU đỉnh mưa đúng 2 tuần (vòng đời muỗi vằn). Lãnh đạo địa phương muốn trích số liệu giật gân để xin kinh phí sớm.",
    dataBlocks: [
      {
        type: "table",
        title: "Chuỗi số liệu dịch tễ theo chu kỳ 2 tuần",
        headers: ["Mốc thời gian", "Lượng mưa", "Nước giải khát", "Ca sốt xuất huyết"],
        rows: [
          ["Tuần 1–2 (Nắng khô)", "20 mm", "Cao (180 thùng)", "Thấp (4 ca)"],
          ["Tuần 3–4 (Mưa lớn)", "210 mm (Đỉnh mưa)", "Vừa (110 thùng)", "Nhích nhẹ (7 ca)"],
          ["Tuần 5–6 (Sau mưa 2 tuần)", "60 mm", "Vừa (120 thùng)", "BÙNG PHÁT (34 ca!)"],
          ["Tuần 7–8 (Khô ráo)", "15 mm", "Cao (190 thùng)", "Giảm mạnh (9 ca)"],
        ],
      },
    ],
    steps: [
      {
        id: "s1_spurious",
        order: 1,
        title: "Bác bỏ bẫy tương quan ảo",
        prompt: "Dựa vào bảng trên, bằng chứng nào bác bỏ nhận định 'doanh số nước giải khát cao gây sốt xuất huyết'?",
        inputType: "single_choice",
        options: [
          { id: "lag_proof", label: "Tuần 1–2 và 7–8 bán nước giải khát cao nhất nhưng số ca thấp; ca bệnh chỉ bùng lên 34 ca đúng 2 tuần SAU đỉnh mưa 210 mm" },
          { id: "same_summer", label: "Vì cả hai đều tăng vào mùa hè nên chắc chắn có quan hệ nhân–quả" },
          { id: "no_data", label: "Không đủ số liệu để bác bỏ" },
        ],
        modelAnswer: {
          summary: "Ca sốt xuất huyết có độ trễ 2 tuần sau đỉnh mưa (vòng đời lăng quăng → muỗi), không chạy theo doanh số nước giải khát.",
          exactValue: "lag_proof",
          expertReasoning: "Tương quan cùng mùa (spurious correlation) là bẫy phổ biến nhất khi đọc biểu đồ; phân tích độ trễ (lag) giúp nhận diện cơ chế sinh học thật.",
          commonMistake: "Thấy 2 đường biểu đồ cùng đi lên trong mùa hè liền kết luận cái này gây ra cái kia.",
        },
      },
      {
        id: "s2_action_window",
        order: 2,
        title: "Chọn thời điểm vàng diệt lăng quăng",
        prompt: "Nhờ phát hiện độ trễ 2 tuần sau mưa lớn, địa phương nên tập trung chiến dịch diệt lăng quăng lúc nào hiệu quả nhất?",
        inputType: "single_choice",
        options: [
          { id: "after_rain", label: "Ngay trong 3–7 ngày đầu sau đợt mưa lớn (trước khi lăng quăng nở thành muỗi trưởng thành gây bùng dịch tuần kế tiếp)" },
          { id: "peak_cases", label: "Đợi khi ca bệnh đã lên đỉnh 34 ca mới bắt đầu đi dọn nước đọng" },
          { id: "ban_drinks", label: "Hạn chế bán nước giải khát ở cổng trường" },
        ],
        modelAnswer: {
          summary: "Diệt lăng quăng ngay 3–7 ngày sau mưa lớn để chặn đứt chuỗi bùng phát sau 2 tuần.",
          exactValue: "after_rain",
          expertReasoning: "Giá trị thật của phân tích dữ liệu dịch tễ là cảnh báo sớm theo độ trễ sinh học.",
          commonMistake: "Chờ đỉnh dịch mới ra quân thì đã trễ 1 chu kỳ muỗi.",
        },
      },
      {
        id: "s3_tradeoff",
        order: 3,
        title: "Đánh đổi trước yêu cầu trích số liệu giật gân xin kinh phí",
        prompt: "Cấp trên muốn viết báo cáo bỏ qua biên độ tin cậy và phóng đại nguy cơ để xin kinh phí diệt muỗi nhanh hơn. Em chọn cách nào?",
        inputType: "single_choice",
        scoringMode: "tradeoff",
        options: [
          { id: "strict_ci", label: "Giữ đúng con số, ghi rõ biên độ tin cậy và độ trễ 2 tuần sau mưa (thuyết phục bằng bằng chứng khoa học dù duyệt chậm hơn)", valueTag: "DATA_INTEGRITY" },
          { id: "scenario_range", label: "Trình bày 2 kịch bản minh bạch: kịch bản gốc (34 ca) và kịch bản xấu nếu không diệt lăng quăng sau mưa — không bịa số nhưng làm rõ tính cấp bách", valueTag: "SCENARIO_FRAMING" },
        ],
        modelAnswer: {
          debriefType: "tradeoff_map",
          summary: "Cả hai phương án đều bảo vệ tính trung thực của dữ liệu; phương án trình bày 2 kịch bản giúp truyền đạt tính khẩn cấp mà không cần bóp méo sự thật.",
          expertReasoning: "Người phân tích dữ liệu giỏi không bao giờ thổi phồng số liệu, nhưng biết cách kể chuyện dữ liệu qua kịch bản rủi ro minh bạch.",
          commonMistake: "Cắt xén biểu đồ hoặc phóng đại số ca để chiều ý cấp trên.",
          valuePaths: [
            { optionId: "strict_ci", valueLabel: "Chuẩn mực học thuật thuần túy", upside: "Uy tín chuyên môn tuyệt đối, không ai bắt bẻ được.", downside: "Người ra quyết định đôi khi khó cảm nhận độ cấp bách ngay.", careerSignal: "Hợp Nghiên cứu dịch tễ, Thống kê y sinh." },
            { optionId: "scenario_range", valueLabel: "Truyền thông dữ liệu qua kịch bản", upside: "Vừa trung thực 100% vừa giúp lãnh đạo thấy rõ lợi ích hành động sớm.", downside: "Cần giải thích rõ giả định của kịch bản xấu để tránh bị hiểu nhầm là dự báo chắc chắn.", careerSignal: "Hợp Chuyên viên Phân tích dữ liệu (DA), Hoạch định chính sách." },
          ],
          teacherDiscussionPrompt: "Hỏi cả lớp: Tại sao nhiều bài báo mạng hay giật tít 'X gây ra Y' chỉ vì 2 con số cùng tăng một lúc?",
        },
      },
      {
        id: "s4_brief",
        order: 4,
        title: "Viết tóm tắt 2 câu gửi Ban chỉ đạo phòng dịch",
        prompt: "Viết 2 câu ngắn giải thích độ trễ 2 tuần sau đỉnh mưa 210 mm và đề xuất thời điểm ra quân diệt lăng quăng.",
        inputType: "short_text",
        minChars: 45,
        maxChars: 280,
        modelAnswer: {
          summary: "Số liệu cho thấy ca sốt xuất huyết tăng vọt lên 34 ca đúng 2 tuần sau đợt mưa lớn 210 mm (không liên quan lượng nước giải khát). Đề xuất triển khai diệt lăng quăng ngay trong 3–7 ngày sau mỗi đợt mưa lớn để chặn dịch sớm.",
          expertReasoning: "Ngắn gọn, chỉ đúng cơ chế độ trễ và hành động cụ thể.",
          commonMistake: "Chỉ nói 'trời nóng nên nhiều muỗi' mà không đưa mốc mưa 210 mm và độ trễ 2 tuần.",
          rubricChecks: [
            { id: "rc_lag", label: "Nêu rõ mối liên hệ độ trễ 2 tuần sau đợt mưa lớn." },
            { id: "rc_reject", label: "Bác bỏ hoặc không nhầm lẫn với yếu tố nhiễu (nước giải khát)." },
            { id: "rc_act", label: "Đề xuất hành động sớm trong 3–7 ngày sau mưa." },
          ],
        },
      },
    ],
    frictionQuestion: "Khi phải soi biểu đồ tìm độ trễ 2 tuần, bác bỏ kết luận cảm tính và giữ nguyên vẹn tính trung thực của con số, em thấy thế nào?",
    positivePolar: "Thích phản biện bằng dữ liệu & tìm nhân–quả thật",
    negativePolar: "Thấy khô khan khi phải đọc nhiều chuỗi số liệu đối chiếu",
    energizedLabel: "Rất cuốn khi vạch trần bẫy tương quan ảo bằng dữ liệu",
    drainedLabel: "Ngán đọc bảng số liệu nhiều cột và tranh luận biên độ tin cậy",
    disconfirmationInsight: "Nghề phân tích dữ liệu dành ~75% thời gian làm sạch dữ liệu lỗi, kiểm tra giả định và đối chiếu bảng số trước khi ra được 1 biểu đồ đẹp.",
    microNextStep: "Tuần này khi đọc 1 tin có số liệu trên mạng, thử tự hỏi: 'Hai thứ này có gây ra nhau thật không, hay cùng do 1 yếu tố thứ ba?'",
    pathwayBridge: {
      vocationalPath: "Cao đẳng Công nghệ thông tin – Phân tích dữ liệu, Thống kê ứng dụng (2,5–3 năm).",
      academicPath: "THPT (Toán – Tin/Sinh) → Đại học Khoa học dữ liệu, Thống kê, Y tế công cộng – Dịch tễ (4 năm).",
      localJobExamples: ["Chuyên viên phân tích dữ liệu (DA)", "Cán bộ thống kê – dịch tễ tuyến tỉnh", "Chuyên viên nghiên cứu thị trường"],
      keyFoundationSkills: ["Phân biệt tương quan và nhân quả", "Phân tích độ trễ thời gian", "Trung thực truyền thông dữ liệu"],
    },
    parentSummarySnippet: "Con vừa thử vai chuyên viên phân tích dữ liệu dịch tễ: lọc bẫy tương quan ảo, phát hiện độ trễ 2 tuần sau mưa gây sốt xuất huyết và đề xuất phòng dịch sớm.",
  }),

  // ---- #04: KY_THUAT_CONG_NGHE — Do diem chet Wi-Fi truong hoc -------------
  buildV32DeepTask({
    id: "task_v32_04_wifi_truong_hoc",
    domainCode: "KY_THUAT_CONG_NGHE",
    subDomainTag: "ky_thuat_mang_wifi_ha_tang",
    cognitiveMode: "rule_scheduler",
    estimatedMinutes: 19,
    title: "Kỹ thuật viên mạng Wi-Fi trường học: Dò điểm chết & chia băng thông",
    coreFriction:
      "Đặt 3 bộ phát Access Point né tường bê tông dày, tách kênh sóng chống nhiễu (1–6–11) và phân ưu tiên băng thông khi thi trực tuyến đụng giờ họp livestream.",
    openingFraming:
      "Mạng Wi-Fi 2 tầng của trường liên tục rớt ở phòng cuối hành lang. Em vào vai kỹ thuật viên mạng chọn vị trí 3 bộ phát, tách kênh sóng và chạy mô phỏng đo phủ sóng!",
    safetyDisclaimer: null,
    scenarioIntro:
      "10:00 sáng cùng lúc có tiết thi trực tuyến 40 máy ở tầng 2 và cuộc họp livestream phòng hiệu bộ tầng 1. Đường truyền tổng chỉ đủ ưu tiên ổn định nếu tách kênh không đè sóng và giới hạn băng thông khu giải trí.",
    dataBlocks: [
      {
        type: "rule_card",
        title: "Quy tắc vật lý sóng Wi-Fi 2.4GHz trong tòa nhà",
        items: [
          "Tường bê tông dày làm suy hao 50–70% tín hiệu Wi-Fi; đặt bộ phát ở hành lang mở hoặc trung tâm phủ đều hơn giấu trong góc tủ.",
          "3 kênh không chồng lấn chuẩn trên băng tần 2.4GHz là Kênh 1 – Kênh 6 – Kênh 11. Đặt 2 bộ phát gần nhau cùng 1 kênh sẽ gây tự nhiễu nặng!",
          "Phân luồng ưu tiên (QoS): Khi tổng băng thông có hạn, ưu tiên lưu lượng thi trực tuyến & họp trước các kết nối xem video giải trí.",
        ],
      },
    ],
    steps: [
      {
        id: "s1_channels",
        order: 1,
        title: "Chọn bộ kênh sóng không chồng lấn",
        prompt: "Để 3 bộ phát Access Point ở 2 tầng không tự gây nhiễu lẫn nhau trên băng tần 2.4GHz, bộ kênh chuẩn nhất là gì?",
        inputType: "single_choice",
        options: [
          { id: "c1_6_11", label: "Kênh 1 – Kênh 6 – Kênh 11 (tách biệt hoàn toàn, không chồng lấn)" },
          { id: "c1_2_3", label: "Kênh 1 – Kênh 2 – Kênh 3 cho gần nhau dễ nhớ" },
          { id: "all_6", label: "Đặt cả 3 bộ phát chung Kênh 6 cho đồng bộ" },
        ],
        modelAnswer: {
          summary: "Dùng bộ 3 kênh không chồng lấn 1 – 6 – 11.",
          exactValue: "c1_6_11",
          expertReasoning: "Mỗi kênh Wi-Fi 2.4GHz rộng 20MHz nên các kênh kề nhau (1-2-3) đè lên nhau gây rớt gói tin liên tục.",
          commonMistake: "Đặt cùng 1 kênh hoặc các kênh 1–2–3 sát nhau.",
        },
      },
      {
        id: "s2_placement",
        order: 2,
        title: "Xóa điểm chết sau tường bê tông",
        prompt: "Phòng cuối hành lang tầng 2 bị mất sóng do cách bộ phát cũ 2 lớp tường bê tông. Cách bố trí nào tối ưu nhất?",
        inputType: "single_choice",
        options: [
          { id: "corridor_center", label: "Đặt AP ở vị trí mở dọc hành lang trung tâm tầng 2 + kéo dây mạng LAN tới AP phụ khu cuối hành lang" },
          { id: "hide_cabinet", label: "Nhét cả 3 bộ phát chung trong tủ sắt phòng bảo vệ cho gọn" },
          { id: "foil", label: "Bọc giấy bạc quanh bộ phát cũ" },
        ],
        modelAnswer: {
          summary: "Đặt AP ở hành lang thoáng và kéo dây LAN cho điểm phát phụ tầng 2.",
          exactValue: "corridor_center",
          expertReasoning: "Sóng Wi-Fi yếu hẳn qua bê tông và kim loại; đặt cao ở hành lang mở và đi dây cáp LAN gốc giữ tốc độ ổn định nhất.",
          commonMistake: "Cất bộ phát vào góc kín hoặc tủ sắt.",
        },
      },
      {
        id: "s3_tradeoff",
        order: 3,
        title: "Đánh đổi băng thông lúc 10:00 (Thi trực tuyến vs. Livestream)",
        prompt: "10:00 tầng 2 thi trực tuyến 40 máy, tầng 1 họp livestream. Em cấu hình ưu tiên QoS thế nào?",
        inputType: "single_choice",
        scoringMode: "tradeoff",
        options: [
          { id: "qos_exam", label: "Ưu tiên cao nhất cho phòng thi tầng 2 + họp tầng 1, siết tạm băng thông Wi-Fi khu sân/căng tin trong 60 phút", valueTag: "QOS_PRIORITY" },
          { id: "split_4g", label: "Giữ mạng trường cho phòng thi tầng 2, đề xuất phòng họp tầng 1 dùng đường dự phòng riêng để tránh ảnh hưởng chéo", valueTag: "REDUNDANCY_SPLIT" },
        ],
        modelAnswer: {
          debriefType: "tradeoff_map",
          summary: "Cả hai phương án đều bảo vệ kỳ thi trực tuyến không bị rớt mạng, khác nhau ở việc dùng luật QoS nội bộ hay tách đường truyền dự phòng.",
          expertReasoning: "Quản trị mạng chuyên nghiệp luôn phân nhóm lưu lượng ưu tiên thay vì chia đều khiến cả hai sự kiện cùng đứng hình.",
          commonMistake: "Để mọi thiết bị tự do xem video khiến phòng thi rớt kết nối.",
          valuePaths: [
            { optionId: "qos_exam", valueLabel: "Tối ưu hạ tầng sẵn có bằng QoS", upside: "Không tốn chi phí thêm, giữ mượt cả 2 sự kiện chính.", downside: "Khu vực phụ tạm thời truy cập chậm trong 1 giờ.", careerSignal: "Hợp Kỹ sư mạng (Network Engineer), Quản trị hạ tầng." },
            { optionId: "split_4g", valueLabel: "Tách luồng dự phòng giảm rủi ro đơn điểm", upside: "Chống sập hoàn toàn nếu đường cáp quang chính chập chờn.", downside: "Cần chuẩn bị thiết bị dự phòng và chi phí gói cước phụ.", careerSignal: "Hợp Kỹ sư hệ thống sự kiện, SRE." },
          ],
          teacherDiscussionPrompt: "Hỏi cả lớp: Tại sao nhiều nhà có gói mạng rất đắt tiền nhưng vào phòng ngủ vẫn mất Wi-Fi?",
        },
      },
      {
        id: "s4_plan",
        order: 4,
        title: "Viết thông báo kỹ thuật 2 câu trước giờ thi 10:00",
        prompt: "Viết 2 câu gửi giáo viên coi thi và văn phòng: nêu cấu hình tách kênh 1–6–11 và chế độ ưu tiên băng thông trong khung 10:00–11:00.",
        inputType: "short_text",
        minChars: 45,
        maxChars: 280,
        modelAnswer: {
          summary: "Đã bố trí lại 3 bộ phát theo kênh tách biệt 1–6–11 xóa điểm chết cuối tầng 2. Từ 10:00–11:00 hệ thống bật chế độ ưu tiên băng thông cho phòng thi trực tuyến và phòng họp livestream.",
          expertReasoning: "Thông báo trước giúp mọi người hiểu lý do mạng khu vực phụ chậm tạm thời.",
          commonMistake: "Siết băng thông mà không thông báo trước gây hiểu nhầm mạng hỏng.",
          rubricChecks: [
            { id: "rc_ch", label: "Có nhắc đến tách kênh 1–6–11 hoặc vị trí phủ sóng tầng 2." },
            { id: "rc_qos", label: "Có nêu chế độ ưu tiên băng thông cho phòng thi / phòng họp." },
            { id: "rc_clear", label: "Rõ khung giờ và dễ hiểu cho giáo viên." },
          ],
        },
      },
    ],
    frictionQuestion: "Khi phải tính toán vật cản tường bê tông, tách kênh sóng và chịu trách nhiệm giữ mạng thông suốt giờ thi, em thấy thế nào?",
    positivePolar: "Thích tối ưu hạ tầng mạng & xử lý điểm nghẽn kết nối",
    negativePolar: "Thấy rối với thông số kênh sóng và áp lực sợ rớt mạng",
    energizedLabel: "Cuốn khi nhìn bản đồ phủ sóng sạch điểm chết và mạng chạy êm",
    drainedLabel: "Căng thẳng khi mạng có sự cố và ngại đi dây hạ tầng",
    disconfirmationInsight: "Kỹ thuật viên mạng ngoài đời còn phải bấm hạt mạng RJ45, khoan bắt bộ phát lên trần cao và xử lý sự cố đường dây trong thời tiết xấu.",
    microNextStep: "Thử quan sát vị trí đặt cục Wi-Fi ở nhà mình xem nó có đang bị kẹt sau tường dày hay gần thiết bị kim loại không.",
    pathwayBridge: {
      vocationalPath: "Cao đẳng Quản trị mạng máy tính, Kỹ thuật viễn thông (2,5–3 năm).",
      academicPath: "THPT (Toán – Tin – Lý) → Đại học Mạng máy tính & Truyền thông dữ liệu (4 năm).",
      localJobExamples: ["Kỹ thuật viên viễn thông (VNPT/Viettel/FPT)", "Quản trị mạng trường học/doanh nghiệp", "Kỹ sư hạ tầng mạng"],
      keyFoundationSkills: ["Bố trí phủ sóng & chống nhiễu kênh", "Phân bổ ưu tiên băng thông (QoS)", "Chẩn đoán rớt mạng có hệ thống"],
    },
    parentSummarySnippet: "Con vừa thử làm kỹ thuật viên mạng Wi-Fi trường học: dò điểm chết sau tường bê tông, tách kênh 1–6–11 chống nhiễu và phân ưu tiên băng thông giờ thi.",
  }),

  // ---- #05: KY_THUAT_CONG_NGHE — QA san loi bien app dat com ---------------
  buildV32DeepTask({
    id: "task_v32_05_qa_app_dat_com",
    domainCode: "KY_THUAT_CONG_NGHE",
    subDomainTag: "kiem_thu_phan_mem_qa_tester",
    cognitiveMode: "diagnostic_lab",
    estimatedMinutes: 19,
    title: "Kiểm thử phần mềm (QA Tester): Săn lỗi biên app đặt cơm trưa",
    coreFriction:
      "Thử các ca biên quái chiêu (số lượng -2, áp chồng 2 mã giảm giá, hủy đơn đang giao) để săn lỗi trước khi phát hành, phân loại đúng Critical vs Minor.",
    openingFraming:
      "Còn 30 phút nữa ứng dụng đặt cơm trưa của trường ra mắt! Đội lập trình bảo 'chạy ngon rồi', nhưng em là QA Tester phải săn bằng được các lỗi biên (edge cases) ẩn giấu trước khi học sinh dùng thật!",
    safetyDisclaimer: null,
    scenarioIntro:
      "Đội lập trình chỉ kịp sửa tối đa 2 lỗi trong 30 phút cuối. Nếu không phân biệt đúng lỗi Critical (sai tiền, lỗi hủy đơn) với lỗi Minor (lệch màu nút), ứng dụng ra mắt sẽ gây lỗ tiền thật ngay ngày đầu.",
    dataBlocks: [
      {
        type: "rule_card",
        title: "Quy chuẩn phân loại mức độ lỗi (Bug Severity)",
        items: [
          "CRITICAL (Chặn phát hành): Lỗi tính sai tiền (nhập số âm -2 ra tiền âm, áp chồng mã thành 0đ), mất đơn hàng, lộ thông tin cá nhân.",
          "MINOR (Có thể sửa ở bản sau): Lỗi lệch căn lề 4px, màu nút hơi nhạt, chính tả nhỏ không gây hiểu nhầm giá.",
          "Nguyên tắc QA: Báo lỗi phải ghi rõ Bước tái hiện (Steps to Reproduce) để lập trình viên sửa ngay không phải hỏi lại.",
        ],
      },
    ],
    steps: [
      {
        id: "s1_critical_bugs",
        order: 1,
        title: "Bắt 2 lỗi Critical bắt buộc chặn phát hành",
        prompt: "Sau khi chạy thử trên Bàn kiểm thử app, 2 lỗi nào là CRITICAL phải sửa ngay trong 30 phút cuối?",
        inputType: "multi_select",
        options: [
          { id: "neg_qty", label: "Nhập số lượng -2 suất làm tổng tiền thành số âm (−50.000đ) vẫn bấm Đặt hàng được" },
          { id: "double_voucher", label: "Áp chồng cùng lúc 2 mã giảm giá 50% khiến đơn cơm 0 đồng thanh toán thành công" },
          { id: "btn_color", label: "Nút 'Xem thực đơn' lệch màu xanh hơi nhạt hơn bản thiết kế" },
          { id: "icon_gap", label: "Biểu tượng hộp cơm cách chữ rộng hơn 4px" },
        ],
        modelAnswer: {
          summary: "Lỗi nhập số lượng âm (-2) và lỗi áp chồng 2 mã giảm giá thành 0đ là 2 lỗi Critical phải chặn phát hành.",
          exactValue: ["neg_qty", "double_voucher"],
          expertReasoning: "Hai lỗi này làm sai lệch trực tiếp tiền thanh toán và gây thiệt hại tài chính ngay khi mở bán.",
          commonMistake: "Dành thời gian sửa lỗi màu nút trước mà bỏ lọt lỗi số lượng âm.",
        },
      },
      {
        id: "s2_cancel_edge",
        order: 2,
        title: "Xử lý ca biên hủy đơn khi shipper đã xuất phát",
        prompt: "Khi thử bấm nút 'Hủy đơn' lúc trạng thái đã chuyển sang 'Đang giao', app vẫn hoàn tiền 100% dù cơm đã làm xong. Đây là lỗi thuộc nhóm nào?",
        inputType: "single_choice",
        options: [
          { id: "logic_crit", label: "Lỗi logic nghiệp vụ nghiêm trọng (Critical) — phải khóa nút tự hủy khi bếp đã nấu/đang giao" },
          { id: "ui_minor", label: "Lỗi giao diện nhỏ (Minor) không ảnh hưởng gì" },
          { id: "user_fault", label: "Lỗi do học sinh cố tình bấm, app không cần sửa" },
        ],
        modelAnswer: {
          summary: "Lỗi logic nghiệp vụ nghiêm trọng (Critical) gây thất thoát suất ăn thật.",
          exactValue: "logic_crit",
          expertReasoning: "QA không bao giờ đổ lỗi cho người dùng bấm lạ; phần mềm phải tự chặn mọi trạng thái bất hợp lệ.",
          commonMistake: "Nghĩ rằng người dùng thật sẽ không bao giờ bấm thử như vậy.",
        },
      },
      {
        id: "s3_tradeoff",
        order: 3,
        title: "Đánh đổi cổng phát hành (Release Gate) phút 29",
        prompt: "Đội lập trình vừa vá xong 2 lỗi sai tiền nhưng vẫn còn lỗi giao diện hơi lệch và chưa kịp sửa ca hủy đơn đang giao. Em đề xuất gì?",
        inputType: "single_choice",
        scoringMode: "tradeoff",
        options: [
          { id: "delay_release", label: "Đề nghị hoãn ra mắt sang ngày mai để vá dứt điểm cả lỗi hủy đơn đang giao (an toàn 100% dù trễ lịch quảng bá)", valueTag: "ZERO_BUG_GATE" },
          { id: "launch_temp_hide", label: "Cho ra mắt đúng giờ nhưng ẩn tạm nút 'Hủy đơn' sau khi đặt (chuyển sang báo căng tin) và chấp nhận lỗi màu nút Minor sửa ở bản v1.1", valueTag: "MITIGATED_LAUNCH" },
        ],
        modelAnswer: {
          debriefType: "tradeoff_map",
          summary: "Cả hai hướng đều chặn được thiệt hại tiền thật: hoặc hoãn phát hành để vá triệt để, hoặc áp dụng biện pháp giảm thiểu rủi ro (workaround) rồi phát hành có kiểm soát.",
          expertReasoning: "QA trưởng không chỉ biết nói 'không' mà còn biết đánh giá rủi ro tồn dư và đề xuất cách khóa tạm tính năng lỗi.",
          commonMistake: "Cho phát hành nguyên trạng còn lỗi Critical vì ngại trễ lịch.",
          valuePaths: [
            { optionId: "delay_release", valueLabel: "Giữ chuẩn chất lượng tuyệt đối", upside: "Sản phẩm ra mắt chỉn chu, không lỗi nghiệp vụ.", downside: "Trễ kế hoạch ra mắt, gây áp lực với đội truyền thông.", careerSignal: "Hợp QA Lead lĩnh vực Ngân hàng / Y tế / Hàng không." },
            { optionId: "launch_temp_hide", valueLabel: "Quản trị rủi ro linh hoạt (Agile)", upside: "Kịp giờ ra mắt mà vẫn chặn 100% rủi ro mất tiền nhờ khóa tạm nút hủy.", downside: "Căng tin phải hỗ trợ hủy thủ công trong 1–2 ngày đầu.", careerSignal: "Hợp Product QA, Quản lý sản phẩm phần mềm (PM)." },
          ],
          teacherDiscussionPrompt: "Hỏi cả lớp: Các em có từng gặp lỗi vui hoặc lỗi khó chịu trên app/game không? Theo em tại sao nó lọt qua được bước kiểm thử?",
        },
      },
      {
        id: "s4_bug_report",
        order: 4,
        title: "Viết 1 phiếu báo lỗi (Bug Report) chuẩn gửi lập trình viên",
        prompt: "Viết 2–3 câu báo lỗi số lượng âm (-2): gồm Bước tái hiện, Kết quả thực tế và Kết quả mong đợi.",
        inputType: "short_text",
        minChars: 50,
        maxChars: 300,
        modelAnswer: {
          summary: "[Critical] Bước tái hiện: Chọn cơm sườn -> nhập số lượng -2 -> bấm Đặt hàng. Thực tế: App tính tổng -50.000đ và cho đặt thành công. Mong đợi: Chặn nhập số <= 0 và báo lỗi rõ ràng.",
          expertReasoning: "Phiếu bug chuẩn 3 phần (Bước tái hiện · Thực tế · Mong đợi) giúp dev sửa trong 2 phút.",
          commonMistake: "Chỉ nhắn 'app bị lỗi giỏ hàng sửa giùm em với' không ghi bước tái hiện.",
          rubricChecks: [
            { id: "rc_steps", label: "Có nêu bước tái hiện (nhập số lượng -2 / bấm đặt hàng)." },
            { id: "rc_actual", label: "Nêu kết quả thực tế bị sai (tiền âm / đặt được)." },
            { id: "rc_expect", label: "Nêu kết quả mong đợi (chặn số <= 0)." },
          ],
        },
      },
    ],
    frictionQuestion: "Khi phải nghĩ ra đủ tình huống quái chiêu để thử đi thử lại cùng 1 màn hình và viết báo lỗi chi tiết, em thấy thế nào?",
    positivePolar: "Thích soi lỗi hệ thống & nghĩ ra các ca biên khó lường",
    negativePolar: "Thấy nhàm chán khi phải bấm lặp lại cùng 1 app nhiều lần",
    energizedLabel: "Rất cuốn khi săn ra lỗ hổng ẩn mà người làm app không ngờ tới",
    drainedLabel: "Ngán việc bấm kiểm tra lặp đi lặp lại từng màn hình nhỏ",
    disconfirmationInsight: "Nghề QA Tester đòi hỏi sự kiên nhẫn cực cao: 70% thời gian là chạy lặp lại bộ test cũ (regression test) mỗi lần lập trình viên sửa 1 dòng code.",
    microNextStep: "Thử mở 1 trang web hoặc máy tính bỏ túi trên điện thoại và nhập 3 ca biên (số 0, số âm, ký tự lạ) xem nó xử lý thế nào.",
    pathwayBridge: {
      vocationalPath: "Cao đẳng Kiểm thử phần mềm (QA/QC), Công nghệ thông tin (2,5–3 năm).",
      academicPath: "THPT (Toán – Tin – Anh) → Đại học Công nghệ thông tin, Kỹ thuật phần mềm (4 năm).",
      localJobExamples: ["Kiểm thử phần mềm thủ công (Manual QA)", "Kỹ sư kiểm thử tự động (Automation QA)", "Chuyên viên đảm bảo chất lượng sản phẩm số"],
      keyFoundationSkills: ["Tư duy săn ca biên (Edge Cases)", "Phân loại mức độ nghiêm trọng lỗi", "Viết báo lỗi rõ bước tái hiện"],
    },
    parentSummarySnippet: "Con vừa thử vai QA Tester kiểm thử phần mềm: săn 3 lỗi biên nghiêm trọng trên app đặt cơm, phân loại Critical/Minor và viết phiếu báo lỗi chuẩn.",
  }),

  // ---- #11: NONG_LAM_NGU_MOI_TRUONG — Phan loai rac tai che phuong ---------
  buildV32DeepTask({
    id: "task_v32_11_rac_tai_che_phuong",
    domainCode: "NONG_LAM_NGU_MOI_TRUONG",
    subDomainTag: "quan_ly_chat_thai_tai_che",
    cognitiveMode: "diagnostic_lab",
    estimatedMinutes: 18,
    title: "Điều phối thu gom & phân loại rác tái chế phường (6 điểm tập kết)",
    coreFriction:
      "Phân khoang xe tải (nhựa, giấy, hữu cơ, pin độc hại) tránh rác ướt làm hỏng cả lô giấy tái chế, xử lý tình huống dân trộn pin cũ vào thùng nhựa.",
    openingFraming:
      "Em làm điều phối viên môi trường phường quản lý chuyến xe thu gom tại 6 điểm dân cư. Chỉ cần 1 túi rác hữu cơ ướt hoặc 1 cục pin lẫn sai khoang là hỏng sạch cả chuyến tái chế!",
    safetyDisclaimer: null,
    scenarioIntro:
      "Xe tải có 4 khoang tách biệt: Nhựa khô, Giấy khô, Hữu cơ ướt và Hộp kín Pin/điện tử. Tại điểm dân cư số 4, tổ dân phố lỡ đổ lẫn pin cũ vào thùng nhựa tái chế.",
    dataBlocks: [
      {
        type: "rule_card",
        title: "Quy tắc bảo toàn giá trị lô tái chế & an toàn độc hại",
        items: [
          "Rác hữu cơ ướt tuyệt đối KHÔNG xếp chung khoang giấy/bìa carton (làm ẩm mốc hỏng sạch lô giấy tái chế).",
          "Pin cũ chứa kim loại nặng (chì, thủy ngân, cadimi) thuộc rác NGUY HẠI — tuyệt đối không ép chung xe rác thường hay thùng nhựa.",
          "Hộp xốp/hộp nhựa dính nhiều dầu mỡ không tái chế sạch được cùng nhựa khô PET.",
        ],
      },
    ],
    steps: [
      {
        id: "s1_contaminants",
        order: 1,
        title: "Bắt 2 lỗi trộn rác gây hỏng lô tái chế",
        prompt: "Khi kiểm tra 6 điểm tập kết trên Bàn điều phối, 2 lỗi nào làm hỏng cả lô giấy hoặc gây nguy hại môi trường?",
        inputType: "multi_select",
        options: [
          { id: "wet_paper", label: "Điểm 2: Xếp túi rác thức ăn ướt chung với thùng bìa carton/giấy khô" },
          { id: "battery_plastic", label: "Điểm 4: Trộn pin cũ đã rỉ vào thùng chai nhựa tái chế" },
          { id: "pet_clean", label: "Điểm 1: Chai nhựa PET đã đổ sạch nước và bóp dẹp" },
          { id: "dry_cardboard", label: "Điểm 3: Bìa carton buộc gọn khô ráo" },
        ],
        modelAnswer: {
          summary: "Rác ướt lẫn giấy khô (Điểm 2) và pin độc hại lẫn thùng nhựa (Điểm 4).",
          exactValue: ["wet_paper", "battery_plastic"],
          expertReasoning: "Giấy dính nước bẩn bị nhà máy từ chối thu mua; pin bị ép vỡ trong xe rác phát tán kim loại nặng và có nguy cơ cháy nổ.",
          commonMistake: "Tưởng cứ gom chung lên xe rồi về bãi mới phân loại sau.",
        },
      },
      {
        id: "s2_battery_rule",
        order: 2,
        title: "Xử lý an toàn đối với pin cũ phát hiện tại Điểm 4",
        prompt: "Phải xử lý số pin cũ rò rỉ vừa phát hiện trong thùng nhựa thế nào?",
        inputType: "single_choice",
        options: [
          { id: "hazmat_box", label: "Đeo găng bảo hộ tách riêng pin vào Hộp kín chất thải nguy hại trên xe, không để chung khoang ép" },
          { id: "crush_normal", label: "Đổ sang khoang rác hữu cơ cho nhanh kịp tuyến" },
          { id: "leave_street", label: "Vứt pin ra gốc cây ven đường" },
        ],
        modelAnswer: {
          summary: "Đeo găng bảo hộ tách riêng pin vào hộp kín chất thải nguy hại.",
          exactValue: "hazmat_box",
          expertReasoning: "Pin rò rỉ hóa chất ăn mòn da tay và gây ô nhiễm đất/nước ngầm lâu dài nếu chôn lấp chung rác thường.",
          commonMistake: "Bỏ chung rác sinh hoạt hoặc nhặt tay trần không găng bảo hộ.",
        },
      },
      {
        id: "s3_tradeoff",
        order: 3,
        title: "Đánh đổi tại Điểm 4 khi dân trộn pin vào thùng nhựa",
        prompt: "Tách lọc pin thủ công mất 15 phút (làm trễ 2 điểm cuối tuyến). Em chọn phương án nào?",
        inputType: "single_choice",
        scoringMode: "tradeoff",
        options: [
          { id: "sort_on_spot", label: "Dừng xe đeo găng lọc sạch pin cho vào hộp nguy hại ngay tại chỗ (chấp nhận trễ tuyến 15 phút nhưng giữ sạch 100% lô nhựa)", valueTag: "QUALITY_CLEAN" },
          { id: "tag_educate", label: "Tạm từ chối nhận thùng bị trộn, dán thẻ hướng dẫn và hẹn tổ dân phố 15 phút tách riêng xong sẽ quay lại thu gom chuyến cuối (tạo kỷ luật phân loại tại nguồn)", valueTag: "SOURCE_DISCIPLINE" },
        ],
        modelAnswer: {
          debriefType: "tradeoff_map",
          summary: "Cả hai hướng đều chặn pin lọt vào lô tái chế; một bên ưu tiên xử lý sạch ngay, một bên rèn thói quen phân loại tại nguồn của cộng đồng.",
          expertReasoning: "Đô thị văn minh kết hợp cả hai: kiên quyết không trộn chất thải nguy hại và phản hồi trực tiếp để tổ dân phố sửa ở lần sau.",
          commonMistake: "Nhắm mắt đổ cả thùng lẫn pin lên xe cho kịp giờ.",
          valuePaths: [
            { optionId: "sort_on_spot", valueLabel: "Giải quyết gọn tại hiện trường", upside: "Dân không bị tồn rác ngoài đường, lô nhựa sạch ngay.", downside: "Đội xe mệt, trễ tuyến và dân dễ ỷ lại tiếp tục trộn pin lần sau.", careerSignal: "Hợp Điều phối vận hành môi trường, Quản lý hiện trường." },
            { optionId: "tag_educate", valueLabel: "Xây kỷ luật phân loại tại nguồn", upside: "Tổ dân phố nhớ lâu, giảm mạnh lỗi trộn rác các tuần tiếp theo.", downside: "Cần khéo léo giải thích để bà con không bức xúc.", careerSignal: "Hợp Chuyên viên truyền thông môi trường, Quản lý đô thị." },
          ],
          teacherDiscussionPrompt: "Hỏi cả lớp: Tại sao nhiều nơi đặt thùng rác 3 ngăn nhưng cuối cùng vẫn thất bại?",
        },
      },
      {
        id: "s4_notice",
        order: 4,
        title: "Viết nhắc nhanh 2 câu gửi Tổ dân phố Điểm 4",
        prompt: "Viết 2 câu ngắn gọn, lịch sự giải thích tác hại của pin cũ lẫn vào thùng nhựa và hướng dẫn cách để riêng pin cho chuyến sau.",
        inputType: "short_text",
        minChars: 45,
        maxChars: 280,
        modelAnswer: {
          summary: "Hôm nay đội thu gom phát hiện pin cũ lẫn trong thùng nhựa Điểm 4 — pin là chất thải nguy hại dễ rò hóa chất và gây cháy khi ép rác. Nhờ tổ dân phố gom riêng pin vào hộp kín đặt cạnh thùng để xe thu gom an toàn nhé!",
          expertReasoning: "Thông báo cộng đồng cần lịch sự, nêu rõ lý do an toàn và hướng dẫn cực dễ làm.",
          commonMistake: "Chỉ trích nặng nề bà con mà không chỉ cách bỏ pin đúng.",
          rubricChecks: [
            { id: "rc_hazard", label: "Nêu đúng pin là rác nguy hại / dễ rò hóa chất hoặc cháy nổ." },
            { id: "rc_howto", label: "Hướng dẫn cụ thể cách tách riêng pin cho chuyến sau." },
            { id: "rc_polite", label: "Giữ thái độ lịch sự, hợp tác với tổ dân phố." },
          ],
        },
      },
    ],
    frictionQuestion: "Khi phải rà từng khoang phân loại, giữ sạch lô tái chế và kiên trì nhắc nhở cộng đồng phân loại tại nguồn, em thấy thế nào?",
    positivePolar: "Thích vận hành thực địa & bảo vệ môi trường bền vững",
    negativePolar: "Thấy ngại mùi rác, nắng bụi và việc nhắc nhở lặp đi lặp lại",
    energizedLabel: "Hứng thú với bài toán kinh tế tuần hoàn và môi trường thực địa",
    drainedLabel: "Ngại tiếp xúc môi trường rác thải và áp lực đi tuyến ngoài trời",
    disconfirmationInsight: "Công việc quản lý chất thải ngoài đời gắn với nắng mưa, mùi khó chịu và đòi hỏi sự kiên trì thay đổi thói quen cộng đồng suốt nhiều năm.",
    microNextStep: "Thử chuẩn bị 1 chiếc hộp nhỏ ở nhà để gom riêng pin cũ thay vì vứt chung thùng rác sinh hoạt.",
    pathwayBridge: {
      vocationalPath: "Trung cấp / Cao đẳng Kỹ thuật môi trường, Quản lý vận hành đô thị (2–3 năm).",
      academicPath: "THPT (Hóa – Sinh – Địa) → Đại học Kỹ thuật môi trường, Quản lý tài nguyên & Kinh tế tuần hoàn (4 năm).",
      localJobExamples: ["Điều phối viên công ty môi trường đô thị", "Chuyên viên tái chế & kinh tế tuần hoàn", "Cán bộ môi trường phường/xã"],
      keyFoundationSkills: ["Phân loại rác tái chế & nguy hại", "Tối ưu tuyến vận hành", "Truyền thông thay đổi hành vi cộng đồng"],
    },
    parentSummarySnippet: "Con vừa thử vai điều phối viên môi trường phường: phân khoang xe thu gom 6 điểm tập kết, bảo vệ lô giấy khô và xử lý an toàn sự cố pin cũ lẫn rác nhựa.",
  }),

  // ---- #12: KINH_DOANH_DICH_VU — Dieu phoi giao hang Logistics -------------
  buildV32DeepTask({
    id: "task_v32_12_logistics_giao_hang",
    domainCode: "KINH_DOANH_DICH_VU",
    subDomainTag: "dieu_phoi_giao_hang_logistics",
    cognitiveMode: "rule_scheduler",
    estimatedMinutes: 19,
    title: "Điều phối giao hàng (Logistics): Xếp chuyến & cứu đơn trễ hẹn",
    coreFriction:
      "Phân 6 đơn hàng đúng tải trọng giữa xe máy (nhanh nhẹ) và xe ba gác (nặng chậm), xử lý biến cố ngập nước + khách VIP đổi địa chỉ xa thêm 4km.",
    openingFraming:
      "08:00 sáng tại kho giao hàng chặng cuối: 6 đơn hàng có khung giờ hẹn khít nhau và chỉ có 1 xe máy + 1 xe ba gác. Hãy xếp chuyến trên Bàn điều phối rồi bấm Chạy tuyến sáng!",
    safetyDisclaimer: null,
    scenarioIntro:
      "Giữa ca sáng, 1 tuyến đường trung tâm bị ngập nước phải đi vòng +15 phút, đồng thời khách VIP nhắn đổi địa chỉ giao xa thêm 4 km.",
    dataBlocks: [
      {
        type: "rule_card",
        title: "Thông số 2 phương tiện tại kho",
        items: [
          "Xe máy: Chở tối đa 30 kg, tốc độ nhanh, dễ luồn lách né đường ngập → hợp đơn nhẹ, hẹn giờ gấp.",
          "Xe ba gác: Chở tối đa 250 kg, chạy chậm hơn, khó quay đầu → hợp đơn nặng/cồng kềnh (bao gạo, thùng nước).",
          "Quá tải trọng xe máy (> 30 kg) gây mất an toàn giao thông và hư xe.",
        ],
      },
    ],
    steps: [
      {
        id: "s1_vehicle_fit",
        order: 1,
        title: "Gán đúng phương tiện theo tải trọng & độ gấp",
        prompt: "Có 2 đơn: Đơn A (2 bao gạo 80 kg, hẹn trước 11:00) và Đơn B (túi thuốc/tài liệu 3 kg, hẹn gấp 09:00). Xếp chuyến nào đúng chuẩn?",
        inputType: "single_choice",
        options: [
          { id: "match_right", label: "Gán Đơn B (nhẹ, gấp 09:00) cho Xe máy; gán Đơn A (nặng 80 kg) cho Xe ba gác" },
          { id: "swap_wrong", label: "Chất 80 kg gạo lên Xe máy cho chạy nhanh" },
          { id: "all_bagac", label: "Dồn cả hai lên Xe ba gác đi chung cho tiết kiệm" },
        ],
        modelAnswer: {
          summary: "Xe máy đi đơn nhẹ & gấp (3 kg); Xe ba gác chở đơn nặng 80 kg.",
          exactValue: "match_right",
          expertReasoning: "Tối ưu đội xe phải khớp cả tải trọng an toàn lẫn khung giờ cam kết (SLA).",
          commonMistake: "Ép xe máy chở quá tải 80 kg hoặc để đơn hẹn 09:00 đi chậm trên ba gác.",
        },
      },
      {
        id: "s2_flood_route",
        order: 2,
        title: "Gỡ nghẽn khi tuyến đường chính bị ngập",
        prompt: "Tuyến chính bị ngập lúc 09:15, shipper báo không thể đi thẳng. Bước xử lý ưu tiên của điều phối viên là gì?",
        inputType: "single_choice",
        options: [
          { id: "reroute_notify", label: "Đổi lộ trình vòng tránh điểm ngập, sắp lại thứ tự giao các đơn gần nhau và gọi báo trước giờ dự kiến mới cho khách bị ảnh hưởng" },
          { id: "force_flood", label: "Bắt shipper cứ chạy xuyên qua đoạn ngập sâu cho đúng giờ" },
          { id: "stay_silent", label: "Không báo khách, cứ để tới muộn rồi tính" },
        ],
        modelAnswer: {
          summary: "Đổi tuyến an toàn né điểm ngập và chủ động gọi báo trước giờ giao mới cho khách.",
          exactValue: "reroute_notify",
          expertReasoning: "Trong Logistics, chủ động thông báo sớm (proactive ETA) giảm 80% khiếu nại và bảo vệ an toàn cho tài xế.",
          commonMistake: "Bắt tài xế lội nước hỏng xe/ướt hàng hoặc im lặng để khách tự chờ.",
        },
      },
      {
        id: "s3_tradeoff",
        order: 3,
        title: "Đánh đổi biến cố khách VIP đổi địa chỉ xa thêm 4km",
        prompt: "Khách VIP (đơn giá trị cao) đột xuất đổi địa chỉ xa thêm 4 km. Em xử lý thế nào?",
        inputType: "single_choice",
        scoringMode: "tradeoff",
        options: [
          { id: "save_majority", label: "Giữ đúng hẹn cho 2 đơn thường đang trên tuyến trước, gọi thương lượng minh bạch với khách VIP dời thêm 25 phút do phát sinh đổi địa chỉ", valueTag: "FAIR_SLA" },
          { id: "save_vip", label: "Chuyển hướng xe máy cứu đơn VIP ngay, gọi xin lỗi và tặng mã giảm phí ship cho 2 đơn thường bị trễ 15 phút", valueTag: "VIP_PRIORITY" },
        ],
        modelAnswer: {
          debriefType: "tradeoff_map",
          summary: "Bài toán kinh điển của Logistics: bảo vệ tỷ lệ đúng hẹn số đông (on-time rate) hay ưu tiên giữ khách hàng lớn kèm chính sách bù đắp.",
          expertReasoning: "Cả hai phương án đều chuyên nghiệp nếu có bước gọi điện thương lượng minh bạch ngay khi phát sinh thay đổi.",
          commonMistake: "Chạy lòng vòng qua lại hai đầu làm trễ CẢ khách VIP lẫn 2 đơn thường.",
          valuePaths: [
            { optionId: "save_majority", valueLabel: "Giữ uy tín hệ thống & tối ưu tuyến đường", upside: "Tỷ lệ đúng hẹn cao nhất, tiết kiệm xăng và công bằng với khách không đổi lịch.", downside: "Khách VIP có thể không hài lòng nếu họ đang rất gấp.", careerSignal: "Hợp Điều phối vận tải (Fleet Ops), Tối ưu chuỗi cung ứng." },
            { optionId: "save_vip", valueLabel: "Ưu tiên giữ chân khách hàng trọng điểm", upside: "Bảo vệ doanh thu lớn từ khách VIP.", downside: "Tăng chi phí xăng + chi phí bồi thường 2 đơn thường.", careerSignal: "Hợp Quản lý tài khoản khách hàng (Key Account), Dịch vụ vận chuyển." },
          ],
          teacherDiscussionPrompt: "Hỏi cả lớp: Nếu khách VIP tự đổi địa chỉ phút chót, việc họ chờ thêm 25 phút có công bằng không?",
        },
      },
      {
        id: "s4_call_script",
        order: 4,
        title: "Viết tin nhắn điều phối gửi khách hàng bị đổi giờ",
        prompt: "Viết 2 câu ngắn gọn gửi khách: nêu rõ lý do khách quan (ngập nước / đổi địa chỉ), mốc giờ giao mới cụ thể và lời cảm ơn.",
        inputType: "short_text",
        minChars: 45,
        maxChars: 280,
        modelAnswer: {
          summary: "Do tuyến đường trung tâm bị ngập và phát sinh đổi địa chỉ thêm 4 km, shipper đang đi đường vòng an toàn để giữ hàng khô ráo. Dự kiến đơn sẽ đến tay anh/chị lúc 10:15, mong anh/chị thông cảm và giữ máy nhé!",
          expertReasoning: "Tin nhắn điều phối chuẩn phải có mốc giờ mới cụ thể (ETA) thay vì nói 'chút nữa tới'.",
          commonMistake: "Hứa bừa '5 phút nữa tới' trong khi phải 30 phút nữa mới đến.",
          rubricChecks: [
            { id: "rc_reason", label: "Nêu lý do rõ ràng, khách quan (ngập nước / đổi địa chỉ)." },
            { id: "rc_eta", label: "Có mốc giờ dự kiến mới cụ thể." },
            { id: "rc_polite", label: "Giọng chuyên nghiệp, lịch sự." },
          ],
        },
      },
    ],
    frictionQuestion: "Khi phải ghép chuyến theo tải trọng, tính giờ né ngập và xoay xở giữa khách VIP với lịch chung, em thấy thế nào?",
    positivePolar: "Thích bài toán tối ưu tuyến đường & điều phối tốc độ cao",
    negativePolar: "Thấy áp lực khi nhiều đơn trễ hẹn và phải gọi giải thích khách",
    energizedLabel: "Cuốn khi gỡ được điểm nghẽn tuyến đường và giữ tỷ lệ đúng giờ cao",
    drainedLabel: "Căng thẳng với áp lực đúng giờ từng phút và khiếu nại giao trễ",
    disconfirmationInsight: "Điều phối Logistics ngoài đời gắn chặt với điện thoại gọi liên tục, kẹt xe, mưa bão và áp lực KPI đúng giờ từng ngày.",
    microNextStep: "Thử vẽ ra giấy lộ trình đi qua 4 địa điểm gần nhà sao cho tổng quãng đường ngắn nhất không phải quay lại.",
    pathwayBridge: {
      vocationalPath: "Cao đẳng Logistics, Quản trị kho vận & Giao nhận vận tải (2,5–3 năm).",
      academicPath: "THPT (Toán – Anh – Địa) → Đại học Logistics & Quản lý chuỗi cung ứng (4 năm).",
      localJobExamples: ["Điều phối viên kho giao nhận (GHTK/ViettelPost)", "Nhân viên xuất nhập khẩu – chứng từ", "Quản lý đội xe vận tải"],
      keyFoundationSkills: ["Tối ưu tuyến đường & tải trọng", "Xử lý điểm nghẽn tức thời", "Giao tiếp thông báo ETA minh bạch"],
    },
    parentSummarySnippet: "Con vừa thử vai điều phối viên Logistics: phân bổ đơn hàng cho xe máy/ba gác theo tải trọng, né tuyến ngập và xử lý biến cố khách VIP đổi địa chỉ.",
  }),

  // ---- #13: KINH_DOANH_DICH_VU — Xu ly trung lich dich vu ------------------
  buildV32DeepTask({
    id: "task_v32_13_overbooking_dich_vu",
    domainCode: "KINH_DOANH_DICH_VU",
    subDomainTag: "quan_ly_dat_lich_dich_vu",
    cognitiveMode: "rule_scheduler",
    estimatedMinutes: 18,
    title: "Quản lý đặt lịch dịch vụ: Xử lý trùng lịch (Overbooking) giờ cao điểm",
    coreFriction:
      "Xếp lịch 4 khung giờ × 3 nhân viên tay nghề khác nhau có khoảng đệm (buffer), xử lý khéo khi khách đặt trước đến trễ 20 phút làm kẹt khách kế tiếp.",
    openingFraming:
      "Chiều Thứ Bảy cao điểm tại tiệm chăm sóc tóc/dịch vụ: khách đặt trước lẫn khách vãng lai cùng kéo tới. Em hãy xếp lịch có khoảng đệm trên Bàn điều phối để không vỡ dây chuyền nhé!",
    safetyDisclaimer: null,
    scenarioIntro:
      "Khách A (đặt trước gói khó 45 phút với thợ chính) đến muộn 20 phút trong khi Khách B (đặt đúng giờ khung kế tiếp) đã ngồi chờ tỏ vẻ khó chịu.",
    dataBlocks: [
      {
        type: "rule_card",
        title: "Nguyên tắc xếp lịch dịch vụ bền vững",
        items: [
          "Luôn chừa khoảng đệm (buffer) 10–15 phút giữa các ca khó để dọn dẹp và hấp thụ độ trễ nhẹ.",
          "Khớp đúng tay nghề: ca kỹ thuật khó giao thợ chính; ca cơ bản giao thợ phụ để giải phóng thợ chính.",
          "Không ép nhân viên làm dồn liên tục không nghỉ vì dễ làm ẩu gây hỏng dịch vụ.",
        ],
      },
    ],
    steps: [
      {
        id: "s1_buffer",
        order: 1,
        title: "Tác dụng của khoảng đệm (Buffer Time) trong lịch hẹn",
        prompt: "Vì sao xếp lịch kín mít 100% không chừa 10 phút đệm lại rất dễ gây vỡ lịch cả buổi chiều?",
        inputType: "single_choice",
        options: [
          { id: "domino", label: "Chỉ cần 1 khách đến trễ hoặc làm lâu hơn 10 phút là tạo hiệu ứng domino làm trễ toàn bộ khách phía sau" },
          { id: "waste_time", label: "Không cần đệm, xếp càng sát càng tăng doanh thu chắc chắn" },
          { id: "staff_lazy", label: "Chừa đệm chỉ để nhân viên ngồi chơi" },
        ],
        modelAnswer: {
          summary: "Thiếu khoảng đệm khiến chỉ 1 ca trễ tạo hiệu ứng domino vỡ toàn bộ lịch hẹn phía sau.",
          exactValue: "domino",
          expertReasoning: "Buffer time là công cụ quản trị vận hành dịch vụ bắt buộc để giữ trải nghiệm khách hàng và sức nhân sự.",
          commonMistake: "Nhồi lịch kín từng phút để tối đa hóa doanh thu trên giấy.",
        },
      },
      {
        id: "s2_skill_match",
        order: 2,
        title: "Phân bổ đúng tay nghề cho 3 nhân viên",
        prompt: "Khi khách vãng lai chỉ cần dịch vụ cơ bản 20 phút vào đúng giờ cao điểm, cách điều phối nào thông minh nhất?",
        inputType: "single_choice",
        options: [
          { id: "assign_junior", label: "Giao dịch vụ cơ bản cho thợ phụ đang trống để giữ thợ chính tập trung xử lý các ca khó đã đặt trước" },
          { id: "assign_senior", label: "Dồn hết cho thợ chính làm vì khách thích thợ lâu năm hơn" },
          { id: "turn_away_all", label: "Đuổi hết khách vãng lai dù thợ phụ đang ngồi không" },
        ],
        modelAnswer: {
          summary: "Giao ca cơ bản cho thợ phụ để giữ công suất thợ chính cho các ca kỹ thuật khó.",
          exactValue: "assign_junior",
          expertReasoning: "Phân tầng dịch vụ theo tay nghề giúp tăng doanh thu mà không làm quá tải nhân sự cốt lõi.",
          commonMistake: "Dồn mọi việc vào 1 người giỏi nhất làm tắc nghẽn toàn tiệm.",
        },
      },
      {
        id: "s3_tradeoff",
        order: 3,
        title: "Đánh đổi khi Khách A đến trễ 20 phút đụng Khách B đúng giờ",
        prompt: "Khách A đặt trước nhưng trễ 20 phút; Khách B đến đúng giờ đang khó chịu. Em xử lý ra sao?",
        inputType: "single_choice",
        scoringMode: "tradeoff",
        options: [
          { id: "protect_ontime", label: "Ưu tiên phục vụ Khách B đúng giờ trước; xin lỗi khéo và mời Khách A dời sang khung kế tiếp (hoặc chuyển thợ khác kèm ưu đãi nhỏ)", valueTag: "RESPECT_ONTIME" },
          { id: "split_assist", label: "Cho thợ phụ làm bước chuẩn bị cơ bản cho Khách A ngay để giữ chân, thợ chính làm Khách B trước rồi nối tiếp Khách A ngay sau đó", valueTag: "PARALLEL_RECOVERY" },
        ],
        modelAnswer: {
          debriefType: "tradeoff_map",
          summary: "Cả hai phương án đều bảo vệ quyền lợi người đến đúng giờ (Khách B) và không ép nhân viên làm ẩu, khác nhau ở khả năng chia công đoạn song song.",
          expertReasoning: "Sai lầm lớn nhất là phạt người đến đúng giờ phải chờ vì người đến trễ.",
          commonMistake: "Để Khách B chờ thêm 40 phút hoặc ép thợ chính làm gấp 2 người cùng lúc.",
          valuePaths: [
            { optionId: "protect_ontime", valueLabel: "Công bằng rõ ràng theo quy tắc đặt lịch", upside: "Khách đúng giờ rất hài lòng, giữ chuẩn văn hóa đặt lịch văn minh.", downside: "Khách trễ có thể hủy lịch nếu không chờ được khung sau.", careerSignal: "Hợp Quản lý vận hành phòng khám, Spa, Nhà hàng." },
            { optionId: "split_assist", valueLabel: "Linh hoạt chia công đoạn giữ cả 2 khách", upside: "Giữ trọn doanh thu cả 2 đơn và làm dịu cảm giác chờ đợi của Khách A.", downside: "Đòi hỏi phối hợp nhịp nhàng giữa thợ chính và thợ phụ.", careerSignal: "Hợp Quản lý dịch vụ khách hàng (Hospitality Manager)." },
          ],
          teacherDiscussionPrompt: "Hỏi cả lớp: Khi em đặt lịch đúng giờ mà bị bắt chờ vì người trước đến muộn, em có muốn quay lại cửa hàng đó không?",
        },
      },
      {
        id: "s4_message",
        order: 4,
        title: "Viết câu trao đổi khéo với Khách A (đến trễ 20 phút)",
        prompt: "Viết 2 câu lịch sự giải thích lịch kế tiếp đã kín khách đúng giờ và đưa ra phương án thay thế dễ chịu cho Khách A.",
        inputType: "short_text",
        minChars: 45,
        maxChars: 280,
        modelAnswer: {
          summary: "Rất mừng chị đã ghé tiệm ạ! Vì khung giờ kế tiếp có khách hẹn đúng giờ đã vào ghế, em mời chị dùng trà nghỉ 15 phút (hoặc để bạn kỹ thuật viên chuẩn bị trước bước cơ bản) rồi thợ chính phục vụ chị ngay sau đó nhé.",
          expertReasoning: "Giữ thái độ niềm nở, không trách móc khách trễ nhưng vẫn giữ vững lịch của khách đúng giờ.",
          commonMistake: "Trách thẳng 'chị đến trễ 20 phút nên mất lượt rồi'.",
          rubricChecks: [
            { id: "rc_tone", label: "Giữ thái độ lịch sự, không trách móc khách." },
            { id: "rc_fair", label: "Bảo vệ lượt của khách đến đúng giờ." },
            { id: "rc_opt", label: "Đưa ra phương án thay thế cụ thể cho khách trễ." },
          ],
        },
      },
    ],
    frictionQuestion: "Khi phải xoay lịch giữa nhiều khung giờ, giữ hòa khí với khách khó chịu và bảo vệ sức làm việc của nhân viên, em thấy thế nào?",
    positivePolar: "Thích điều phối dịch vụ & ứng xử mềm dẻo với khách hàng",
    negativePolar: "Thấy mệt khi phải dàn xếp khách khó chịu giờ cao điểm",
    energizedLabel: "Cuốn khi giữ cả lịch trình chạy mượt lẫn nụ cười của khách",
    drainedLabel: "Căng thẳng cảm xúc khi phải xin lỗi và dàn xếp trùng lịch",
    disconfirmationInsight: "Ngành dịch vụ – khách sạn – lễ tân đòi hỏi nụ cười chuyên nghiệp ngay cả khi khách nóng tính, và thường bận rộn nhất vào cuối tuần, lễ Tết.",
    microNextStep: "Thử lập thời gian biểu 1 buổi chiều cuối tuần của em có chừa 10 phút đệm giữa các việc để xem cảm giác đỡ gấp gáp thế nào.",
    pathwayBridge: {
      vocationalPath: "Trung cấp / Cao đẳng Quản trị khách sạn – nhà hàng, Quản trị dịch vụ du lịch & chăm sóc khách hàng (2–3 năm).",
      academicPath: "THPT → Đại học Quản trị dịch vụ du lịch & lữ hành, Quản trị khách sạn, Kinh doanh dịch vụ (4 năm).",
      localJobExamples: ["Lễ tân / Điều phối đặt lịch khách sạn – phòng khám", "Quản lý ca cửa hàng dịch vụ", "Chuyên viên chăm sóc khách hàng"],
      keyFoundationSkills: ["Xếp lịch có khoảng đệm (Buffer)", "Phân bổ công suất theo tay nghề", "Giao tiếp xử lý tình huống khó chịu"],
    },
    parentSummarySnippet: "Con vừa thử vai quản lý đặt lịch dịch vụ: xếp ca có khoảng đệm cho 3 nhân viên và xử lý khéo léo tình huống khách đến trễ gây trùng lịch giờ cao điểm.",
  }),
];
