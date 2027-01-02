import type { ExplorationTask } from "../work-samples/types";
import { buildV32DeepTask } from "./v32-task-builder";

// ============================================================================
// WORKSTATION v3.2 — DOT 2B (7 CA: #16, #17, #18, #20, #21, #23, #24)
// ============================================================================

export const V32_BATCH2B_TASKS: ExplorationTask[] = [
  // ---- #16: SUC_KHOE_CONG_DONG (academic_only) — Duoc si soat don ----------
  buildV32DeepTask({
    id: "task_v32_16_duoc_si_soat_don",
    domainCode: "SUC_KHOE_CONG_DONG",
    subDomainTag: "duoc_si_nha_thuoc_cong_dong",
    cognitiveMode: "diagnostic_lab",
    estimatedMinutes: 19,
    title: "Dược sĩ nhà thuốc cộng đồng: Soát đơn & chặn trùng hoạt chất",
    coreFriction:
      "Soi thành phần 2 loại thuốc cảm khách mang theo phát hiện trùng Paracetamol dễ quá liều gan, kiên quyết từ chối bán kháng sinh không đơn dù khách dọa sang tiệm khác.",
    openingFraming:
      "Em thử vai dược sĩ đứng quầy nhà thuốc cộng đồng. Khách đang mệt sốt, mang theo túi thuốc cũ ở nhà và đòi mua thêm kháng sinh mạnh 'cho nhanh khỏi'. Hãy soát hoạt chất trên Bàn kiểm tra!",
    safetyDisclaimer:
      "Lưu ý bắt buộc: Đây là mô phỏng định hướng nghề nghiệp, KHÔNG phải tư vấn dùng thuốc thật. Khi bị ốm ngoài đời, hãy đi khám bác sĩ hoặc hỏi trực tiếp dược sĩ có chứng chỉ hành nghề.",
    scenarioIntro:
      "Khách đang uống gói thuốc cảm cúm mua ở tạp hóa (chứa 500mg Paracetamol/gói) nhưng vẫn xin mua thêm vỉ hạ sốt giảm đau (cũng chứa 500mg Paracetamol) và đòi mua kháng sinh không cần đơn bác sĩ.",
    dataBlocks: [
      {
        type: "rule_card",
        title: "Nguyên tắc hành nghề Dược cộng đồng",
        items: [
          "KHÔNG nhìn tên thương mại bên ngoài vỏ hộp — BẮT BUỘC soi hoạt chất gốc (nhiều thuốc tên khác nhau nhưng cùng chứa Paracetamol → uống chung gây quá liều ngộ độc gan!).",
          "Kháng sinh là thuốc kê đơn (Rx), không trị cảm cúm do virus và lạm dụng gây kháng thuốc nguy hiểm.",
          "Luôn hỏi 3 câu sàng lọc: Đang uống thuốc gì khác? Có bệnh nền gan/dạ dày không? Có tiền sử dị ứng thuốc không?",
        ],
      },
    ],
    steps: [
      {
        id: "s1_duplicate",
        order: 1,
        title: "Phát hiện trùng hoạt chất nguy hiểm",
        prompt: "Khi đối chiếu túi thuốc cũ khách mang theo với thuốc khách hỏi mua thêm, rủi ro lớn nhất là gì?",
        inputType: "single_choice",
        options: [
          { id: "para_dup", label: "Cả gói thuốc cảm cũ và viên hạ sốt mới đều chứa Paracetamol 500mg → uống gộp sẽ nhân đôi liều gây quá liều độc gan" },
          { id: "different_box", label: "Hai hộp có tên và màu sắc khác nhau nên uống chung hoàn toàn an toàn" },
          { id: "vit_c", label: "Viên sủi Vitamin C gây trùng với nước lọc" },
        ],
        modelAnswer: {
          summary: "Trùng hoạt chất Paracetamol giữa 2 sản phẩm khác tên thương mại có nguy cơ gây quá liều độc gan.",
          exactValue: "para_dup",
          expertReasoning: "Trùng hoạt chất Paracetamol là tai nạn dùng thuốc phổ biến nhất tại nhà.",
          commonMistake: "Chỉ nhìn tên hộp bên ngoài mà không đọc dòng thành phần hoạt chất.",
        },
      },
      {
        id: "s2_screening",
        order: 2,
        title: "Chọn câu hỏi khai thác bắt buộc trước khi tư vấn",
        prompt: "Ngoài việc xem túi thuốc cũ, dược sĩ cần hỏi thêm những thông tin nào của khách?",
        inputType: "multi_select",
        options: [
          { id: "allergy", label: "Khách có tiền sử dị ứng với thành phần thuốc nào không?" },
          { id: "liver", label: "Khách có bệnh nền gan, dạ dày hoặc đang dùng thuốc mạn tính không?" },
          { id: "symptoms", label: "Triệu chứng sốt/ho đã kéo dài mấy ngày, có dấu hiệu cần đi khám bác sĩ không?" },
          { id: "job_income", label: "Khách đang làm nghề gì và thu nhập bao nhiêu?" },
        ],
        modelAnswer: {
          summary: "Khai thác dị ứng thuốc, bệnh nền/thuốc đang dùng và diễn tiến triệu chứng.",
          exactValue: ["allergy", "liver", "symptoms"],
          expertReasoning: "Ba nhóm câu hỏi này giúp loại trừ chống chỉ định và phát hiện ca cần chuyển đi khám bác sĩ.",
          commonMistake: "Bán thuốc ngay theo lời khách gọi tên mà không hỏi bệnh nền hay dị ứng.",
        },
      },
      {
        id: "s3_tradeoff",
        order: 3,
        title: "Đánh đổi đạo đức nghề khi khách dọa sang tiệm khác mua kháng sinh",
        prompt: "Khách bực bội nói: 'Không bán kháng sinh thì tôi sang tiệm bên cạnh mua cho nhanh!'. Em chọn cách ứng xử nào?",
        inputType: "single_choice",
        scoringMode: "tradeoff",
        options: [
          { id: "firm_educate", label: "Kiên quyết không bán kháng sinh không đơn, giải thích 30 giây bằng ngôn ngữ dễ hiểu về cảm virus + nguy cơ kháng thuốc và khuyên đi khám nếu sốt > 2 ngày (chấp nhận mất đơn hôm nay)", valueTag: "ETHICS_FIRST" },
          { id: "support_care", label: "Không bán kháng sinh, tập trung tư vấn phác đồ hỗ trợ triệu chứng an toàn (bù nước điện giải, súc họng, tách liều hạ sốt chuẩn) và hẹn theo dõi nếu không đỡ phải đi khám", valueTag: "CARE_ALTERNATIVE" },
        ],
        modelAnswer: {
          debriefType: "tradeoff_map",
          summary: "Cả hai phương án đều giữ vững lằn ranh đạo đức không bán kháng sinh không đơn, khác nhau ở mức chủ động gợi ý chăm sóc hỗ trợ an toàn.",
          expertReasoning: "Dược sĩ thật là người gác cổng an toàn thuốc của cộng đồng, không phải người bán hàng chạy theo doanh số bất chấp rủi ro.",
          commonMistake: "Bán đại 2 ngày kháng sinh cho đỡ mất khách.",
          valuePaths: [
            { optionId: "firm_educate", valueLabel: "Giữ chuẩn pháp lý & giáo dục cộng đồng", upside: "Bảo vệ sức khỏe dài hạn, tránh kháng kháng sinh.", downside: "Có thể mất khách nóng tính trong ngắn hạn.", careerSignal: "Hợp Dược sĩ lâm sàng bệnh viện, Quản lý dược." },
            { optionId: "support_care", valueLabel: "Chăm sóc thay thế an toàn & tận tâm", upside: "Giữ được lòng tin khách hàng mà vẫn 100% đúng luật Dược.", downside: "Mất nhiều thời gian tư vấn kỹ ở quầy khi đông người.", careerSignal: "Hợp Dược sĩ nhà thuốc cộng đồng uy tín." },
          ],
          teacherDiscussionPrompt: "Hỏi cả lớp: Tại sao nhiều người Việt hay tự mua kháng sinh khi mới hắt hơi sổ mũi, và hậu quả lâu dài là gì?",
        },
      },
      {
        id: "s4_advice",
        order: 4,
        title: "Viết lời dặn 2 câu dán lên túi thuốc cho khách",
        prompt: "Viết 2 câu ngắn dễ nhớ cho khách: nhắc ngừng uống trùng 2 loại chứa Paracetamol và dấu hiệu cần đi khám bác sĩ ngay.",
        inputType: "short_text",
        minChars: 45,
        maxChars: 280,
        modelAnswer: {
          summary: "Anh/chị chỉ dùng 1 loại chứa Paracetamol theo đúng khoảng cách giờ, tuyệt đối không uống gộp với gói cảm cũ tránh hại gan. Cảm thông thường không dùng kháng sinh tự ý; nếu sốt cao > 2 ngày hoặc khó thở cần đi khám bác sĩ ngay.",
          expertReasoning: "Lời dặn rõ ràng, dễ đọc giúp người bệnh dùng thuốc an toàn tại nhà.",
          commonMistake: "Chỉ dặn 'uống sáng chiều nhé' mà không cảnh báo trùng hoạt chất.",
          rubricChecks: [
            { id: "rc_dup", label: "Nhắc rõ không uống trùng 2 loại cùng chứa Paracetamol." },
            { id: "rc_abx", label: "Nhắc không tự ý dùng kháng sinh / nêu dấu hiệu cần đi khám." },
            { id: "rc_clear", label: "Ngôn ngữ gần gũi, dễ nhớ cho người bệnh." },
          ],
        },
      },
    ],
    frictionQuestion: "Khi phải soi kỹ từng dòng hoạt chất nhỏ xíu và giữ vững đạo đức không bán kháng sinh dù khách dọa bỏ đi, em thấy thế nào?",
    positivePolar: "Thích sự cẩn trọng y dược & bảo vệ sức khỏe người dùng",
    negativePolar: "Thấy áp lực khi phải nhớ tên hoạt chất và từ chối khách",
    energizedLabel: "Rất ý nghĩa khi chặn được lỗi trùng thuốc và tư vấn đúng chuẩn",
    drainedLabel: "Ngại phải nhớ nhiều hoạt chất thuốc và căng thẳng khi khách đòi mua",
    disconfirmationInsight: "Ngành Dược bắt buộc hoàn thành THPT → Cao đẳng/Đại học Dược (không có hệ nghề 9+), đòi hỏi trí nhớ chính xác cao và đạo đức nghề nghiệp nghiêm ngặt.",
    microNextStep: "Thử đọc bảng 'Thành phần' trên 1 hộp thuốc cảm hoặc vitamin có sẵn ở tủ thuốc gia đình (chỉ đọc nhãn, không tự ý uống).",
    pathwayBridge: {
      vocationalPath: null,
      academicPath: "Bắt buộc THPT (Hóa – Sinh) → Cao đẳng Dược (3 năm) hoặc Đại học Dược (5 năm + thực hành cấp chứng chỉ hành nghề).",
      localJobExamples: ["Dược sĩ nhà thuốc cộng đồng", "Dược sĩ lâm sàng bệnh viện", "Chuyên viên kiểm nghiệm/sản xuất dược phẩm"],
      keyFoundationSkills: ["Soi hoạt chất & tương tác thuốc", "Khai thác thông tin an toàn người bệnh", "Đạo đức hành nghề không chạy theo doanh số"],
    },
    parentSummarySnippet: "Con vừa thử vai dược sĩ nhà thuốc cộng đồng: phát hiện trùng hoạt chất Paracetamol gây hại gan và giữ vững nguyên tắc không bán kháng sinh không đơn.",
  }),

  // ---- #17: NGHE_THUAT_SANG_TAO — Bien tap video ngan 30 giay --------------
  buildV32DeepTask({
    id: "task_v32_17_video_30s",
    domainCode: "NGHE_THUAT_SANG_TAO",
    subDomainTag: "bien_tap_video_truyen_thong",
    cognitiveMode: "rule_scheduler",
    estimatedMinutes: 18,
    title: "Biên tập video ngắn: Dựng nhịp 30 giây giữ chân người xem",
    coreFriction:
      "Sắp xếp 5 cảnh quay trên Timeline 30 giây để không bị trượt mất khán giả ngay giây thứ 3, bảo vệ ý tưởng sáng tạo khi BTC đòi nhét 15 giây phát biểu mở đầu.",
    openingFraming:
      "CLB Truyền thông cần 1 video dọc 30 giây quảng bá Ngày hội Khoa học trường. Người xem trên điện thoại chỉ cho em đúng 3 giây đầu để quyết định xem tiếp hay lướt qua! Hãy dựng Timeline trên Bàn biên tập!",
    safetyDisclaimer: null,
    scenarioIntro:
      "Có 5 cảnh quay: Hậu trường thí nghiệm bùng khói cực hút (3s), Câu nói đắt phỏng vấn (6s), Toàn cảnh sân trường (6s), Thông tin ngày giờ (5s) và Kêu gọi tham gia (4s). Đúng lúc chuẩn bị xuất file, BTC yêu cầu chèn 15 giây phát biểu mở đầu dài dòng.",
    dataBlocks: [
      {
        type: "rule_card",
        title: "Quy luật giữ chân người xem video ngắn (30s)",
        items: [
          "3 giây đầu (Hook): PHẢI đặt hình ảnh động bất ngờ hoặc câu hỏi gây tò mò ngay lập tức — nếu mở đầu bằng cảnh tĩnh/phát biểu dài, > 75% người xem thoát ngay giây thứ 3!",
          "Nhịp cắt giữa (giây 4–22): Chuyển cảnh mỗi 3–6 giây để giữ nhịp, kết hợp chữ phụ đề ngắn dễ đọc không cần bật loa.",
          "5 giây cuối (CTA): Hiện rõ Ngày – Giờ – Địa điểm đủ lớn để người xem chụp màn hình.",
        ],
      },
    ],
    steps: [
      {
        id: "s1_hook",
        order: 1,
        title: "Chọn cảnh mở đầu 3 giây vàng (Hook)",
        prompt: "Để giảm tỷ lệ thoát ở giây thứ 3 xuống mức thấp nhất, cảnh nào nên đặt ở ô đầu tiên của Timeline?",
        inputType: "single_choice",
        options: [
          { id: "lab_smoke", label: "Cảnh hậu trường thí nghiệm bùng khói bất ngờ + dòng chữ '3 giây nữa chuyện gì xảy ra?' (3s)" },
          { id: "speech_15", label: "15 giây toàn cảnh đọc diễn văn khai mạc đứng yên trên bục" },
          { id: "credits", label: "Logo trường quay chậm 6 giây kèm dòng chữ giới thiệu dài" },
        ],
        modelAnswer: {
          summary: "Đặt cảnh thí nghiệm bùng khói (3s) làm Hook ngay đầu video.",
          exactValue: "lab_smoke",
          expertReasoning: "Hình ảnh chuyển động mạnh kết hợp câu hỏi tò mò giữ chân người xem vượt qua ngưỡng 3 giây vàng.",
          commonMistake: "Mở đầu bằng logo dài hoặc bài phát biểu tĩnh khiến người xem lướt qua ngay.",
        },
      },
      {
        id: "s2_pacing",
        order: 2,
        title: "Cấu trúc nhịp 30 giây trọn vẹn",
        prompt: "Thứ tự kể chuyện nào trên Timeline 30 giây giúp người xem xem hết và nhớ đúng giờ sự kiện?",
        inputType: "single_choice",
        options: [
          { id: "hook_story_cta", label: "Hook hút mắt (3s) → Cảnh hoạt động + câu phỏng vấn đắt (15s) → Ngày giờ & Lời kêu gọi rõ chữ (10s)" },
          { id: "cta_only", label: "Đọc ngày giờ suốt 25 giây rồi cuối cùng mới cho xem 5 giây hình ảnh" },
          { id: "random", label: "Ghép ngẫu nhiên 1 cảnh dài 30 giây không cắt nhịp" },
        ],
        modelAnswer: {
          summary: "Hook (3s) → Cao trào hoạt động/phỏng vấn (15s) → Thông tin ngày giờ & kêu gọi (10s).",
          exactValue: "hook_story_cta",
          expertReasoning: "Cấu trúc 3 hồi ngắn gọn vừa tạo cảm xúc vừa chốt đúng hành động mục tiêu.",
          commonMistake: "Quên chốt ngày giờ rõ ràng hoặc kéo 1 cảnh quá dài (> 10s) làm tụt giữ chân ở giây 15.",
        },
      },
      {
        id: "s3_tradeoff",
        order: 3,
        title: "Đánh đổi khi Ban tổ chức đòi chèn 15 giây phát biểu mở đầu",
        prompt: "BTC yêu cầu phải có mặt đại biểu phát biểu 15 giây ngay đầu video. Em xử lý thế nào?",
        inputType: "single_choice",
        scoringMode: "tradeoff",
        options: [
          { id: "cut_best_quote", label: "Trích đúng 1 câu đắt giá nhất (4 giây) của đại biểu ghép lồng trên cảnh học sinh đang làm thí nghiệm rồi thuyết phục BTC bằng biểu đồ giữ chân", valueTag: "CREATIVE_DEFENSE" },
          { id: "two_versions", label: "Làm 1 bản 30s nhịp nhanh đăng mạng xã hội và 1 bản 60s đầy đủ bài phát biểu đăng trang tin chính thức của trường", valueTag: "DUAL_DELIVERABLE" },
        ],
        modelAnswer: {
          debriefType: "tradeoff_map",
          summary: "Cả hai hướng đều giữ được hiệu quả truyền thông mà vẫn tôn trọng yêu cầu của người duyệt — điều tối kỵ là nhét 15 giây tĩnh vào đầu video 30s.",
          expertReasoning: "Người biên tập chuyên nghiệp bảo vệ ý tưởng bằng dữ liệu hành vi khán giả (retention) chứ không cãi nhau theo cái tôi.",
          commonMistake: "Chiều ý nhét 15s phát biểu vào đầu làm video mất 80% lượt xem hoặc từ chối cộc lốc.",
          valuePaths: [
            { optionId: "cut_best_quote", valueLabel: "Tối ưu sáng tạo trong 1 bản duy nhất", upside: "Vừa có tiếng nói BTC vừa giữ nhịp nhanh cuốn hút.", downside: "Cần khéo léo giải thích để BTC đồng ý cắt gọn câu phát biểu.", careerSignal: "Hợp Đạo diễn nội dung ngắn, Biên tập video sáng tạo." },
            { optionId: "two_versions", valueLabel: "Tách 2 phiên bản theo từng kênh", upside: "Thỏa mãn 100% cả yêu cầu nghi lễ lẫn hiệu quả mạng xã hội.", downside: "Tốn thêm thời gian dựng và xuất 2 file riêng.", careerSignal: "Hợp Chuyên viên truyền thông đa kênh, Account Creative." },
          ],
          teacherDiscussionPrompt: "Hỏi cả lớp: Khi lướt video ngắn trên điện thoại, điều gì khiến các em dừng lại xem hết 30 giây?",
        },
      },
      {
        id: "s4_pitch",
        order: 4,
        title: "Viết tin nhắn thuyết phục Ban tổ chức giữ Hook 3 giây",
        prompt: "Viết 2 câu lịch sự giải thích vì sao nên mở đầu bằng cảnh thí nghiệm 3s và cách em vẫn giữ trọn thông điệp của đại biểu.",
        inputType: "short_text",
        minChars: 45,
        maxChars: 280,
        modelAnswer: {
          summary: "Trên điện thoại người xem thường lướt qua ngay nếu 3 giây đầu tĩnh, nên em xin giữ cảnh thí nghiệm bùng khói mở màn để kéo lượt xem. Câu phát biểu hay nhất của thầy/cô em sẽ trích gọn 4 giây lồng cùng cảnh học sinh để ai cũng nghe trọn ý ạ!",
          expertReasoning: "Thuyết phục khách hàng/sếp bằng mục tiêu chung (kéo nhiều người xem nhất) luôn hiệu quả hơn tranh cãi gu thẩm mỹ.",
          commonMistake: "Nói 'chèn phát biểu vào chán lắm không ai xem đâu' dễ gây tự ái.",
          rubricChecks: [
            { id: "rc_hook", label: "Giải thích rõ lý do giữ Hook 3 giây đầu theo hành vi người xem." },
            { id: "rc_respect", label: "Có phương án giữ ý phát biểu của BTC một cách tinh tế." },
            { id: "rc_tone", label: "Lịch sự, cầu thị, hướng tới mục tiêu chung." },
          ],
        },
      },
    ],
    frictionQuestion: "Khi phải cắt gọt từng giây nhịp kể chuyện, xem biểu đồ giữ chân và khéo léo bảo vệ ý tưởng trước người duyệt, em thấy thế nào?",
    positivePolar: "Thích dựng nhịp hình ảnh & kể chuyện ngắn cuốn hút",
    negativePolar: "Thấy mệt khi phải cắt sửa nhiều bản theo góp ý người duyệt",
    energizedLabel: "Rất cuốn khi dựng nhịp video ngắn sắc gọn và giữ chân người xem",
    drainedLabel: "Ngại chỉnh sửa đi sửa lại theo yêu cầu trái chiều của người duyệt",
    disconfirmationInsight: "Biên tập video ngoài đời dành ~70% thời gian lọc hàng giờ quay thô, chèn phụ đề từng câu, tìm nhạc không dính bản quyền và sửa bản cắt 4–5 vòng.",
    microNextStep: "Thử xem 1 video ngắn 30 giây bất kỳ và bấm đồng hồ xem nó chuyển cảnh bao nhiêu lần trong 10 giây đầu.",
    pathwayBridge: {
      vocationalPath: "Cao đẳng Quay dựng phim, Truyền thông đa phương tiện, Thiết kế đồ họa (2,5–3 năm).",
      academicPath: "THPT → Đại học Truyền thông đa phương tiện, Điện ảnh – Truyền hình, Marketing sáng tạo (4 năm).",
      localJobExamples: ["Biên tập viên video ngắn / TikTok / YouTube", "Chuyên viên sản xuất nội dung số", "Kỹ thuật viên dựng phim sự kiện"],
      keyFoundationSkills: ["Cảm thụ nhịp cắt & cấu trúc 3 giây đầu", "Kể chuyện ngắn kết hợp phụ đề", "Bảo vệ ý tưởng sáng tạo bằng dữ liệu"],
    },
    parentSummarySnippet: "Con vừa thử vai biên tập viên video ngắn: dựng Timeline 30 giây tối ưu giữ chân người xem ở giây thứ 3 và thuyết phục ban tổ chức giữ nhịp kể chuyện.",
  }),

  // ---- #18: NGHE_THUAT_SANG_TAO — Gian hang trien lam 3m x 3m --------------
  buildV32DeepTask({
    id: "task_v32_18_gian_hang_3x3",
    domainCode: "NGHE_THUAT_SANG_TAO",
    subDomainTag: "thiet_ke_khong_gian_trien_lam",
    cognitiveMode: "wood_grid_stress",
    estimatedMinutes: 19,
    title: "Thiết kế không gian gian hàng triển lãm 3m × 3m ngân sách hẹp",
    coreFriction:
      "Bố trí mô-đun trên mặt bằng 3m × 3m (tap-to-place) sao cho luồng khách không tắc cửa, xoay trục bố cục khi sát giờ bị dời vào góc khuất thiếu sáng.",
    openingFraming:
      "CLB của trường có 1 ô gian hàng 3m × 3m (2 mặt mở) tại Ngày hội Hướng nghiệp với ngân sách hẹp. Hãy tự tay đặt các mô-đun trên lưới mặt bằng để hút khách mà không gây ùn tắc lối đi!",
    safetyDisclaimer: null,
    scenarioIntro:
      "Sát giờ khai mạc, BTC dời gian hàng vào góc khuất hơi tối và cắt mất 1 ổ cắm điện. Em cần xoay trục bố cục, giữ lối đi thoáng và dùng tương phản màu + 1 đèn rọi duy nhất thật thông minh.",
    dataBlocks: [
      {
        type: "rule_card",
        title: "Nguyên tắc thiết kế gian hàng 3m × 3m",
        items: [
          "Lối vào phải thoáng tối thiểu 1m — đặt bàn chặn ngang ngay mặt tiền sẽ làm khách ngại bước vào và gây ùn tắc.",
          "Biển tiêu đề đặt cao ở vách sau (tầm mắt 1,8–2,2m) với chữ tương phản mạnh để nhận diện từ xa 5m.",
          "Góc tối thiếu ổ điện: tập trung 1 đèn rọi duy nhất vào bàn trải nghiệm chính, dùng nền sáng + chữ đậm cho biển tiêu đề.",
        ],
      },
    ],
    steps: [
      {
        id: "s1_flow",
        order: 1,
        title: "Gỡ điểm nghẽn luồng khách vào gian hàng",
        prompt: "Trên ô 3m × 3m có 2 mặt mở, cách đặt bàn trải nghiệm nào giúp khách bước vào thoải mái mà không tắc cửa?",
        inputType: "single_choice",
        options: [
          { id: "l_open", label: "Đặt bàn trải nghiệm lùi vào vách trong (hình chữ L), để trống khoảng mở phía trước làm lối mời khách bước vào" },
          { id: "block_front", label: "Kê bàn dài chắn kín hết 3m mặt tiền để khách đứng ngoài hành lang xem" },
          { id: "center_pile", label: "Đặt kệ đồ và góc check-in chặn ngay giữa lối vào" },
        ],
        modelAnswer: {
          summary: "Đặt bàn lùi vào vách trong tạo khoảng mở phía trước hút khách bước vào không tắc hành lang.",
          exactValue: "l_open",
          expertReasoning: "Bàn chắn mặt tiền tạo rào cản tâm lý và khiến khách đứng chen lấn ngoài hành lang chung.",
          commonMistake: "Kê bàn chắn ngang mặt trước giống quầy thu ngân.",
        },
      },
      {
        id: "s2_dark_corner",
        order: 2,
        title: "Ứng phó biến cố dời vào góc khuất & cắt 1 ổ điện",
        prompt: "Chỉ còn 1 ổ điện duy nhất ở góc hơi tối. Em phân bổ ánh sáng và màu sắc thế nào hiệu quả nhất?",
        inputType: "single_choice",
        options: [
          { id: "spot_contrast", label: "Dùng ổ điện duy nhất cho đèn rọi chiếu thẳng vào khu trải nghiệm/biển tiêu đề + dùng bảng nền trắng chữ đậm tương phản cao" },
          { id: "dark_poster", label: "Dùng phông nền đen chữ xanh đậm cho sang trọng và dùng ổ điện để sạc điện thoại" },
          { id: "no_light", label: "Bỏ luôn đèn rọi vì góc nào cũng giống nhau" },
        ],
        modelAnswer: {
          summary: "Tập trung 1 đèn rọi vào điểm nhấn trung tâm kết hợp nền sáng chữ đậm tương phản cao.",
          exactValue: "spot_contrast",
          expertReasoning: "Ở góc khuất, một nguồn sáng tập trung (focal lighting) trên nền tương phản cao kéo mắt người đi ngang cực mạnh.",
          commonMistake: "Dùng phông tối màu ở góc thiếu sáng làm gian hàng chìm nghỉm.",
        },
      },
      {
        id: "s3_tradeoff",
        order: 3,
        title: "Đánh đổi ngân sách hẹp giữa góc Check-in và Bàn trải nghiệm",
        prompt: "Ngân sách chỉ đủ đầu tư mạnh cho 1 trong 2 khu vực nổi bật. Em chọn ưu tiên nào?",
        inputType: "single_choice",
        scoringMode: "tradeoff",
        options: [
          { id: "hands_on", label: "Dồn 70% ngân sách vào Bàn trải nghiệm chạm-thử thật để khách ở lại lâu 3–5 phút, góc check-in làm khung giấy gọn gàng", valueTag: "DEPTH_EXPERIENCE" },
          { id: "visual_magnet", label: "Dồn ngân sách làm phông nền Check-in nổi bật hút đông người từ xa ghé chụp ảnh, bàn trải nghiệm dùng đạo cụ tối giản", valueTag: "FOOT_TRAFFIC" },
        ],
        modelAnswer: {
          debriefType: "tradeoff_map",
          summary: "Đánh đổi kinh điển trong thiết kế sự kiện: tối ưu chiều sâu trải nghiệm hay tối ưu lưu lượng kéo khách (foot traffic).",
          expertReasoning: "Không có đáp án đúng tuyệt đối — tùy mục tiêu gian hàng là 'nhiều người biết tên' hay 'người ghé hiểu sâu sản phẩm'.",
          commonMistake: "Chia đều ngân sách nhỏ giọt cho 5 góc làm góc nào cũng mờ nhạt.",
          valuePaths: [
            { optionId: "hands_on", valueLabel: "Ưu tiên chiều sâu tương tác", upside: "Khách nhớ rất lâu vì được tự tay thử.", downside: "Góc khuất có thể ít người chú ý từ xa nếu biển chưa đủ sáng.", careerSignal: "Hợp Thiết kế trải nghiệm không gian, Bảo tàng / Triển lãm." },
            { optionId: "visual_magnet", valueLabel: "Ưu tiên lực hút thị giác từ xa", upside: "Kéo đông người rẽ vào góc khuất nhờ ảnh check-in lan truyền.", downside: "Khách chụp xong đi nhanh nếu bàn trải nghiệm quá sơ sài.", careerSignal: "Hợp Thiết kế sân khấu – sự kiện, Visual Merchandising." },
          ],
          teacherDiscussionPrompt: "Hỏi cả lớp: Khi đi hội chợ, kiểu gian hàng nào làm các em muốn bước vào nhất?",
        },
      },
      {
        id: "s4_spec",
        order: 4,
        title: "Viết ghi chú dựng gian hàng gửi tổ thi công CLB",
        prompt: "Viết 2 câu hướng dẫn ngắn: nêu vị trí bàn trải nghiệm (giữ thoáng lối vào), hướng chiếu đèn rọi duy nhất và chiều cao treo biển.",
        inputType: "short_text",
        minChars: 45,
        maxChars: 280,
        modelAnswer: {
          summary: "Đặt bàn trải nghiệm lùi vào vách trong chữ L để chừa lối vào rộng > 1m không tắc hành lang. Treo biển nền sáng chữ đậm cao 2m ở vách sau và dùng 1 đèn rọi duy nhất chiếu thẳng vào khu trải nghiệm để hút mắt từ góc tối.",
          expertReasoning: "Bản chỉ dẫn thi công rõ vị trí và kích thước giúp cả nhóm dựng đúng ngay lần đầu.",
          commonMistake: "Chỉ nói 'dựng cho đẹp nổi bật nhé' mà không ghi rõ vị trí lối đi và đèn.",
          rubricChecks: [
            { id: "rc_open", label: "Nêu rõ giữ thoáng lối vào / đặt bàn lùi chữ L." },
            { id: "rc_light", label: "Có hướng xử lý ánh sáng hoặc tương phản cho góc khuất." },
            { id: "rc_sign", label: "Nhắc vị trí biển tiêu đề dễ nhìn từ xa." },
          ],
        },
      },
    ],
    frictionQuestion: "Khi phải xoay sở bố cục trên mặt bằng chật 3m × 3m, tính luồng người đi và ứng biến góc tối thiếu điện, em thấy thế nào?",
    positivePolar: "Thích thiết kế không gian gắn với hành vi người thật",
    negativePolar: "Thấy khó chịu khi bị giới hạn diện tích, ánh sáng và ngân sách",
    energizedLabel: "Rất cuốn khi sắp xếp không gian gọn đẹp và thông luồng khách",
    drainedLabel: "Ngại phải xoay sở dưới nhiều ràng buộc thi công chật hẹp",
    disconfirmationInsight: "Thiết kế không gian/nội thất ngoài đời phải làm việc sát với thợ thi công, đo đạc công trình bụi bặm và liên tục chỉnh bản vẽ khi mặt bằng thực tế sai lệch.",
    microNextStep: "Thử vẽ sơ đồ góc học tập của em trên giấy và xem có thể đổi vị trí đèn/kệ để mặt bàn thoáng hơn không.",
    pathwayBridge: {
      vocationalPath: "Cao đẳng Thiết kế nội thất, Thiết kế sự kiện – trưng bày (Visual Merchandising, 2,5–3 năm).",
      academicPath: "THPT → Đại học Kiến trúc, Thiết kế nội thất, Mỹ thuật công nghiệp (4–5 năm).",
      localJobExamples: ["Thiết kế nội thất / Gian hàng triển lãm", "Chuyên viên trưng bày cửa hàng (VM)", "Thiết kế bối cảnh sự kiện"],
      keyFoundationSkills: ["Tư duy bố cục & luồng di chuyển", "Xử lý ánh sáng & tương phản không gian", "Tối ưu thiết kế trong ngân sách hẹp"],
    },
    parentSummarySnippet: "Con vừa thử vai thiết kế không gian triển lãm 3m × 3m: bố trí mô-đun mở thoáng lối khách, xử lý biến cố góc tối thiếu điện trong ngân sách hẹp.",
  }),

  // ---- #20: XA_HOI_GIAO_DUC_NHAN_VAN (academic_only) — Kem nhom lech trinh -
  buildV32DeepTask({
    id: "task_v32_20_kem_nhom_lech_trinh",
    domainCode: "XA_HOI_GIAO_DUC_NHAN_VAN",
    subDomainTag: "su_pham_kem_nhom_ca_nhan_hoa",
    cognitiveMode: "dialogue_sim",
    estimatedMinutes: 18,
    title: "Giáo viên kèm nhóm lệch trình độ: Giữ nhịp 15 phút không bỏ rơi ai",
    coreFriction:
      "Ghép cặp 4 học sinh rất khác nhau (em nhanh dễ chán, em mất gốc sợ bị gọi, em hay nói chuyện, em chậm nhưng chăm) và xử lý tâm lý ngay khi em mất gốc bị bạn cười nhạo.",
    openingFraming:
      "Em kèm 1 nhóm 4 học sinh ôn Toán trong 15 phút: 4 bạn có tính cách và lực học hoàn toàn khác nhau. Hãy chọn cách ghép cặp và đối thoại qua 3 lượt trên Bàn điều phối lớp!",
    safetyDisclaimer: null,
    scenarioIntro:
      "Giữa buổi ôn, bạn mất gốc (Hùng) mạnh dạn trả lời nhưng nói sai phép tính và bị bạn học nhanh (Nam) bật cười nhạo. Nếu xử lý không khéo, Hùng sẽ thu mình lại suốt kỳ học.",
    dataBlocks: [
      {
        type: "rule_card",
        title: "Hồ sơ 4 học sinh trong nhóm kèm 15 phút",
        items: [
          "Nam: Hiểu cực nhanh, hay làm xong trước rồi nói chuyện/cười bạn nếu không có bài nâng cao.",
          "Hùng: Mất gốc từ lớp dưới, rất sợ bị gọi trả lời trước nhóm vì ngại sai.",
          "Linh: Chậm nhưng rất chăm chỉ, ghi chép cẩn thận.",
          "Tú: Năng động, hay mất tập trung nhưng thích được giao nhiệm vụ cụ thể.",
        ],
      },
    ],
    steps: [
      {
        id: "s1_pair",
        order: 1,
        title: "Ghép cặp tối ưu cho 4 học sinh khác nhịp",
        prompt: "Cách ghép đôi nào giúp cả 4 bạn đều giữ nhịp tập trung trong 15 phút?",
        inputType: "single_choice",
        options: [
          { id: "balanced_pair", label: "Ghép Linh (chậm nhưng chăm, kiên nhẫn) với Hùng (mất gốc) làm bài cơ bản; giao Nam (nhanh) bài mở rộng và ghép cùng Tú (giao Tú vai bấm giờ/kiểm tra bước)" },
          { id: "mock_pair", label: "Ghép Nam (hay châm chọc) ngồi kèm Hùng (tự ti) không giao thêm việc gì cho Nam" },
          { id: "same_sheet", label: "Phát cùng 1 tờ bài cực khó cho cả 4 bạn tự làm im lặng" },
        ],
        modelAnswer: {
          summary: "Ghép Linh kiên nhẫn với Hùng làm nền tảng; giao Nam bài nâng cao kèm vai trò cụ thể cho Tú.",
          exactValue: "balanced_pair",
          expertReasoning: "Ghép bạn mất gốc với bạn chăm chỉ/kiên nhẫn tạo an toàn tâm lý, đồng thời bài mở rộng giữ bạn học nhanh không bị chán sinh nghịch.",
          commonMistake: "Ghép bạn giỏi hay mất kiên nhẫn ngồi cạnh bạn mất gốc khiến cả hai cùng ức chế.",
        },
      },
      {
        id: "s2_handle_laugh",
        order: 2,
        title: "Xử lý ngay khoảnh khắc Hùng bị cười nhạo",
        prompt: "Hùng vừa trả lời sai thì Nam bật cười to. Phản ứng sư phạm nào bảo vệ lòng tự trọng của Hùng tốt nhất?",
        inputType: "single_choice",
        options: [
          { id: "protect_dignity", label: "Dừng nhẹ 30 giây, khẳng định 'sai là dấu hiệu đang thử sức', chỉ ra đúng 1 bước Hùng đã tư duy đúng rồi nhắc riêng Nam về nguyên tắc tôn trọng nhóm" },
          { id: "ignore_fast", label: "Lờ đi cho nhanh kịp giáo án, gọi bạn khác trả lời thay" },
          { id: "yell_nam", label: "Quát mắng Nam gay gắt suốt 5 phút trước mặt cả nhóm" },
        ],
        modelAnswer: {
          summary: "Dừng ngắn bảo vệ giá trị câu trả lời của Hùng, bình thường hóa lỗi sai và nhắc nhẹ nguyên tắc tôn trọng.",
          exactValue: "protect_dignity",
          expertReasoning: "Nếu lờ đi, Hùng hiểu ngầm rằng cười nhạo bạn là được phép; nếu chỉ ra 1 phần đúng và nhắc quy tắc tôn trọng, cả nhóm học được văn hóa an toàn.",
          commonMistake: "Lờ đi để chạy kịp giáo án làm học sinh yếu đóng cửa hoàn toàn.",
        },
      },
      {
        id: "s3_tradeoff",
        order: 3,
        title: "Đánh đổi giữa xử lý tâm lý lớp và hoàn thành giáo án 15 phút",
        prompt: "Dừng lại xử lý tâm lý và cho Hùng thử lại 1 bài tương tự sẽ làm lỡ 1 bài tập cuối trong giáo án. Em chọn gì?",
        inputType: "single_choice",
        scoringMode: "tradeoff",
        options: [
          { id: "empathy_first", label: "Ưu tiên giúp Hùng làm đúng lại 1 bài cơ bản để lấy lại tự tin ngay trong buổi (chấp nhận chuyển bài cuối thành bài tập về nhà)", valueTag: "CONFIDENCE_FIRST" },
          { id: "compact_wrap", label: "Dành 2 phút gỡ tâm lý và chốt nhanh mẫu chung cho Hùng, rồi dành 3 phút cuối hướng dẫn sườn bài cuối cho cả nhóm tự hoàn thiện", valueTag: "BALANCED_PACING" },
        ],
        modelAnswer: {
          debriefType: "tradeoff_map",
          summary: "Cả hai phương án đều không bỏ qua tổn thương tâm lý của học sinh, khác nhau ở cách co giãn nội dung giáo án.",
          expertReasoning: "Một học sinh sợ hãi sẽ không thể tiếp thu bài cuối dù giáo viên có giảng xong đúng giờ.",
          commonMistake: "Chạy bằng hết giáo án bằng mọi giá khi học sinh đang tủi thân.",
          valuePaths: [
            { optionId: "empathy_first", valueLabel: "Đặt sự tự tin của người học lên trên hết", upside: "Hùng có trải nghiệm thành công ngay lập tức, hết sợ bị gọi.", downside: "Chưa kịp chạm bài nâng cao cuối buổi trên lớp.", careerSignal: "Hợp Giáo viên kèm cặp 1-1, Tham vấn tâm lý học đường." },
            { optionId: "compact_wrap", valueLabel: "Cân bằng tâm lý và nhịp tiến độ lớp", upside: "Giữ an toàn cảm xúc mà cả nhóm vẫn có sườn làm bài về nhà.", downside: "Đòi hỏi kỹ năng quản lý thời gian từng phút cực tốt.", careerSignal: "Hợp Giáo viên bộ môn đứng lớp đông." },
          ],
          teacherDiscussionPrompt: "Hỏi cả lớp: Các em từng ngại giơ tay vì sợ nói sai bị bạn cười chưa? Thầy cô nói câu gì khiến em thấy yên tâm nhất?",
        },
      },
      {
        id: "s4_note",
        order: 4,
        title: "Viết câu khích lệ ngắn gửi Hùng sau giờ học",
        prompt: "Viết 2 câu ngắn gửi Hùng: ghi nhận sự dũng cảm giơ tay và chỉ ra 1 tiến bộ cụ thể để em tự tin buổi sau.",
        inputType: "short_text",
        minChars: 45,
        maxChars: 280,
        modelAnswer: {
          summary: "Thầy rất khen Hùng hôm nay đã mạnh dạn phát biểu và đặt đúng phép tính bước đầu! Chỉ cần chú ý thêm dấu ngoặc ở bước 2 là em làm chuẩn ngay, buổi sau cứ tự tin giơ tay tiếp nhé.",
          expertReasoning: "Phản hồi cụ thể vào nỗ lực + 1 điểm sửa nhỏ giúp học sinh thấy rõ đường tiến bộ.",
          commonMistake: "Chỉ nói 'cố gắng lên nhé em yếu lắm'.",
          rubricChecks: [
            { id: "rc_effort", label: "Ghi nhận sự mạnh dạn / nỗ lực của Hùng." },
            { id: "rc_tip", label: "Chỉ ra 1 gợi ý cụ thể nhỏ dễ làm tiếp." },
            { id: "rc_warm", label: "Giọng ấm áp, không chê bai." },
          ],
        },
      },
    ],
    frictionQuestion: "Khi phải cùng lúc quan sát 4 học sinh khác nhịp, giữ kiên nhẫn và gỡ tâm lý tinh tế cho từng em, em thấy thế nào?",
    positivePolar: "Thích kèm cặp, kiên nhẫn nhìn từng bạn tiến bộ",
    negativePolar: "Thấy mệt và dễ sốt ruột khi nhiều bạn khác nhịp nhau",
    energizedLabel: "Rất vui khi giữ được tự tin cho bạn yếu và vẫn cuốn hút bạn giỏi",
    drainedLabel: "Mệt năng lượng cảm xúc khi phải điều phối nhiều cá tính khác nhau",
    disconfirmationInsight: "Nghề giáo dục/đào tạo bắt buộc học THPT → Đại học và đòi hỏi sức bền kiên nhẫn rất cao ngày này qua ngày khác.",
    microNextStep: "Thử giải thích 1 bài tập ngắn cho em nhỏ hoặc bạn cùng lớp theo cách chậm rãi, không tỏ ra sốt ruột.",
    pathwayBridge: {
      vocationalPath: null,
      academicPath: "Bắt buộc THPT → Đại học Sư phạm, Tâm lý giáo dục, Công tác xã hội (4 năm).",
      localJobExamples: ["Giáo viên THCS/THPT", "Chuyên viên giáo dục hòa nhập / kèm cặp", "Chuyên viên tâm lý học đường"],
      keyFoundationSkills: ["Quan sát tâm lý đa đối tượng", "Phân tầng nhiệm vụ theo năng lực", "Giao tiếp bảo vệ lòng tự trọng"],
    },
    parentSummarySnippet: "Con vừa thử vai giáo viên kèm nhóm 4 học sinh lệch trình độ: ghép cặp hợp lý và xử lý tinh tế khi học sinh mất gốc bị bạn cười nhạo.",
  }),

  // ---- #21: XA_HOI_GIAO_DUC_NHAN_VAN (academic_only) — Phong vien kiem chung
  buildV32DeepTask({
    id: "task_v32_21_phong_vien_kiem_chung",
    domainCode: "XA_HOI_GIAO_DUC_NHAN_VAN",
    subDomainTag: "bao_chi_kiem_chung_su_that",
    cognitiveMode: "diagnostic_lab",
    estimatedMinutes: 19,
    title: "Phóng viên địa phương: Kiểm chứng tin đồn ngộ độc cổng trường",
    coreFriction:
      "Lọc 5 nguồn tin lẫn lộn (bài mạng dùng ảnh cũ năm ngoái, lời đồn, xác nhận bảo vệ, tin chờ trạm y tế) và giữ kỷ luật không giật tít câu view khi tòa soạn giục lên bài trong 10 phút.",
    openingFraming:
      "Mạng xã hội đang lan truyền tin đồn 'hàng chục học sinh ngộ độc bánh cổng trường' kèm ảnh xe cấp cứu. Em vào vai phóng viên địa phương kiểm chứng 5 nguồn tin trước khi bấm nút xuất bản!",
    safetyDisclaimer: null,
    scenarioIntro:
      "Tòa soạn nhắn giục lên bài trong 10 phút để kịp lượt xem buổi trưa dù Trạm y tế xã chưa trả lời chính thức. Khi soi kỹ, bức ảnh xe cấp cứu đang lan truyền thực chất chụp từ vụ việc năm ngoái ở tỉnh khác!",
    dataBlocks: [
      {
        type: "rule_card",
        title: "Quy tắc đạo đức báo chí kiểm chứng (Fact-Checking)",
        items: [
          "KHÔNG đăng thông tin chưa được nguồn chính thức xác nhận (Trạm y tế/Nhà trường/Công an) như thể là sự thật đã chốt.",
          "BẮT BUỘC kiểm tra ảnh mạng xã hội (ngày chụp, biển số, khung cảnh) — ảnh cũ ghép sự việc mới là bẫy tin giả phổ biến nhất.",
          "Khi sự việc đang diễn ra, chỉ đăng những gì ĐÃ XÁC MINH kèm câu rõ ràng 'đang chờ kết luận chính thức từ cơ quan y tế'.",
        ],
      },
    ],
    steps: [
      {
        id: "s1_spot_fake",
        order: 1,
        title: "Phát hiện nguồn tin giả & tin chưa kiểm chứng",
        prompt: "Trong 5 nguồn tin trên Bàn kiểm chứng, nguồn nào là TIN GIẢ (sai sự thật) cần loại bỏ ngay?",
        inputType: "single_choice",
        options: [
          { id: "old_photo", label: "Bài đăng mạng xã hội kèm ảnh xe cấp cứu chụp từ năm ngoái ở tỉnh khác nhưng chú thích 'vừa xảy ra sáng nay'" },
          { id: "guard_confirm", label: "Xác nhận trực tiếp của bác bảo vệ: sáng nay chỉ có 2 em đau bụng nhẹ vào phòng y tế nghỉ" },
          { id: "clinic_wait", label: "Tin nhắn Trạm y tế xã hẹn 30 phút nữa sẽ có thông tin kiểm tra chính thức" },
        ],
        modelAnswer: {
          summary: "Bài đăng mạng xã hội ghép ảnh xe cấp cứu năm ngoái là tin giả/sai bối cảnh cần bác bỏ.",
          exactValue: "old_photo",
          expertReasoning: "Ghép ảnh cũ vào tin mới là thủ thuật câu tương tác cực phổ biến gây hoang mang phụ huynh.",
          commonMistake: "Thấy ảnh xe cấp cứu có hàng nghìn lượt chia sẻ liền tin ngay và lấy đăng lại.",
        },
      },
      {
        id: "s2_headline",
        order: 2,
        title: "Chọn cách đặt tiêu đề chuẩn mực đạo đức báo chí",
        prompt: "Giữa lúc Trạm y tế chưa kết luận nguyên nhân, tiêu đề nào thể hiện trách nhiệm ngôn từ chuẩn nhất?",
        inputType: "single_choice",
        options: [
          { id: "accurate_title", label: "Xác minh thông tin 2 học sinh đau bụng gần cổng trường: Cơ quan y tế đang kiểm tra, ảnh xe cấp cứu trên mạng là ảnh cũ" },
          { id: "clickbait", label: "BÀNG HOÀNG: Hàng chục học sinh nhập viện cấp cứu vì đồ ăn cổng trường!" },
          { id: "guess_vendor", label: "Chắc chắn quán bánh cổng trường dùng hóa chất độc hại gây ngộ độc" },
        ],
        modelAnswer: {
          summary: "Tiêu đề nêu đúng số liệu xác minh (2 em đau bụng), đính chính ảnh giả và ghi rõ cơ quan y tế đang kiểm tra.",
          exactValue: "accurate_title",
          expertReasoning: "Tiêu đề thận trọng vừa cung cấp thông tin kịp thời, vừa dập tin giả mà không vu khống ai.",
          commonMistake: "Đặt tiêu đề giật gân gây hoảng loạn phụ huynh kéo đến cổng trường.",
        },
      },
      {
        id: "s3_tradeoff",
        order: 3,
        title: "Đánh đổi tốc độ 10 phút đua view vs. chờ xác minh chính thức",
        prompt: "Tòa soạn giục đăng gấp trong 10 phút kẻo các trang khác đăng trước. Em chọn phương án nào?",
        inputType: "single_choice",
        scoringMode: "tradeoff",
        options: [
          { id: "short_verified", label: "Đăng bản tin ngắn thận trọng ngay (chỉ nêu đúng 2 chi tiết đã xác minh + đính chính ảnh giả năm ngoái) và cập nhật tiếp khi Trạm y tế trả lời", valueTag: "VERIFIED_UPDATE" },
          { id: "wait_full", label: "Đề nghị tòa soạn chờ đủ 30 phút có phản hồi chính thức của Trạm y tế mới đăng 1 bản tin trọn vẹn, không chạy đua lượt xem", valueTag: "FULL_CONFIRM" },
        ],
        modelAnswer: {
          debriefType: "tradeoff_map",
          summary: "Cả hai phương án đều bảo vệ sự thật tuyệt đối — một bên chủ động dập tin giả sớm bằng bản tin ngắn thận trọng, một bên chờ trọn vẹn nguồn chính thức.",
          expertReasoning: "Kẻ thù của báo chí không phải là đăng chậm hơn 20 phút, mà là tiếp tay lan truyền tin giả gây tổn hại người vô tội.",
          commonMistake: "Đăng vội theo lời đồn trên mạng để lấy lượt xem rồi hôm sau lẳng lặng xóa bài.",
          valuePaths: [
            { optionId: "short_verified", valueLabel: "Cập nhật nhanh nhưng chuẩn xác từng chữ", upside: "Dập ngay tin giả ảnh xe cấp cứu giúp phụ huynh đỡ hoảng loạn.", downside: "Phải kiểm soát ngôn từ cực chặt để không suy diễn vượt quá chứng cứ.", careerSignal: "Hợp Phóng viên thời sự, Biên tập tin tức số." },
            { optionId: "wait_full", valueLabel: "Chậm mà chắc 100% nguồn chính thống", upside: "Bài viết đầy đủ nguyên nhân, không phải đính chính sửa đổi nhiều lần.", downside: "Trong 30 phút chờ đợi, tin giả trên mạng vẫn tiếp tục lan.", careerSignal: "Hợp Phóng viên điều tra, Biên tập viên chuyên sâu." },
          ],
          teacherDiscussionPrompt: "Hỏi cả lớp: Một bài đăng sai sự thật gây thiệt hại cho quán ăn vô tội — nếu sau đó đăng lời xin lỗi nhỏ xíu thì có bù lại được không?",
        },
      },
      {
        id: "s4_lead",
        order: 4,
        title: "Viết đoạn mở đầu (Sapo) 2 câu chuẩn kiểm chứng",
        prompt: "Viết 2 câu mở bài báo ngắn: nêu đúng xác nhận của nhà trường (2 em đau bụng nhẹ), đính chính ảnh xe cấp cứu năm ngoái và chờ kết luận Trạm y tế.",
        inputType: "short_text",
        minChars: 50,
        maxChars: 300,
        modelAnswer: {
          summary: "Sáng nay, nhà trường xác nhận chỉ có 2 học sinh đau bụng nhẹ vào phòng y tế nghỉ, không có cảnh hàng chục em nhập viện như tin đồn. Bức ảnh xe cấp cứu lan truyền trên mạng là ảnh cũ năm ngoái; Trạm y tế xã đang kiểm tra nguyên nhân chính thức.",
          expertReasoning: "Sapo báo chí chuẩn trả lời ngay: Chuyện gì thật? Tin nào giả? Bước tiếp theo là gì?",
          commonMistake: "Dùng từ phỏng đoán 'có vẻ như', 'nghe nói hàng chục em bị ngộ độc'.",
          rubricChecks: [
            { id: "rc_fact", label: "Nêu đúng chi tiết đã xác minh (2 em đau bụng nhẹ)." },
            { id: "rc_debunk", label: "Đính chính rõ ảnh xe cấp cứu là ảnh cũ / tin giả." },
            { id: "rc_wait", label: "Ghi rõ đang chờ kết luận chính thức từ Trạm y tế." },
          ],
        },
      },
    ],
    frictionQuestion: "Khi phải soi từng mẩu nguồn tin, dập tin giả bằng chứng cứ và giữ bình tĩnh trước áp lực đăng gấp câu view, em thấy thế nào?",
    positivePolar: "Thích kiểm chứng sự thật & dùng ngôn từ có trách nhiệm",
    negativePolar: "Thấy áp lực với deadline gấp và việc phải xác minh nhiều nguồn",
    energizedLabel: "Rất cuốn khi bóc tách tin giả và viết bản tin khách quan, sắc nét",
    drainedLabel: "Căng thẳng với áp lực chạy tin gấp và tranh cãi trên mạng xã hội",
    disconfirmationInsight: "Ngành Báo chí – Truyền thông bắt buộc học THPT → Đại học, thường phải chạy hiện trường giờ giấc thất thường và chịu áp lực lớn từ tiến độ xuất bản.",
    microNextStep: "Lần tới thấy 1 bài đăng gây sốc trên mạng xã hội, thử tìm 2 nguồn báo chính thống đối chiếu trước khi chia sẻ.",
    pathwayBridge: {
      vocationalPath: null,
      academicPath: "Bắt buộc THPT (Văn – Sử – Địa / Anh) → Đại học Báo chí, Truyền thông, Quan hệ công chúng (4 năm).",
      localJobExamples: ["Phóng viên báo/đài địa phương", "Biên tập viên kiểm chứng nội dung số", "Chuyên viên truyền thông cộng đồng"],
      keyFoundationSkills: ["Kiểm chứng đa nguồn & soi ảnh giả", "Đặt tiêu đề khách quan không suy diễn", "Đạo đức ngôn từ dưới áp lực thời gian"],
    },
    parentSummarySnippet: "Con vừa thử vai phóng viên kiểm chứng tin tức: phát hiện ảnh xe cấp cứu giả năm ngoái, xác minh đa nguồn và viết bản tin thận trọng chống tin đồn.",
  }),

  // ---- #23: THE_CHAT_THU_CONG — Tiem sua xe may (Dien & Dong co) -----------
  buildV32DeepTask({
    id: "task_v32_23_xe_may_dien_dong_co",
    domainCode: "THE_CHAT_THU_CONG",
    subDomainTag: "sua_chua_xe_may_dien_dong_co",
    cognitiveMode: "diagnostic_lab",
    estimatedMinutes: 19,
    title: "Tiệm sửa xe máy [Điện & Động cơ]: Bắt bệnh không nổ máy giờ tan tầm",
    coreFriction:
      "Chọn thứ tự kiểm tra nhanh nhất theo triệu chứng (ắc quy → bugi → lọc gió) thay vì tháo tung cả xe giờ tan tầm, và tư vấn trung thực khi phát hiện dây phanh phụ sắp đứt.",
    openingFraming:
      "17:15 giờ tan tầm, khách dắt xe máy tắt máy đột ngột vào tiệm và đang rất vội đi đón con! Em vào vai thợ chẩn đoán điện – động cơ chọn thứ tự kiểm tra thông minh nhất trên sơ đồ khối xe.",
    safetyDisclaimer:
      "Lưu ý an toàn: Mô phỏng định hướng nghề nghiệp. Không tự ý tháo bugi, kiểm tra tia lửa điện cao áp hay hệ thống xăng trên xe máy thật khi chưa có người hướng dẫn.",
    scenarioIntro:
      "Khách mô tả: Bấm đề đèn mặt đồng hồ vẫn sáng rõ, còi kêu to, máy quay khỏe nhưng không nổ và xe bị hụt ga mấy hôm nay sau khi đi trời mưa. Lúc mở kiểm tra, em còn phát hiện dây phanh sau bị tưa sắp đứt.",
    dataBlocks: [
      {
        type: "rule_card",
        title: "Quy tắc chẩn đoán nhanh (3 bước loại trừ không tháo thừa)",
        items: [
          "Đèn sáng rõ + còi to + đề quay khỏe → ẮC QUY & MÔ-TƠ ĐỀ CÒN TỐT (không cần tháo ắc quy mất thời gian!).",
          "Xe đi mưa + đề quay không nổ → ưu tiên kiểm tra BUGI / TẨU BUGI ẩm nước (mất lửa) và LỌC GIÓ / ĐƯỜNG XĂNG trước khi động vào máy.",
          "Nguyên tắc thợ uy tín: Tránh tháo tung cụm không liên quan; nếu thấy lỗi an toàn phát sinh (dây phanh tưa) bắt buộc cảnh báo khách.",
        ],
      },
    ],
    steps: [
      {
        id: "s1_first_check",
        order: 1,
        title: "Chọn thứ tự kiểm tra ít tốn thời gian nhất",
        prompt: "Biết đèn sáng rõ, đề quay khỏe và xe vừa đi mưa lớn, 2 bộ phận nào nên kiểm tra ĐẦU TIÊN thay vì tháo tung cả xe?",
        inputType: "multi_select",
        options: [
          { id: "spark_plug", label: "Bugi & tẩu bugi (kiểm tra ẩm nước / đánh lửa — mất 3 phút)" },
          { id: "air_fuel", label: "Lọc gió & đường xăng/kim phun (kiểm tra ẩm bẩn gây hụt ga — mất 5 phút)" },
          { id: "engine_tear", label: "Rã tung toàn bộ đầu bò động cơ ngay lập tức (mất 2 giờ)" },
          { id: "replace_battery", label: "Thay mới bình ắc quy ngay dù đèn và đề đang cực khỏe" },
        ],
        modelAnswer: {
          summary: "Kiểm tra Bugi/tẩu bugi (3 phút) và Lọc gió/đường xăng (5 phút) trước; loại trừ ắc quy vì đèn & đề đang khỏe.",
          exactValue: ["spark_plug", "air_fuel"],
          expertReasoning: "Chẩn đoán theo cây loại trừ giúp sửa xong trong 10 phút thay vì tháo thừa mất uy tín và mất thời gian khách.",
          commonMistake: "Thay ắc quy bừa bãi hoặc tháo bung máy khi chưa kiểm tra bugi.",
        },
      },
      {
        id: "s2_root_fault",
        order: 2,
        title: "Xác nhận lỗi chính sau khi đo kiểm",
        prompt: "Khi rút tẩu bugi thấy nước mưa đọng làm phóng điện ra ngoài và lọc gió thấm ẩm đen kịt, xử lý gọn nhất là gì?",
        inputType: "single_choice",
        options: [
          { id: "dry_replace", label: "Xì khô tẩu bugi, vệ sinh/thay bugi chuẩn + thay tấm lọc gió bẩn rồi nổ máy kiểm tra ga" },
          { id: "only_kick", label: "Đạp cần khởi động 50 lần cho tự khô" },
          { id: "tape_only", label: "Quấn băng dính quanh lọc gió bẩn dùng tiếp" },
        ],
        modelAnswer: {
          summary: "Xì khô tẩu bugi, vệ sinh/thay bugi và thay tấm lọc gió thấm ẩm bẩn.",
          exactValue: "dry_replace",
          expertReasoning: "Khắc phục đồng thời cả 2 nguyên nhân (mất lửa do ẩm + thiếu gió do lọc bẩn) giúp xe nổ giòn và hết hụt ga.",
          commonMistake: "Chỉ lau tạm bugi mà bỏ qua lọc gió đen kịt khiến xe lại chết máy giữa đường.",
        },
      },
      {
        id: "s3_tradeoff",
        order: 3,
        title: "Đánh đổi khi phát hiện thêm dây phanh sau sắp đứt lúc khách vội đón con",
        prompt: "Xe đã nổ máy ngon lành, nhưng lúc kiểm tra em thấy dây phanh sau bị tưa chỉ còn 2 sợi cáp. Khách đang trễ đón con. Em chọn cách nào?",
        inputType: "single_choice",
        scoringMode: "tradeoff",
        options: [
          { id: "persuade_15m", label: "Cho khách nhìn tận mắt đoạn dây phanh tưa và thuyết phục ở lại thêm 15 phút thay ngay (đặc biệt vì khách sắp chở con nhỏ!)", valueTag: "SAFETY_PERSUADE" },
          { id: "warn_written", label: "Nếu khách tuyệt đối không thể chờ, chỉnh tạm phanh trước ăn chuẩn, dặn khách đi chậm và ghi phiếu cảnh báo đỏ hẹn sáng mai quay lại thay dây phanh sau ngay", valueTag: "INFORMED_CONSENT" },
        ],
        modelAnswer: {
          debriefType: "tradeoff_map",
          summary: "Cả hai phương án đều trung thực chỉ tận mắt lỗi an toàn cho khách (tuyệt đối không im lặng bỏ qua), khác nhau ở mức xử lý khi khách kẹt giờ đón con.",
          expertReasoning: "Chỉ tận mắt vết tưa dây cáp giúp khách hiểu thợ lo cho an toàn của hai bố con chứ không cố tình vẽ thêm tiền.",
          commonMistake: "Sợ khách càu nhàu mất thời gian nên lờ đi không nói gì về dây phanh sắp đứt.",
          valuePaths: [
            { optionId: "persuade_15m", valueLabel: "Ưu tiên xử lý dứt điểm an toàn cho trẻ nhỏ", upside: "Hai bố con về nhà an toàn 100%, không lo đứt phanh giữa đường.", downside: "Khách đến trường đón con trễ thêm 15 phút.", careerSignal: "Hợp Cố vấn dịch vụ an toàn, Kỹ thuật viên trưởng." },
            { optionId: "warn_written", valueLabel: "Minh bạch rủi ro & tôn trọng lịch khách", upside: "Khách kịp đón con và vẫn biết rõ tình trạng xe để xử lý sớm nhất.", downside: "Vẫn còn rủi ro nếu phanh trước phải gánh 100% lực phanh tối nay.", careerSignal: "Hợp Thợ sửa xe linh hoạt, Dịch vụ lưu động." },
          ],
          teacherDiscussionPrompt: "Hỏi cả lớp: Tại sao một người thợ giỏi biết kiểm tra đúng thứ tự lại tiết kiệm được cả tiếng đồng hồ so với thợ tháo mò?",
        },
      },
      {
        id: "s4_receipt",
        order: 4,
        title: "Viết phiếu bàn giao ngắn gửi khách",
        prompt: "Viết 2 câu ngắn: nêu rõ 2 lỗi đã xử lý (tẩu bugi ẩm + lọc gió bẩn), khẳng định ắc quy còn tốt không phải thay và cảnh báo dây phanh sau bị tưa.",
        inputType: "short_text",
        minChars: 45,
        maxChars: 280,
        modelAnswer: {
          summary: "Đã xì khô tẩu bugi ẩm và thay lọc gió bẩn giúp xe nổ máy êm (ắc quy còn tốt nên không cần thay). Cảnh báo dây phanh sau đang bị tưa sắp đứt — rất nên thay ngay để đảm bảo an toàn khi chở bé!",
          expertReasoning: "Nói rõ hạng mục KHÔNG phải thay (ắc quy) tạo niềm tin cực lớn với khách.",
          commonMistake: "Quên ghi cảnh báo dây phanh sau hoặc không giải thích tại sao xe chết máy.",
          rubricChecks: [
            { id: "rc_fix", label: "Nêu rõ đã xử lý bugi ẩm / lọc gió bẩn." },
            { id: "rc_honest", label: "Nêu trung thực ắc quy còn tốt / không tháo thừa." },
            { id: "rc_brake", label: "Có cảnh báo rõ dây phanh sau sắp đứt." },
          ],
        },
      },
    ],
    frictionQuestion: "Khi phải bắt bệnh động cơ theo cây loại trừ logic, tiết kiệm từng phút giờ tan tầm và cảnh báo trung thực cho khách, em thấy thế nào?",
    positivePolar: "Thích chẩn đoán nhanh bệnh máy móc & sửa gọn hiệu quả",
    negativePolar: "Thấy ngại áp lực khách vội giờ tan tầm và dầu mỡ cơ khí",
    energizedLabel: "Cuốn khi suy luận đúng thứ tự bắt bệnh mà không phải tháo mò",
    drainedLabel: "Ngại không khí tiệm sửa xe đông vội và dính dầu mỡ",
    disconfirmationInsight: "Sửa xe giờ tan tầm có áp lực thời gian cao, làm việc ngoài trời/xưởng nóng và đòi hỏi đôi tay nhanh nhẹn đi kèm tư duy loại trừ sắc bén.",
    microNextStep: "Thử tìm hiểu 3 dấu hiệu đơn giản phân biệt xe hết bình ắc quy với xe bị ẩm bugi khi đi mưa.",
    pathwayBridge: {
      vocationalPath: "Trung cấp / Cao đẳng Sửa chữa xe máy – ô tô, Điện – điện tử động lực (2–3 năm).",
      academicPath: "THPT (Lý – Toán) → Đại học Kỹ thuật ô tô, Cơ khí động lực (4–5 năm).",
      localJobExamples: ["Kỹ thuật viên sửa chữa điện – động cơ xe máy", "Thợ bảo dưỡng xe máy điện", "Chủ tiệm sửa xe uy tín"],
      keyFoundationSkills: ["Chẩn đoán theo cây loại trừ nhanh", "Hiểu hệ thống đánh lửa – nhiên liệu", "Tư vấn an toàn trung thực"],
    },
    parentSummarySnippet: "Con vừa thử vai thợ sửa xe máy (chuyên đề Điện & Động cơ): áp dụng tư duy loại trừ bắt nhanh bệnh ẩm bugi – lọc gió giờ tan tầm và cảnh báo an toàn dây phanh.",
  }),

  // ---- #24: THE_CHAT_THU_CONG — Bep an tap the 120 suat nong ---------------
  buildV32DeepTask({
    id: "task_v32_24_bep_120_suat",
    domainCode: "THE_CHAT_THU_CONG",
    subDomainTag: "dieu_phoi_bep_an_tap_the",
    cognitiveMode: "rule_scheduler",
    estimatedMinutes: 19,
    title: "Bếp ăn tập thể: Điều phối dây chuyền ra 120 suất nóng đồng bộ",
    coreFriction:
      "Phân bổ nhân lực qua 4 trạm (Sơ chế, Nấu chính, Chia suất, Đóng hộp) để không nghẽn cổ chai, giữ kỷ luật vệ sinh thực phẩm khi hỏng 1 bếp và phát hiện khay rau chưa sạch.",
    openingFraming:
      "10:30 sáng tại bếp ăn bán trú: 11:15 học sinh xuống ăn cần đủ 120 suất cơm nóng đồng bộ! Em làm bếp trưởng điều phối 4 trạm trên Bàn tiến độ để không bị tắc cổ chai hay mất an toàn thực phẩm.",
    safetyDisclaimer: null,
    scenarioIntro:
      "10:45 bất ngờ hỏng 1 bếp gas công nghiệp ở trạm Nấu chính, đồng thời nhân viên báo phát hiện 1 khay rau luộc bị dập úa chưa đạt vệ sinh. Nếu cắt bỏ bước rửa lại hoặc vẫn dùng rau kém chất lượng sẽ vi phạm ATTP.",
    dataBlocks: [
      {
        type: "rule_card",
        title: "Nguyên tắc dây chuyền bếp ăn bán trú",
        items: [
          "4 trạm nối tiếp: Sơ chế → Nấu chính → Chia suất → Đóng hộp/khay. Trạm nào chậm nhất sẽ làm tắc toàn bộ 120 suất (điểm nghẽn cổ chai).",
          "Tuyệt đối KHÔNG đưa rau úa/thực phẩm không đạt vệ sinh vào suất ăn học sinh vì bất cứ lý do tiến độ nào.",
          "Khi 1 bếp hỏng: chuyển món luộc/canh sang nồi hơi hoặc xoay người từ trạm Sơ chế (đã xong sớm) sang hỗ trợ trạm Chia suất.",
        ],
      },
    ],
    steps: [
      {
        id: "s1_bottleneck",
        order: 1,
        title: "Gỡ điểm nghẽn cổ chai giữa 4 trạm",
        prompt: "Lúc 10:55 trạm Sơ chế đã xong việc nhưng trạm Chia suất đang ùn ứ 70 khay làm cơm nguội dần. Em điều phối nhân lực thế nào?",
        inputType: "single_choice",
        options: [
          { id: "shift_staff", label: "Điều ngay 2 người từ trạm Sơ chế (đã rửa tay thay găng sạch) sang phụ trạm Chia suất & Đóng hộp theo dây chuyền" },
          { id: "keep_fixed", label: "Giữ nguyên vị trí cũ, để trạm Sơ chế đứng nghỉ chờ trạm Chia suất tự xoay" },
          { id: "cook_more", label: "Bắt trạm Nấu chính nấu thêm món mới dù chưa chia kịp" },
        ],
        modelAnswer: {
          summary: "Chuyển nhân lực từ trạm Sơ chế (sau khi vệ sinh tay/thay găng tách khu sống–chín) sang gỡ ùn ứ ở trạm Chia suất.",
          exactValue: "shift_staff",
          expertReasoning: "Điều phối bếp tập thể đòi hỏi cân bằng tải linh hoạt giữa 4 trạm nhưng luôn giữ nguyên tắc tách biệt đồ sống – đồ chín (thay găng/tạp dề).",
          commonMistake: "Chuyển người từ khu sơ chế đồ sống sang chia đồ chín mà quên rửa tay thay găng (gây nhiễm chéo).",
        },
      },
      {
        id: "s2_hygiene",
        order: 2,
        title: "Giữ kỷ luật vệ sinh khi phát hiện khay rau dập úa",
        prompt: "10:45 phát hiện 1 khay rau (đủ cho 30 suất) bị dập úa chưa đạt vệ sinh. Xử lý bắt buộc là gì?",
        inputType: "single_choice",
        options: [
          { id: "discard_replace", label: "Loại bỏ ngay 100% khay rau không đạt vệ sinh; dùng lô rau dự phòng sạch hoặc chuyển món rau củ sơ chế sẵn đạt chuẩn" },
          { id: "mix_hide", label: "Trộn lẫn khay rau úa vào nồi rau lớn để không ai nhận ra" },
          { id: "rinse_quick", label: "Nhúng nước sôi 5 giây rồi vẫn chia cho đủ 120 suất" },
        ],
        modelAnswer: {
          summary: "Loại bỏ hoàn toàn khay rau không đạt và thay bằng nguồn thực phẩm dự phòng sạch.",
          exactValue: "discard_replace",
          expertReasoning: "An toàn vệ sinh thực phẩm trong bếp học đường là giới hạn đỏ tuyệt đối không thể đánh đổi.",
          commonMistake: "Tiếc rẻ hoặc sợ trễ giờ mà trộn thực phẩm kém chất lượng vào suất ăn.",
        },
      },
      {
        id: "s3_tradeoff",
        order: 3,
        title: "Đánh đổi khi hỏng 1 bếp + phải thay khay rau lúc 10:45",
        prompt: "Với 1 bếp bị hỏng và phải luộc lại mẻ rau sạch, em chọn phương án vận hành nào để ra 120 suất an toàn?",
        inputType: "single_choice",
        scoringMode: "tradeoff",
        options: [
          { id: "delay_10m", label: "Báo nhà trường xin lùi giờ ăn 10 phút để nấu đủ món nóng hổi, sạch 100% bằng các bếp còn lại", valueTag: "FULL_MENU_SAFE" },
          { id: "swap_quick", label: "Giữ đúng giờ 11:15 bằng cách thay món rau xào tốn bếp bằng món canh/tráng miệng sạch sẵn có đủ dinh dưỡng, đồng thời báo trước cho ban giám hiệu", valueTag: "ONTIME_ADAPT" },
        ],
        modelAnswer: {
          debriefType: "tradeoff_map",
          summary: "Cả hai hướng đều giữ 100% chuẩn vệ sinh an toàn thực phẩm, khác nhau ở việc giữ trọn thực đơn (trễ 10 phút) hay đổi linh hoạt món phụ để đúng giờ ăn.",
          expertReasoning: "Bếp trưởng chuyên nghiệp luôn có phương án B dinh dưỡng sạch và thông báo sớm cho quản lý thay vì im lặng để học sinh chờ đói.",
          commonMistake: "Nấu vội thức ăn chưa chín kỹ hoặc dùng rau hỏng để kịp 11:15.",
          valuePaths: [
            { optionId: "delay_10m", valueLabel: "Giữ nguyên thực đơn nóng đủ món", upside: "Học sinh vẫn ăn đúng thực đơn đã công bố với phụ huynh.", downside: "Trễ 10 phút ảnh hưởng nhẹ giờ nghỉ trưa của lớp.", careerSignal: "Hợp Bếp trưởng tiêu chuẩn chất lượng cao, Quản lý bếp công nghiệp." },
            { optionId: "swap_quick", valueLabel: "Linh hoạt thực đơn giữ đúng giờ ăn", upside: "120 học sinh ăn đúng 11:15 không bị đói hay ùn nhà ăn.", downside: "Cần giải thích rõ với trường về việc đổi món phụ do sự cố bếp.", careerSignal: "Hợp Điều phối suất ăn công nghiệp, Quản lý dịch vụ ăn uống (F&B)." },
          ],
          teacherDiscussionPrompt: "Hỏi cả lớp: Các em thấy điều khó nhất của người làm bếp tập thể 120 suất khác gì so với nấu 1 bữa cơm cho 4 người ở nhà?",
        },
      },
      {
        id: "s4_brief",
        order: 4,
        title: "Viết lệnh điều phối 2 câu gửi tổ bếp & cô phụ trách bán trú",
        prompt: "Viết 2 câu ngắn gọn: thông báo loại bỏ khay rau lỗi, điều người sang trạm Chia suất (nhắc rửa tay thay găng) và chốt giờ ra 120 suất.",
        inputType: "short_text",
        minChars: 45,
        maxChars: 280,
        modelAnswer: {
          summary: "Tổ bếp hủy ngay khay rau dập úa và thay bằng mẻ rau sạch; 2 bạn sơ chế rửa tay thay găng sạch sang phụ chia suất. Đã báo cô phụ trách bán trú điều chỉnh linh hoạt để ra đủ 120 suất nóng an toàn nhất!",
          expertReasoning: "Lệnh bếp phải ngắn, dứt khoát, ưu tiên rõ vệ sinh tách sống–chín và giờ ra món.",
          commonMistake: "Ra lệnh dài dòng hoặc quên nhắc rửa tay/thay găng khi chuyển trạm.",
          rubricChecks: [
            { id: "rc_hyg", label: "Nêu rõ hủy khay rau không đạt vệ sinh." },
            { id: "rc_shift", label: "Có điều phối người gỡ nghẽn trạm Chia suất (kèm lưu ý vệ sinh)." },
            { id: "rc_comm", label: "Có báo trước giờ ra suất / phương án cho nhà trường." },
          ],
        },
      },
    ],
    frictionQuestion: "Khi phải điều phối nhịp độ cao theo từng khung 5 phút, gỡ điểm nghẽn và giữ chặt kỷ luật vệ sinh thực phẩm, em thấy thế nào?",
    positivePolar: "Thích nhịp độ năng động của bếp & điều phối ra món đồng bộ",
    negativePolar: "Thấy áp lực với nhịp gấp từng phút và sức nóng nhà bếp",
    energizedLabel: "Cuốn khi điều phối 4 trạm chạy khớp nhịp ra đủ 120 suất nóng",
    drainedLabel: "Mệt với tốc độ áp lực cao và quy định vệ sinh lặp lại khắt khe",
    disconfirmationInsight: "Nghề bếp chuyên nghiệp/tiệm bánh ngoài đời phải dậy từ 04:00–05:00 sáng, đứng suốt 8–10 tiếng bên bếp nóng, bưng bê nặng và dọn rửa sạch bóng cuối ca.",
    microNextStep: "Thử tự nấu 2 món cùng lúc ở nhà sao cho cả 2 món đều vừa chín nóng cùng một thời điểm mà bếp vẫn gọn gàng.",
    pathwayBridge: {
      vocationalPath: "Trung cấp / Cao đẳng Kỹ thuật chế biến món ăn, Làm bánh, Quản trị bếp công nghiệp (2–3 năm).",
      academicPath: "THPT → Đại học Quản trị nhà hàng & Dịch vụ ăn uống, Dinh dưỡng thực phẩm (4 năm).",
      localJobExamples: ["Đầu bếp / Bếp trưởng bếp ăn tập thể, nhà hàng", "Thợ làm bánh chuyên nghiệp", "Quản lý vận hành chuỗi F&B"],
      keyFoundationSkills: ["Điều phối dây chuyền chống nghẽn", "Kỷ luật vệ sinh an toàn thực phẩm", "Sức bền làm việc nhịp độ cao"],
    },
    parentSummarySnippet: "Con vừa thử vai bếp trưởng điều phối 120 suất ăn nóng: phân bổ nhân lực 4 trạm gỡ nghẽn cổ chai và giữ vững kỷ luật vệ sinh thực phẩm khi gặp sự cố.",
  }),
];
