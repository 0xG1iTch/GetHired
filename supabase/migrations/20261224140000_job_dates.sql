-- UX-75: the months of a job, read from the student's CV. Private like the rest of the row: only its owner can read it (policy "own experiences").
alter table public.experiences add column started_on date, add column ended_on date,
  add constraint experiences_dates_in_order check (ended_on is null or (started_on is not null and ended_on >= started_on)),
  add constraint only_work_has_dates check (started_on is null or started_work);
