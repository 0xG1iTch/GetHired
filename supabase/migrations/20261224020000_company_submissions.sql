-- A company a student adds by itself, without an offer or an experience. Only they see it until a reviewer confirms it.
create table public.company_submissions (
  company_id text not null references public.companies on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  status text not null default 'waiting' check (status in ('waiting', 'published', 'refused')),
  reason text check (char_length(reason) <= 100),
  created_at timestamptz not null default now(),
  primary key (company_id, user_id)
);
create index company_submissions_user_idx on public.company_submissions (user_id, created_at);
alter table public.company_submissions enable row level security;
revoke all on public.company_submissions from anon, authenticated;
grant select on public.company_submissions to authenticated;
grant all on public.company_submissions to service_role;
create policy "own submissions: read" on public.company_submissions for select to authenticated using ((select auth.uid()) = user_id);

-- As before, plus the companies this student added.
drop policy "companies: read reviewed or own" on public.companies;
create policy "companies: read reviewed or own" on public.companies for select to authenticated using (
  reviewed or exists (select 1 from public.experiences e where e.company_id = companies.id)
  or exists (select 1 from public.jobs j where j.company_id = companies.id and j.source_id = 'my-offers')
  or exists (select 1 from public.company_submissions s where s.company_id = companies.id)
);

-- Taking a submission back, or deleting the account, removes an unconfirmed company that nothing else uses.
create function public.remove_unconfirmed_company() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.companies c where c.id = old.company_id and not c.reviewed
    and not exists (select from public.company_submissions s where s.company_id = c.id)
    and not exists (select from public.experiences e where e.company_id = c.id)
    and not exists (select from public.jobs j where j.company_id = c.id);
  return null;
end $$;
create trigger remove_unconfirmed_company after delete on public.company_submissions for each row execute function public.remove_unconfirmed_company();

drop function public.companies_to_review();
create function public.companies_to_review() returns table(id text, name text, website text, careers_url text, sector text, about text, cities text[], is_mine boolean)
language sql stable security definer set search_path = '' as $$
  select c.id, c.name, c.website, c.careers_url, c.sector, c.about, c.cities,
    exists (select from public.company_submissions s where s.company_id = c.id and s.user_id = (select auth.uid()))
  from public.companies c
  where not c.reviewed and not c.refused
    and exists (select from public.reviewers where user_id = (select auth.uid()))
    and (exists (select from public.experiences e where e.company_id = c.id)
      or exists (select from public.company_submissions s where s.company_id = c.id and s.status = 'waiting')
      or exists (select from public.jobs j join public.job_submissions s on s.job_id = j.id where j.company_id = c.id and s.status = 'waiting'))
  order by lower(c.name), c.id
$$;

-- As before, plus: `facts` are what the reviewer checked, saved once and never over facts we already have, and `why` is read by the student who added it.
drop function public.review_company(text, text);
create function public.review_company(company text, approved_name text, facts jsonb default null, why text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  typed text;
  wanted constant text := regexp_replace(btrim(approved_name), '\s+', ' ', 'g');
  known text;
begin
  if not exists (select from public.reviewers where user_id = (select auth.uid())) then raise insufficient_privilege; end if;
  select name into typed from public.companies where id = company and not reviewed for update;
  if not found then raise insufficient_privilege; end if;
  if wanted is null then
    update public.companies set refused = true where id = company;
    update public.company_submissions set status = 'refused', reason = why where company_id = company;
    return;
  end if;
  if char_length(wanted) not between 2 and 100 then raise check_violation; end if;

  select c.id into known from public.companies c left join public.company_aliases a on a.company_id = c.id
    where c.reviewed and not c.is_fictional and lower(wanted) in (lower(c.name), a.alias) limit 1;
  if known is null then
    -- What a student wrote goes public only through `facts`, after the reviewer checked it.
    update public.companies set reviewed = true, refused = false, name = wanted, website = null, careers_url = null, sector = null, about = null, cities = '{}' where id = company;
    update public.company_submissions set status = 'published', reason = null where company_id = company;
  else
    update public.experiences set company_id = known where company_id = company;
    update public.story_versions set company_id = known where company_id = company;
    update public.jobs set company_id = known where company_id = company;
    insert into public.company_submissions (company_id, user_id, status, created_at)
      select known, user_id, 'published', created_at from public.company_submissions where company_id = company on conflict do nothing;
    insert into public.company_aliases (alias, company_id) values (lower(btrim(typed)), known) on conflict do nothing;
    delete from public.companies where id = company;
  end if;
  if facts is not null then
    update public.companies set website = facts->>'website', careers_url = facts->>'careers_url', sector = facts->>'sector', about = facts->>'about',
      cities = array(select jsonb_array_elements_text(coalesce(facts->'cities', '[]'))), facts_checked_on = current_date
    where id = coalesce(known, company) and facts_checked_on is null;
  end if;
end $$;

revoke all on function public.remove_unconfirmed_company(), public.companies_to_review(), public.review_company(text, text, jsonb, text) from public, anon, authenticated;
grant execute on function public.companies_to_review(), public.review_company(text, text, jsonb, text) to authenticated;
