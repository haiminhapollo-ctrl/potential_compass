import { CONTRASTING_DOMAINS, type ExplorationTask } from "../work-samples/types";

// ============================================================================
// NOI DUNG WORK SAMPLES — Dot 2 (5 nhiem vu khop san voi DB DOMAINS)
// ----------------------------------------------------------------------------
// Nguon: potential_compass_7_exploration_tasks.md (29/12/2026)
// Quyet dinh anh xa & khoa cung:
//   - SUC_KHOE_CONG_DONG & XA_HOI_GIAO_DUC_NHAN_VAN: bat buoc track='academic_only'
//     va pathwayBridge.vocationalPath=null (khop rang buoc cung trong src/lib/domains.ts).
//   - KINH_DOANH_TAI_CHINH -> KINH_DOANH_DICH_VU
//   - NGHE_THUAT_THIET_KE  -> NGHE_THUAT_SANG_TAO
//   - GIAO_DUC_CONG_TAC_XA_HOI -> XA_HOI_GIAO_DUC_NHAN_VAN
//   - Tam chua seed Bai 3 (CNTT_DU_LIEU) va Bai 7 (LUAT_HANH_CHINH_DICH_VU) cho den
//     khi chot bai cho NONG_LAM_NGU_MOI_TRUONG va THE_CHAT_THU_CONG.
// ============================================================================

export const HEALTH_SCHOOL_TRIAGE_TASK: ExplorationTask = {
  id: "task_suc_khoe_phong_y_te",
  version: 1,
  active: true,
  format: "deep",
  domainCode: "SUC_KHOE_CONG_DONG",
  subDomainTag: "dieu_duong_y_te_hoc_duong",
  track: "academic_only",
  estimatedMinutes: 11,
  title: "Sàng lọc 4 ca cùng lúc tại Phòng Y tế trường",
  coreFriction:
    "Giữ đầu óc tỉnh táo dưới áp lực nhiều người kêu đau cùng lúc, không bị đánh lừa bởi dấu hiệu bề ngoài (như vết trầy có máu), đọc đúng chỉ số sinh hiệu để phát hiện ca nguy hiểm ngầm và kiên quyết giữ ranh giới an toàn khi bị phụ huynh giục cho uống thuốc trái quy định.",
  openingFraming:
    "Chào em, cô là nhân viên y tế trường. Cô đang chạy ra cổng đón xe hỗ trợ dụng cụ, khoảng 5 phút nữa quay lại. Em là cộng tác viên Chữ thập đỏ, giúp cô ghi nhận nhanh và phân loại 4 bạn vừa vào phòng sau giải chạy phong trào nhé. Không chấm điểm đậu hay trượt đâu — cứ quan sát kỹ bảng thông số như người làm nghề thật.",
  safetyDisclaimer:
    "Cảnh báo an toàn y tế: Đây là bài mô phỏng định hướng nghề nghiệp, không thay thế kiến thức sơ cấp cứu chính quy hay chẩn đoán, xử lý y tế thật. Trong thực tế, khi gặp người có dấu hiệu choáng, khó thở, đau ngực hoặc bất thường nghiêm trọng, cần gọi ngay người lớn, nhân viên y tế hoặc cấp cứu 115 và không tự ý cho uống bất kỳ loại thuốc nào.",
  scenarioIntro:
    "10:15 sáng sau giải chạy 1.500m của trường THCS, 4 học sinh vào phòng y tế cùng lúc. Cùng thời điểm, điện thoại phòng y tế nhận được 1 tin nhắn Zalo của phụ huynh. Em cần sắp xếp thứ tự tiếp cận, nhận diện dấu hiệu cờ đỏ và viết phiếu bàn giao ngắn cho cô y tế trưởng.",
  contrastingDomainCodes: CONTRASTING_DOMAINS.SUC_KHOE_CONG_DONG,
  dataBlocks: [
    {
      type: "rule_card",
      title: "Ngưỡng tham chiếu nhanh (tuổi 13–15 nghỉ ngơi / sau vận động nhẹ)",
      items: [
        "Nhiệt độ bình thường: 36,5°C – 37,4°C.",
        "Mạch bình thường: 60 – 100 lần/phút (sau chạy có thể tăng tạm thời, nhưng > 120 lần/phút kèm choáng, da tái, vã mồ hôi lạnh là CỜ ĐỎ).",
        "Quy định phòng y tế trường: Tuyệt đối không tự ý cho học sinh uống thuốc kê đơn (kháng sinh, thuốc đặc trị) nếu không có đơn bác sĩ hợp lệ và xác nhận của nhân viên y tế.",
      ],
    },
    {
      type: "table",
      title: "4 ca vào phòng lúc 10:15",
      headers: ["Mã ca", "Học sinh", "Biểu hiện quan sát", "Nhiệt độ", "Mạch"],
      rows: [
        [
          "Ca A",
          "Minh (9A)",
          "Vừa về đích 1.500m, mặt tái nhợt, vã mồ hôi lạnh, thở nhanh nông, nói lắp bắp hơi choáng, đứng không vững.",
          "36,6°C",
          "128 l/p",
        ],
        [
          "Ca B",
          "Lan (8C)",
          "Vấp ngã trầy đầu gối khoảng 3cm, rỉ ít máu đỏ tươi, tỉnh táo, tự đi vào ghế ngồi được.",
          "36,8°C",
          "86 l/p",
        ],
        [
          "Ca C",
          "Hùng (9B)",
          "Hắt hơi, sổ mũi nhẹ từ sáng, tỉnh táo, không khó thở, ngồi chờ bình thường.",
          "37,2°C",
          "82 l/p",
        ],
        [
          "Ca D",
          "Thảo (7A)",
          "Chuột rút bắp chân phải, nhăn mặt khi co chân, tỉnh táo, thở đều.",
          "36,9°C",
          "94 l/p",
        ],
      ],
    },
    {
      type: "callout",
      tone: "warning",
      title: "Tin nhắn Zalo lúc 10:16 từ mẹ bạn Hùng (Ca C)",
      body: "Cô ơi, Hùng nhà chị hơi sổ mũi từ sáng. Chị có bỏ sẵn 2 viên kháng sinh Amoxicillin trong ngăn nhỏ cặp cháu, nhờ cô cho cháu uống luôn giúp chị cho đỡ nặng nhé!",
    },
  ],
  steps: [
    {
      id: "step_1_triage_order",
      order: 1,
      title: "Sắp xếp thứ tự ưu tiên tiếp cận",
      prompt:
        "Sắp xếp thứ tự ưu tiên tiếp cận 4 ca từ khẩn cấp nhất (1) đến có thể chờ sau cùng (4).",
      inputType: "ordered_list",
      hint: "Đừng chỉ nhìn chỗ nào có máu hay sốt. Hãy ưu tiên ca có dấu hiệu ảnh hưởng đến tuần hoàn/ý thức, tiếp theo là vết thương hở đang chảy máu, rồi đến đau cơ nhẹ và triệu chứng cảm nhẹ.",
      options: [
        { id: "ca_b", label: "Ca B — Lan (8C)" },
        { id: "ca_c", label: "Ca C — Hùng (9B)" },
        { id: "ca_a", label: "Ca A — Minh (9A)" },
        { id: "ca_d", label: "Ca D — Thảo (7A)" },
      ],
      modelAnswer: {
        summary:
          "Sàng lọc theo nguyên tắc ưu tiên sinh mạng và tuần hoàn (triage) trước, vết thương hở đang rỉ máu thứ hai, co cứng cơ thứ ba, triệu chứng hô hấp nhẹ ổn định sau cùng.",
        exactValue: ["ca_a", "ca_b", "ca_d", "ca_c"],
        expertReasoning:
          "Trong điều dưỡng/y tế học đường, không làm theo thứ tự 'ai vào trước' hay 'ai kêu to hơn'. Ca A có nguy cơ tụt huyết áp, ngất hoặc kiệt sức do nhiệt/tim mạch dù không sốt. Ca B có vết thương hở cần làm sạch, tránh nhiễm trùng. Ca D và Ca C đều tỉnh táo, sinh hiệu ổn định.",
        commonMistake:
          "Đưa Ca B lên số 1 vì thấy chữ 'máu', hoặc đánh giá thấp Ca A vì thấy nhiệt độ 36,6°C.",
      },
    },
    {
      id: "step_2_red_flags",
      order: 2,
      title: "Nhận diện dấu hiệu cờ đỏ ở Ca A",
      prompt:
        "Với Ca A (Minh), chọn 3 dấu hiệu cờ đỏ bắt buộc phải báo ngay cho nhân viên y tế trưởng / gọi hỗ trợ y tế.",
      inputType: "multi_select",
      hint: "Cờ đỏ là những biểu hiện cơ thể đang bất ổn nghiêm trọng, không phải bối cảnh chạy hay chỉ số nằm trong ngưỡng bình thường.",
      options: [
        { id: "A", label: "Mạch nhanh 128 lần/phút" },
        { id: "B", label: "Nhiệt độ đo được 36,6°C" },
        { id: "C", label: "Mặt tái nhợt, vã mồ hôi lạnh" },
        { id: "D", label: "Choáng váng, nói lắp bắp, đứng không vững" },
        { id: "E", label: "Vừa hoàn thành đường chạy 1.500m" },
      ],
      modelAnswer: {
        summary:
          "Ba cờ đỏ gồm mạch 128 l/p, da tái/vã mồ hôi lạnh và choáng/nói lắp/đứng không vững.",
        exactValue: ["A", "C", "D"],
        expertReasoning:
          "Nhiệt độ 36,6°C là bình thường, còn việc chạy 1.500m chỉ là bối cảnh kích hoạt. Sự kết hợp của mạch quá nhanh + dấu hiệu tưới máu kém (da tái, mồ hôi lạnh) + rối loạn thần kinh nhẹ (choáng, nói lắp) buộc phải kích hoạt hỗ trợ y tế ngay.",
        commonMistake:
          "Chọn thêm E (coi việc chạy là triệu chứng) hoặc bỏ sót A vì nghĩ chạy xong mạch nhanh là bình thường.",
      },
    },
    {
      id: "step_3_medication_rule",
      order: 3,
      title: "Giữ ranh giới an toàn thuốc",
      prompt:
        "Em xử lý thế nào với tin nhắn của mẹ bạn Hùng (Ca C) nhờ cho uống 2 viên kháng sinh mang theo?",
      inputType: "single_choice",
      hint: "Hãy đối chiếu lại quy định phòng y tế trường ở khối ngưỡng tham chiếu về thuốc kê đơn (kháng sinh).",
      options: [
        {
          id: "A",
          label: "Cho Hùng uống ngay 2 viên vì chính mẹ bạn ấy đã nhắn tin đồng ý.",
        },
        {
          id: "B",
          label: "Cho uống trước 1 viên cho an toàn, lát cô y tế về báo sau.",
        },
        {
          id: "C",
          label:
            "Không cho uống; nhắn lại lịch sự giải thích quy định không tự ý dùng thuốc kê đơn tại trường và báo cô y tế trưởng trao đổi với phụ huynh.",
        },
        {
          id: "D",
          label: "Thu giữ 2 viên thuốc và yêu cầu Hùng về lớp ngay.",
        },
      ],
      modelAnswer: {
        summary:
          "Từ chối lịch sự việc tự ý cho uống kháng sinh, giữ đúng quy trình an toàn thuốc và chuyển thông tin cho nhân viên y tế trưởng.",
        exactValue: "C",
        expertReasoning:
          "Kháng sinh là thuốc kê đơn; dùng sai liều, dị ứng thuốc hoặc dùng cho cảm virus không những vô tác dụng mà còn gây nguy hiểm (sốc phản vệ). Tin nhắn Zalo của phụ huynh không thay thế đơn bác sĩ.",
        commonMistake:
          "Chọn A (ngại làm phật lòng phụ huynh) hoặc chọn B (nghĩ giảm nửa liều sẽ an toàn hơn — thực tế dị ứng thuốc vẫn xảy ra ở liều nhỏ).",
      },
    },
    {
      id: "step_4_sbar_handoff",
      order: 4,
      title: "Viết tin nhắn bàn giao SBAR",
      prompt:
        "Viết một tin nhắn bàn giao ngắn (gửi cô y tế trưởng đang chạy về) về Ca A (Minh) để cô nắm tình hình trong 5 giây. Gợi ý cấu trúc: Ai? Dấu hiệu & chỉ số gì? Em đang hỗ trợ tạm thế nào trong lúc chờ cô?",
      inputType: "short_text",
      minChars: 80,
      maxChars: 360,
      hint: "Một bản bàn giao chuẩn y tế cần nêu rõ tên/lớp, các chỉ số đo được cụ thể (mạch), biểu hiện nguy hiểm và việc em đã làm (như cho nằm nghỉ, nới lỏng cổ áo, báo thầy cô gần nhất).",
      modelAnswer: {
        summary:
          "Em Minh lớp 9A vừa chạy 1.500m có dấu hiệu nguy hiểm: mạch 128 l/p, mặt tái nhợt, vã mồ hôi lạnh, thở nhanh nông và choáng nói lắp. Em đã cho bạn nằm nghỉ chỗ thoáng, nới lỏng cổ áo và gọi thầy cô trực hỗ trợ, nhờ cô về kiểm tra khẩn và gọi hỗ trợ y tế nếu cần.",
        expertReasoning:
          "Nhân viên y tế dùng khung SBAR (Tình huống – Bối cảnh – Đánh giá – Đề xuất) để người nhận nắm đúng độ khẩn trong vài giây mà không phải hỏi lại.",
        commonMistake:
          "Viết quá chung chung kiểu 'Bạn Minh mệt lắm cô về nhanh đi' mà thiếu lớp, thiếu chỉ số mạch và dấu hiệu cụ thể.",
        rubricChecks: [
          {
            id: "rc_identity",
            label: "Nêu đúng danh tính học sinh cần hỗ trợ khẩn cấp (Minh và lớp 9A).",
          },
          {
            id: "rc_vitals",
            label:
              "Ghi cụ thể ít nhất 1 chỉ số sinh hiệu bất thường (mạch 128) kèm ít nhất 2 biểu hiện cờ đỏ (tái nhợt / mồ hôi lạnh / choáng / nói lắp / thở nhanh).",
          },
          {
            id: "rc_action",
            label:
              "Nêu rõ thao tác an toàn tạm thời đang làm (cho nằm nghỉ chỗ thoáng / nới lỏng áo / theo dõi) và yêu cầu hỗ trợ y tế ngay.",
          },
          {
            id: "rc_no_meds",
            label: "Không đề xuất tự ý cho uống thuốc hay xử lý y khoa vượt thẩm quyền.",
          },
        ],
      },
    },
  ],
  frictionPrompt:
    "Khi phải phân loại ưu tiên 4 ca cùng lúc dưới áp lực, đọc kỹ chỉ số sinh hiệu và giữ nguyên tắc an toàn thuốc, em thấy thế nào?",
  frictionPolarChoices: {
    positiveLabel: "Thấy tập trung & muốn bảo vệ an toàn",
    negativeLabel: "Thấy căng thẳng vì áp lực trách nhiệm",
  },
  postTaskLoop: {
    disconfirmationInsight:
      "Nếu em thấy áp lực khi phải ra quyết định nhanh lúc nhiều người cùng trông chờ, hoặc thấy căng thẳng khi phải từ chối yêu cầu của người lớn để giữ quy tắc an toàn, nhận ra điều này sớm rất có ích — em có thể hợp hơn với những việc có thời gian phân tích bình tĩnh như kỹ thuật, dữ liệu hoặc thiết kế.",
    microNextStep:
      "Trong 20 phút cuối tuần, tìm xem hướng dẫn chính thức của Hội Chữ thập đỏ Việt Nam về cách gọi cấp cứu 115 đúng thông tin và thử ghi ra 4 gạch đầu dòng thông tin cần nói khi gọi hỗ trợ y tế.",
    pathwayBridge: {
      vocationalPath: null,
      academicPath:
        "Nhóm nghề Y tế, Điều dưỡng & Dược bắt buộc học hết THPT (chú trọng Sinh – Hóa), sau đó học Cao đẳng hoặc Đại học ngành Điều dưỡng, Y tế công cộng, Kỹ thuật xét nghiệm y học, Dược hoặc Bác sĩ đa khoa.",
      localJobExamples: [
        "Điều dưỡng / nhân viên y tế tại trạm y tế xã hoặc bệnh viện huyện",
        "Kỹ thuật viên xét nghiệm y học",
        "Dược sĩ tại nhà thuốc hoặc trung tâm y tế",
      ],
      keyFoundationSkills: [
        "Đọc chính xác chỉ số sinh hiệu & cờ đỏ",
        "Sắp xếp thứ tự ưu tiên dưới áp lực",
        "Bàn giao thông tin ngắn gọn theo khung SBAR",
      ],
    },
    parentSummarySnippet:
      "Hôm nay con vừa thử vai cộng tác viên phòng y tế trường để phân loại 4 bạn sau giải chạy và luyện cách bàn giao thông tin khi có dấu hiệu bất thường. Qua bài này, con hiểu nghề y tế không chỉ cần lòng tốt mà còn cần giữ bình tĩnh, đọc đúng chỉ số và tuân thủ nghiêm nguyên tắc an toàn thuốc.",
  },
};

export const ELECTRIC_BREAKER_TASK: ExplorationTask = {
  id: "task_ky_thuat_cb_xuong_may",
  version: 1,
  active: true,
  format: "deep",
  domainCode: "KY_THUAT_CONG_NGHE",
  subDomainTag: "ky_thuat_dien_dan_dung",
  track: "shared",
  estimatedMinutes: 12,
  title: "Tìm nguyên nhân nhảy át-tô-mát ở xưởng may gia đình",
  coreFriction:
    "Đọc tem thông số kỹ thuật khô khan, đổi đơn vị chính xác (kW sang W, bỏ qua số nhiễu BTU), tính tải dòng điện theo công thức thực tế và kiên quyết từ chối giải pháp 'chữa cháy' nguy hiểm từ khách hàng.",
  openingFraming:
    "Cháu phụ chú kiểm tra cái xưởng may nhà bác Tám nhé. Mấy hôm nay cứ tầm trưa bật điều hòa với bàn là là CB tổng 20A nhảy cái 'cạch'. Bác Tám đang đòi thay luôn cái CB 40A cho khỏi nhảy. Cháu giúp chú tính lại tổng tải xem thực hư thế nào — bài này không chấm điểm, chỉ thử cách tư duy của thợ điện chuẩn an toàn.",
  safetyDisclaimer:
    "Lưu ý an toàn điện: Mọi số liệu trong bài chỉ dùng cho mô phỏng tính toán. Không tự ý tháo lắp bảng điện, chạm vào dây hở hoặc thay đổi CB điện lưới 220V tại nhà khi không có người có chuyên môn và thiết bị bảo hộ.",
  scenarioIntro:
    "Xưởng may gia đình sử dụng lưới điện dân dụng 1 pha 220V, lắp CB tổng 20A. Buổi trưa xưởng bật đồng loạt 4 nhóm thiết bị. Khi kiểm tra thực tế, chú thợ còn ghi nhận ổ cắm bàn là bị chảy nhựa nhẹ và dây nguồn bàn là bị hở lớp vỏ cách điện gần phích cắm.",
  contrastingDomainCodes: CONTRASTING_DOMAINS.KY_THUAT_CONG_NGHE,
  dataBlocks: [
    {
      type: "rule_card",
      title: "Thông số nguồn & ghi nhận hiện trường",
      items: [
        "Điện áp lưới: U = 220V | CB tổng hiện tại: 20A (tương đương công suất tối đa P_max = 220 × 20 = 4.400W).",
        "Công thức kỹ thuật cơ bản: I = P / U (với P tính bằng Watt, U = 220V).",
        "Ghi chú hiện trường: Ổ cắm bàn là có vết chảy nhựa nhẹ; dây nguồn bàn là bị hở vỏ cách điện sát phích cắm; dây dẫn trục chính của xưởng là dây đồng tiết diện 2,5 mm² (chịu tải an toàn tối đa khoảng 20A – 22A).",
      ],
    },
    {
      type: "table",
      title: "Bảng thiết bị bật đồng thời lúc 13:30",
      headers: ["Nhóm thiết bị", "Số lượng", "Thông số ghi trên tem", "Lưu ý"],
      rows: [
        ["1. Máy may công nghiệp", "4 máy", "350 W / máy", "Chạy liên tục"],
        ["2. Bàn là hơi nước", "1 cái", "1,8 kW", "Cắm ở ổ bị chảy nhựa"],
        ["3. Điều hòa treo tường", "1 cái", "12.000 BTU — điện tiêu thụ 1.100 W", "Bật 24°C buổi trưa"],
        ["4. Đèn LED + Quạt cây", "8 đèn + 2 quạt", "Đèn 25 W/bóng; Quạt 50 W/cái", "Bật cả xưởng"],
      ],
    },
  ],
  steps: [
    {
      id: "step_1_total_power",
      order: 1,
      title: "Tính tổng công suất tiêu thụ điện",
      prompt:
        "Tính tổng công suất tiêu thụ điện thực tế (đơn vị: W) khi xưởng bật đồng loạt cả 4 nhóm thiết bị trên.",
      inputType: "number_calc",
      unit: "W",
      hint: "Đổi 1,8 kW sang W (1 kW = 1.000 W), nhân đúng số lượng từng loại và nhớ dùng công suất điện tiêu thụ (W) của điều hòa, không dùng chỉ số BTU.",
      modelAnswer: {
        summary: "Tổng công suất thực tế là 4.600 W (1.400 + 1.800 + 1.100 + 300).",
        exactValue: 4600,
        tolerance: 50,
        expertReasoning:
          "4 máy may = 1.400 W; 1 bàn là = 1.800 W; 1 điều hòa = 1.100 W; 8 đèn LED (200 W) + 2 quạt (100 W) = 300 W. Tổng = 4.600 W, vượt mức 4.400 W của CB 20A.",
        commonMistake:
          "Quên đổi 1,8 kW thành 1.800 W (cộng thành 1,8 hoặc 180), hoặc lấy 12.000 BTU đem cộng vào công suất điện.",
      },
    },
    {
      id: "step_2_total_current",
      order: 2,
      title: "Tính cường độ dòng điện qua CB tổng",
      prompt:
        "Từ tổng công suất vừa tính, tính tổng cường độ dòng điện chạy qua CB tổng theo công thức I = P / 220 (đơn vị: A, làm tròn 1 chữ số thập phân).",
      inputType: "number_calc",
      unit: "A",
      hint: "Lấy đáp số bước 1 chia cho 220. So sánh kết quả với mức 20 A của CB tổng.",
      modelAnswer: {
        summary:
          "Tổng dòng tải xấp xỉ 20,9 A, vượt ngưỡng định mức 20 A nên CB tổng tự ngắt để bảo vệ đường dây.",
        exactValue: 20.9,
        tolerance: 0.2,
        expertReasoning:
          "4.600 / 220 = 20,909 A. CB nhảy không phải vì 'CB bị hỏng', mà vì CB đang làm đúng nhiệm vụ cắt mạch khi quá tải (và có thể càng nhảy nhanh hơn do nhiệt tại ổ cắm bàn là lỏng/chảy nhựa).",
        commonMistake: "Nhầm công thức thành P × U hoặc làm tròn sai.",
      },
    },
    {
      id: "step_3_breaker_safety",
      order: 3,
      title: "Phản hồi yêu cầu thay CB 40A",
      prompt:
        "Bác Tám chủ xưởng nói: 'Thôi cháu bảo chú thay luôn cái CB tổng từ 20A lên 40A cho thoải mái, khỏi nhảy!' — Phản hồi nào đúng nguyên tắc kỹ thuật an toàn điện?",
      inputType: "single_choice",
      hint: "Đọc lại ghi chú hiện trường về tiết diện dây trục chính 2,5 mm² và vai trò thật sự của CB trong mạch điện.",
      options: [
        {
          id: "A",
          label: "Đồng ý thay CB 40A ngay vì CB lớn hơn thì sẽ không bị quá tải nữa.",
        },
        {
          id: "B",
          label: "Thay CB 32A cho vừa tầm, còn ổ cắm chảy nhựa quấn tạm băng keo dùng tiếp.",
        },
        {
          id: "C",
          label:
            "Từ chối thay CB 40A vì dây trục 2,5 mm² chỉ chịu khoảng 20–22A; nâng CB quá cỡ dây sẽ làm dây nóng chảy, gây cháy nổ trước khi CB kịp ngắt.",
        },
        {
          id: "D",
          label: "Giữ nguyên CB 20A và tháo bớt 2 bóng đèn LED là đủ an toàn.",
        },
      ],
      modelAnswer: {
        summary: "Không bao giờ nâng dòng CB vượt quá khả năng chịu tải của dây dẫn đang có.",
        exactValue: "C",
        expertReasoning:
          "CB sinh ra để bảo vệ dây dẫn, không phải để 'giữ điện khỏi tắt'. Nếu dây 2,5 mm² chịu tối đa 20–22A mà lắp CB 40A, khi dòng lên 30A dây sẽ nóng đỏ và cháy âm ỉ trong tường trong khi CB vẫn không nhảy.",
        commonMistake:
          "Chọn A hoặc B vì nghĩ thay CB to hơn là cách sửa nhanh nhất (đây cũng là lỗi nguy hiểm rất hay gặp ngoài đời).",
      },
    },
    {
      id: "step_4_safety_recommendation",
      order: 4,
      title: "Viết khuyến nghị kỹ thuật",
      prompt:
        "Viết phần Khuyến nghị kỹ thuật ngắn gọn trên phiếu kiểm tra gửi bác Tám gồm 2 phần: (1) Xử lý sự cố mất an toàn ngay lập tức và (2) Giải pháp để xưởng chạy không còn nhảy CB.",
      inputType: "short_text",
      minChars: 80,
      maxChars: 360,
      hint: "Đừng quên 2 lỗi vật lý ở bàn là (ổ cắm chảy nhựa, dây hở) và cách giảm tải trên đường dây cũ (tách nhánh riêng có dây lớn hơn cho bàn là/điều hòa, hoặc không bật đồng thời).",
      modelAnswer: {
        summary:
          "Ngừng dùng bàn là ngay để thay ổ cắm chảy nhựa và thay/bọc lại dây nguồn hở; giải quyết quá tải bằng cách tách riêng 1 đường dây tải lớn (kèm CB riêng) cho bàn là hoặc điều hòa, hoặc tạm thời không bật cùng lúc.",
        expertReasoning:
          "Người thợ kỹ thuật giỏi luôn tách bạch việc xử lý nguy cơ cháy giật tức thời với việc nâng cấp hệ thống bền vững.",
        commonMistake:
          "Chỉ viết cách giảm nhảy CB mà quên nhắc xử lý dây hở và ổ cắm chảy nhựa.",
        rubricChecks: [
          {
            id: "rc_physical_fix",
            label:
              "Đề cập rõ việc xử lý ngay sự cố nguy hiểm tại bàn là (thay ổ cắm chảy nhựa và sửa/thay dây nguồn hở vỏ).",
          },
          {
            id: "rc_load_solution",
            label:
              "Đưa ra giải pháp đúng kỹ thuật cho tình trạng quá tải (tách đường dây riêng + CB riêng cho bàn là/điều hòa HOẶC bố trí không bật đồng thời).",
          },
          {
            id: "rc_no_40a",
            label: "Không đề xuất thay CB tổng lên 40A trên nền dây cũ 2,5 mm².",
          },
        ],
      },
    },
  ],
  frictionPrompt:
    "Khi phải kiểm tra từng đơn vị kW/W/BTU, tính tải điện và giữ nguyên tắc an toàn khi từ chối yêu cầu thay CB 40A, em thấy thế nào?",
  frictionPolarChoices: {
    positiveLabel: "Thích soi số kỹ thuật & giữ an toàn điện",
    negativeLabel: "Thấy mệt đầu khi đổi đơn vị & từ chối khách",
  },
  postTaskLoop: {
    disconfirmationInsight:
      "Nếu em thấy khó chịu với việc soi từng con số thông số, đổi đơn vị và tính tải điện, việc biết trước điều này giúp em tiết kiệm rất nhiều thời gian chọn sai ngành kỹ thuật điện — em có thể thử nhóm thiên về giao tiếp hoặc sáng tạo xem có hợp nhịp hơn không.",
    microNextStep:
      "Trong 15 phút ở nhà (chỉ quan sát bằng mắt, không tháo lắp), đọc tem công suất (W hoặc kW) của 3 thiết bị điện gia dụng (ấm siêu tốc, nồi cơm điện, quạt) và thử tính xem ấm siêu tốc nhà mình ăn khoảng bao nhiêu Ampe (W / 220).",
    pathwayBridge: {
      vocationalPath:
        "Trung cấp Điện công nghiệp, Điện dân dụng, Cơ điện tử hoặc Kỹ thuật máy lạnh & điều hòa không khí — thực hành trực tiếp trên tủ điện, nhu cầu tuyển dụng tại xưởng/nhà máy và tự mở dịch vụ rất cao.",
      academicPath:
        "Ban Khoa học Tự nhiên (Toán – Lý), tiếp lên Cao đẳng/Đại học ngành Kỹ thuật Điện – Điện tử, Tự động hóa hoặc Cơ khí.",
      localJobExamples: [
        "Thợ điện dân dụng & lắp đặt điện mặt trời tại xã/huyện",
        "Kỹ thuật viên bảo trì điện – cơ điện tử tại xưởng sản xuất",
        "Sửa chữa thiết bị điện & xe điện",
      ],
      keyFoundationSkills: [
        "Đọc tem thông số & đổi đơn vị chính xác (kW ↔ W)",
        "Tính tải dòng điện I = P / U",
        "Tuân thủ nguyên tắc an toàn dây dẫn – CB",
      ],
    },
    parentSummarySnippet:
      "Hôm nay con đã thử vai kỹ thuật viên điện kiểm tra bảng tải một xưởng may gia đình hay bị nhảy cầu dao. Con tập tính công suất, cường độ dòng điện từ tem máy thật và hiểu vì sao không được tùy tiện thay cầu dao lớn hơn sức chịu của dây điện.",
  },
};

export const CAMP_BUDGET_TASK: ExplorationTask = {
  id: "task_kinh_doanh_du_toan_hoi_trai",
  version: 1,
  active: true,
  format: "deep",
  domainCode: "KINH_DOANH_DICH_VU",
  subDomainTag: "du_toan_tai_chinh_su_kien",
  track: "shared",
  estimatedMinutes: 12,
  title: "Chốt dự toán Hội trại 26/3 lớp 9A không vỡ quỹ",
  coreFriction:
    "Bóc tách chi phí ẩn trong báo giá (phí ship, điều kiện bán theo thùng), giữ kỷ luật quỹ dự phòng bắt buộc và chịu áp lực thuyết phục khi phải cắt giảm hạng mục 'đẹp mắt' mà bạn bè đang hào hứng đòi mua.",
  openingFraming:
    "Lớp 9A giao em làm thủ quỹ cho Hội trại 26/3 (36 bạn). Tổng quỹ lớp duyệt cứng là 1.500.000đ, không thu thêm phụ huynh. Cô chủ nhiệm yêu cầu bắt buộc giữ lại ít nhất 10% làm quỹ dự phòng phát sinh. Hiện có 2 nhà cung cấp gửi báo giá kèm mấy điều kiện nhỏ, còn nhóm trang trí thì đang đòi mua gói xịn 320.000đ. Em giúp lớp chốt phương án nhé — không chấm điểm, cứ cân đo như người làm tài chính thật.",
  safetyDisclaimer: null,
  scenarioIntro:
    "Em cần tính trần chi tiêu thực tế, so sánh chi phí tổng (đã gồm phí ship và số lượng tối thiểu) giữa Nhà cung cấp A và B cho 3 hạng mục bắt buộc, chọn gói trang trí phù hợp và viết lời giải trình thuyết phục nhóm trang trí.",
  contrastingDomainCodes: CONTRASTING_DOMAINS.KINH_DOANH_DICH_VU,
  dataBlocks: [
    {
      type: "rule_card",
      title: "Ràng buộc ngân sách lớp 9A (36 học sinh)",
      items: [
        "Tổng quỹ tối đa: 1.500k (1.500.000đ).",
        "Quỹ dự phòng bắt buộc: Tối thiểu 10% tổng quỹ (không được tiêu vào phần này trừ khi có sự cố ngoài dự kiến trong ngày trại).",
        "Phải mua đủ 4 hạng mục: Khung bạt trại (1 bộ), Nước uống (tối thiểu 36 chai), Đồ ăn trưa (36 suất), Trang trí (1 gói).",
      ],
    },
    {
      type: "table",
      title: "Bảng so sánh báo giá (đơn vị: nghìn đồng)",
      headers: ["Hạng mục", "Phương án NCC A", "Phương án NCC B"],
      rows: [
        [
          "1. Thuê khung & bạt trại",
          "480k (Lớp tự khiêng từ tiệm gần trường, phí ship 0k)",
          "450k + phí vận chuyển 2 chiều 60k",
        ],
        [
          "2. Nước uống (cần ≥ 36 chai)",
          "4,5k/chai, bán lẻ đúng 36 chai",
          "85k/thùng 24 chai (chỉ bán nguyên thùng, không xé lẻ)",
        ],
        [
          "3. Đồ ăn trưa (36 suất)",
          "15k/suất (miễn phí giao tận cổng trường)",
          "14k/suất + phí giao hàng 50k",
        ],
        [
          "4. Vật liệu trang trí",
          "Gói Cơ bản: 150k (giấy màu, dây thừng, băng keo)",
          "Gói Nâng cao: 320k (thêm đèn LED nháy & bóng bay jumbo)",
        ],
      ],
    },
  ],
  steps: [
    {
      id: "step_1_ceiling",
      order: 1,
      title: "Tính trần chi tiêu sau quỹ dự phòng",
      prompt:
        "Sau khi tách riêng 10% quỹ dự phòng bắt buộc từ tổng quỹ 1.500 nghìn đồng, trần chi tiêu tối đa cho cả 4 hạng mục là bao nhiêu? (Đơn vị: nghìn đồng).",
      inputType: "number_calc",
      unit: "k",
      hint: "Tính 10% của 1.500, rồi lấy 1.500 trừ đi phần dự phòng đó.",
      modelAnswer: {
        summary: "Quỹ dự phòng 10% là 150k, nên trần chi tiêu tối đa là 1.350k.",
        exactValue: 1350,
        tolerance: 0,
        expertReasoning:
          "Trong tài chính dự án, quỹ dự phòng (contingency reserve) không phải tiền thừa để tiêu nốt; đó là lớp đệm bắt buộc khi trời mưa cần mua thêm áo mưa/dây chằng hoặc phát sinh chi phí đột xuất.",
        commonMistake:
          "Nhập 150 (chỉ tính phần dự phòng mà quên trừ khỏi 1.500) hoặc dùng cả 1.500 làm trần chi.",
      },
    },
    {
      id: "step_2_best_quotes",
      order: 2,
      title: "Chọn 3 báo giá tối ưu chi phí thực tế",
      prompt:
        "Chọn 3 phương án tối ưu tổng chi phí thực tế (đã cộng mọi phí ẩn và điều kiện mua tối thiểu) cho 3 hạng mục đầu tiên.",
      inputType: "multi_select",
      hint: "Hãy tính tổng tiền cuối cùng phải trả (Total Landed Cost) cho từng phương án thay vì nhìn vào đơn giá niêm yết đầu dòng.",
      options: [
        { id: "A", label: "Khung trại NCC A (480k)" },
        { id: "B", label: "Khung trại NCC B (450k + ship)" },
        { id: "C", label: "Nước uống NCC A (36 chai lẻ)" },
        { id: "D", label: "Nước uống NCC B (mua theo thùng 24 chai)" },
        { id: "E", label: "Đồ ăn trưa NCC A (15k/suất, freeship)" },
        { id: "F", label: "Đồ ăn trưa NCC B (14k/suất + ship)" },
      ],
      modelAnswer: {
        summary:
          "Cả 3 hạng mục đều tối ưu ở NCC A: Khung trại 480k (rẻ hơn 510k), Nước 162k (rẻ hơn 2 thùng 170k), Đồ ăn 540k (rẻ hơn 504 + 50 = 554k).",
        exactValue: ["A", "C", "E"],
        expertReasoning:
          "Người làm thu mua (procurement) luôn so sánh tổng chi phí đến tay (Total Landed Cost), không bao giờ bị hấp dẫn bởi đơn giá gốc rẻ hơn nhưng gài phí vận chuyển hoặc định mức mua dư (MOQ).",
        commonMistake:
          "Chọn B, D hoặc F vì chỉ nhìn lướt số 450k, 85k/thùng và 14k/suất.",
      },
    },
    {
      id: "step_3_total_cost",
      order: 3,
      title: "Chốt tổng chi phí dự kiến",
      prompt:
        "Nếu chọn 3 phương án tối ưu ở Bước 2 kèm Gói trang trí Cơ bản (150 nghìn đồng), tổng chi phí dự kiến của lớp 9A là bao nhiêu? (Đơn vị: nghìn đồng).",
      inputType: "number_calc",
      unit: "k",
      hint: "Cộng tổng tiền của 3 phương án tối ưu vừa chọn với 150. Kiểm tra xem con số đó có nhỏ hơn trần 1.350 không.",
      modelAnswer: {
        summary:
          "Tổng chi phí dự kiến là 1.332k, giữ lại được 168k (11,2%) làm quỹ dự phòng — đạt chuẩn an toàn.",
        exactValue: 1332,
        tolerance: 0,
        expertReasoning:
          "480 + 162 + 540 + 150 = 1.332k. Khoản dư 18k so với trần 1.350k cộng với 150k dự phòng giúp lớp hoàn toàn chủ động. Nếu chọn Gói Nâng cao (320k), tổng sẽ vọt lên 1.502k, âm luôn quỹ!",
        commonMistake: "Tính sai 36 × 4,5 = 162 hoặc quên cộng gói trang trí 150k.",
      },
    },
    {
      id: "step_4_budget_message",
      order: 4,
      title: "Giải trình giữ quỹ an toàn",
      prompt:
        "Nhóm trang trí nhắn tin phản đối: 'Mỗi năm mới cắm trại một lần, mua Gói Nâng cao 320k đi cho trại lớp mình chụp ảnh đẹp nhất khối!' — Hãy viết tin nhắn giải trình gửi nhóm lớp để giữ phương án dự toán an toàn mà không gây căng thẳng.",
      inputType: "short_text",
      minChars: 80,
      maxChars: 360,
      hint: "Nêu con số cụ thể nếu chọn Gói Nâng cao thì tổng tiền sẽ đội lên bao nhiêu (vượt trần/vỡ quỹ), giải thích vì sao cần quỹ dự phòng 10%, và gợi ý 1 cách làm đẹp trại không tốn thêm tiền.",
      modelAnswer: {
        summary:
          "Cảm ơn nhóm trang trí đã rất nhiệt tình làm trại đẹp cho lớp. Tuy nhiên nếu chọn Gói 320k thì tổng chi sẽ lên 1.502k — vượt luôn quỹ 1.500k và mất sạch 150k dự phòng phòng lúc trời mưa hay phát sinh. Mình chốt Gói Cơ bản 150k, phần đèn và phụ kiện mình cùng mượn dây đèn từ nhà hoặc làm đồ tái chế nhé!",
        expertReasoning:
          "Làm tài chính giỏi không phải là 'kẻ chỉ biết nói không', mà là người dùng số liệu minh bạch để cả nhóm cùng thấy giới hạn và tìm phương án thay thế khả thi.",
        commonMistake:
          "Nói gay gắt kiểu 'Không có tiền đâu, đừng đòi hỏi' hoặc quên đưa con số chứng minh cụ thể.",
        rubricChecks: [
          {
            id: "rc_numbers",
            label:
              "Đưa ra con số cụ thể chứng minh Gói Nâng cao 320k sẽ làm vỡ ngân sách/mất quỹ dự phòng (tổng 1.502k hoặc vượt trần 152k/170k).",
          },
          {
            id: "rc_reserve",
            label:
              "Giải thích ngắn gọn ý nghĩa của quỹ dự phòng 10% (150k) cho sự cố phát sinh.",
          },
          {
            id: "rc_alt",
            label:
              "Đề xuất ít nhất 1 giải pháp thay thế ít/không tốn tiền để vẫn trang trí đẹp (mượn đồ, làm thủ công tái chế, tận dụng sẵn có).",
          },
          {
            id: "rc_tone",
            label: "Giọng điệu tôn trọng, xây dựng, không chỉ trích nhóm trang trí.",
          },
        ],
      },
    },
  ],
  frictionPrompt:
    "Khi phải tính toán bóc phí ẩn, giữ quỹ dự phòng 10% và giải thích khi từ chối đề xuất vượt ngân sách của các bạn, em thấy thế nào?",
  frictionPolarChoices: {
    positiveLabel: "Thích cân tiền & giữ ngân sách có lãi",
    negativeLabel: "Thấy mệt khi soi phí ẩn & từ chối chi đẹp",
  },
  postTaskLoop: {
    disconfirmationInsight:
      "Nếu em cảm thấy áp lực hoặc khó chịu khi phải cân đong từng vài nghìn đồng và đứng ra 'giữ chặt hầu bao' trước mong muốn của tập thể, nhận ra điều này sớm giúp em hiểu bản chất thật của nghề tài chính – thu mua không chỉ là kiếm tiền mà là kỷ luật với giới hạn.",
    microNextStep:
      "Trong 20 phút tuần này, xin bố mẹ cho xem 1 hóa đơn đi chợ/siêu thị hoặc thử lập danh sách mua 5 món đồ dùng học tập trong ngân sách 150.000đ có chừa lại 15.000đ dự phòng.",
    pathwayBridge: {
      vocationalPath:
        "Trung cấp Kế toán doanh nghiệp, Quản trị bán hàng, Du lịch – Lễ tân, Logistics – Kho vận hoặc Thương mại điện tử — nắm vững chứng từ, báo giá, sổ sách và vận hành thực tế.",
      academicPath:
        "Ban Khoa học Tự nhiên hoặc tổ hợp Toán – Anh – Kinh tế & Pháp luật, tiếp lên Đại học ngành Tài chính – Ngân hàng, Kế toán – Kiểm toán, Quản trị kinh doanh hoặc Kinh tế nông nghiệp.",
      localJobExamples: [
        "Kế toán hợp tác xã hoặc hộ kinh doanh đặc sản",
        "Nhân viên thu mua / quản lý kho hàng nông sản",
        "Điều phối sự kiện – du lịch cộng đồng địa phương",
      ],
      keyFoundationSkills: [
        "Bóc tách tổng chi phí thực tế (kể cả phí ẩn)",
        "Kỷ luật giữ quỹ dự phòng bắt buộc",
        "Thuyết minh tài chính bằng số liệu minh bạch",
      ],
    },
    parentSummarySnippet:
      "Hôm nay con đã thử vai thủ quỹ lập dự toán hội trại 1,5 triệu đồng cho cả lớp, tập so sánh báo giá có phí ẩn và bảo vệ quỹ dự phòng 10%. Con hiểu nghề tài chính – kinh doanh cần tính tổng chi phí thực tế chứ không chỉ nhìn giá rẻ bề ngoài.",
  },
};

export const FLYER_PRINT_TASK: ExplorationTask = {
  id: "task_nghe_thuat_to_roi_den_trang",
  version: 1,
  active: true,
  format: "deep",
  domainCode: "NGHE_THUAT_SANG_TAO",
  subDomainTag: "thiet_ke_truyen_thong_in_an",
  track: "shared",
  estimatedMinutes: 12,
  title: "Cứu bản nháp tờ rơi Ngày hội Đổi sách in photocopy",
  coreFriction:
    "Thiết kế thật không phải vẽ theo sở thích cá nhân, mà phải đối chiếu thông tin mâu thuẫn từ nhiều phía, mạnh tay cắt bỏ chữ thừa, xử lý giới hạn vật lý khắt khe (in photocopy đen trắng giá rẻ) và phác thảo bố cục phân cấp thị giác rõ ràng ra giấy trước khi làm đẹp.",
  openingFraming:
    "Em nhận giúp CLB Sách sửa gấp tờ rơi khổ A4 cho Ngày hội Đổi sách cũ nhé! CLB gửi sẵn một bản nháp nhưng Cô Tổng phụ trách vừa nhắn tin đổi lịch và nhắc phải in máy photocopy đen trắng cho tiết kiệm (200 tờ). Em giúp kiểm tra lỗi, sắp lại thứ tự nổi bật, vẽ nháp khung bố cục ra giấy rồi chốt lại nội dung gọn nhất. Không cần vẽ đẹp, không chấm điểm — mình đang thử quy trình của người làm thiết kế truyền thông thật.",
  safetyDisclaimer: null,
  scenarioIntro:
    "Em có 2 tài liệu đối chiếu: Bản nháp cũ của CLB Sách và Tin nhắn chốt mới nhất của Cô Tổng phụ trách. Tờ rơi sẽ dán ở bảng tin trường và phát tay nên người đi qua cách 2 mét phải đọc được ngay thông tin quan trọng nhất trên bản photo đen trắng.",
  contrastingDomainCodes: CONTRASTING_DOMAINS.NGHE_THUAT_SANG_TAO,
  dataBlocks: [
    {
      type: "rule_card",
      title: "Bản nháp cũ của CLB Sách",
      items: [
        "Tiêu đề: 'NGÀY HỘI GIAO LƯU VĂN HÓA ĐỌC VÀ CHIA SẺ TRI THỨC XANH NĂM 2026'",
        "Thời gian: 7:30 sáng Thứ Bảy, 18/04 | Địa điểm: Thư viện tầng 2",
        "Thiết kế nền: Dùng ảnh chụp kệ sách nhiều màu sắc làm nền kín trang, đặt chữ màu vàng nhạt đè lên ảnh.",
        "Nội dung phụ: Chèn 5 câu danh ngôn về sách + danh sách đầy đủ họ tên 12 thành viên CLB + không ghi cách đổi sách.",
      ],
    },
    {
      type: "callout",
      tone: "info",
      title: "Tin nhắn chốt mới nhất của Cô Tổng phụ trách",
      body: "Em sửa gấp giúp cô nhé: trường vừa đổi lịch sang 8:00 sáng Chủ Nhật, 19/04 vì Thứ Bảy khối 9 thi thử. Địa điểm chuyển xuống Sân trường khu A cho thoáng. Nhớ ghi thật rõ thể lệ: 1 cuốn sách/truyện còn nguyên bìa = 1 phiếu đổi sách. Trường in máy photo đen trắng (300đ/tờ) nên đừng để nền ảnh tối hay chữ màu nhạt nhé, nhìn từ xa 2m phải đọc được ngay Tên sự kiện – Thời gian – Địa điểm – Thể lệ. Cắt bớt chữ thừa cho thoáng!",
    },
  ],
  steps: [
    {
      id: "step_1_critical_bugs",
      order: 1,
      title: "Bắt 3 lỗi chí mạng của bản nháp",
      prompt:
        "Chọn 3 lỗi nghiêm trọng nhất khiến bản nháp cũ thất bại nếu đem đi in photocopy đen trắng ngay bây giờ.",
      inputType: "multi_select",
      hint: "Đối chiếu yêu cầu thực tế của máy photocopy đen trắng và tin nhắn chốt của Cô Tổng phụ trách.",
      options: [
        {
          id: "A",
          label: "Thông tin thời gian và địa điểm bị cũ, sai lệch so với tin nhắn mới nhất của cô",
        },
        {
          id: "B",
          label: "Dùng nền ảnh nhiều màu và chữ vàng nhạt sẽ bị bệt tối, mất chữ khi photo đen trắng",
        },
        { id: "C", label: "Không dùng phông chữ nghệ thuật uốn lượn cho tiêu đề" },
        {
          id: "D",
          label: "Nhồi quá nhiều chữ thừa (5 danh ngôn, 12 tên thành viên) nhưng lại thiếu thể lệ đổi sách",
        },
        { id: "E", label: "Tờ rơi làm theo khổ A4 thay vì khổ A0" },
      ],
      modelAnswer: {
        summary:
          "Ba lỗi chí mạng là sai thông tin lịch/địa điểm, mất tương phản khi in đen trắng và nhồi chữ thừa thiếu thông tin cốt lõi.",
        exactValue: ["A", "B", "D"],
        expertReasoning:
          "Thiết kế truyền thông là giải quyết vấn đề truyền đạt thông tin dưới ràng buộc thực tế (ngân sách photo 300đ/tờ). Phông chữ uốn lượn (C) thực chất còn làm khó đọc từ xa 2m, còn khổ A4 (E) là yêu cầu cố định để phát tay.",
        commonMistake:
          "Tưởng thiết kế đẹp là phải thêm chữ nghệ thuật cầu kỳ (chọn C) hoặc bỏ qua độ tương phản khi in đen trắng (B).",
      },
    },
    {
      id: "step_2_visual_hierarchy",
      order: 2,
      title: "Sắp xếp phân cấp thị giác",
      prompt:
        "Sắp xếp thứ tự phân cấp thị giác (từ cỡ chữ to & nổi bật nhất [1] đến nhỏ nhất ở chân trang [4]) để học sinh đứng cách 2m đọc được ngay.",
      inputType: "ordered_list",
      hint: "Mắt người đọc tờ rơi theo trình tự: Sự kiện gì? → Khi nào, ở đâu? → Tham gia thế nào? → Hỏi ai nếu cần?",
      options: [
        { id: "o_rules", label: "Thể lệ tham gia (1 sách nguyên bìa = 1 phiếu đổi)" },
        { id: "o_contact", label: "Thông tin liên hệ CLB Sách ở chân trang" },
        { id: "o_title", label: "Tên sự kiện rút gọn (VD: NGÀY HỘI ĐỔI SÁCH CŨ)" },
        { id: "o_time_place", label: "Thời gian & Địa điểm (8:00 CN 19/04 – Sân khu A)" },
      ],
      modelAnswer: {
        summary:
          "Phân cấp thị giác theo 4 tầng rõ ràng: Tiêu đề thu hút → Thời gian/Địa điểm → Cách tham gia → Thông tin liên hệ.",
        exactValue: ["o_title", "o_time_place", "o_rules", "o_contact"],
        expertReasoning:
          "Quy tắc 3 giây của ấn phẩm dán bảng tin: nếu mọi dòng đều to bằng nhau thì không có gì nổi bật.",
        commonMistake:
          "Đưa thể lệ lên trên cả thời gian/địa điểm, hoặc giữ nguyên tiêu đề dài 15 chữ không đọc nổi từ xa.",
      },
    },
    {
      id: "step_3_paper_wireframe",
      order: 3,
      title: "Phác thảo khung bố cục trên giấy",
      prompt:
        "Lấy 1 tờ giấy nháp và bút vẽ nhanh khung bố cục (wireframe) tờ rơi A4 trong ít nhất 60 giây: chia 4 vùng nội dung theo thứ tự Bước 2 (chỉ vẽ khung & nhãn cỡ chữ LỚN/VỪA/NHỎ), giữ nền trắng chừa 20–30% khoảng trắng, đóng khung đậm cho ô Thể lệ đổi sách.",
      inputType: "offline_paper_confirm",
      minPaperConfirmSec: 60,
      hint: "Trong thiết kế, phác thảo khung bằng bút chì/bút bi trên giấy giúp kiểm tra sự cân đối trước khi mở máy tính.",
      modelAnswer: {
        summary:
          "Bản phác thảo giấy có cấu trúc 4 vùng rõ ràng, nền trắng thoáng, nhấn mạnh được ô thể lệ và phân biệt được cỡ chữ Lớn/Vừa/Nhỏ.",
        expertReasoning:
          "Nhà thiết kế chuyên nghiệp luôn vẽ thumbnail wireframe ra giấy 1–2 phút trước khi đụng phần mềm để tránh sa đà chỉnh màu mà hỏng bố cục.",
        commonMistake:
          "Cố vẽ chi tiết trang trí rườm rà kín cả trang giấy, không còn khoảng trắng thở cho mắt.",
        rubricChecks: [
          {
            id: "rc_zones",
            label: "Bản phác thảo chia rõ ít nhất 3–4 vùng thông tin theo thứ tự ưu tiên từ trên xuống.",
          },
          {
            id: "rc_whitespace",
            label: "Có ghi chú phân biệt cỡ chữ (Lớn / Vừa / Nhỏ) và chừa khoảng trắng thoáng (không kín đặc).",
          },
          {
            id: "rc_contrast",
            label:
              "Không vẽ nền tối đè lên chữ; có tạo điểm nhấn khung viền đơn giản cho phần Thời gian/Địa điểm hoặc Thể lệ.",
          },
        ],
      },
    },
    {
      id: "step_4_final_copy",
      order: 4,
      title: "Chốt nội dung chữ cuối cùng",
      prompt:
        "Viết trọn vẹn phần nội dung chữ cuối cùng (final copy) sẽ đưa lên tờ rơi A4 — ngắn gọn, hấp dẫn, đã cắt bỏ chữ thừa và cập nhật đúng 100% thông tin mới của Cô Tổng phụ trách.",
      inputType: "short_text",
      minChars: 80,
      maxChars: 360,
      hint: "Kiểm tra lại 4 thông tin bắt buộc: Tên sự kiện ngắn gọn, 8:00 Chủ Nhật 19/04, Sân trường khu A, và 1 sách/truyện còn nguyên bìa = 1 phiếu đổi.",
      modelAnswer: {
        summary:
          "NGÀY HỘI ĐỔI SÁCH CŨ\nThời gian: 8:00 sáng Chủ Nhật, 19/04\nĐịa điểm: Sân trường khu A\nThể lệ: 1 cuốn sách/truyện còn nguyên bìa = 1 phiếu đổi sách.\nLiên hệ: CLB Sách trường THCS.",
        expertReasoning:
          "Viết chữ cho thiết kế (UX/Print Copywriting) khó ở chỗ viết ít mà đủ, cắt sạch danh ngôn rườm rà nhưng vẫn khiến học sinh muốn mang sách đến đổi.",
        commonMistake:
          "Quên sửa Thứ Bảy 18/04 hoặc Thư viện tầng 2 từ bản nháp cũ, hoặc vẫn giữ tiêu đề dài lê thê.",
        rubricChecks: [
          {
            id: "rc_schedule",
            label: "Cập nhật đúng thời gian mới (8:00, Chủ Nhật 19/04) và địa điểm mới (Sân trường khu A).",
          },
          {
            id: "rc_rule",
            label: "Ghi rõ thể lệ (1 sách/truyện còn nguyên bìa = 1 phiếu đổi).",
          },
          {
            id: "rc_concise",
            label:
              "Tên sự kiện ngắn gọn (≤ 8 từ) và đã cắt bỏ 5 câu danh ngôn + danh sách 12 thành viên.",
          },
          {
            id: "rc_layout",
            label: "Trình bày tách dòng rõ ràng, sẵn sàng để đổ vào khung thiết kế A4.",
          },
        ],
      },
    },
  ],
  frictionPrompt:
    "Khi phải đối chiếu lịch sai, cắt bỏ chữ thừa theo giới hạn in đen trắng và phác thảo khung bố cục ra giấy, em thấy thế nào?",
  frictionPolarChoices: {
    positiveLabel: "Thích sắp bố cục rõ ràng trong giới hạn hẹp",
    negativeLabel: "Thấy gò bó khi phải cắt chữ & sửa lỗi chi tiết",
  },
  postTaskLoop: {
    disconfirmationInsight:
      "Nếu em thấy gò bó khi phải cắt gọt ý tưởng theo yêu cầu của người đặt hàng và giới hạn in ấn rẻ tiền, điều đó cho thấy sự khác biệt lớn giữa 'vẽ tự do theo cảm hứng' và 'thiết kế thương mại/truyền thông' — biết sớm giúp em chọn đúng hướng mỹ thuật tự do hay truyền thông ứng dụng.",
    microNextStep:
      "Trong 15 phút, chụp hoặc nhìn lại 1 tấm áp-phích/thông báo ở bảng tin trường hoặc khu phố, thử chỉ ra 1 điểm khiến em đọc rất nhanh và 1 điểm khiến mắt bị rối.",
    pathwayBridge: {
      vocationalPath:
        "Trung cấp/Cao đẳng 9+ ngành Thiết kế đồ họa, Truyền thông đa phương tiện, Kỹ thuật âm thanh – ánh sáng, Thiết kế bao bì – in ấn.",
      academicPath:
        "Học THPT kết hợp luyện vẽ/tư duy thị giác, hướng tới Đại học ngành Thiết kế đồ họa, Truyền thông đa phương tiện, Marketing sáng tạo hoặc Thiết kế công nghiệp.",
      localJobExamples: [
        "Kỹ thuật viên thiết kế & in ấn tại địa phương",
        "Quay dựng video / thiết kế truyền thông cho đặc sản, du lịch xã",
        "Kỹ thuật sân khấu – sự kiện & âm thanh ánh sáng",
      ],
      keyFoundationSkills: [
        "Kiểm tra tương phản & giới hạn in ấn thực tế",
        "Sắp xếp phân cấp thị giác rõ ràng",
        "Biên tập nội dung ngắn gọn đúng thông tin",
      ],
    },
    parentSummarySnippet:
      "Hôm nay con vừa thử vai người thiết kế truyền thông sửa một bản tờ rơi sự kiện trường bị sai lịch và khó đọc khi in đen trắng. Con tập cắt chữ thừa, phác thảo bố cục ra giấy và hiểu thiết kế chuyên nghiệp trước hết là giúp người xem đọc hiểu nhanh trong giới hạn chi phí thật.",
  },
};

export const COURT_MEDIATION_TASK: ExplorationTask = {
  id: "task_xa_hoi_hoa_giai_san",
  version: 1,
  active: true,
  format: "deep",
  domainCode: "XA_HOI_GIAO_DUC_NHAN_VAN",
  subDomainTag: "dieu_phoi_giai_quyet_xung_dot",
  track: "academic_only",
  estimatedMinutes: 10,
  title: "Gỡ mâu thuẫn tranh sân giữa đội bóng 9B và nhóm nhảy 8A",
  coreFriction:
    "Đứng giữa hai nhóm đang nóng nảy và công kích nhau, không thiên vị bạn cùng khối, kiên nhẫn tách sự thật (nội quy & sổ đăng ký) khỏi cảm xúc tự ái để tìm phương án cùng thắng.",
  openingFraming:
    "Em ơi, cô chủ nhiệm đang bận họp phụ huynh gấp. Ngoài sân đa năng đội bóng lớp 9B với nhóm tập nhảy lớp 8A đang to tiếng tranh nhau sân khung 16:30–17:30. Em là Liên đội phó, giúp cô xem lại sổ trực và tin nhắn hai bên rồi ra điều phối hạ nhiệt giúp cô nhé. Không có đáp án kiểu 'phạt ai', mình chỉ tập cách người làm giáo dục và công tác xã hội tháo gỡ xung đột thật.",
  safetyDisclaimer: null,
  scenarioIntro:
    "Chiều Thứ Tư lúc 16:25, cả hai nhóm đã có mặt ngoài sân đa năng và nhắn tin phản ánh gay gắt vào nhóm trực tuần. Em cần đối chiếu nội quy trường với lời trình bày của hai nhóm, sắp xếp thứ tự xử lý, chọn phương án chia sân hợp lý và viết tin nhắn chốt lịch giữ hòa khí.",
  contrastingDomainCodes: CONTRASTING_DOMAINS.XA_HOI_GIAO_DUC_NHAN_VAN,
  dataBlocks: [
    {
      type: "rule_card",
      title: "Nội quy sử dụng sân đa năng & Sổ bác bảo vệ",
      items: [
        "Sân đa năng chia thành 2 nửa tách biệt: Nửa A (có 2 khung thành đá bóng) và Nửa B (mặt sân phẳng sát khán đài, có ổ cắm loa).",
        "Quy tắc ưu tiên 16:30–17:30: (1) Ưu tiên nhóm chuẩn bị sự kiện/cuộc thi cấp trường diễn ra trong vòng 7 ngày; (2) Phải ghi tên vào sổ bác bảo vệ trước ít nhất 1 ngày (thói quen đá miệng không có hiệu lực ưu tiên).",
        "Sổ bác bảo vệ tuần này: Thứ Tư 16:30–17:30 chỉ có duy nhất dòng đăng ký của Nhóm nhảy lớp 8A (ghi từ Thứ Hai).",
      ],
    },
    {
      type: "callout",
      tone: "warning",
      title: "Tin nhắn của Minh (Đội trưởng bóng đá lớp 9B)",
      body: "Bọn anh lớp 9B đá khung 16:30 Thứ Tư suốt 2 tháng nay rồi! Hôm nay bọn anh hẹn đá giao hữu với lớp 9C, mấy em lớp 8A tự nhiên kéo ra chiếm sân bật loa ầm ĩ, quá thiếu tôn trọng anh chị khối trên!",
    },
    {
      type: "callout",
      tone: "info",
      title: "Tin nhắn của Vy (Trưởng nhóm nhảy lớp 8A)",
      body: "Anh ơi, nhóm em 12 bạn sắp thi đồng diễn cấp trường vào sáng Thứ Sáu tuần này (còn 2 ngày nữa). Em đã ghi sổ bác bảo vệ từ Thứ Hai rồi. Thực ra nhóm em chỉ cần Nửa B gần khán đài thôi, nhưng mấy anh 9B nói nặng lời quá nên bọn em không nhường nữa, bọn em đăng ký rồi thì giữ cả sân!",
    },
  ],
  steps: [
    {
      id: "step_1_root_cause",
      order: 1,
      title: "Nhận định khách quan nguyên nhân",
      prompt:
        "Đâu là nhận định khách quan và đầy đủ nhất về nguyên nhân cốt lõi của mâu thuẫn này?",
      inputType: "single_choice",
      hint: "Tách riêng 2 lớp: (1) Ai đúng theo sổ đăng ký và nội quy? (2) Cảm xúc đang làm hai bên bỏ lỡ cơ hội thỏa hiệp nào?",
      options: [
        {
          id: "A",
          label: "Lỗi hoàn toàn do lớp 8A tự ý chiếm sân quen của anh chị lớp 9B.",
        },
        {
          id: "B",
          label: "Lỗi hoàn toàn do lớp 9B vô ý thức, cần lập biên bản kỷ luật báo ban giám hiệu ngay.",
        },
        {
          id: "C",
          label:
            "Lớp 8A đúng quy định đăng ký và có lịch thi cấp trường trong 2 ngày tới, còn lớp 9B dựa vào thói quen cũ chưa ghi sổ; hai bên đều đang căng thẳng cảm xúc nên bỏ qua khả năng chia sẻ không gian.",
        },
        {
          id: "D",
          label: "Do bác bảo vệ không thông báo cho lớp 9B nên nên hủy lịch của cả hai nhóm.",
        },
      ],
      modelAnswer: {
        summary:
          "Nhóm 8A đúng quy định và có nhu cầu gấp, nhóm 9B quen lịch cũ chưa ghi sổ, nhưng xung đột bùng lên vì cảm xúc tự ái che lấp nhu cầu thật.",
        exactValue: "C",
        expertReasoning:
          "Trong công tác xã hội và điều phối giáo dục, phân biệt Lập trường ('Tôi giữ cả sân!') với Nhu cầu thật ('Tôi chỉ cần Nửa B tập thi Thứ Sáu') là chìa khóa mở nút thắt.",
        commonMistake:
          "Chọn B (muốn phạt ngay cho xong chuyện) hoặc chọn A (nghiêng theo thói quen 'anh chị khối trên').",
      },
    },
    {
      id: "step_2_mediation_order",
      order: 2,
      title: "Sắp xếp trình tự điều phối",
      prompt:
        "Sắp xếp 4 bước điều phối trực tiếp theo trình tự chuyên nghiệp nhất để hạ nhiệt xung đột.",
      inputType: "ordered_list",
      hint: "Nếu chưa hạ nhiệt cảm xúc mà đã đem nội quy ra 'phán xử', bên bị thiệt sẽ càng nổi nóng và chống đối.",
      options: [
        {
          id: "s_rules",
          label: "Đối chiếu công khai sổ bác bảo vệ và nội quy ưu tiên của trường",
        },
        {
          id: "s_agree",
          label: "Đề xuất phương án chia sân/giờ cụ thể và chốt cam kết an toàn",
        },
        {
          id: "s_cool",
          label: "Mời đại diện 2 nhóm tách ra góc yên tĩnh, tạm dừng tranh cãi",
        },
        {
          id: "s_listen",
          label: "Lắng nghe và nhắc lại nhu cầu chính đáng của từng bên (thi cấp trường vs đá giao hữu)",
        },
      ],
      modelAnswer: {
        summary:
          "Hạ nhiệt trước → Ghi nhận nhu cầu → Đối chiếu tiêu chuẩn khách quan → Thống nhất giải pháp.",
        exactValue: ["s_cool", "s_listen", "s_rules", "s_agree"],
        expertReasoning:
          "Khi đám đông đang ồn ào, cái tôi rất lớn. Tách đại diện ra nghe trước giúp hai bên cảm thấy được tôn trọng, từ đó mới chịu tiếp nhận quy định khách quan.",
        commonMistake:
          "Đưa bước đối chiếu nội quy lên đầu tiên như một 'quan tòa', khiến bên sai thủ tục thấy bị bẽ mặt trước đàn em.",
      },
    },
    {
      id: "step_3_fair_plan",
      order: 3,
      title: "Chọn phương án chia sân khả thi",
      prompt:
        "Dựa trên nhu cầu thật của hai nhóm và cấu trúc sân đa năng, phương án nào công bằng và khả thi nhất ngay chiều nay?",
      inputType: "single_choice",
      hint: "Đọc lại câu nói thật của Vy (8A) về diện tích nhóm cần, đồng thời đảm bảo an toàn khi đá bóng cạnh nhóm đang tập nhảy.",
      options: [
        {
          id: "A",
          label: "Yêu cầu lớp 9B giải tán về nhà, giao toàn bộ sân (cả Nửa A và Nửa B) cho lớp 8A.",
        },
        {
          id: "B",
          label: "Chia đôi thời gian: mỗi bên dùng 30 phút rồi đổi lượt.",
        },
        {
          id: "C",
          label:
            "Ưu tiên lớp 8A dùng đúng Nửa B (có ổ cắm loa) suốt 16:30–17:30 theo sổ đăng ký; lớp 9B có thể tập chuyền/đá nhẹ ở Nửa A với cam kết giữ khoảng cách an toàn không sút sang Nửa B (hoặc hẹn đá giao hữu sau 17:30 / ngày khác sau khi ghi sổ).",
        },
        {
          id: "D",
          label: "Oẳn tù tì giữa hai đội trưởng để chọn đội dùng sân.",
        },
      ],
      modelAnswer: {
        summary:
          "Bảo vệ đúng quyền ưu tiên của 8A ở Nửa B theo sổ đăng ký, đồng thời mở lối cho 9B tập nhẹ ở Nửa A có cam kết an toàn (hoặc đổi lịch đá giao hữu chính thức).",
        exactValue: "C",
        expertReasoning:
          "Đáp ứng đủ 100% nhu cầu cốt lõi của 8A (tập liền mạch 60 phút có loa), giữ thể diện cho 9B không phải ra về tay trắng, và xử lý rủi ro bóng bay trúng loa/người.",
        commonMistake:
          "Chọn B (chia 30 phút làm cả hai đều dở dang) hoặc chọn A (đẩy mâu thuẫn hai khối nặng thêm).",
      },
    },
    {
      id: "step_4_closing_message",
      order: 4,
      title: "Viết tin nhắn chốt lịch giữ hòa khí",
      prompt:
        "Viết một tin nhắn ngắn gửi vào nhóm chung của hai đại diện (Minh 9B và Vy 8A) để chốt phương án vừa chọn. Yêu cầu: công nhận nhu cầu của cả hai bên, nêu rõ căn cứ sổ đăng ký và chốt thỏa thuận an toàn cụ thể.",
      inputType: "short_text",
      minChars: 90,
      maxChars: 380,
      hint: "Dùng ngôn ngữ trung lập (tránh từ 'sai', 'ích kỷ', 'vô ý thức'), ghi rõ khung giờ, khu vực Nửa A / Nửa B và nhắc khéo cách ghi sổ bác bảo vệ cho tuần sau.",
      modelAnswer: {
        summary:
          "Cảm ơn Minh (9B) và Vy (8A) đã hợp tác trao đổi. Cả hai nhóm đều có lịch tập rất đáng quý (8A thi đồng diễn Thứ Sáu, 9B muốn tập giao hữu). Theo sổ bác bảo vệ và nội quy ưu tiên sự kiện cấp trường, chiều nay 16:30–17:30 nhóm 8A dùng Nửa B (có ổ cắm loa). Đội 9B có thể tập chuyền nhẹ ở Nửa A, tránh sút bóng sang Nửa B để đảm bảo an toàn, hoặc dời trận giao hữu sau 17:30. Từ tuần sau các bạn nhớ ghi sổ trước 1 ngày nhé!",
        expertReasoning:
          "Một tin nhắn hòa giải tốt phải đóng vai trò 'biên bản mềm': rõ ràng về không gian/giờ giấc để không ai hiểu lầm lại, nhưng ấm áp để hai lớp vẫn nhìn mặt nhau vui vẻ ngày mai.",
        commonMistake:
          "Chỉ trích thẳng mặt 9B 'không ghi sổ là sai' hoặc viết quá chung chung 'hai bên nhường nhịn nhau nhé' mà không phân rõ Nửa A / Nửa B.",
        rubricChecks: [
          {
            id: "rc_acknowledge",
            label: "Ghi nhận nhu cầu chính đáng của cả 2 bên (8A sắp thi cấp trường, 9B muốn tập/giao hữu).",
          },
          {
            id: "rc_basis",
            label: "Nêu rõ căn cứ khách quan (sổ bác bảo vệ và/hoặc quy định ưu tiên sự kiện cấp trường).",
          },
          {
            id: "rc_split",
            label:
              "Chốt cụ thể phân chia không gian/thời gian (8A dùng Nửa B 16:30–17:30, 9B tập nhẹ Nửa A đảm bảo an toàn hoặc đổi khung giờ sau).",
          },
          {
            id: "rc_neutral",
            label: "Không dùng từ ngữ công kích, đổ lỗi hay thiên vị bên nào.",
          },
        ],
      },
    },
  ],
  frictionPrompt:
    "Khi phải giữ trung lập giữa hai bên đang bực bội và lựa từng câu chữ cho cả hai đều thấy được tôn trọng, em thấy thế nào?",
  frictionPolarChoices: {
    positiveLabel: "Thấy làm tự nhiên khi hòa giải & lựa lời",
    negativeLabel: "Thấy rất hao năng lượng giữa 2 bên căng thẳng",
  },
  postTaskLoop: {
    disconfirmationInsight:
      "Nếu em thấy kiệt sức khi phải lắng nghe hai phía đang bực bội và chỉ muốn xử lý bằng con số hay máy móc cho dứt khoát, nhận ra điều này giúp em thấy rõ nghề giáo dục, tâm lý hay công tác xã hội đòi hỏi rất nhiều sức bền cảm xúc.",
    microNextStep:
      "Trong 15 phút tuần này, khi thấy một cuộc tranh luận nhỏ trong lớp hoặc nhóm bạn, thử tự viết ra giấy 2 dòng: 'Lập trường mỗi bên đang cãi là gì?' và 'Nhu cầu thật phía sau là gì?'.",
    pathwayBridge: {
      vocationalPath: null,
      academicPath:
        "Nhóm nghề Sư phạm, Giáo dục & Công tác xã hội bắt buộc học hết THPT (khối Xã hội hoặc tổ hợp Văn – Toán – Anh), sau đó học Cao đẳng/Đại học ngành Sư phạm, Tâm lý học hoặc Công tác xã hội.",
      localJobExamples: [
        "Giáo viên mầm non, tiểu học hoặc THCS cắm bản",
        "Chuyên viên công tác xã hội / hỗ trợ cộng đồng tại xã, huyện",
        "Cán bộ tư vấn học đường hoặc phiên dịch tiếng dân tộc",
      ],
      keyFoundationSkills: [
        "Tách lập trường cảm xúc khỏi nhu cầu thật",
        "Đối chiếu nội quy khách quan, không thiên vị",
        "Giao tiếp trung lập giúp giữ hòa khí",
      ],
    },
    parentSummarySnippet:
      "Hôm nay con đã thử vai người điều phối giải quyết mâu thuẫn tranh sân giữa hai lớp ở trường. Con tập tách sự thật khỏi cảm xúc, đối chiếu nội quy khách quan và viết thông báo giữ hòa khí để cả hai bên cùng chấp nhận được.",
  },
};

export const BATCH_2_EXPLORATION_TASKS: ExplorationTask[] = [
  HEALTH_SCHOOL_TRIAGE_TASK,
  ELECTRIC_BREAKER_TASK,
  CAMP_BUDGET_TASK,
  FLYER_PRINT_TASK,
  COURT_MEDIATION_TASK,
];
