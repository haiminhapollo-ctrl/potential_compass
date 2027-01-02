-- ============================================================================
-- MIGRATION 2027-01-03: Workstation v3.1 Career Simulation Signals (All 8 Domains)
-- ----------------------------------------------------------------------------
-- Mo rong check constraint `task_interaction_events.event_type` de ghi nhan:
--   - `workbench_simulated`: chay thu / mo phong tren ban thao tac
--   - `twist_viewed`: mo doc tin nhan bien co giua ca
--   - `voluntary_pull_opened`: mo the kham pha tu nguyen sau khi nop ca
--
-- Khong pha vo bat ky ban ghi nao; reflection JSONB trong `task_attempts`
-- da tuong thich san voi `mostEnergizingFacet`, `mostDrainingFacet`,
-- va `workstationMetrics`.
-- ============================================================================
begin;

do $$
begin
  if exists (
    select 1 from pg_constraint where conname = 'task_interaction_events_event_type_check'
  ) then
    alter table task_interaction_events
      drop constraint task_interaction_events_event_type_check;
  end if;

  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'task_interaction_events'
  ) then
    alter table task_interaction_events
      add constraint task_interaction_events_event_type_check
      check (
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
          'task_abandoned',
          'workbench_simulated',
          'twist_viewed',
          'voluntary_pull_opened'
        )
      );
  end if;
end $$;

insert into schema_migrations (version)
values ('20270103_workstation_v3_signals')
on conflict (version) do nothing;

commit;
