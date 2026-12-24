-- 1. Live offers check themselves 4 times a day (docs/job-sourcing.md, "Automatic check").
-- One row per six-hour slot. The key makes a second run in the same slot impossible, whoever asks for it.
create table public.offer_checks (
  slot timestamptz primary key,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  boards integer not null default 0,
  found integer not null default 0,
  added integer not null default 0,
  closed integer not null default 0,
  failed text[] not null default '{}', -- boards that did not answer
  unsure jsonb not null default '[]' -- title, company, link and why. Never the text of a listing.
);
alter table public.offer_checks enable row level security;
revoke all on public.offer_checks from anon, authenticated;
grant select on public.offer_checks to authenticated;
grant all on public.offer_checks to service_role;
create policy "offer checks: read finished ones" on public.offer_checks for select to authenticated using (finished_at is not null);

-- The slot to work on, or null when it is done or running. A run that died frees its slot after 10 minutes.
create function public.start_offer_check() returns timestamptz language sql set search_path = '' as $$
  insert into public.offer_checks as c (slot) values (date_bin('6 hours', now(), timestamptz '2026-01-01 00:00+00'))
  on conflict (slot) do update set started_at = now() where c.finished_at is null and c.started_at < now() - interval '10 minutes'
  returning slot
$$;
revoke all on function public.start_offer_check() from public, anon, authenticated;
grant execute on function public.start_offer_check() to service_role;

-- 2. Some employers only take applications by email: the link is then a mailto: address.
alter table public.jobs drop constraint jobs_apply_url_check;
alter table public.jobs add constraint jobs_apply_url_check check (apply_url ~ '^(https?://|mailto:[^?@\s]+@[^?@\s]+)');

-- 3. What else a company can say: its logo, where it hires, its country, and the mailbox it publishes for applications.
alter table public.companies
  add column hires text[] not null default '{}' check (hires <@ array['morocco', 'remote', 'abroad']),
  add column country text check (char_length(country) between 2 and 40),
  add column apply_email text check (char_length(apply_email) <= 120 and apply_email ~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$');
alter table public.companies drop constraint companies_logo_check;
-- A student's logo is a small PNG kept in the row, so there is no public upload folder to protect.
alter table public.companies add constraint companies_logo_check check (logo ~ '^/logos/[a-z0-9-]+\.png$' or (char_length(logo) <= 40000 and logo ~ '^data:image/png;base64,[A-Za-z0-9+/]+={0,2}$'));
update public.companies set hires = '{morocco}' where not is_fictional and cities <> '{}';

drop function public.companies_to_review();
create function public.companies_to_review() returns table(id text, name text, website text, careers_url text, sector text, about text, cities text[],
  logo text, hires text[], country text, apply_email text, is_mine boolean)
language sql stable security definer set search_path = '' as $$
  select c.id, c.name, c.website, c.careers_url, c.sector, c.about, c.cities, c.logo, c.hires, c.country, c.apply_email,
    exists (select from public.company_submissions s where s.company_id = c.id and s.user_id = (select auth.uid()))
  from public.companies c
  where not c.reviewed and not c.refused
    and exists (select from public.reviewers where user_id = (select auth.uid()))
    and (exists (select from public.experiences e where e.company_id = c.id)
      or exists (select from public.company_submissions s where s.company_id = c.id and s.status = 'waiting')
      or exists (select from public.jobs j join public.job_submissions s on s.job_id = j.id where j.company_id = c.id and s.status = 'waiting'))
  order by lower(c.name), c.id
$$;

-- As before, with the new facts. What a student wrote still goes public only through `facts`, after the reviewer checked it.
create or replace function public.review_company(company text, approved_name text, facts jsonb default null, why text default null) returns void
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
    update public.companies set reviewed = true, refused = false, name = wanted, website = null, careers_url = null, sector = null, about = null, cities = '{}',
      logo = null, hires = '{}', country = null, apply_email = null where id = company;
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
      cities = array(select jsonb_array_elements_text(coalesce(facts->'cities', '[]'))), hires = array(select jsonb_array_elements_text(coalesce(facts->'hires', '[]'))),
      logo = coalesce(facts->>'logo', logo), country = facts->>'country', apply_email = facts->>'apply_email', facts_checked_on = current_date
    where id = coalesce(known, company) and facts_checked_on is null;
  end if;
end $$;
revoke all on function public.companies_to_review(), public.review_company(text, text, jsonb, text) from public, anon, authenticated;
grant execute on function public.companies_to_review(), public.review_company(text, text, jsonb, text) to authenticated;
