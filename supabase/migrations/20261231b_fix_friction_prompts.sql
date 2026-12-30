-- ============================================================================
-- MIGRATION 2026-12-31b: Sua loi van phong friction_prompt khop thang 1-5
-- ----------------------------------------------------------------------------
-- Truoc do mot so bai hoi "phan nao / buoc nao" nhung phia duoi lai la thang
-- danh gia cam nhan 1-5. Cap nhat rieng cot `friction_prompt` (khong doi buoc,
-- khong doi dap an, giu nguyen version & khoa ngoai task_attempts).
-- ============================================================================
begin;

update exploration_tasks
set friction_prompt = 'Khi phải phân loại ưu tiên 4 ca cùng lúc dưới áp lực, đọc kỹ chỉ số sinh hiệu và giữ nguyên tắc an toàn thuốc, em thấy thế nào?'
where id = 'task_suc_khoe_phong_y_te' and version = 1;

update exploration_tasks
set friction_prompt = 'Khi phải kiểm tra từng đơn vị kW/W/BTU, tính tải điện và giữ nguyên tắc an toàn khi từ chối yêu cầu thay CB 40A, em thấy thế nào?'
where id = 'task_ky_thuat_cb_xuong_may' and version = 1;

update exploration_tasks
set friction_prompt = 'Khi phải tính toán bóc phí ẩn, giữ quỹ dự phòng 10% và giải thích khi từ chối đề xuất vượt ngân sách của các bạn, em thấy thế nào?'
where id = 'task_kinh_doanh_du_toan_hoi_trai' and version = 1;

update exploration_tasks
set friction_prompt = 'Khi phải đối chiếu lịch sai, cắt bỏ chữ thừa theo giới hạn in đen trắng và phác thảo khung bố cục ra giấy, em thấy thế nào?'
where id = 'task_nghe_thuat_to_roi_den_trang' and version = 1;

update exploration_tasks
set friction_prompt = 'Khi phải giữ trung lập giữa hai bên đang bực bội và lựa từng câu chữ cho cả hai đều thấy được tôn trọng, em thấy thế nào?'
where id = 'task_xa_hoi_hoa_giai_san' and version = 1;

insert into schema_migrations (version)
values ('20261231b_fix_friction_prompts')
on conflict (version) do nothing;

commit;
