-- ============================================================================
-- MIGRATION 2026-12-30: Cong mo doi chieu theo lop (Teacher-Gated Debrief)
-- ----------------------------------------------------------------------------
-- PHA 1 (CHUA CHAY LEN SUPABASE PRODUCTION - cho duyet truoc Pha 2/3)
--
-- Nguyen tac thiet ke:
--   1) KHONG them cot trang thai mo doi chieu vao `task_attempts`.
--   2) Khoa chinh kep `(class_id, task_id)` — KHONG tao `session_id` moi.
--   3) Ho tro bat (`is_unlocked = true`) va khoa lai (`is_unlocked = false`)
--      sach se theo tung lop + tung bai.
--   4) RLS:
--      - Hoc sinh chi SELECT cong cua CHINH lop minh.
--      - Giao vien/Admin chi thao tac cong cua cac lop THUOC truong minh.
--      - Service role (server) van luon tu tra `class_id` tu bang `students`
--        va kiem tra quyen so huu lop truoc khi doc/ghi.
-- ============================================================================
begin;

create table if not exists work_sample_debrief_gates (
  class_id uuid not null references class_groups(id) on delete cascade,
  task_id text not null check (length(trim(task_id)) > 0),
  is_unlocked boolean not null default false,
  unlocked_at timestamptz,
  unlocked_by uuid references teacher_accounts(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (class_id, task_id),
  constraint work_sample_debrief_gates_unlock_consistency check (
    (is_unlocked = false and unlocked_at is null)
    or (is_unlocked = true and unlocked_at is not null)
  )
);

create index if not exists idx_work_sample_debrief_gates_task
  on work_sample_debrief_gates(task_id, is_unlocked);

drop trigger if exists trg_work_sample_debrief_gates_updated_at on work_sample_debrief_gates;
create trigger trg_work_sample_debrief_gates_updated_at
  before update on work_sample_debrief_gates
  for each row execute function set_updated_at();

-- Row Level Security (RLS)
alter table work_sample_debrief_gates enable row level security;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where tablename = 'work_sample_debrief_gates'
      and policyname = 'debrief_gates_student_read_own_class'
  ) then
    create policy "debrief_gates_student_read_own_class"
      on work_sample_debrief_gates
      for select
      using (
        class_id in (
          select s.class_id
          from students s
          where s.id = current_student_id()
        )
      );
  end if;

  if not exists (
    select 1
    from pg_policies
    where tablename = 'work_sample_debrief_gates'
      and policyname = 'debrief_gates_teacher_school_all'
  ) then
    create policy "debrief_gates_teacher_school_all"
      on work_sample_debrief_gates
      for all
      using (
        class_id in (
          select c.id
          from class_groups c
          where c.school_id = current_teacher_school_id()
        )
      )
      with check (
        class_id in (
          select c.id
          from class_groups c
          where c.school_id = current_teacher_school_id()
        )
      );
  end if;
end $$;

insert into schema_migrations (version)
values ('20261230_work_sample_debrief_gates')
on conflict (version) do nothing;

commit;
