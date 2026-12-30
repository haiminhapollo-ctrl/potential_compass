# Quản trị dữ liệu, phương pháp và giới hạn — Potential Compass

Tài liệu này trả lời các mục của *Báo cáo rà soát Data Science* (10/2026) về cách gọi tên, phương pháp, quyền riêng tư và những gì hệ thống **chưa** làm được.

## 1. Hệ thống này là gì (và không là gì)

**Pipeline thật:** dữ liệu (khảo sát + đánh giá hoạt động) → **bộ chấm điểm theo quy tắc cố định** (`scoring.ts`) → **mô hình ngôn ngữ (Gemini) chỉ diễn giải** điểm thành lời văn, hoặc dùng mẫu có sẵn khi không có AI.

- Đây **không phải** hệ thống học máy. Không có mô hình học từ dữ liệu, không dự đoán kết quả, Gemini không chấm điểm và không thấy tên/mã học sinh.
- Kết quả là **hồ sơ sở thích** (mức hứng thú với 8 nhóm lĩnh vực qua tình huống đời sống), **không phải** đánh giá năng lực, không phải bài kiểm tra chuẩn hóa, không phải kết luận nghề nghiệp.
- Mỗi đoạn nhận xét lưu nguồn gốc: AI hay mẫu, tên model, phiên bản prompt, thời điểm. Giao diện ghi rõ điều này cho học sinh và giáo viên.

## 2. Công thức chấm điểm (phiên bản `v4-2026-10`)

1. **Khảo sát** — mỗi nhóm tính phân vị so với một người chọn ngẫu nhiên trên chính bộ câu hỏi: `100 × [P(R < điểm thô) + ½·P(R = điểm thô)]`. 50 = ngang người chọn bừa. Thang cố định nên điểm một nhóm không phụ thuộc nhóm khác và so sánh được giữa học sinh, giữa các tuần. Tự bù chênh lệch cấu trúc bộ câu hỏi: mô phỏng người chọn ngẫu nhiên cho mỗi nhóm đứng đầu 11,7–13,4% (lý tưởng 12,5%).
2. **Hoạt động** — mỗi đánh giá sao được căn giữa theo (a) mức trung bình chung, (b) bài đó thường được chấm cao/thấp thế nào (chất lượng bài), (c) thói quen chấm của chính em (tính cân bằng theo nhóm). Điểm cộng/trừ = `40 × Σ(đánh giá đã căn giữa) / (3 + số bằng chứng)` → luôn nhỏ hơn ±40, càng nhiều bằng chứng càng ảnh hưởng nhiều, đánh giá ở mức trung bình của chính em không cộng/trừ. Hoạt động có nhóm phụ tính thêm trọng số 0,5.
3. **Điểm nhóm** = kẹp(khảo sát + hoạt động, 0, 100).
4. **Nhãn "Nổi bật"** (từ v4): nhóm trong top 3 có giá trị **chưa làm tròn** (khảo sát + hoạt động) vượt `notableThreshold(n)`, với n là số lần đánh giá hoạt động. Ngưỡng tăng tuyến tính từ 97,2 (mới có khảo sát) lên 100 (từ 8 lần đánh giá). Nếu không nhóm nào có nhãn, giao diện báo "hồ sơ ban đầu…" (chưa có hoạt động) hoặc "chưa phân biệt rõ"; nhận xét và tổng kết tuần cũng không gọi nhóm nào là nổi bật.
   - *Vì sao bỏ ngưỡng 60:* điểm là phân vị **từng nhóm**, nên người chọn bừa có khoảng 40% khả năng đạt ≥ 60 ở mỗi nhóm. Vì thế nhóm cao nhất trong 8 nhóm gần như luôn ≥ 60. Mô phỏng: 100% người chọn bừa có nhãn (trung bình 2,9 nhãn), và thông báo "chưa phân biệt rõ" không bao giờ hiện. Đây là bài toán so sánh bội, nên ngưỡng phải đặt trên **nhóm cao nhất** của người trả lời bừa.
   - *Mức hiện tại:* 20% người trả lời bừa (`NOTABLE_ALPHA`) vẫn có ít nhất một nhãn; mô phỏng cho 18–22% ở mọi số lần đánh giá. Phải so trên giá trị chưa làm tròn, vì điểm đã làm tròn chạm trần 99 ngay từ phân vị 90%. Một ngưỡng cố định 97,2 sẽ để người trả lời bừa có thêm chấm sao bừa đạt nhãn 31–33%, nên ngưỡng phải tăng theo số hoạt động.
   - *Đánh đổi:* trong mô phỏng, em trả lời thật nhưng đọc hiểu kém chỉ khoảng 50% có nhãn ngay sau khảo sát; em đọc hiểu ổn khoảng 78%, sau 21 ngày hoạt động khoảng 90%. Mức 20% là quyết định sản phẩm, **đã được giáo viên duyệt (18/10/2026)** cùng câu chữ thông báo. Đổi ngưỡng: `npm run analyze:scoring` in phân vị cần dùng; `npm run check:logic` kiểm tra tự động tỷ lệ người trả lời bừa có nhãn.
   - *Ngưỡng riêng từng nhóm (đã kiểm tra 17/10/2026):* điểm khảo sát đã là phân vị so với người chọn bừa của **từng nhóm**, nên một ngưỡng chung trên thang phân vị tương đương mỗi nhóm một ngưỡng điểm thô riêng. Mô phỏng 20.000 người chọn bừa: ngay sau khảo sát, nhãn sai rơi vào từng nhóm 1,6–3,6% (lý tưởng 2,5%). Chênh lệch này do điểm thô là số nguyên (20 câu), nên mỗi nhóm chỉ đạt được vài mức tỷ lệ, và ngưỡng hiện tại đã cho mọi nhóm mức gần 2,5% nhất. Đặt ngưỡng riêng (không ngẫu nhiên hóa) không cải thiện được. Từ 2 lần đánh giá hoạt động trở lên, các nhóm đã đều nhau (1,7–3,3%).

**Cơ sở chọn tham số:** `npm run analyze:scoring` mô phỏng 1.200 học sinh có sở thích ẩn biết trước. Cấu hình hiện tại khôi phục đúng nhóm thích nhất 82% (chỉ khảo sát: 66%; ngẫu nhiên: 12,5%), nhóm thích nhất nằm trong top 3 ở 96%. Đây là giả định mô phỏng — **phải hiệu chỉnh lại bằng dữ liệu pilot** (chạy lại script trên dữ liệu thật + nhãn đánh giá).

**Bộ khảo sát:** 20 câu (thêm 4 câu 10/2026 để nhóm Kỹ thuật, Sức khỏe, Khoa học, Nông–Lâm có đủ câu: mỗi nhóm xuất hiện 11–19 lần, trước là 6–16). Mô phỏng cho thấy chỉ chỉnh trọng số mà không thêm câu thì không cải thiện (độ lệch theo "% điểm tối đa" còn tăng), nên không áp dụng. Đáp án q04d, q12d không chấm nhóm nào là lựa chọn trung lập có chủ đích.

**Thứ tự đáp án xáo theo từng học sinh** (`src/lib/survey.ts`, cố định mỗi lần mở). Trước đây vị trí gắn chặt với nhóm: Kỹ thuật có 12/17 điểm trọng số ở vị trí A, Nghệ thuật có 17/25 ở vị trí C. Hệ quả: em hay chọn phương án đầu bị đẩy về nhóm Kỹ thuật một cách có hệ thống, và em bấm "toàn A" vẫn ra hồ sơ rất rõ (Kỹ thuật 100). Sau khi xáo, bấm cùng một vị trí gần như ngẫu nhiên và bị ngưỡng "Nổi bật" chặn lại. Vị trí em thấy được lưu ở `survey_responses.display_position`; `npm run analyze:survey` kiểm tra thiên lệch vị trí (mỗi vị trí kỳ vọng ~25%).

**Thứ tự câu hỏi cũng xáo theo từng học sinh** (từ 18/10/2026, `questionsInDisplayOrder`). Mục đích: câu đầu và câu cuối bài không còn luôn là một câu cố định (em mệt dần về cuối bài nên hay làm vội các câu sau), và cả lớp không chép được "câu 5 chọn gì". Thứ tự cố định với mỗi em, nên T1, T2 và trang xem lại cùng một thứ tự, đúng yêu cầu B1 là không đổi thứ tự giữa hai lần đo. Vị trí câu được lưu ở `survey_responses.question_position`; cờ "chọn cùng vị trí ở nhiều câu liền nhau" xét theo thứ tự em thấy. Cặp T1/T2 có T1 làm trước ngày xáo sẽ khác thứ tự; `analyze:survey` cảnh báo để tách riêng khi kết luận.

**Đổi công thức:** tăng `SCORING_VERSION`, chạy `npm run recompute:profiles`. Hồ sơ và snapshot lưu phiên bản, thống kê lớp không trộn hai phiên bản.

## 3. Quy trình thay đổi nội dung

| Thay đổi | Ai làm | Cách làm | Dữ liệu cũ |
|---|---|---|---|
| Sửa chữ câu hỏi/đáp án | Giáo viên | Trang "Câu hỏi khảo sát" | Nhật ký giữ bản cũ; câu trả lời cũ lưu `survey_version` lúc trả lời |
| Sửa trọng số đáp án, thêm/bớt câu | Người soạn nội dung + duyệt bởi người phụ trách dự án | Sửa `survey-questions.ts`, chạy `npm run analyze:survey` + `check:logic`, seed, `recompute:profiles` | `content_hash` đổi → biết điểm nào tính trên nội dung nào |
| Thêm/sửa/tắt hoạt động, tài nguyên | Giáo viên | Trang "Hoạt động", "Tài nguyên" | Nhật ký `content_audit_log` |
| Mở/đóng đợt khảo sát lại (T2…) | Giáo viên | Trang "Lớp học" | Mỗi lần làm là một bản ghi `survey_attempts` riêng, lần cũ giữ nguyên |

Mọi thay đổi nội dung được ghi vào `content_audit_log` (ai, gì, khi nào, bản trước/sau) và hiển thị ở trang "Câu hỏi khảo sát".

## 4. Quyền riêng tư và đạo đức dữ liệu (học sinh vị thành niên)

- **Tối thiểu dữ liệu:** không thu email, số điện thoại, giới tính, dân tộc. Đăng nhập bằng mã do giáo viên cấp.
- **Đồng ý:** chỉ xuất dữ liệu phân tích của học sinh đã có xác nhận phụ huynh. `check:data` cảnh báo học sinh có dữ liệu mà chưa có xác nhận.
- **Ẩn danh khi xuất:** `npm run export:dataset` băm id bằng HMAC (`EXPORT_SALT`), bỏ tên/mã, **không xuất văn bản tự viết** (chỉ độ dài). File xuất nằm trong `exports/` (không commit), chỉ dùng nội bộ nhóm phân tích.
- **AI:** Gemini chỉ nhận 8 điểm số, không nhận tên/mã/văn bản của học sinh; câu trả lời bị kiểm duyệt (bộ lọc an toàn mức nghiêm nhất, giới hạn độ dài câu, chặn link, từ chê bai, nhắc giới tính/dân tộc/hoàn cảnh) trước khi hiển thị.
- **Phân quyền:** mọi hành động của giáo viên kiểm tra vai trò và trường (không sửa/xóa học sinh trường khác); RLS trên Supabase giới hạn học sinh chỉ đọc dữ liệu của mình.
- **Đăng nhập giáo viên:** tài khoản riêng từng người (email + mật khẩu băm scrypt ở bảng `teacher_credentials` — bật RLS, không có policy nên chỉ server đọc được). Mật khẩu tạm bắt đổi ở lần đầu; sai 5 lần khóa 15 phút; đổi/đặt lại mật khẩu đăng xuất mọi phiên cũ. Quản trị viên của trường tạo tài khoản và đặt lại mật khẩu ở trang "Giáo viên" (mật khẩu tạm chỉ hiện một lần). Khẩn cấp: `npm run teacher:account -- reset <email>`.
- **Không dán nhãn học sinh:** danh sách "Nên hỏi thăm" (7 ngày không hoạt động), "Hồ sơ chưa phân biệt rõ", "tín hiệu trái chiều" và cờ "làm rất nhanh / chọn cùng vị trí" ở bài khảo sát đều chỉ là gợi ý để giáo viên chủ động hỏi, không phải đánh giá. Hệ thống không tự loại bài nào. Nếu sau này có mô hình dự đoán ngừng tương tác, kết quả chỉ dùng như tín hiệu "cần hỏi thăm" có con người xem xét — không bao giờ hiển thị cho học sinh, không gắn nhãn "sẽ bỏ cuộc".
- **Lưu giữ:** xóa học sinh → xóa toàn bộ dữ liệu liên quan (Supabase `on delete cascade`; chế độ chạy cục bộ cũng xóa kèm). Công cụ: `npm run data:retention -- --class <id>` hoặc `--inactive-before <YYYY-MM-DD>` (mặc định chỉ xem trước; thêm `--apply` mới xóa). **Đề xuất chính sách (cần nhà trường duyệt):** (1) xuất bộ dữ liệu ẩn danh (`export:dataset`) khi kết thúc pilot; (2) xóa toàn bộ dữ liệu định danh của lớp trong vòng 3 tháng sau khi kết thúc chương trình/năm học; (3) học sinh nghỉ học hoặc phụ huynh rút đồng ý: xóa trong 7 ngày; (4) không giữ dữ liệu định danh quá 12 tháng.
- **Thử nghiệm A/B:** chỉ thực hiện khi có đồng ý của nhà trường và phụ huynh; chia theo lớp; tính cỡ mẫu trước (`npm run analyze:metrics`).

## 5. Đánh giá — đã có gì, còn thiếu gì

**Đã có hạ tầng:**
- Nhật ký gợi ý `recommendation_events` (gồm cả gợi ý không được làm) → tỷ lệ chấp nhận gợi ý, đổi, để dành. Từ `dp-v3`, sự kiện "shown" ghi kèm **propensity** (xác suất được chọn theo cơ chế bốc thăm của daily-pick) và số ứng viên. Lưu ý: chính sách hiện tại không bao giờ gợi ý nhóm đã khám phá nhiều, nên propensity **không đủ** để đánh giá offline (IPS) một chính sách "ưu tiên nhóm em thích" (xác suất 0, vi phạm điều kiện positivity). Muốn đánh giá như vậy phải chủ động thêm một phần ngẫu nhiên — đây là quyết định sản phẩm.
- **Lần làm khảo sát** `survey_attempts`: mỗi lần nộp là một bản ghi riêng, không ghi đè. Giáo viên mở **đợt khảo sát lại** (T2…) cho cả lớp ở trang "Lớp học"; học sinh làm bài **trống** (không thấy đáp án cũ — đáp án chọn sẵn sẽ làm test-retest bị thổi phồng). Mỗi lần làm có thời điểm mở trang và nộp, nên tính được thời gian làm bài; bài form trống còn ghi thời điểm em chọn **từng câu** lần đầu (`survey_responses.first_answered_ms`), nên bắt được em làm chậm vài câu rồi bấm vội phần còn lại (cờ "làm rất nhanh" khi ít nhất nửa số câu được chọn chưa tới 5 giây sau câu trước).
- **Thời gian làm hoạt động thật** `activity_logs.started_at`/`finished_at` (đề xuất A5 bước 1): lần đầu mở trang hoạt động trong ngày → bấm hoàn thành, so với thời lượng dự kiến. **Mở rồi bỏ dở**: mở trang hoạt động khi form còn trống ghi sự kiện `opened` (không làm trong ngày = bỏ dở); mở bài khảo sát form trống ghi `survey_opens` (có lần mở mà chưa nộp đợt đó = đang bỏ dở). Chỉ dùng cho phân tích và để giáo viên hỏi thăm, không hiển thị cho học sinh.
- **Câu hỏi ôn nhanh sau hoạt động** (đề xuất A5 bước 2; quyết định 18/10/2026: dành cho **học sinh**, **có hiện điểm**). Mỗi hoạt động có 2 câu trắc nghiệm 3 đáp án, soạn sẵn từ hướng dẫn và ví dụ của hoạt động (**giáo viên đã rà soát 18/10/2026**; sửa ở trang "Hoạt động", soạn dạng văn bản, tối đa 5 câu). Quiz chỉ mở sau khi em làm xong hoạt động trong ngày, mỗi hoạt động một lần mỗi ngày. Thứ tự đáp án xáo theo từng em. Sau khi nộp, em thấy "đúng X/Y câu" kèm đáp án đúng và giải thích. Để giữ thông điệp "không phải bài kiểm tra năng lực": **điểm không tính vào hồ sơ sở thích**, không xếp hạng, và trang ghi rõ điều đó. Mỗi bài lưu kèm thời gian làm (mở → nộp) và phiên bản câu hỏi (`quiz_attempts`), vì có điểm mà không biết em làm trong 20 giây hay 5 phút thì không diễn giải được. `analyze:metrics` báo tỷ lệ làm, điểm trung bình, bài làm vội, những câu ít em làm đúng nhất (cần rà lại) và liên hệ với thời gian làm hoạt động.
- Nhãn đánh giá `outcome_labels`: (1) học sinh tự chọn tối đa 3 nhóm giống mình ở **cuối bài khảo sát trống, trước khi xem kết quả** (`label_phase = pre_result`); (2) học sinh đánh giá "kết quả có giống em không" sau khi xem (`post_result` — dễ bị neo vào điều hệ thống vừa nói, nên phân tích riêng); (3) giáo viên đánh giá "top 3 có phù hợp không". Tự nhận định của học sinh lớp 9 **không phải sự thật nền**: đồng thuận cao chỉ cho thấy hệ thống khớp với điều em đã nghĩ.
- `npm run analyze:metrics`: tỷ lệ hoàn thành gợi ý; thời gian làm hoạt động thật so với dự kiến; tỷ lệ mở trang hoạt động rồi bỏ dở; retention tuần 2/tuần 5; **Kaplan–Meier theo lớp** (em còn hoạt động đến cuối thời gian quan sát được xử lý là censored, không coi là bỏ cuộc); **đánh giá luật "Nên hỏi thăm" 7 ngày** đang chạy (bao nhiêu lần bật cờ, bao nhiêu em tự quay lại, tuần–lớp có nhiều em bật cờ cùng lúc = nguyên nhân ở mức lớp); độ phủ lĩnh vực (entropy); số sao trung bình theo thời gian; đồng thuận với nhãn trước/sau khi xem, có **kiểm định hoán vị giữa các em** (mức "trùng do may" giữ nguyên độ phổ biến từng nhóm); cỡ mẫu cần cho A/B.
- `npm run analyze:survey`: cấu trúc + EDA, **thiên lệch vị trí đáp án**, **test-retest** T1→T2 (Spearman từng nhóm kèm KTC 95% Bonett–Wright, tương quan hồ sơ trong từng em, Jaccard top 3 so với mức ngẫu nhiên 0,26 và kiểm định hoán vị, tỷ lệ giữ nhóm đứng đầu), **ảnh hưởng từng câu** (bỏ một câu → bao nhiêu % em đổi top 3), **tương quan câu–nhóm** (item-rest: điểm câu với tổng các câu còn lại của nhóm; khảo sát lựa chọn bắt buộc kéo tương quan xuống nên chỉ so tương đối giữa các câu), **khám phá CLR → PCA** (tỷ lệ 8 nhóm → log-ratio → PCA: nhóm nào hay đi cùng / đối nghịch; không thay Thurstonian IRT), tỷ lệ mở bài form trống mà chưa nộp, phân vị thời gian làm bài, **thời gian từng câu** (câu chậm bất thường ở mọi em = có thể khó đọc → đưa vào danh sách phỏng vấn).
- `npm run export:dataset`: mọi lần làm (`survey_attempts.csv`, `survey_responses.csv` có vị trí đáp án và thời điểm chọn từng câu; `activity_logs.csv` có thời gian làm thật và dự kiến), propensity, pha của nhãn, và bảng đặc trưng theo (học sinh, tuần) kèm nhãn `active_next_week`. Bảng đặc trưng có cột `class` để phân tầng và `active_this_week`: khi dự đoán ngừng tương tác **chỉ dùng dòng `active_this_week = 1`**, nếu không baseline "tuần sau giống tuần trước" sẽ đoán đúng hàng loạt dòng "đã nghỉ → vẫn nghỉ" và cho AUC cao giả.

**Mô hình sau pilot — công cụ đã có, số liệu thật cần pilot** (`npm run analyze:models`, `scripts/lib/models.ts`, có kiểm thử với đáp án biết trước trong `check:logic`):
- **Cox có biến thay đổi theo thời gian** (B2): biến tuần t → nguy cơ ngừng tuần t+1; hòa kiểu Efron (dữ liệu theo tuần, nhiều em ngừng cùng tuần); sai số chuẩn sandwich gom theo học sinh. Báo HR + KTC 95%, số em / dòng / sự kiện, cảnh báo khi dưới ~10 sự kiện mỗi biến.
- **Dự đoán ngừng tương tác** (B2): logistic L2 trên các tuần em còn hoạt động; GroupKFold theo học sinh **và** chia theo thời gian; AUC (KTC bootstrap theo học sinh), Brier, calibration, so với baseline "tuần sau giống tuần trước". Chỉ giữ mô hình khi hơn baseline rõ ở **cả hai** cách chia; nếu không thì giữ luật "Nên hỏi thăm" 7 ngày.
- **IPS** (A3): ước lượng tỷ lệ làm xong nếu đổi sang chính sách "ưu tiên hoạt động được chấm cao" trong cùng tập ứng viên. Tập ứng viên từng ngày được dựng lại bằng chính hàm của app (`candidatePools`), và kiểm tra khớp với propensity đã ghi. Báo IPS, SNIPS, KTC, cỡ mẫu hiệu dụng.
- **Lựa chọn bắt buộc kiểu Thurstonian** (B1): bản xấp xỉ logit (Luce thay probit, tải trọng cố định theo trọng số thiết kế, MAP với tiên nghiệm N(0, I)) → điểm chuẩn từng nhóm so sánh được giữa các em + độ tin cậy thực nghiệm. Trước khi dùng để tư vấn nên đối chiếu với gói R `thurstonianIRT`.
- **Chạy thử trên dữ liệu giả lập:** `npm run analyze:sim` sinh 140 em / 4 lớp / 10 tuần qua đúng logic của app (`scripts/simulate-pilot.ts`, ghi vào `sim-pilot/`, không đụng `data/` hay Supabase) rồi chạy mọi phân tích. Vì biết trước "sự thật", `analyze:models` in kèm để đối chiếu. Ở lần chạy 18/10/2026: IPS ước lượng 50,9% so với thật 50,0%; Cox tìm đúng chiều của các yếu tố thật nhưng HR bị kéo về 1, vì "ngừng" theo dữ liệu gồm cả những tuần em nghỉ ngẫu nhiên; mô hình dự đoán thắng baseline khi chia theo học sinh nhưng thua khi chia theo thời gian, nên chưa được giữ; điểm chuẩn kiểu Thurstonian gần sở thích thật hơn điểm hiện tại (r 0,69 so với 0,65). **Đây là số của dữ liệu giả lập, không phải kết quả về học sinh.**

**Chưa làm được:**
- Collaborative filtering / matrix factorization: cần tối thiểu hàng nghìn cặp học sinh–hoạt động; dưới ngưỡng đó sẽ overfit.
- Bandit (ε-greedy / Thompson): hiện cân bằng khám phá–khai thác bằng quy tắc (hoạt động chính khám phá nhóm ít thử; gợi ý "khám phá thêm" khai thác nhóm em vừa thích, em tự chọn). Cần dữ liệu để định nghĩa phần thưởng.
- Kiểm định bộ khảo sát: số liệu test-retest cần đợt T2 trong pilot (công cụ đã sẵn). Thurstonian IRT chuẩn (probit, ước lượng tải trọng): cần hàng trăm em trở lên và thiết kế chọn-1-trong-4 có đáp án chấm 2 nhóm hoặc trung lập không khớp TIRT chuẩn — hiện có bản xấp xỉ ở trên. Cronbach's alpha trên điểm thô sai lệch do ràng buộc tổng. **Đối chiếu RIASEC** — ⏸ **tạm dừng 18/10/2026**: nhóm dự án quyết định chưa làm bản dịch Mini-IP; mã nguồn giữ nguyên ở trạng thái khóa (giáo viên không bật được, học sinh không thấy gì). Thiết kế khi làm tiếp (quyết định 18/10/2026: có làm): mẫu con (lớp giáo viên bật ở trang "Lớp học", khoảng 40–60 em) làm thêm **O\*NET Mini-IP 30 câu** — bản rút gọn chính thức, chọn thay bản 60 câu vì nhóm học sinh này đọc chậm. Học sinh không nhận kết quả RIASEC. `analyze:survey` mục F tính tương quan giữa điểm 8 nhóm và loại RIASEC dự kiến theo **bảng ánh xạ chốt trước** (`DOMAIN_TO_RIASEC` trong `src/lib/riasec.ts`), so với các loại khác. **Việc nhóm dự án phải làm trước khi bật:** (1) ✅ bảng ánh xạ **đã được chuyên gia Bùi Văn Trung duyệt ngày 18/10/2026**, trước khi có dữ liệu RIASEC, giữ nguyên bản đề xuất — `MAPPING_HASH` lúc duyệt: `bda22d54` (`analyze:survey` in hash hiện tại; khác hash này = bảng đã bị sửa sau khi duyệt; không sửa sau khi xem dữ liệu); (2) lấy 30 câu và khóa chấm từ O\*NET (O\*NET Web Services hoặc báo cáo Mini-IP), dịch và nhờ giáo viên đọc thử với học sinh, điền vào `src/lib/content/riasec-items.ts` — khi chưa đủ 30 câu thì giáo viên chưa bật được; (3) giữ ghi nguồn và thông báo điều chỉnh theo O\*NET Tools Developer License (đã hiển thị ở trang làm bài và README), không ngụ ý Bộ Lao động Hoa Kỳ bảo trợ. Lưu ý: bộ này soạn cho người lớn ở Mỹ và chưa kiểm định với học sinh vùng cao, nên tương quan thấp có thể do bản dịch hoặc độ tuổi chứ không chỉ do bộ khảo sát — nên kèm **phỏng vấn nói to suy nghĩ (think-aloud) với 8–10 em**.
- Phân tích văn bản tự viết bằng mô hình ngôn ngữ tiếng Việt: hiện chỉ là dữ liệu định tính cho giáo viên đọc + quy tắc từ khóa đơn giản để gắn cờ "tín hiệu trái chiều". Cần mẫu do giáo viên gán nhãn tay trước khi tin bất kỳ phân loại tự động nào.

## 6. Lệnh vận hành

| Lệnh | Khi nào |
|---|---|
| `npm run check:logic` | Mỗi lần sửa code/nội dung (CI tự chạy) |
| `npm run check:data` | Trước mỗi lần phân tích/báo cáo |
| `npm run analyze:metrics` | Hằng tuần trong pilot |
| `npm run analyze:survey` | Khi sửa bộ câu hỏi; sau đợt khảo sát lại (T2); sau pilot |
| `npm run analyze:scoring` | Khi đổi tham số chấm điểm |
| `npm run analyze:models` | Sau pilot (đủ sự kiện): Cox, dự đoán ngừng, IPS, mô hình lựa chọn bắt buộc |
| `npm run analyze:sim` | Chạy thử mọi phân tích trên dữ liệu pilot giả lập (`sim-pilot/`, không đụng dữ liệu thật) |
| `npm run export:dataset` | Khi cần dữ liệu ẩn danh cho phân tích ngoài |
| `npm run recompute:profiles` | Sau khi đổi công thức/nội dung |
| `npm run teacher:account -- reset <email>` | Cấp mật khẩu tạm khi quản trị viên không tự làm được |
| `npm run data:retention -- …` | Thực thi chính sách lưu giữ/xóa dữ liệu (xem trước, rồi `--apply`) |
| `npm run ds:test` | Chạy bộ kiểm thử `pytest` cho `ds_pipeline/` |
| `npm run ds:report` | Sinh báo cáo kiểm định SVG + Markdown (`docs/reports/nus_data_science_validation.md`) |
| Cron `/api/cron/snapshot` | Tự động 23:17 hằng ngày (giờ VN) trên Vercel, cần biến `CRON_SECRET` |

## 7. Kiến trúc Data Science v2.0 — Mô hình 2 trục & Work Samples (12/2026)

1. **Tách biệt Lưu trữ khỏi Tính điểm & Đóng băng dữ liệu legacy:**
   - Bảng `activity_logs` cũ (3–5 phút, chấm 1–5 sao) được giữ ở chế độ **chỉ đọc (legacy archive)**. Tuyệt đối **không** chuyển đổi hay trộn lẫn vào `task_attempts` vì khác bản chất đo lường.
   - Không sửa công thức `SCORING_VERSION = "v5-2026-11"` của khảo sát trong `scoring.ts`.
2. **Mô hình đo lường 2 trục trực giao (`src/lib/work-samples/bayesian-profile.ts`):**
   - **Trục Sở thích (`Interest Axis`, 0–100):** ước lượng **Thurstonian / Luce MAP prior** `(μ₀, σ₀²)` cho từng học sinh từ khảo sát lựa chọn bắt buộc, cộng tín hiệu nhẹ khi em tự nguyện quay lại làm bài tiếp (`return_latency_sec ≤ 48h` và `wouldTryAgain = true`).
   - **Trục Độ hợp ma sát (`Friction Fit / Reality Check Axis`):** nhãn trạng thái chẩn đoán từ `task_attempts` (3 câu trắc nghiệm 1 chạm: `frictionTolerance`, `perceivedDifficulty`, `wouldTryAgain` + 6 trường telemetry hành vi). **Lọc bỏ hoàn toàn** lượt `low_confidence` (`τ = 0`); **bảo vệ** trường hợp `hint_separation` (*"Tố chất cao nhưng thiếu kiến thức nền — cần bổ trợ thay vì khuyên đổi ngành"*); xử lý bỏ dở bước 2–4 là tín hiệu **MNAR mềm (`soft_disconfirmation`)** thay vì trừ điểm cứng hay gán 0.
   - **Ma trận 2×2 Reality Check (chỉ giáo viên xem):** *Ưu tiên khám phá sâu* · *Kiểm tra lại (thiếu nền vs ảo tưởng nghề)* · *Tiềm năng ẩn* · *Loại trừ tạm thời*.
3. **Cập nhật Bayesian liên hợp & Bandit tối ưu Information Gain (`src/lib/work-samples/task-bandit.ts`):**
   - Gaussian Posterior `(μ_post, σ²_post)` kèm khoảng tin cậy 90% hiển thị cho giáo viên.
   - Chọn bài Work Sample tiếp theo bằng **Thompson Sampling** (mặc định), **UCB**, hoặc **Contrasting** qua biến môi trường `NEXT_PUBLIC_WS_REC_POLICY`, tối đa hóa lượng thông tin kỳ vọng `0.5·log2(1 + τ·σ²_post)` và ghi kèm `rec_policy`, `rec_propensity` phục vụ OPE.
4. **Pipeline kiểm định ngoại tuyến Python (`ds_pipeline/`):**
   - **Monte Carlo Simulation & Sensitivity Analysis** (`monte_carlo.py`): so sánh Survey-only, Naive Heuristic, Bayesian + Random, Thompson Sampling và UCB trên 4 archetype (`low_confidence`, `hint_separation`, `ultra_sparse`, `mnar_dropoff`).
   - **Step-level Survival Analysis & MNAR** (`survival_mnar.py`): Kaplan–Meier + Cox PH (`ties='efron'`) theo bước 1–4, kiểm chứng bias của complete-case deletion và zero-imputation.
   - **Hierarchical Linear Mixed-Effects** (`psychometrics_irt.py`): hiệu chỉnh độ khó/ma sát nội tại từng `ExplorationTask` và độ lệch chấm điểm cá nhân (`ICC`, 95% CI).
   - **Domain-Agnostic Behavioral Clustering** (`behavioral_clustering.py`): GMM chọn `K*` bằng **BIC** trên vector 4 chiều dày (`mean_expectation_gap`, `persistence_index`, `hint_dependency_rate`, `intentional_abandonment_rate`) — không điền 0 vào ma trận `em × 8 ngành` thưa — kèm đối chiếu **Bernoulli EM LCA** và kiểm định bắt buộc **Bootstrap Resampling ARI (`B = 200–500`)**.
5. **Quyền riêng tư:** `scripts/export-dataset.ts` chỉ xuất học sinh đã có `parent_consent_confirmed`, băm HMAC-SHA256 (`EXPORT_SALT`), và **tuyệt đối không xuất** `optionalNote` hay văn bản `short_text` thô (chỉ xuất `short_text_chars`).

