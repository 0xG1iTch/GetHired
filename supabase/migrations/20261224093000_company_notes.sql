-- ARCH-20, ARCH-44, UX-24. What someone told a student about a company. Only its author can read it.
-- Second-hand, so nothing counts it, no reviewer sees it and no story comes from it.
create table public.company_notes (
  user_id uuid not null references auth.users on delete cascade,
  company_id text not null references public.companies (id) on delete cascade,
  body text not null check (length(body) between 2 and 1200),
  kind text check (length(kind) <= 40),
  route text check (length(route) <= 40),
  skills text[] not null default '{}' check (cardinality(skills) <= 10),
  year smallint check (year between 1990 and 2100),
  primary key (user_id, company_id)
);
create index company_notes_company_id_idx on public.company_notes (company_id);
alter table public.company_notes enable row level security;
revoke all on public.company_notes from public, anon, authenticated;
grant select, insert, update, delete on public.company_notes to authenticated;
create policy own_notes on public.company_notes for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (select from public.companies c where c.id = company_id));
