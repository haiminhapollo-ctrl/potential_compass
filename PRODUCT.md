# Product

<!-- impeccable:product-schema 1 -->

## Platform

Web app (**PWA** — trang web có thể dùng cả khi mất mạng giống ứng dụng điện thoại), live tại [https://potential-compass-phi.vercel.app/](https://potential-compass-phi.vercel.app/).

## Users

- **Người dùng chính: học sinh lớp 8–9 ở vùng cao và khu vực ít điều kiện**, sắp chọn hướng sau lớp 9 (học tiếp THPT, trung cấp hoặc học nghề 9+). Các em đăng nhập bằng **mã học sinh** do thầy cô cấp (không cần email), dùng trên điện thoại giá rẻ (sóng yếu, màn hình nhỏ) hoặc máy tính dùng chung ở phòng tin học.
  - Các em làm khảo sát tình huống ngắn, thử các hoạt động hằng ngày (3–5 phút) và **7 bài mô phỏng công việc ngắn** (10–12 phút) với thao tác chạm đơn giản, rồi xem hồ sơ sở thích thay đổi dần theo thời gian.
- **Người dùng phụ: giáo viên / quản trị nhà trường.** Tạo lớp, cấp mã học sinh, xác nhận đồng ý của phụ huynh, mở khóa phần giải đáp sau khi lớp làm xong bài mô phỏng, xem bản đồ **2 trục (Sở thích × Mức phù hợp thực tế)** và danh sách học sinh "Nên hỏi thăm".
- **Người đánh giá: thầy cô hướng dẫn và giám khảo cuộc thi KHKT.** Đánh giá cả sản phẩm thực tế lẫn phương pháp khoa học dữ liệu phía sau.

## Product Purpose

Giúp học sinh lớp 8–9 **khám phá sở thích và trải nghiệm công việc thực tế** thay vì chỉ làm một bài trắc nghiệm rồi thôi. Ứng dụng tách riêng hai nguồn thông tin: **điều em nghĩ mình thích** (khảo sát) và **cách em thật sự phản ứng khi thử việc ngắn** (bài mô phỏng). Nhận xét luôn khuyến khích em thử thêm, không bao giờ phán em "phải làm nghề gì".

## Positioning

- **Hai trục rõ ràng, không trộn lẫn:**
  - *Trục 1 — Sở thích:* chấm điểm công bằng qua khảo sát 20 câu tình huống, so với người chọn ngẫu nhiên (50 = ngang chọn bừa), nhãn "Nổi bật" có ngưỡng kiểm chuẩn (`NOTABLE_ALPHA = 0.2`).
  - *Trục 2 — Mức phù hợp qua trải nghiệm thật (Data Science v2.0):* 7 bài mô phỏng công việc ngắn với 3 câu phản hồi 1 chạm và **9 tín hiệu phía sau** (6 tín hiệu thao tác như thời gian, gợi ý, chỉnh sửa, bước dừng + 3 tín hiệu kỹ thuật kiểm tra mất mạng, chuyển tab, giờ thoát bài).
- **Cập nhật thông minh và minh bạch:** dùng **mô hình Bayesian** (cập nhật dần ước lượng mỗi khi có thêm dữ liệu mới, kèm khoảng tin cậy 90% để biết mức độ chắc chắn) và **thuật toán gợi ý bài tiếp theo (Multi-Armed Bandit)** chọn bài giúp hiểu thêm về em nhiều nhất. AI (Gemini) chỉ viết lời giải thích từ điểm đã có, không chấm điểm và không nhận tên hay mã học sinh.
- **8 nhóm lĩnh vực gần gũi vùng cao:** có Nông – Lâm – Ngư và Xây dựng, Cơ khí & Nghề thủ công; tên gọi trung lập về giới, không nhóm nào "cao hơn" nhóm nào.
- **Kiểm chứng trước trên dữ liệu mô phỏng:** có kiểm tra lặp lại (**test–retest T1→T2**, làm lại sau vài tuần xem kết quả có ổn định không), pilot giả lập bằng TypeScript (`sim-pilot/`) và bộ kiểm chứng Python (`ds_pipeline/`) với các lớp bảo vệ chống khớp quá mức (*overfitting*) trên cỡ mẫu nhỏ.

## Operating Context

- **Mạng yếu / mất mạng:** bài đang làm được lưu nháp ngay trên máy (tách riêng theo mã học sinh); kết quả chưa kịp gửi sẽ vào hàng đợi tạm trên trình duyệt (**IndexedDB**) để tự gửi lại khi có mạng.
- **Máy tính dùng chung:** nhiều em đăng nhập lần lượt trên cùng một máy, nên việc đăng xuất và tách riêng dữ liệu giữa các em rất quan trọng.
- **Vận hành theo lớp:** thầy cô cấp mã, đổi học kỳ và mở đợt khảo sát lại (T2). Mỗi đêm lúc 23:17 giờ VN, tác vụ tự động (**cron**) cập nhật hồ sơ và lưu bản chụp tuần.
- **Phát triển trên máy:** chế độ `DATA_BACKEND=local` dùng file JSON mẫu (`npm run seed:local`), cùng bộ mô phỏng (`npm run analyze:sim`, `npm run ds:test`).
- **Production:** [https://potential-compass-phi.vercel.app/](https://potential-compass-phi.vercel.app/) (chạy trên Vercel + Supabase). Mọi thay đổi được gộp vào nhánh `main` sẽ tự động triển khai lên bản chính.

## Capabilities and Constraints

- **Học sinh:**
  - Khảo sát 20 câu tình huống theo học kỳ (`G8_HK1`–`G9_HK2`, xáo thứ tự câu và đáp án cho từng em).
  - Hồ sơ sở thích 0–100 theo 8 nhóm, kèm nhận xét và tài nguyên gợi ý.
  - Hoạt động hằng ngày (3–5 phút, chấm sao + chọn cảm nhận) và Quiz ôn nhanh (không tính vào hồ sơ).
  - **7 bài mô phỏng công việc ngắn (Work Samples v2.0):** có tương tác trực quan, 3 câu phản hồi 1 chạm (`frictionTolerance`, `perceivedDifficulty`, `wouldTryAgain`), ẩn đáp án mẫu (`modelAnswer`) đến khi thầy cô mở thảo luận.
  - Tiện ích: Để dành làm sau (tối đa 5), đổi hoạt động (tối đa 2 lần/ngày), khám phá thêm (tối đa 2 hoạt động/ngày), tổng kết tuần.
- **Giáo viên:** quản lý lớp và mã học sinh; chỉnh sửa câu hỏi / hoạt động / tài nguyên; bật cổng giải đáp cho lớp; xem bản đồ 2 trục và các cờ hỗ trợ (như bài làm quá vội hoặc cần bổ sung kiến thức nền — không bao giờ hiện như nhận xét tiêu cực cho học sinh).
- **Kỹ thuật & giới hạn:**
  - Xây dựng bằng Next.js 15, React 19, Tailwind CSS, Supabase (PostgreSQL) và Python 3.12 (`ds_pipeline/`).
  - Chế độ `DATA_BACKEND=local` chỉ dùng để lập trình trên máy, không chạy trên Vercel.
  - Các file cập nhật cấu trúc cơ sở dữ liệu (**migration** trong `supabase/migrations/`) cần chạy trước khi bật tính năng mới ở production.
  - **Đăng nhập học sinh:** dùng cookie ký **HMAC** (thẻ đăng nhập có chữ ký chống giả mạo), hạn 30 ngày, không mật khẩu — phù hợp quy mô thí điểm nhỏ.
  - **Rủi ro còn mở trên máy dùng chung:** bản nháp bài làm đã tách theo `studentCode`, nhưng hàng đợi gửi bài khi mất mạng vẫn gửi theo phiên đăng nhập hiện tại nếu em khác đăng nhập ngay trước khi kịp đồng bộ.
  - **RIASEC (O\*NET Mini-IP):** đang tạm khóa vì bản dịch 30 câu tiếng Việt chưa hoàn thiện (**không tự viết hoặc sao chép**).
  - **Thuật ngữ cố định trong giao diện:** "Hồ sơ sở thích" (không gọi là năng lực), "Nổi bật", "Hoạt động hôm nay", "Khám phá thêm", "Để dành làm sau", "Tổng kết tuần", "Nên hỏi thăm", và tên 8 nhóm trong `src/lib/domains.ts`.

## Brand Commitments

- **Tên sản phẩm:** **Potential Compass**.
- **Giọng văn với học sinh:** xưng "em", gọi "thầy cô"; nhẹ nhàng, khích lệ, tránh từ kỹ thuật khó hiểu. Khi có lỗi, luôn hướng dẫn rõ em cần làm gì tiếp. Luôn nhắc đây là gợi ý khám phá, không phải kết luận nghề nghiệp.
- **Bản sắc văn hóa vùng cao:** giữ định hướng thiết kế "Tự nhiên – Đất – Giấy mộc" nhẹ máy, điểm xuyết hoa văn Trống đồng Đông Sơn, thổ cẩm, chim Lạc ở chi tiết nhỏ (chi tiết màu sắc và chữ nằm trong `DESIGN.md`).

## Evidence on Hand

- **Tài liệu:** `README.md`, `docs/data-governance.md`, `docs/data-dictionary.md`, `docs/hai-tinh-nang-noi-bat.md`, `docs/phan-luong-hoc-ky.md`, và báo cáo kiểm chứng `docs/reports/nus_data_science_validation.md` kèm 4 biểu đồ SVG.
- **Nội dung:** 8 nhóm lĩnh vực, bộ câu hỏi theo học kỳ, kho hoạt động, 7 bài mô phỏng công việc ngắn, tài nguyên gợi ý và bộ quiz (có rà soát của giáo viên).
- **Phê duyệt:** giáo viên duyệt ngưỡng `NOTABLE_ALPHA = 0.2`; chuyên gia Bùi Văn Trung duyệt bảng ánh xạ 8 nhóm → RIASEC (tính năng RIASEC hiện tạm khóa).
- **Kiểm chứng mô phỏng:** `npm run analyze:sim` (140 học sinh ảo / 10 tuần) và `npm run ds:test` / `npm run ds:report` (`ds_pipeline/`).
- **Chưa có và không được bịa:** dữ liệu thí điểm từ học sinh thật, số liệu sử dụng thực tế, lời chứng thực của học sinh/giáo viên, giải thưởng hay bài báo.

## Product Principles

1. **Khám phá, không phán xét:** hồ sơ phản ánh sở thích và trải nghiệm đang thay đổi, không phải điểm năng lực hay lời chốt nghề nghiệp.
2. **Minh bạch và kiểm chứng được:** mọi con số đến từ quy tắc/mô hình tái lập được; AI chỉ diễn đạt lại; không nói quá những gì chưa có dữ liệu thật chứng minh.
3. **Không làm mất bài của em:** máy yếu, mạng chập chờn hay máy dùng chung đều không được làm mất câu trả lời hay lộ bài sang bạn khác.
4. **Nhẹ nhàng, ít gõ chữ:** ưu tiên bấm chọn, chỉ mất vài phút mỗi lần, phần viết thêm luôn không bắt buộc.
5. **Công bằng và gần gũi:** không định kiến giới, không xếp hạng cao–thấp giữa các nhóm nghề, gắn với bối cảnh vùng cao.

## Accessibility & Inclusion

- Dễ đọc ngoài trời trên điện thoại giá rẻ (chữ tối thiểu 15px trên di động, độ tương phản cao).
- Dùng tốt bằng cả cảm ứng lẫn bàn phím máy tính phòng tin học; tôn trọng cài đặt giảm chuyển động (`prefers-reduced-motion`) để đỡ hao pin.
- Bảo vệ quyền riêng tư của học sinh vị thành niên: không thu thập email/số điện thoại/giới tính/dân tộc, chỉ xuất dữ liệu nghiên cứu khi có xác nhận đồng ý của phụ huynh (`parent_consent_confirmed = true`), và mã hóa ẩn danh mã học sinh trước khi phân tích.
