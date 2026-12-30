-- ============================================================================
-- MIGRATION 2027-01-01: He thong danh gia thai do theo hanh vi thuc te
-- (Revealed Preference, Pairwise Trade-offs & Cross-Format Confirmation Gate)
-- ----------------------------------------------------------------------------
-- THU TU TRIEN KHAI:
--   1) Chay TOAN BO file nay trong Supabase SQL Editor (1 transaction).
--   2) Chay `npm run seed:supabase` de nap 8 bai `deep` + 16 bai ngan
--      (`dilemma` & `spot_flaw`) voi `friction_polar_choices`.
--   3) Deploy code moi.
--
-- Nguyen tac an toan:
--   - KHONG xoa / sua bang `activity_logs` cu (giu nguyen o che do archive chi doc).
--   - Giu tuong thich nguoc voi cac ban ghi `task_attempts` cu (chi mo rong cot moi
--     va mo rong check constraint cho `abandon_reason`).
--   - Tach bang append-only `task_interaction_events` (idempotent theo event_id UUID)
--     va bang `pairwise_comparisons` de ho tro dong bo offline va nghien cuu KHKT.
-- ============================================================================
begin;

-- 1) Mo rong `exploration_tasks`: 3 dinh dang (`dilemma`, `spot_flaw`, `deep`),
--    cap nhan 2 cuc bat buoc `friction_polar_choices`, va phan hoi tuc thi cho bai ngan.
alter table exploration_tasks
  add column if not exists format text not null default 'deep',
  add column if not exists friction_polar_choices jsonb,
  add column if not exists option_feedback jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'exploration_tasks_format_check'
  ) then
    alter table exploration_tasks
      add constraint exploration_tasks_format_check
      check (format in ('dilemma', 'spot_flaw', 'deep'));
  end if;
end $$;

create index if not exists idx_exploration_tasks_format_active
  on exploration_tasks(format, domain_code, active);

-- 2) Mo rong `task_attempts`: luu lua chon buoc tiep theo that, 4 ly do roi bat buoc,
--    phan hoi 2 cuc, co low_confidence (<10s bai ngan / <60s bai sau) & dau vet thu dong.
alter table task_attempts
  add column if not exists next_step_choice text,
  add column if not exists exit_reason text,
  add column if not exists friction_polar_choice text,
  add column if not exists is_low_confidence boolean not null default false,
  add column if not exists opened_extra_example boolean not null default false,
  add column if not exists consequence_dwell_sec integer not null default 0;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'task_attempts_next_step_choice_check'
  ) then
    alter table task_attempts
      add constraint task_attempts_next_step_choice_check
      check (next_step_choice is null or next_step_choice in ('try_more_harder', 'switch_domain', 'stop_today'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'task_attempts_exit_reason_check'
  ) then
    alter table task_attempts
      add constraint task_attempts_exit_reason_check
      check (
        exit_reason is null or exit_reason in (
          'mismatch_work_style',
          'prompt_too_long_or_unclear',
          'tired_or_busy',
          'technical_or_network_issue',
          'abandoned_unexpected'
        )
      );
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'task_attempts_friction_polar_choice_check'
  ) then
    alter table task_attempts
      add constraint task_attempts_friction_polar_choice_check
      check (friction_polar_choice is null or friction_polar_choice in ('positive', 'negative'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'task_attempts_consequence_dwell_check'
  ) then
    alter table task_attempts
      add constraint task_attempts_consequence_dwell_check
      check (consequence_dwell_sec >= 0);
  end if;

  -- Mo rong check constraint `abandon_reason` de chap nhan ca ma cu (archive) lan 4 ma moi + unexpected.
  if exists (
    select 1 from pg_constraint where conname = 'task_attempts_abandon_reason_check'
  ) then
    alter table task_attempts drop constraint task_attempts_abandon_reason_check;
  end if;
  alter table task_attempts
    add constraint task_attempts_abandon_reason_check
    check (
      abandon_reason is null or abandon_reason in (
        'mismatch_work_style',
        'prompt_too_long_or_unclear',
        'tired_or_busy',
        'technical_or_network_issue',
        'abandoned_unexpected',
        'lost_interest_or_too_hard',
        'interrupted_or_no_time',
        'did_not_understand_prompt',
        'skipped_without_reason'
      )
    );
end $$;

-- 3) Bang append-only `task_interaction_events` (nhat ky su kien chi tiet cho KHKT)
create table if not exists task_interaction_events (
  event_id uuid primary key,
  attempt_id uuid not null references task_attempts(attempt_id) on delete cascade,
  user_id uuid not null references students(id) on delete cascade,
  task_id text not null,
  task_version integer not null,
  event_type text not null check (
    event_type in (
      'task_opened',
      'step_viewed',
      'answer_changed',
      'hint_opened',
      'example_opened',
      'consequence_viewed',
      'friction_choice_set',
      'next_step_selected',
      'exit_reason_selected',
      'task_submitted',
      'task_abandoned'
    )
  ),
  step_id text,
  duration_ms integer check (duration_ms is null or duration_ms >= 0),
  meta jsonb not null default '{}',
  occurred_at timestamptz not null,
  synced_at timestamptz not null default now()
);

create index if not exists idx_task_interaction_events_attempt
  on task_interaction_events(attempt_id, occurred_at asc);
create index if not exists idx_task_interaction_events_user
  on task_interaction_events(user_id, occurred_at desc);
create index if not exists idx_task_interaction_events_task_type
  on task_interaction_events(task_id, event_type);

-- 4) Bang `pairwise_comparisons` (so sanh cap dinh ky sau moi 2 bai hoan thanh xuyen ngay)
create table if not exists pairwise_comparisons (
  comparison_id uuid primary key,
  user_id uuid not null references students(id) on delete cascade,
  domain_a text not null references domains(code),
  domain_b text not null references domains(code),
  task_a_id text,
  task_b_id text,
  choice text not null check (choice in ('a', 'b', 'unclear')),
  decision_ms integer check (decision_ms is null or decision_ms >= 0),
  created_at timestamptz not null default now(),
  constraint pairwise_comparisons_distinct_domains check (domain_a <> domain_b)
);

create index if not exists idx_pairwise_comparisons_user
  on pairwise_comparisons(user_id, created_at desc);

-- 5) Row Level Security (RLS) cho 2 bang moi
alter table task_interaction_events enable row level security;
alter table pairwise_comparisons enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies where tablename = 'task_interaction_events' and policyname = 'task_interaction_events_self'
  ) then
    create policy "task_interaction_events_self" on task_interaction_events
      for all using (user_id = current_student_id()) with check (user_id = current_student_id());
  end if;

  if not exists (
    select 1 from pg_policies where tablename = 'task_interaction_events' and policyname = 'task_interaction_events_teacher_read'
  ) then
    create policy "task_interaction_events_teacher_read" on task_interaction_events
      for select using (
        user_id in (
          select s.id from students s
          join class_groups c on c.id = s.class_id
          where c.school_id = current_teacher_school_id()
        )
      );
  end if;

  if not exists (
    select 1 from pg_policies where tablename = 'pairwise_comparisons' and policyname = 'pairwise_comparisons_self'
  ) then
    create policy "pairwise_comparisons_self" on pairwise_comparisons
      for all using (user_id = current_student_id()) with check (user_id = current_student_id());
  end if;

  if not exists (
    select 1 from pg_policies where tablename = 'pairwise_comparisons' and policyname = 'pairwise_comparisons_teacher_read'
  ) then
    create policy "pairwise_comparisons_teacher_read" on pairwise_comparisons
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
values ('20270101_exploration_revealed_preference')
on conflict (version) do nothing;

commit;
