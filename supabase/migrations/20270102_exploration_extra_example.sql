-- Bo sung cot extra_example cho bang exploration_tasks de luu vi du tham khao
-- ("Xem them vi du thuc te") phuc vu QuickTaskRunner va dau vet thu dong opened_extra_example.
alter table exploration_tasks
  add column if not exists extra_example text;
