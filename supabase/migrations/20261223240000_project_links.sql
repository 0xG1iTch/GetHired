-- One piece of work can arrive twice: as a validated 42 project and as its GitHub repository (ARCH-45).
-- The repository row points at the 42 project, so both show as one project and count once. Nothing is deleted.
alter table public.projects
  add column same_as uuid,
  -- both columns, so a link can't point at another student's project
  add constraint projects_same_as_fkey foreign key (same_as, user_id)
    references public.projects (id, user_id) on delete set null (same_as),
  add constraint projects_same_as_check check (same_as <> id);
create index projects_same_as_idx on public.projects (same_as, user_id);
