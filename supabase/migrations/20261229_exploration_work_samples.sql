-- ============================================================================
-- MIGRATION 2026-12-29: He thong hoat dong trai nghiem nghe nghiep
-- (High-Friction Work Samples - Exploration Spec v2.0)
-- ----------------------------------------------------------------------------
-- THU TU TRIEN KHAI:
--   1) Chay TOAN BO file nay trong Supabase SQL Editor (1 transaction).
--   2) Chay `npm run seed:supabase` de nap pilot task `task_khoa_hoc_rain_log` (v2).
--   3) Deploy code moi.
--
-- Nguyen tac:
--   - HOAN TOAN TACH BIET voi bang `activities` & `activity_logs` cu (3-5 phut)
--     de khong gay nhieu tin hieu scoring hien tai.
--   - Immutable Versioning cho `exploration_tasks`: khoa chinh kep (id, version),
--     chi so duy nhat ban active = true cho moi id. Khong bao gio sua de ban cu.
-- ============================================================================
begin;

-- 1) Dinh nghia nhiem vu trai nghiem co phien ban bat bien --------------------
create table if not exists exploration_tasks (
  id text not null,
  version integer not null check (version >= 1),
  active boolean not null default true,
  domain_code text not null references domains(code),
  sub_domain_tag text not null,
  track text not null check (track in ('shared', 'academic_only')),
  estimated_minutes integer not null check (estimated_minutes between 1 and 60),
  title text not null,
  core_friction text not null,
  opening_framing text not null,
  safety_disclaimer text,
  scenario_intro text not null,
  data_blocks jsonb not null default '[]',
  steps jsonb not null default '[]',
  friction_prompt text not null,
  post_task_loop jsonb not null,
  contrasting_domain_codes text[] not null default '{}',
  created_at timestamptz not null default now(),
  primary key (id, version),
  constraint exploration_tasks_health_safety_disclaimer check (
    domain_code <> 'SUC_KHOE_CONG_DONG'
    or (safety_disclaimer is not null and length(trim(safety_disclaimer)) > 0)
  )
);

-- Moi task id chi co toi da 1 phien ban dang hoat dong (active = true)
create unique index if not exists idx_exploration_tasks_one_active
  on exploration_tasks(id) where active = true;
create index if not exists idx_exploration_tasks_domain_active
  on exploration_tasks(domain_code, active);

-- 2) Ban ghi luot lam nhiem vu cua hoc sinh (TaskAttempt) ---------------------
create table if not exists task_attempts (
  attempt_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references students(id) on delete cascade,
  task_id text not null,
  task_version integer not null,
  status text not null check (status in ('in_progress', 'abandoned', 'completed')),
  abandoned_at_step_id text,
  abandon_reason text check (
    abandon_reason is null or abandon_reason in (
      'lost_interest_or_too_hard',
      'interrupted_or_no_time',
      'technical_or_network_issue',
      'did_not_understand_prompt',
      'skipped_without_reason'
    )
  ),
  step_responses jsonb not null default '{}',
  used_hint_step_ids text[] not null default '{}',
  time_spent_per_step_sec jsonb not null default '{}',
  total_active_sec integer not null default 0 check (total_active_sec >= 0),
  rubric_check_results jsonb not null default '{}',
  calibration_results jsonb not null default '{}',
  reflection jsonb,
  selected_micro_next_step boolean not null default false,
  synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (task_id, task_version) references exploration_tasks(id, version)
);

create index if not exists idx_task_attempts_user
  on task_attempts(user_id, created_at desc);
create index if not exists idx_task_attempts_task
  on task_attempts(task_id, task_version);

-- 3) Row Level Security (RLS) -------------------------------------------------
alter table exploration_tasks enable row level security;
alter table task_attempts enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies where tablename = 'exploration_tasks' and policyname = 'exploration_tasks_read_authenticated'
  ) then
    create policy "exploration_tasks_read_authenticated" on exploration_tasks
      for select using (auth.role() = 'authenticated');
  end if;

  if not exists (
    select 1 from pg_policies where tablename = 'exploration_tasks' and policyname = 'exploration_tasks_write_teacher'
  ) then
    create policy "exploration_tasks_write_teacher" on exploration_tasks
      for all using (is_teacher_or_admin()) with check (is_teacher_or_admin());
  end if;

  if not exists (
    select 1 from pg_policies where tablename = 'task_attempts' and policyname = 'task_attempts_self'
  ) then
    create policy "task_attempts_self" on task_attempts
      for all using (user_id = current_student_id()) with check (user_id = current_student_id());
  end if;

  if not exists (
    select 1 from pg_policies where tablename = 'task_attempts' and policyname = 'task_attempts_teacher_read'
  ) then
    create policy "task_attempts_teacher_read" on task_attempts
      for select using (
        user_id in (
          select s.id from students s
          join class_groups c on c.id = s.class_id
          where c.school_id = current_teacher_school_id()
        )
      );
  end if;
end $$;

-- 4) Seed pilot task_khoa_hoc_rain_log (v2) idempotent ------------------------
insert into exploration_tasks (
  id, version, active, domain_code, sub_domain_tag, track, estimated_minutes,
  title, core_friction, opening_framing, safety_disclaimer, scenario_intro,
  data_blocks, steps, friction_prompt, post_task_loop, contrasting_domain_codes
) values (
  'task_khoa_hoc_rain_log', 2, true, 'KHOA_HOC_KHAM_PHA', 'environmental_monitoring', 'shared', 12,
  'Nhật ký trạm đo mưa & cảnh báo sạt lở', 'Phát hiện bất thường nhỏ trong dữ liệu thô lặp đi lặp lại và kiên quyết không suy đoán hay bịa số liệu khi thiếu bằng chứng.', 'Đây không phải bài kiểm tra lấy điểm. Hãy coi như bạn đang làm thử vai trò người ghi chép trạm đo mưa ở bản trong 10 phút để xem kiểu công việc tỉ mỉ, bám sát số liệu này có hợp với mình không.', null, 'Bạn đang trực ghi chép dữ liệu 7 ngày mưa lớn tại một bản vùng cao. Trạm đo mưa tự động đặt gần bìa rừng nên có thể bị lá rụng làm tắc một phần. Hãy kiểm tra bảng số liệu, đối chiếu quy định cảnh báo và đưa ra quyết định báo tin.',
  '[{"type":"table","title":"Số liệu quan trắc 7 ngày (Tháng 8)","headers":["Ngày","Lượng mưa máy đo (mm)","Nước suối","Ghi nhận thực địa sườn dốc"],"rows":[["Ngày 1","30","Trong, mức bình thường","Đất khô"],["Ngày 2","45","Hơi đục","Đất ẩm"],["Ngày 3","65","Đục nhẹ, dâng 20 cm","Mưa đều từ chiều"],["Ngày 4","12","Đục đỏ, dâng nhanh 60 cm","Mưa rất to suốt đêm, nhiều lá rụng quanh trạm đo"],["Ngày 5","75","Đục đỏ, dâng 70 cm","Cây ven taluy nghiêng nhẹ, vết nứt đất rộng 2 cm"],["Ngày 6","90","Đục đỏ, chảy xiết","Vết nứt mở rộng lên 4 cm, đất lở vụn xuống rãnh"],["Ngày 7","35","Đục vừa, rút chậm","Trời tạnh dần, vết nứt giữ nguyên 4 cm"]]},{"type":"rule_card","title":"Quy định ngưỡng cảnh báo của huyện","items":["Cảnh báo Vàng (Theo dõi sát): Tổng lượng mưa 3 ngày liên tiếp >= 150 mm HOẶC xuất hiện vết nứt đất mới.","Cảnh báo Đỏ (Khuyến nghị di dời): Tổng lượng mưa 3 ngày liên tiếp >= 200 mm KÈM dấu hiệu biến dạng sườn dốc (vết nứt mở rộng, cây nghiêng hoặc đất lở vụn)."]}]'::jsonb,
  '[{"id":"step_1_faulty_day","order":1,"title":"Bắt lỗi cảm biến trong bảng số liệu","prompt":"Ngày nào máy đo mưa có khả năng cao bị tắc lá cây và ghi sai số liệu thực tế?","inputType":"single_choice","hint":"Hãy so sánh cột ''Lượng mưa máy đo'' với 2 cột bên phải (''Nước suối'' và ''Ghi nhận thực địa'') xem ngày nào số máy và thực tế trái ngược nhau.","options":[{"id":"d3","label":"Ngày 3"},{"id":"d4","label":"Ngày 4"},{"id":"d5","label":"Ngày 5"},{"id":"d7","label":"Ngày 7"}],"modelAnswer":{"summary":"Ngày 4 có dấu hiệu máy đo bị tắc một phần.","exactValue":"d4","expertReasoning":"Thực địa ghi nhận mưa rất to suốt đêm, nước suối đục đỏ dâng nhanh 60 cm và có nhiều lá rụng quanh trạm, nhưng máy chỉ báo 12 mm (thấp hơn cả ngày mưa nhỏ). Người làm quan trắc luôn đối chiếu chéo nhiều cột thay vì tin tuyệt đối một con số.","commonMistake":"Chọn Ngày 7 vì thấy số giảm xuống 35 mm mà quên rằng Ngày 7 thực tế trời đã tạnh dần và nước rút chậm."}},{"id":"step_2_cumulative_threshold","order":2,"title":"Kiểm tra ngưỡng mưa tích lũy","prompt":"Không tính Ngày 4 bị lỗi, hãy cộng tổng lượng mưa máy đo được của 3 ngày liên tiếp từ Ngày 5 đến Ngày 7 (nhập con số theo đơn vị mm).","inputType":"number_calc","unit":"mm","hint":"Lấy số ở cột ''Lượng mưa máy đo'' của Ngày 5 + Ngày 6 + Ngày 7.","modelAnswer":{"summary":"Tổng lượng mưa 3 ngày (Ngày 5–7) là 200 mm — đã chạm ngưỡng Cảnh báo Đỏ.","exactValue":200,"tolerance":0,"expertReasoning":"75 + 90 + 35 = 200 mm. Kèm theo dấu hiệu vết nứt mở rộng từ 2 cm lên 4 cm và đất lở vụn, tình huống đã đủ điều kiện Cảnh báo Đỏ mà không cần phải đoán mò hay tự sửa số liệu Ngày 4.","commonMistake":"Cộng nhầm sang Ngày 4 hoặc nghĩ rằng vì thiếu số liệu Ngày 4 nên không đủ căn cứ kết luận."}},{"id":"step_3_tradeoff_sjt","order":3,"title":"Xử lý tình huống đánh đổi","prompt":"Sáng Ngày 7, trời đã tạnh dần. Trưởng bản băn khoăn: ''Nếu báo động đỏ di dời 6 hộ dân mà đồi không sạt thì bà con mất công phàn nàn, hay đợi xem tối nay có mưa lại không?''. Với vai trò người quan trắc, bạn chọn cách xử lý nào?","inputType":"single_choice","hint":"Hãy kiểm tra lại điều kiện Cảnh báo Đỏ trong thẻ quy định và nhớ nguyên tắc trung thực dữ liệu.","options":[{"id":"opt_wait","label":"Đồng ý đợi thêm 1 ngày vì trời đã tạnh, tránh gây phiền hà nếu báo động giả."},{"id":"opt_exaggerate","label":"Khẳng định chắc chắn tối nay đồi sẽ sạt lở lớn để bà con sợ và chịu đi ngay."},{"id":"opt_evidence","label":"Giữ nguyên khuyến nghị Cảnh báo Đỏ dựa trên tổng mưa 200 mm và vết nứt 4 cm, giải thích đất đã ngậm nước có thể sạt trễ kể cả khi trời tạnh."},{"id":"opt_fabricate","label":"Tự ước lượng ghi thêm 100 mm vào Ngày 4 cho tổng mưa cao hẳn lên để trưởng bản dễ tin."}],"modelAnswer":{"summary":"Chọn phương án giữ nguyên khuyến nghị Cảnh báo Đỏ dựa trên bằng chứng đo được.","exactValue":"opt_evidence","expertReasoning":"Sạt lở đất thường xảy ra có độ trễ sau khi đất đã bão hòa nước dù trời đã ngớt mưa. Người làm khoa học/quan trắc không tự bịa số liệu (sai đạo đức nghề), không hù dọa phóng đại, mà trình bày đúng dữ kiện vượt ngưỡng để người chỉ huy quyết định kịp thời.","commonMistake":"Chọn cách hù dọa cho chắc ăn hoặc tự sửa số liệu Ngày 4 để báo cáo trông thuyết phục hơn."}},{"id":"step_4_alert_msg","order":4,"title":"Viết tin báo động thuần dữ kiện","prompt":"Viết tối đa 2 câu tin nhắn gửi trưởng bản vào sáng Ngày 7: chỉ nêu đúng con số và dấu hiệu quan sát được kèm mức cảnh báo, không suy đoán cảm tính.","inputType":"short_text","minChars":40,"maxChars":240,"hint":"Một tin báo chuẩn gồm 3 ý: (1) Con số mưa/vết nứt đo được, (2) Mức cảnh báo theo quy định, (3) Đề nghị hành động ngắn gọn.","modelAnswer":{"summary":"Tổng mưa Ngày 5–7 đạt 200 mm và vết nứt sườn dốc đã mở rộng từ 2 cm lên 4 cm kèm đất lở vụn, chạm mức Cảnh báo Đỏ. Đề nghị bản kiểm tra và di dời phòng ngừa các hộ dưới chân dốc dù trời đang tạnh.","expertReasoning":"Đây là một cách viết chuẩn của người làm quan trắc (không phải mẫu câu duy nhất đúng): ngắn gọn, có số liệu kiểm chứng được để người đọc ra quyết định ngay.","commonMistake":"Viết chung chung kiểu ''mưa to quá, chắc sắp sạt lở rồi'' mà thiếu số liệu cụ thể (200 mm, vết nứt 4 cm).","rubricChecks":[{"id":"rc_numbers","label":"Tin nhắn của bạn có nêu ít nhất 1 con số cụ thể từ bảng (như 200 mm hoặc vết nứt 4 cm) không?"},{"id":"rc_alert_level","label":"Bạn có nêu rõ mức Cảnh báo Đỏ hoặc đề nghị di dời/kiểm tra an toàn không?"},{"id":"rc_no_guess","label":"Bạn có tránh các câu suy đoán cảm tính hoặc khẳng định chắc chắn sẽ sạt lở không?"}]}}]'::jsonb,
  'Khi phải ngồi đối chiếu từng dòng số liệu, tính cộng dồn và viết báo cáo bám sát bằng chứng mà không được đoán mò, bạn thấy thế nào?',
  '{"disconfirmationInsight":"Nếu việc soi từng dòng số liệu và giữ mình không đoán mò khiến bạn thấy ngột ngạt, đó là một phát hiện rất có giá trị: bạn vừa tránh được những công việc kiểm nghiệm/quan trắc đòi hỏi kỷ luật dữ liệu cao. Hãy thử một nghề thiên về tương tác con người hoặc sáng tạo để so sánh cảm giác.","microNextStep":"Trong tuần này, thử ghi chép nhiệt độ hoặc thời tiết 3 ngày liên tiếp vào một bảng nhỏ và kiểm tra xem bạn có thích việc theo dõi số liệu lặp lại không.","pathwayBridge":{"vocationalPath":"Trung cấp / Cao đẳng kỹ thuật khí tượng thủy văn, trắc địa, kỹ thuật xét nghiệm hoặc kiểm định chất lượng nông sản (2–3 năm).","academicPath":"THPT (chú trọng Toán, Lý/Hóa/Sinh) -> Đại học các ngành Khoa học môi trường, Địa chất, Khí tượng, Kiểm nghiệm thực phẩm (4 năm).","localJobExamples":["Kỹ thuật viên trạm khí tượng thủy văn huyện/tỉnh","Nhân viên kiểm nghiệm mẫu nước/đất/nông sản","Cán bộ quan trắc công trình giao thông miền núi"],"keyFoundationSkills":["Đọc bảng biểu và đối chiếu chéo","Tính cộng dồn chính xác","Ghi chép khách quan không suy diễn"]},"parentSummarySnippet":"Con vừa thử làm công việc của người quan trắc thiên tai: soi bảng số liệu 7 ngày tìm lỗi máy đo và viết tin cảnh báo sạt lở. Nếu con thấy hứng thú với kiểu việc tỉ mỉ, bám sát bằng chứng này, các nghề kiểm nghiệm, trắc địa hoặc quan trắc môi trường ở tỉnh rất phù hợp."}'::jsonb,
  array['KINH_DOANH_DICH_VU', 'NGHE_THUAT_SANG_TAO']::text[]
) on conflict (id, version) do nothing;

insert into schema_migrations (version)
values ('20261229_exploration_work_samples')
on conflict (version) do nothing;

commit;
