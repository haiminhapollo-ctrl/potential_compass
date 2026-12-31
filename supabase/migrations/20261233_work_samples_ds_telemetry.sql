-- ============================================================================
-- MIGRATION 2026-12-33: Bo sung telemetry hanh vi, co chat luong (QC) &
-- metadata bandit cho bang `task_attempts` (Data Science Architecture v2.0)
-- ----------------------------------------------------------------------------
-- THU TU TRIEN KHAI (zero-downtime, tuong thich nguoc 100%):
--   1) Dam bao `20261229` -> `20261232` da chay.
--   2) Chay file nay trong Supabase SQL Editor (1 transaction).
--   3) Deploy code moi.
--
-- Tat ca cot moi deu co DEFAULT hoac NULLABLE de cac ban ghi cu & payload
-- offline tu localStorage khong bi loi.
-- ============================================================================
begin;

-- 6 truong implicit behavioral telemetry
alter table task_attempts add column if not exists step_durations_ms integer[] not null default '{}';
alter table task_attempts add column if not exists hint_clicks_per_step integer[] not null default '{}';
-- Mang integer[] trong Postgres cho phep phan tu NULL (vd {12400,NULL,8100,NULL}) cho buoc khong bam goi y
alter table task_attempts add column if not exists hint_time_to_click_ms integer[] not null default '{}';
alter table task_attempts add column if not exists revision_count integer not null default 0 check (revision_count >= 0);
alter table task_attempts add column if not exists dropoff_step smallint check (dropoff_step is null or dropoff_step >= 1);
alter table task_attempts add column if not exists return_latency_sec integer check (return_latency_sec is null or return_latency_sec >= 0);
-- Log ky thuat khach quan doi chieu abandon_reason (kiem chung non-informative censoring)
alter table task_attempts add column if not exists offline_event_count integer not null default 0 check (offline_event_count >= 0);
alter table task_attempts add column if not exists visibility_hidden_count integer not null default 0 check (visibility_hidden_count >= 0);
alter table task_attempts add column if not exists abandon_local_hour smallint check (abandon_local_hour is null or abandon_local_hour between 0 and 23);

-- Co chan doan & kiem tra chat luong (server tinh tu evaluateScoringSignals)
alter table task_attempts add column if not exists low_confidence boolean not null default false;
alter table task_attempts add column if not exists hint_separation boolean not null default false;
alter table task_attempts add column if not exists soft_disconfirmation boolean not null default false;

-- Metadata chinh sach goi y Bandit & propensity phuc vu danh gia offline (OPE)
alter table task_attempts add column if not exists rec_policy text;
alter table task_attempts add column if not exists rec_propensity real check (rec_propensity is null or (rec_propensity > 0 and rec_propensity <= 1));

create index if not exists idx_task_attempts_qc_flags
  on task_attempts(task_id, status, low_confidence, hint_separation, soft_disconfirmation);

insert into schema_migrations (version)
values ('20261233_work_samples_ds_telemetry')
on conflict (version) do nothing;

commit;
