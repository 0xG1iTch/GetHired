-- Y2: a student can name a company we don't know yet (UX-17, ARCH-E6).
-- It stays unreviewed: only students with their own record there see it, and shared counts must leave it out.
alter table public.companies add column reviewed boolean not null default true;

drop policy "companies: read" on public.companies;
-- The subquery obeys "own experiences", so another student's private record never reveals the company.
create policy "companies: read reviewed or own" on public.companies for select to authenticated using (
  reviewed or exists (select 1 from public.experiences e where e.company_id = companies.id)
);

-- Sending the same experience twice keeps one record (ARCH-E18).
create unique index experiences_once_idx on public.experiences
  (user_id, company_id, kind, engagement, field, year, lower(role_title));

-- Other names for the fictional demo companies, the same as fixtures/demo.ts.
insert into public.company_aliases (alias, company_id) values
  ('atlas', 'atlas-labs'), ('cedar', 'cedar-tech'), ('northstack', 'north-stack')
on conflict do nothing;
