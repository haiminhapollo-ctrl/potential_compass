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

insert into schema_migrations (version)
values ('20261229_exploration_work_samples')
on conflict (version) do nothing;

commit;
