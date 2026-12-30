import type { ContentTerm, SurveyQuestion } from "../types";

// ============================================================================
// BO CAU HOI KHAO SAT (ban 12/2026 - da tham dinh giao duc & can bang A+B+C)
// ----------------------------------------------------------------------------
// Nguyen tac:
// - Moi cau la MOT TINH HUONG THUC TE gan voi doi song hoc sinh vung cao
//   (gia dinh, mua vu, truong lop, ban be) - KHONG hoi truc dien "em thich...".
// - Moi lua chon co tong trong so linh vuc = 2 (thuan: {Nhom: 2}; lai:
//   {Nhom1: 1, Nhom2: 1}) hoac trung tinh co chu dich ({}: g9h2_02c, g9h2_03b).
// - trackWeights: thien huong LUONG cua dap an, doc lap voi nhom:
//   vocational = bat tay lam/sua/van hanh; academic = tim hieu nguyen ly, tinh
//   toan, nghien cuu, giang giai; {} = trung tinh. Bo V2/A2 o G9_HK2 de 5 cau
//   cuoi khong lan at 20 cau neo.
// - BO CAU NEO (curriculumTerm "ALL") dung cho moi hoc ky => so sanh duoc giua
//   cac ky. Moi hoc ky them 5 cau bam bai Cong nghe 8/9, KHTN (GDPT 2018).
//   Lop chi thay cau "ALL" + cau cua hoc ky lop dang hoc.
// - Khong co dap an "dung/sai". KHONG hoi tien bac/hoan canh gia dinh, gioi
//   tinh, dan toc (du lieu nhay cam tre em) - ca o cau chot luong G9_HK2.
// - Giu q01, q08, q15 (active=false) de tuong thich lich su va check:logic.
//
// THAY DOI 12/2026 (tham dinh giao duc - nhom A + B + C):
// - Chuan hoa toan bo dap an tong trong so 3 ve 2; bo V2/A2.
// - Can bang lai 8 nhom (22-28 diem tong, 10-13 cau thuan/bo 25 cau) va tach
//   trackWeights khoi nhom (khong con nhom bi gan cung 90-95% V hay 70% A).
// - Bo sung mang CNTT/phan mem (q06d, q11d, q13d, q23c), dam bao an toan dien
//   o moi cau dien dan dung, chuyen g9h2_01 va g9h2_03 sang tinh huong gian tiep.
// - Rut gon cau chu dong deu (tinh huong 14-18 tu, dap an 11-16 tu, ty le <= 1,25x).
// Kiem tra do can bang: npm run check:logic, npm run analyze:survey.
// ============================================================================

const V = { vocational: 1 };
const A = { academic: 1 };
const N = {};

type RawQuestion = Omit<SurveyQuestion, "curriculumTerm" | "active"> & Partial<Pick<SurveyQuestion, "active">>;

/** Bo cau NEO - dung cho moi hoc ky. */
const CORE: RawQuestion[] = [
  {
    id: "q01",
    order: 1,
    active: false, // 11/2026: thay bang q21 (dap an the thao khong con hop nhom THE_CHAT_THU_CONG)
    scenario: "Chiều Chủ Nhật rảnh rỗi, không phải làm bài tập. Em thích làm gì nhất?",
    options: [
      { id: "q01a", text: "Tháo cái đài/đồ chơi cũ bị hỏng ra xem bên trong thế nào", domainWeights: { KY_THUAT_CONG_NGHE: 2 }, trackWeights: N },
      { id: "q01b", text: "Ra vườn/ruộng phụ gia đình chăm cây, cho vật ăn", domainWeights: { NONG_LAM_NGU_MOI_TRUONG: 2 }, trackWeights: N },
      { id: "q01c", text: "Vẽ tranh, quay 1 đoạn video ngắn hoặc nghe/hát theo nhạc", domainWeights: { NGHE_THUAT_SANG_TAO: 2 }, trackWeights: N },
      { id: "q01d", text: "Rủ bạn bè chơi thể thao ngoài sân", domainWeights: { THE_CHAT_THU_CONG: 2 }, trackWeights: N },
    ],
  },
  {
    id: "q02",
    order: 2,
    scenario: "Lớp chuẩn bị một tiết mục cho lễ hội trường. Em muốn nhận phần việc nào?",
    options: [
      { id: "q02a", text: "Tính toán chi phí đạo cụ và ghi sổ thu chi cho lớp", domainWeights: { KINH_DOANH_DICH_VU: 2 }, trackWeights: A },
      { id: "q02b", text: "Viết kịch bản lời dẫn để giới thiệu mạch chương trình", domainWeights: { XA_HOI_GIAO_DUC_NHAN_VAN: 2 }, trackWeights: A },
      { id: "q02c", text: "Dựng phông nền và bố trí ánh sáng cho sân khấu", domainWeights: { NGHE_THUAT_SANG_TAO: 2 }, trackWeights: V },
      { id: "q02d", text: "Kiểm tra loa, máy chiếu và dây điện cùng thầy cô", domainWeights: { KY_THUAT_CONG_NGHE: 2 }, trackWeights: V },
    ],
  },
  {
    id: "q03",
    order: 3,
    scenario: "Em nhỏ hàng xóm bị sốt nhẹ, người lớn chưa về kịp. Em làm gì trước tiên?",
    options: [
      { id: "q03a", text: "Lau mát, cho em uống nước ấm và theo dõi thân nhiệt", domainWeights: { SUC_KHOE_CONG_DONG: 2 }, trackWeights: V },
      { id: "q03b", text: "Sang nhà bên gọi người lớn hoặc cán bộ y tế thôn bản", domainWeights: { XA_HOI_GIAO_DUC_NHAN_VAN: 2 }, trackWeights: N },
      { id: "q03c", text: "Kể chuyện vui hoặc vẽ hình ngộ nghĩnh cho em quên nỗi sợ", domainWeights: { NGHE_THUAT_SANG_TAO: 2 }, trackWeights: N },
      { id: "q03d", text: "Ghi lại các biểu hiện và tra sách xem nguyên nhân gây sốt", domainWeights: { KHOA_HOC_KHAM_PHA: 2 }, trackWeights: A },
    ],
  },
  {
    id: "q04",
    order: 4,
    scenario: "Đồ điện hoặc xe đạp trong nhà bị hỏng. Em thường muốn làm gì nhất?",
    options: [
      { id: "q04a", text: "Rút điện rồi cùng người lớn tháo kiểm tra và sửa lại", domainWeights: { KY_THUAT_CONG_NGHE: 2 }, trackWeights: V },
      { id: "q04b", text: "So sánh chi phí sửa chữa và mua mới để chọn cách tiết kiệm", domainWeights: { KINH_DOANH_DICH_VU: 2 }, trackWeights: A },
      { id: "q04c", text: "Vẽ lại sơ đồ cấu tạo để hiểu vì sao thiết bị ngừng chạy", domainWeights: { KHOA_HOC_KHAM_PHA: 2 }, trackWeights: A },
      { id: "q04d", text: "Phụ người lớn đo đạc, gá lại khung hoặc vỏ ngoài bị lỏng", domainWeights: { THE_CHAT_THU_CONG: 2 }, trackWeights: V },
    ],
  },
  {
    id: "q05",
    order: 5,
    scenario: "Mùa thu hoạch đến, cả nhà bận rộn ngoài nương rẫy. Em thích phụ việc nào?",
    options: [
      { id: "q05a", text: "Quan sát đất đai, thời tiết để dự đoán năng suất mùa này", domainWeights: { NONG_LAM_NGU_MOI_TRUONG: 1, KHOA_HOC_KHAM_PHA: 1 }, trackWeights: A },
      { id: "q05b", text: "Ghi sản lượng thu hoạch và tính tiền bán nông sản", domainWeights: { KINH_DOANH_DICH_VU: 2 }, trackWeights: A },
      { id: "q05c", text: "Thiết kế nhãn tên đẹp mắt dán lên túi nông sản của nhà", domainWeights: { NGHE_THUAT_SANG_TAO: 2 }, trackWeights: V },
      { id: "q05d", text: "Phụ khuân vác nông sản và xếp gọn vào kho của gia đình", domainWeights: { THE_CHAT_THU_CONG: 2 }, trackWeights: V },
    ],
  },
  {
    id: "q06",
    order: 6,
    scenario: "Một bạn trong lớp gặp khó ở môn Toán và nhờ em giúp. Em sẽ làm gì?",
    options: [
      { id: "q06a", text: "Kiên nhẫn giảng lại từng bước cơ bản cho bạn hiểu rõ", domainWeights: { XA_HOI_GIAO_DUC_NHAN_VAN: 2 }, trackWeights: A },
      { id: "q06b", text: "Vẽ sơ đồ màu sắc giúp bạn dễ hình dung đề bài hơn", domainWeights: { NGHE_THUAT_SANG_TAO: 2 }, trackWeights: A },
      { id: "q06c", text: "Tìm quy luật chung để giải nhanh nhiều dạng bài tương tự", domainWeights: { KHOA_HOC_KHAM_PHA: 2 }, trackWeights: A },
      { id: "q06d", text: "Tìm phần mềm hoặc ứng dụng luyện tập giúp bạn tự ôn bài", domainWeights: { KY_THUAT_CONG_NGHE: 2 }, trackWeights: A },
    ],
  },
  {
    id: "q07",
    order: 7,
    scenario: "Cuối tuần đi phiên chợ vùng cao cùng gia đình, em thích việc nào nhất?",
    options: [
      { id: "q07a", text: "Phụ bày hàng, báo giá, mời khách và thối tiền giúp mẹ", domainWeights: { KINH_DOANH_DICH_VU: 2 }, trackWeights: V },
      { id: "q07b", text: "Tìm hiểu kỹ thuật dệt thổ cẩm, đan lát của nghệ nhân địa phương", domainWeights: { THE_CHAT_THU_CONG: 2 }, trackWeights: A },
      { id: "q07c", text: "Quan sát hoa văn trang phục để lấy ý tưởng vẽ tranh phiên chợ", domainWeights: { NGHE_THUAT_SANG_TAO: 2 }, trackWeights: A },
      { id: "q07d", text: "Ghi nhớ các loại thảo mộc, cây thuốc bà con mang ra chợ bán", domainWeights: { SUC_KHOE_CONG_DONG: 2 }, trackWeights: A },
    ],
  },
  {
    id: "q08",
    order: 8,
    active: false, // 11/2026: thay bang q22 (ca cau xoay quanh the thao)
    scenario: "Trường tổ chức giải thể thao / hội khỏe. Em muốn tham gia vai trò nào?",
    options: [
      { id: "q08a", text: "Thi đấu trực tiếp, luyện tập để đạt thành tích tốt", domainWeights: { THE_CHAT_THU_CONG: 2 }, trackWeights: N },
      { id: "q08b", text: "Làm trọng tài, sắp xếp lịch thi đấu cho công bằng", domainWeights: { KINH_DOANH_DICH_VU: 1, XA_HOI_GIAO_DUC_NHAN_VAN: 1 }, trackWeights: N },
      { id: "q08c", text: "Chụp ảnh, đưa tin kết quả lên bảng tin/lớp", domainWeights: { NGHE_THUAT_SANG_TAO: 2 }, trackWeights: N },
      { id: "q08d", text: "Chuẩn bị nước uống, sơ cứu nhỏ nếu có bạn bị thương", domainWeights: { SUC_KHOE_CONG_DONG: 2 }, trackWeights: N },
    ],
  },
  {
    id: "q09",
    order: 9,
    scenario: "Em được thưởng một khoản tiền nhỏ dịp cuối kỳ. Em muốn dùng vào việc nào?",
    options: [
      { id: "q09a", text: "Lập bảng thu chi để chia phần tiết kiệm và phần cần mua", domainWeights: { KINH_DOANH_DICH_VU: 2 }, trackWeights: A },
      { id: "q09b", text: "Mua gỗ vụn, mây tre về tự làm một món đồ trang trí nhỏ", domainWeights: { THE_CHAT_THU_CONG: 1, NGHE_THUAT_SANG_TAO: 1 }, trackWeights: V },
      { id: "q09c", text: "Mua hạt giống rau hoặc cây ăn quả về tự trồng thử ở vườn", domainWeights: { NONG_LAM_NGU_MOI_TRUONG: 2 }, trackWeights: V },
      { id: "q09d", text: "Mua bộ dụng cụ đo nhỏ để tự làm thí nghiệm khoa học ở nhà", domainWeights: { KHOA_HOC_KHAM_PHA: 2 }, trackWeights: V },
    ],
  },
  {
    id: "q10",
    order: 10,
    scenario: "Trời sắp có mưa bão, cả xóm cùng chuẩn bị phòng tránh. Em muốn phụ việc nào?",
    options: [
      { id: "q10a", text: "Cùng người lớn chằng chống mái nhà và kê cao đồ đạc", domainWeights: { THE_CHAT_THU_CONG: 2 }, trackWeights: V },
      { id: "q10b", text: "Theo dõi bản tin thời tiết rồi báo lại kịp thời cho hàng xóm", domainWeights: { KHOA_HOC_KHAM_PHA: 1, XA_HOI_GIAO_DUC_NHAN_VAN: 1 }, trackWeights: A },
      { id: "q10c", text: "Chuẩn bị sẵn tủ thuốc sơ cứu, nước sạch và đồ giữ ấm", domainWeights: { SUC_KHOE_CONG_DONG: 2 }, trackWeights: V },
      { id: "q10d", text: "Hỗ trợ di chuyển gia súc, gia cầm đến chuồng trại an toàn", domainWeights: { NONG_LAM_NGU_MOI_TRUONG: 2 }, trackWeights: V },
    ],
  },
  {
    id: "q11",
    order: 11,
    scenario: "Lớp làm báo tường cuối kỳ. Em muốn đảm nhận phần việc nào nhất?",
    options: [
      { id: "q11a", text: "Lên ý tưởng chủ đề và viết bài ngắn giới thiệu truyền thống bản", domainWeights: { NGHE_THUAT_SANG_TAO: 2 }, trackWeights: A },
      { id: "q11b", text: "Đi chọn mua giấy màu, bút vẽ phù hợp với khoản quỹ lớp", domainWeights: { KINH_DOANH_DICH_VU: 2 }, trackWeights: V },
      { id: "q11c", text: "Phỏng vấn thầy cô, bạn bè rồi tổng hợp lại thành bài viết", domainWeights: { XA_HOI_GIAO_DUC_NHAN_VAN: 2 }, trackWeights: A },
      { id: "q11d", text: "Dùng máy tính ở trường gõ bài, căn chỉnh trang in cho đẹp", domainWeights: { KY_THUAT_CONG_NGHE: 2 }, trackWeights: A },
    ],
  },
  {
    id: "q12",
    order: 12,
    scenario: "Đàn gà hoặc lợn nhà em có con bỏ ăn, có dấu hiệu ốm. Em làm gì?",
    options: [
      { id: "q12a", text: "Đo nhiệt độ chuồng, kiểm tra nguồn nước để tìm nguyên nhân", domainWeights: { KHOA_HOC_KHAM_PHA: 2 }, trackWeights: V },
      { id: "q12b", text: "Tách riêng con ốm sang khu khác và dọn sạch chuồng trại", domainWeights: { NONG_LAM_NGU_MOI_TRUONG: 2 }, trackWeights: V },
      { id: "q12c", text: "Ghi chép chi phí thuốc men, thức ăn để rút kinh nghiệm vụ sau", domainWeights: { KINH_DOANH_DICH_VU: 2 }, trackWeights: A },
      { id: "q12d", text: "Tìm hiểu cách pha thuốc đúng liều và giữ vệ sinh tránh lây bệnh", domainWeights: { SUC_KHOE_CONG_DONG: 2 }, trackWeights: A },
    ],
  },
  {
    id: "q13",
    order: 13,
    scenario: "Được dùng máy tính phòng tin học 30 phút tự do, em chọn làm việc nào?",
    options: [
      { id: "q13a", text: "Xem hướng dẫn đọc bản vẽ kỹ thuật và cách ghép mộng gỗ", domainWeights: { THE_CHAT_THU_CONG: 2 }, trackWeights: A },
      { id: "q13b", text: "Đọc tài liệu về cây trồng mới và kỹ thuật canh tác vùng cao", domainWeights: { NONG_LAM_NGU_MOI_TRUONG: 2 }, trackWeights: A },
      { id: "q13c", text: "Tập chỉnh sửa ảnh, ghép âm thanh và dựng một đoạn phim ngắn", domainWeights: { NGHE_THUAT_SANG_TAO: 2 }, trackWeights: V },
      { id: "q13d", text: "Thử viết đoạn mã đơn giản hoặc tìm hiểu cách phần mềm hoạt động", domainWeights: { KY_THUAT_CONG_NGHE: 2 }, trackWeights: A },
    ],
  },
  {
    id: "q14",
    order: 14,
    scenario: "Có đoàn khách du lịch ghé bản tìm hiểu văn hóa. Em muốn tham gia việc gì?",
    options: [
      { id: "q14a", text: "Đón tiếp và dẫn khách tham quan, giới thiệu phong tục địa phương", domainWeights: { XA_HOI_GIAO_DUC_NHAN_VAN: 2 }, trackWeights: V },
      { id: "q14b", text: "Biểu diễn cách làm một món đồ thủ công truyền thống cho khách xem", domainWeights: { THE_CHAT_THU_CONG: 2 }, trackWeights: V },
      { id: "q14c", text: "Pha trà, bày biện đặc sản địa phương để mời khách dùng thử", domainWeights: { KINH_DOANH_DICH_VU: 2 }, trackWeights: V },
      { id: "q14d", text: "Lên kịch bản ngắn giới thiệu nét đẹp bản làng để dựng thành phim", domainWeights: { NGHE_THUAT_SANG_TAO: 2 }, trackWeights: A },
    ],
  },
  {
    id: "q15",
    order: 15,
    active: false, // 11/2026: thay bang q23 (co "CLB The thao")
    scenario: "Nếu được chọn 1 câu lạc bộ ở trường (chỉ được chọn 1), em chọn gì?",
    options: [
      { id: "q15a", text: "CLB Khoa học - Sáng tạo / STEM", domainWeights: { KHOA_HOC_KHAM_PHA: 2 }, trackWeights: N },
      { id: "q15b", text: "CLB Thể thao", domainWeights: { THE_CHAT_THU_CONG: 2 }, trackWeights: N },
      { id: "q15c", text: "CLB Nghệ thuật - Văn nghệ - Truyền thông", domainWeights: { NGHE_THUAT_SANG_TAO: 2 }, trackWeights: N },
      { id: "q15d", text: "CLB Tình nguyện - Kết nối cộng đồng", domainWeights: { XA_HOI_GIAO_DUC_NHAN_VAN: 1, SUC_KHOE_CONG_DONG: 1 }, trackWeights: N },
    ],
  },
  {
    id: "q16",
    order: 16,
    scenario: "Hình dung 5 đến 10 năm nữa, em mong công việc hằng ngày của mình sẽ ra sao?",
    options: [
      { id: "q16a", text: "Trực tiếp chế tạo, lắp ráp hoặc sửa chữa sản phẩm cụ thể", domainWeights: { KY_THUAT_CONG_NGHE: 1, THE_CHAT_THU_CONG: 1 }, trackWeights: V },
      { id: "q16b", text: "Chăm sóc sức khỏe và hỗ trợ y tế cho bà con mỗi ngày", domainWeights: { SUC_KHOE_CONG_DONG: 2 }, trackWeights: N },
      { id: "q16c", text: "Đứng lớp giảng bài hoặc tổ chức hoạt động cộng đồng ở địa phương", domainWeights: { XA_HOI_GIAO_DUC_NHAN_VAN: 2 }, trackWeights: N },
      { id: "q16d", text: "Gắn bó với rừng cây, vườn tược và phát triển nông nghiệp xanh", domainWeights: { NONG_LAM_NGU_MOI_TRUONG: 2 }, trackWeights: N },
    ],
  },
  {
    id: "q17",
    order: 17,
    scenario: "Bản em sắp lắp hệ thống điện mặt trời. Em muốn tham gia phần việc nào?",
    options: [
      { id: "q17a", text: "Phụ thợ đưa dụng cụ và quan sát cách lắp đặt an toàn", domainWeights: { KY_THUAT_CONG_NGHE: 2 }, trackWeights: V },
      { id: "q17b", text: "Tìm hiểu vì sao tấm pin biến ánh nắng thành dòng điện được", domainWeights: { KHOA_HOC_KHAM_PHA: 2 }, trackWeights: A },
      { id: "q17c", text: "Tính cách dùng điện mặt trời để bơm nước tưới cho vườn rau", domainWeights: { NONG_LAM_NGU_MOI_TRUONG: 2 }, trackWeights: A },
      { id: "q17d", text: "Tìm hiểu quy tắc an toàn điện để hướng dẫn các em nhỏ ở bản", domainWeights: { SUC_KHOE_CONG_DONG: 1, XA_HOI_GIAO_DUC_NHAN_VAN: 1 }, trackWeights: A },
    ],
  },
  {
    id: "q18",
    order: 18,
    scenario: "Trạm y tế xã về bản khám sức khỏe miễn phí. Em muốn phụ việc nào nhất?",
    options: [
      { id: "q18a", text: "Phụ y tá đo chiều cao, cân nặng và ghi phiếu cho bà con", domainWeights: { SUC_KHOE_CONG_DONG: 2 }, trackWeights: V },
      { id: "q18b", text: "Phụ dựng rạp che, kê bàn ghế gọn gàng cho khu vực khám", domainWeights: { THE_CHAT_THU_CONG: 2 }, trackWeights: V },
      { id: "q18c", text: "Ghi chép số liệu bệnh theo mùa để tìm hiểu nguyên nhân phổ biến", domainWeights: { KHOA_HOC_KHAM_PHA: 2 }, trackWeights: A },
      { id: "q18d", text: "Đón người già và phiên dịch tiếng địa phương hỗ trợ bác sĩ", domainWeights: { XA_HOI_GIAO_DUC_NHAN_VAN: 2 }, trackWeights: V },
    ],
  },
  {
    id: "q19",
    order: 19,
    scenario: "Lớp làm dự án nhỏ về nước sạch cho bản. Em muốn đảm nhận phần nào?",
    options: [
      { id: "q19a", text: "Tự làm bình lọc nước đơn giản từ chai nhựa, cát, sỏi, than", domainWeights: { THE_CHAT_THU_CONG: 2 }, trackWeights: V },
      { id: "q19b", text: "Lấy mẫu nước nhiều con suối, đo độ trong bằng dụng cụ thí nghiệm", domainWeights: { KHOA_HOC_KHAM_PHA: 2 }, trackWeights: V },
      { id: "q19c", text: "Chọn loại cây phù hợp để trồng giữ nguồn nước quanh đầu suối", domainWeights: { NONG_LAM_NGU_MOI_TRUONG: 2 }, trackWeights: A },
      { id: "q19d", text: "Tìm hiểu tác hại của nước bẩn để nhắc bà con đun sôi nước uống", domainWeights: { SUC_KHOE_CONG_DONG: 2 }, trackWeights: A },
    ],
  },
  {
    id: "q20",
    order: 20,
    scenario: "Sau trận mưa lớn, đường lên nương bị sạt một đoạn. Em muốn góp sức việc nào?",
    options: [
      { id: "q20a", text: "Khảo sát độ dốc và nền đất để hiểu vì sao đoạn này dễ sạt", domainWeights: { KHOA_HOC_KHAM_PHA: 2 }, trackWeights: A },
      { id: "q20b", text: "Tính toán cách xếp đá, làm rãnh thoát nước cho mặt đường bền chắc", domainWeights: { THE_CHAT_THU_CONG: 2 }, trackWeights: A },
      { id: "q20c", text: "Trồng thêm cỏ và cây rễ sâu giữ đất dọc hai bên sườn dốc", domainWeights: { NONG_LAM_NGU_MOI_TRUONG: 2 }, trackWeights: V },
      { id: "q20d", text: "Hỗ trợ sơ cứu vết trầy xước cho người đi qua đoạn đường trơn", domainWeights: { SUC_KHOE_CONG_DONG: 2 }, trackWeights: V },
    ],
  },
  {
    id: "q21",
    order: 21,
    scenario: "Chiều Chủ Nhật rảnh rỗi, không có bài tập, em thích làm hoạt động nào nhất?",
    options: [
      { id: "q21a", text: "Cùng người lớn rút điện, kiểm tra và sửa lại chiếc quạt cũ", domainWeights: { KY_THUAT_CONG_NGHE: 2 }, trackWeights: V },
      { id: "q21b", text: "Đọc sách hướng dẫn cách ghép cành và chăm cây ăn quả sai trái", domainWeights: { NONG_LAM_NGU_MOI_TRUONG: 2 }, trackWeights: A },
      { id: "q21c", text: "Đo đạc, vẽ kích thước rồi tính vật liệu đóng một kệ sách nhỏ", domainWeights: { THE_CHAT_THU_CONG: 2 }, trackWeights: A },
      { id: "q21d", text: "Tự làm thí nghiệm nhỏ đo lượng mưa hoặc độ ẩm đất ngoài vườn", domainWeights: { KHOA_HOC_KHAM_PHA: 2 }, trackWeights: V },
    ],
  },
  {
    id: "q22",
    order: 22,
    scenario: "Trường mở góc đọc sách và thực hành cuối tuần. Em muốn phụ việc nào?",
    options: [
      { id: "q22a", text: "Thiết kế sơ đồ bố trí hệ thống đèn và ổ cắm an toàn", domainWeights: { KY_THUAT_CONG_NGHE: 2 }, trackWeights: A },
      { id: "q22b", text: "Phụ quản lý quầy đổi sách và sắp xếp góc trưng bày gọn gàng", domainWeights: { KINH_DOANH_DICH_VU: 2 }, trackWeights: V },
      { id: "q22c", text: "Sắp xếp tủ thuốc y tế và hướng dẫn bạn giữ tư thế ngồi đúng", domainWeights: { SUC_KHOE_CONG_DONG: 2 }, trackWeights: V },
      { id: "q22d", text: "Hướng dẫn các em lớp dưới chọn sách và đọc hiểu nội dung", domainWeights: { XA_HOI_GIAO_DUC_NHAN_VAN: 2 }, trackWeights: A },
    ],
  },
  {
    id: "q23",
    order: 23,
    scenario: "Trường mở bốn câu lạc bộ mới và em chỉ chọn một. Em chọn câu lạc bộ nào?",
    options: [
      { id: "q23a", text: "CLB Khởi nghiệp nhỏ: thực hành đóng gói và bán nông sản sạch", domainWeights: { KINH_DOANH_DICH_VU: 2 }, trackWeights: V },
      { id: "q23b", text: "CLB Âm thanh - Ánh sáng: chỉnh mic, đèn và dựng hình sân khấu", domainWeights: { NGHE_THUAT_SANG_TAO: 2 }, trackWeights: V },
      { id: "q23c", text: "CLB Tin học - Điện tử: tìm hiểu mạch điện và lập trình cơ bản", domainWeights: { KY_THUAT_CONG_NGHE: 2 }, trackWeights: A },
      { id: "q23d", text: "CLB Bạn giúp bạn: kèm em nhỏ học bài và tổ chức sinh hoạt", domainWeights: { XA_HOI_GIAO_DUC_NHAN_VAN: 2 }, trackWeights: A },
    ],
  },
];

/** G8_HK1 - Cong nghe 8: ban ve ky thuat, vat lieu co khi, truyen chuyen dong; KHTN co ban. */
const G8_HK1: RawQuestion[] = [
  {
    id: "g8h1_01",
    order: 101,
    scenario: "Giờ Công nghệ, cô phát bản vẽ chiếc ghế gỗ đơn giản. Em thích làm gì?",
    options: [
      { id: "g8h1_01a", text: "Đọc bản vẽ rồi tự cưa ghép thử mô hình ghế bằng gỗ vụn", domainWeights: { THE_CHAT_THU_CONG: 2 }, trackWeights: V },
      { id: "g8h1_01b", text: "Tìm hiểu vì sao bản vẽ kỹ thuật cần đủ ba hình chiếu", domainWeights: { KHOA_HOC_KHAM_PHA: 2 }, trackWeights: A },
      { id: "g8h1_01c", text: "Tính lượng gỗ, đinh cần dùng và ước tính chi phí làm ghế", domainWeights: { KINH_DOANH_DICH_VU: 2 }, trackWeights: A },
      { id: "g8h1_01d", text: "Thiết kế mẫu hoa văn thổ cẩm trang trí lên mặt ghế", domainWeights: { NGHE_THUAT_SANG_TAO: 2 }, trackWeights: A },
    ],
  },
  {
    id: "g8h1_02",
    order: 102,
    scenario: "Xe đạp của em bị tuột xích và đạp thấy nặng. Em muốn làm gì nhất?",
    options: [
      { id: "g8h1_02a", text: "Lật xe lên, lắp lại xích và tra dầu mỡ cho trơn tru", domainWeights: { THE_CHAT_THU_CONG: 2 }, trackWeights: V },
      { id: "g8h1_02b", text: "Tìm hiểu nguyên lý líp to, líp nhỏ làm thay đổi lực đạp", domainWeights: { KHOA_HOC_KHAM_PHA: 2 }, trackWeights: A },
      { id: "g8h1_02c", text: "Tìm hiểu cấu tạo động cơ xe đạp điện khác gì xe đạp thường", domainWeights: { KY_THUAT_CONG_NGHE: 2 }, trackWeights: A },
      { id: "g8h1_02d", text: "Hướng dẫn trực tiếp cho bạn cùng lớp cách tự lắp xích xe", domainWeights: { XA_HOI_GIAO_DUC_NHAN_VAN: 2 }, trackWeights: V },
    ],
  },
  {
    id: "g8h1_03",
    order: 103,
    scenario: "Luống ớt ở vườn nhà bị héo lá dù vẫn tưới đều. Em muốn làm gì?",
    options: [
      { id: "g8h1_03a", text: "Kiểm tra đất quanh gốc và nhổ thử cây xem rễ có bị úng", domainWeights: { NONG_LAM_NGU_MOI_TRUONG: 2 }, trackWeights: V },
      { id: "g8h1_03b", text: "Lấy mẫu đất lên lớp dùng giấy quỳ đo độ chua cùng thầy cô", domainWeights: { KHOA_HOC_KHAM_PHA: 2 }, trackWeights: V },
      { id: "g8h1_03c", text: "Tìm hiểu tác hại của thuốc trừ sâu hóa học với sức khỏe người dùng", domainWeights: { SUC_KHOE_CONG_DONG: 2 }, trackWeights: A },
      { id: "g8h1_03d", text: "Ước tính chi phí mua phân bón, giống mới nếu phải trồng lại", domainWeights: { KINH_DOANH_DICH_VU: 2 }, trackWeights: A },
    ],
  },
  {
    id: "g8h1_04",
    order: 104,
    scenario: "Gia đình sửa lại một gian nhà sàn cũ. Em muốn tham gia phần việc nào?",
    options: [
      { id: "g8h1_04a", text: "Đo kích thước cột, kèo và tính kết cấu sàn cho vững chắc", domainWeights: { THE_CHAT_THU_CONG: 2 }, trackWeights: A },
      { id: "g8h1_04b", text: "Phụ người lớn lắp bóng đèn, ổ cắm đúng vị trí an toàn", domainWeights: { KY_THUAT_CONG_NGHE: 2 }, trackWeights: V },
      { id: "g8h1_04c", text: "Góp ý mở thêm cửa sổ để bếp thoáng khí, bảo vệ hô hấp", domainWeights: { SUC_KHOE_CONG_DONG: 2 }, trackWeights: A },
      { id: "g8h1_04d", text: "Phụ dọn dẹp, trang trí phòng để đón khách đến ở homestay", domainWeights: { KINH_DOANH_DICH_VU: 2 }, trackWeights: V },
    ],
  },
  {
    id: "g8h1_05",
    order: 105,
    scenario: "Lớp làm mô hình cối giã gạo chạy bằng sức nước. Em nhận phần việc nào?",
    options: [
      { id: "g8h1_05a", text: "Tìm hiểu cách gắn máy phát điện nhỏ vào trục quay để thắp sáng bóng LED", domainWeights: { KY_THUAT_CONG_NGHE: 2 }, trackWeights: A },
      { id: "g8h1_05b", text: "Chọn loại tre gỗ bền trong nước và dẫn dòng suối nhỏ chạy mô hình", domainWeights: { NONG_LAM_NGU_MOI_TRUONG: 2 }, trackWeights: V },
      { id: "g8h1_05c", text: "Quay và dựng video ngắn giới thiệu mô hình với trường bạn", domainWeights: { NGHE_THUAT_SANG_TAO: 2 }, trackWeights: V },
      { id: "g8h1_05d", text: "Thuyết trình cho các em lớp dưới hiểu nguyên lý hoạt động", domainWeights: { XA_HOI_GIAO_DUC_NHAN_VAN: 2 }, trackWeights: A },
    ],
  },
];

/** G8_HK2 - Cong nghe 8: ky thuat dien co ban, mach dien gia dinh, an toan dien, thiet ke ky thuat. */
const G8_HK2: RawQuestion[] = [
  {
    id: "g8h2_01",
    order: 201,
    scenario: "Bóng đèn ở góc học tập nhà em không sáng nữa. Em muốn làm gì?",
    options: [
      { id: "g8h2_01a", text: "Cùng người lớn ngắt cầu dao rồi kiểm tra bóng và công tắc", domainWeights: { KY_THUAT_CONG_NGHE: 2 }, trackWeights: V },
      { id: "g8h2_01b", text: "Xem lại sơ đồ mạch điện trong sách để đoán vị trí hỏng", domainWeights: { KHOA_HOC_KHAM_PHA: 2 }, trackWeights: A },
      { id: "g8h2_01c", text: "Tính xem đổi sang bóng LED mỗi tháng tiết kiệm bao nhiêu tiền", domainWeights: { KINH_DOANH_DICH_VU: 2 }, trackWeights: A },
      { id: "g8h2_01d", text: "Tìm hiểu cách chọn ánh sáng đèn phù hợp để tránh mỏi mắt", domainWeights: { SUC_KHOE_CONG_DONG: 2 }, trackWeights: A },
    ],
  },
  {
    id: "g8h2_02",
    order: 202,
    scenario: "Sau buổi học an toàn điện, lớp chia nhóm thực hành. Em chọn phần nào?",
    options: [
      { id: "g8h2_02a", text: "Tập các bước sơ cứu người bị điện giật theo hướng dẫn thầy cô", domainWeights: { SUC_KHOE_CONG_DONG: 2 }, trackWeights: V },
      { id: "g8h2_02b", text: "Kiểm tra dây điện hở quanh lớp rồi báo ngay cho thầy cô sửa", domainWeights: { KY_THUAT_CONG_NGHE: 2 }, trackWeights: V },
      { id: "g8h2_02c", text: "Vẽ áp phích trực quan nhắc các em nhỏ tránh xa trạm điện", domainWeights: { NGHE_THUAT_SANG_TAO: 2 }, trackWeights: V },
      { id: "g8h2_02d", text: "Giảng lại cho em ở nhà hiểu vì sao nước dẫn được điện", domainWeights: { XA_HOI_GIAO_DUC_NHAN_VAN: 2 }, trackWeights: A },
    ],
  },
  {
    id: "g8h2_03",
    order: 203,
    scenario: "Lớp thiết kế chiếc đèn học dùng pin sạc. Em muốn đảm nhận phần nào?",
    options: [
      { id: "g8h2_03a", text: "Lắp bóng LED, công tắc và pin thành mạch sáng có thầy cô kèm", domainWeights: { KY_THUAT_CONG_NGHE: 2 }, trackWeights: V },
      { id: "g8h2_03b", text: "Đo độ sáng của nhiều kiểu chụp đèn để tìm mẫu sáng đều nhất", domainWeights: { KHOA_HOC_KHAM_PHA: 2 }, trackWeights: V },
      { id: "g8h2_03c", text: "Vẽ bản thiết kế thân đèn và tính kích thước cho đèn đứng vững", domainWeights: { THE_CHAT_THU_CONG: 2 }, trackWeights: A },
      { id: "g8h2_03d", text: "Lên ý tưởng kiểu dáng và phối màu vỏ đèn cho bắt mắt", domainWeights: { NGHE_THUAT_SANG_TAO: 2 }, trackWeights: A },
    ],
  },
  {
    id: "g8h2_04",
    order: 204,
    scenario: "Quạt điện nhà em quay yếu và kêu to. Em muốn làm việc nào nhất?",
    options: [
      { id: "g8h2_04a", text: "Rút phích cắm, cùng người lớn tháo lồng quạt lau bụi, tra dầu", domainWeights: { THE_CHAT_THU_CONG: 2 }, trackWeights: V },
      { id: "g8h2_04b", text: "Tìm hiểu nguyên lý động cơ điện làm cánh quạt quay thế nào", domainWeights: { KHOA_HOC_KHAM_PHA: 2 }, trackWeights: A },
      { id: "g8h2_04c", text: "Tìm cách thông gió, làm mát chuồng trại cho vật nuôi ngày nóng", domainWeights: { NONG_LAM_NGU_MOI_TRUONG: 2 }, trackWeights: A },
      { id: "g8h2_04d", text: "Phụ hỏi giá linh kiện ở chợ để chọn phương án sửa hợp lý", domainWeights: { KINH_DOANH_DICH_VU: 2 }, trackWeights: V },
    ],
  },
  {
    id: "g8h2_05",
    order: 205,
    scenario: "Lớp làm hệ thống tưới rau tự động cho vườn trường. Em nhận phần nào?",
    options: [
      { id: "g8h2_05a", text: "Cài đặt bộ hẹn giờ cho máy bơm nhỏ dưới sự hướng dẫn thầy cô", domainWeights: { KY_THUAT_CONG_NGHE: 1, THE_CHAT_THU_CONG: 1 }, trackWeights: A },
      { id: "g8h2_05b", text: "Trồng rau theo luống và chăm sóc vườn rau phát triển đều", domainWeights: { NONG_LAM_NGU_MOI_TRUONG: 2 }, trackWeights: V },
      { id: "g8h2_05c", text: "Tính chi phí ống dẫn, hạt giống và dự trù kinh phí cho vườn rau", domainWeights: { KINH_DOANH_DICH_VU: 2 }, trackWeights: A },
      { id: "g8h2_05d", text: "Tổ chức buổi hướng dẫn các em lớp 6 cùng chăm sóc vườn trường", domainWeights: { XA_HOI_GIAO_DUC_NHAN_VAN: 2 }, trackWeights: V },
    ],
  },
];

/** G9_HK1 - Cong nghe 9 dinh huong nghe nghiep: lap dat mang dien trong nha, nong - lam nghiep. */
const G9_HK1: RawQuestion[] = [
  {
    id: "g9h1_01",
    order: 301,
    scenario: "Mùa khô, ruộng nương nhà em thiếu nước tưới. Em muốn phụ việc nào nhất?",
    options: [
      { id: "g9h1_01a", text: "Cùng người lớn lắp ống dẫn nước từ suối về các luống cây", domainWeights: { NONG_LAM_NGU_MOI_TRUONG: 2 }, trackWeights: V },
      { id: "g9h1_01b", text: "So sánh công suất máy bơm để chọn loại đủ nước, ít tốn điện", domainWeights: { KY_THUAT_CONG_NGHE: 1, KINH_DOANH_DICH_VU: 1 }, trackWeights: A },
      { id: "g9h1_01c", text: "Đo độ ẩm đất ở nhiều vị trí để xác định chỗ cần tưới trước", domainWeights: { KHOA_HOC_KHAM_PHA: 2 }, trackWeights: V },
      { id: "g9h1_01d", text: "Tính lượng đá, cát, xi măng cần thiết để xây bể chứa nước", domainWeights: { THE_CHAT_THU_CONG: 2 }, trackWeights: A },
    ],
  },
  {
    id: "g9h1_02",
    order: 302,
    scenario: "Rừng thông gần bản dễ cháy vào mùa khô. Em muốn góp sức bằng cách nào?",
    options: [
      { id: "g9h1_02a", text: "Cùng tổ bảo vệ rừng phát dọn thực bì làm đường ranh cản lửa", domainWeights: { NONG_LAM_NGU_MOI_TRUONG: 2 }, trackWeights: V },
      { id: "g9h1_02b", text: "Theo dõi nắng, gió, độ ẩm để dự báo những ngày có nguy cơ cháy", domainWeights: { KHOA_HOC_KHAM_PHA: 2 }, trackWeights: A },
      { id: "g9h1_02c", text: "Lên kịch bản và dựng video ngắn nhắc bà con không đốt nương", domainWeights: { NGHE_THUAT_SANG_TAO: 2 }, trackWeights: A },
      { id: "g9h1_02d", text: "Thực hành các bước sơ cứu bỏng nhẹ cùng cán bộ y tế xã", domainWeights: { SUC_KHOE_CONG_DONG: 2 }, trackWeights: V },
    ],
  },
  {
    id: "g9h1_03",
    order: 303,
    scenario: "Xe máy điện của chú hàng xóm đi được ít quãng đường hơn trước. Em thích...",
    options: [
      { id: "g9h1_03a", text: "Phụ thợ kiểm tra ắc-quy và bộ sạc theo hướng dẫn an toàn", domainWeights: { KY_THUAT_CONG_NGHE: 2 }, trackWeights: V },
      { id: "g9h1_03b", text: "Tìm hiểu sự khác nhau giữa ắc-quy chì và pin lithium trên xe điện", domainWeights: { KHOA_HOC_KHAM_PHA: 2 }, trackWeights: A },
      { id: "g9h1_03c", text: "Tính chi phí dụng cụ nếu mở một tiệm sửa xe điện nhỏ ở bản", domainWeights: { KINH_DOANH_DICH_VU: 2 }, trackWeights: A },
      { id: "g9h1_03d", text: "Quan sát thợ hàn và phụ đo đạc lại khung giá chở hàng bị gãy", domainWeights: { THE_CHAT_THU_CONG: 2 }, trackWeights: V },
    ],
  },
  {
    id: "g9h1_04",
    order: 304,
    scenario: "Gia đình định trồng một đồi cây lâm nghiệp. Em muốn đảm nhận phần nào?",
    options: [
      { id: "g9h1_04a", text: "Tìm hiểu đặc tính đất đồi để chọn giống cây và phân bón hợp lý", domainWeights: { NONG_LAM_NGU_MOI_TRUONG: 2 }, trackWeights: A },
      { id: "g9h1_04b", text: "Phụ ghi chép chi phí giống, công trồng và ước tính nguồn thu", domainWeights: { KINH_DOANH_DICH_VU: 2 }, trackWeights: V },
      { id: "g9h1_04c", text: "Tìm hiểu các loại cây dược liệu có thể trồng xen dưới tán rừng", domainWeights: { SUC_KHOE_CONG_DONG: 2 }, trackWeights: A },
      { id: "g9h1_04d", text: "Ghi hình quá trình cây lớn qua từng mùa làm tư liệu cho bản", domainWeights: { NGHE_THUAT_SANG_TAO: 2 }, trackWeights: V },
    ],
  },
  {
    id: "g9h1_05",
    order: 305,
    scenario: "Giờ Công nghệ 9 có bài lắp đặt mạng điện trong nhà. Em thích việc nào?",
    options: [
      { id: "g9h1_05a", text: "Đi dây, lắp ổ cắm và công tắc trên bảng thực hành cùng thầy cô", domainWeights: { KY_THUAT_CONG_NGHE: 2 }, trackWeights: V },
      { id: "g9h1_05b", text: "Vẽ bản vẽ mặt bằng căn nhà, tính khoảng cách lắp đặt cho hợp lý", domainWeights: { THE_CHAT_THU_CONG: 2 }, trackWeights: A },
      { id: "g9h1_05c", text: "Bố trí ánh sáng, màu đèn cho mô hình căn nhà trông ấm cúng, hài hòa", domainWeights: { NGHE_THUAT_SANG_TAO: 2 }, trackWeights: V },
      { id: "g9h1_05d", text: "Tổng hợp quy tắc an toàn điện để trình bày trước cả lớp", domainWeights: { XA_HOI_GIAO_DUC_NHAN_VAN: 2 }, trackWeights: A },
    ],
  },
];

/** G9_HK2 - giai doan chot luong truoc thi tuyen sinh: tinh huong gian tiep ve huong hoc/lam sau lop 9. */
const G9_HK2: RawQuestion[] = [
  {
    id: "g9h2_01",
    order: 401,
    scenario: "Hè này địa phương mở bốn lớp trải nghiệm ngắn ngày. Em muốn đăng ký lớp nào?",
    options: [
      { id: "g9h2_01a", text: "Thực hành lắp mạch điện dân dụng và kiểm tra xe máy điện", domainWeights: { KY_THUAT_CONG_NGHE: 2 }, trackWeights: V },
      { id: "g9h2_01b", text: "Học vẽ đồ họa, dựng phim ngắn và thiết kế sân khấu", domainWeights: { NGHE_THUAT_SANG_TAO: 2 }, trackWeights: A },
      { id: "g9h2_01c", text: "Thực hành kỹ thuật ghép cây ăn quả và chăm sóc vật nuôi", domainWeights: { NONG_LAM_NGU_MOI_TRUONG: 2 }, trackWeights: V },
      { id: "g9h2_01d", text: "Tìm hiểu kiến thức chăm sóc sức khỏe ban đầu cho cộng đồng", domainWeights: { SUC_KHOE_CONG_DONG: 2 }, trackWeights: A },
    ],
  },
  {
    id: "g9h2_02",
    order: 402,
    scenario: "Khi học một kỹ năng hay kiến thức mới, em thấy mình tiếp thu tốt nhất khi...",
    options: [
      { id: "g9h2_02a", text: "Được cầm dụng cụ thực hành ngay để tạo ra sản phẩm cụ thể", domainWeights: { THE_CHAT_THU_CONG: 2 }, trackWeights: V },
      { id: "g9h2_02b", text: "Được đọc tài liệu, hiểu rõ nguyên lý vì sao rồi mới áp dụng", domainWeights: { KHOA_HOC_KHAM_PHA: 2 }, trackWeights: A },
      { id: "g9h2_02c", text: "Được xem người giỏi làm mẫu từng bước rồi tập làm theo", domainWeights: {}, trackWeights: N },
      { id: "g9h2_02d", text: "Được tóm tắt ý chính và giảng lại cho bạn khác cùng hiểu", domainWeights: { XA_HOI_GIAO_DUC_NHAN_VAN: 2 }, trackWeights: A },
    ],
  },
  {
    id: "g9h2_03",
    order: 403,
    scenario: "Nếu được chọn cách rèn luyện trong hai năm tới, em thấy cách nào hợp nhất?",
    options: [
      { id: "g9h2_03a", text: "Học sâu các môn lý thuyết để chuẩn bị cho ngành sư phạm, y dược", domainWeights: { XA_HOI_GIAO_DUC_NHAN_VAN: 1, SUC_KHOE_CONG_DONG: 1 }, trackWeights: A },
      { id: "g9h2_03b", text: "Kết hợp học văn hóa và khám phá dần ngành nghề phù hợp với mình", domainWeights: {}, trackWeights: N },
      { id: "g9h2_03c", text: "Tìm hiểu sâu về bản vẽ kỹ thuật, vật liệu và kết cấu công trình", domainWeights: { THE_CHAT_THU_CONG: 2 }, trackWeights: A },
      { id: "g9h2_03d", text: "Sớm tập bán hàng, quản lý homestay hoặc chế biến đặc sản địa phương", domainWeights: { KINH_DOANH_DICH_VU: 2 }, trackWeights: V },
    ],
  },
  {
    id: "g9h2_04",
    order: 404,
    scenario: "Em hình dung một ngày làm việc tương lai của mình giống khung cảnh nào nhất?",
    options: [
      { id: "g9h2_04a", text: "Cùng đồng đội lắp đặt và bảo trì hệ thống điện mặt trời", domainWeights: { KY_THUAT_CONG_NGHE: 2 }, trackWeights: V },
      { id: "g9h2_04b", text: "Trực tiếp lấy và kiểm tra mẫu đất, nước bằng thiết bị đo lường", domainWeights: { KHOA_HOC_KHAM_PHA: 2 }, trackWeights: V },
      { id: "g9h2_04c", text: "Chăm sóc, thăm khám và tư vấn sức khỏe cho bà con ở trạm y tế", domainWeights: { SUC_KHOE_CONG_DONG: 2 }, trackWeights: V },
      { id: "g9h2_04d", text: "Đón khách ở homestay của bản, giới thiệu món ăn và sản phẩm địa phương", domainWeights: { KINH_DOANH_DICH_VU: 2 }, trackWeights: V },
    ],
  },
  {
    id: "g9h2_05",
    order: 405,
    scenario: "Điều gì khiến em thấy tự hào nhất sau khi hoàn thành một công việc?",
    options: [
      { id: "g9h2_05a", text: "Thấy thiết bị hoặc đồ vật mình làm ra hoạt động trơn tru ngay", domainWeights: { KY_THUAT_CONG_NGHE: 1, THE_CHAT_THU_CONG: 1 }, trackWeights: V },
      { id: "g9h2_05b", text: "Hiểu thấu đáo cách chăm cây, giữ rừng giúp mùa vụ bền vững hơn", domainWeights: { NONG_LAM_NGU_MOI_TRUONG: 2 }, trackWeights: A },
      { id: "g9h2_05c", text: "Thấy người mình hướng dẫn hoặc giúp đỡ tiến bộ và vui hơn", domainWeights: { XA_HOI_GIAO_DUC_NHAN_VAN: 2 }, trackWeights: N },
      { id: "g9h2_05d", text: "Thấy sân khấu, tranh vẽ hoặc video mình dựng được mọi người yêu thích", domainWeights: { NGHE_THUAT_SANG_TAO: 2 }, trackWeights: V },
    ],
  },
];

const withTerm = (term: ContentTerm, qs: RawQuestion[]): SurveyQuestion[] =>
  qs.map((q) => ({ ...q, curriculumTerm: term, active: q.active ?? true }));

export const SURVEY_QUESTIONS: SurveyQuestion[] = [
  ...withTerm("ALL", CORE),
  ...withTerm("G8_HK1", G8_HK1),
  ...withTerm("G8_HK2", G8_HK2),
  ...withTerm("G9_HK1", G9_HK1),
  ...withTerm("G9_HK2", G9_HK2),
];

/** So cau DANG DUNG (active) trong toan bo ngan hang cau hoi. */
export function getSurveyQuestionCount(): number {
  return SURVEY_QUESTIONS.filter((q) => q.active).length;
}
