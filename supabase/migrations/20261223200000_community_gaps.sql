-- Gaps found while testing Y2 to Y4 together. Each function checks its caller and answers every refusal the same way (ARCH-E19).

-- "From 1337" needs a linked 42 account, and "still works there" lasts as long as the window it was confirmed in (ARCH-49).
create or replace function public.career_placements(company_ids text[], requested_field text)
returns table(company_id text, contributors bigint)
language sql stable security definer set search_path = '' as $$
  select c.id, count(distinct e.user_id)
  from public.experiences e join public.companies c on c.id = e.company_id
  where c.id = any(company_ids) and c.reviewed and not c.is_fictional
    and e.field = requested_field and e.aggregate_consent and e.kind = 'work'
    and e.started_work and e.outcome = 'started'
    and exists (select from public.provider_identities p where p.user_id = e.user_id and p.provider = '42' and p.status = 'connected')
    and e.year <= extract(year from current_date)
    and (e.year >= extract(year from current_date) - 2
      or (e.currently_working and extract(year from e.created_at) >= extract(year from current_date) - 2))
  group by c.id having count(distinct e.user_id) >= 3
$$;

-- ARCH-E6: a reviewer confirms a company a student typed: a new one, another name for a known one, or not a company.
alter table public.companies add column refused boolean not null default false;

create function public.companies_to_review() returns table(id text, name text)
language sql stable security definer set search_path = '' as $$
  select c.id, c.name from public.companies c
  where not c.reviewed and not c.refused
    and exists (select from public.reviewers where user_id = (select auth.uid()))
    and exists (select from public.experiences e where e.company_id = c.id)
  order by lower(c.name), c.id
$$;

create function public.review_company(company text, approved_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  typed text;
  wanted constant text := regexp_replace(btrim(approved_name), '\s+', ' ', 'g');
  known text;
begin
  if not exists (select from public.reviewers where user_id = (select auth.uid())) then raise insufficient_privilege; end if;
  select name into typed from public.companies where id = company and not reviewed for update;
  if not found then raise insufficient_privilege; end if;
  if wanted is null then update public.companies set refused = true where id = company; return; end if;
  if char_length(wanted) not between 2 and 100 then raise check_violation; end if;

  select c.id into known from public.companies c left join public.company_aliases a on a.company_id = c.id
    where c.reviewed and not c.is_fictional and lower(wanted) in (lower(c.name), a.alias) limit 1;
  if known is null then
    update public.companies set reviewed = true, refused = false, name = wanted where id = company;
  else
    update public.experiences set company_id = known where company_id = company;
    update public.story_versions set company_id = known where company_id = company;
    insert into public.company_aliases (alias, company_id) values (lower(btrim(typed)), known) on conflict do nothing;
    delete from public.companies where id = company;
  end if;
end $$;

-- The author reads why a story was sent back. Readers never see it: they only read approved versions.
alter table public.story_versions add column refusal text check (char_length(refusal) <= 100);
drop function public.review_story(uuid, boolean);
create function public.review_story(version uuid, approve boolean, reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare found_version public.story_versions;
begin
  if not exists (select from public.reviewers where user_id = (select auth.uid())) then raise insufficient_privilege; end if;
  select * into found_version from public.story_versions where id = version and status in ('submitted', 'reported') for update;
  if not found or exists (select from public.stories where id = found_version.story_id and user_id = (select auth.uid()))
    then raise insufficient_privilege; end if;
  if approve then
    -- Publishing would reveal a company name that is still hidden (ARCH-E6).
    if not exists (select from public.companies where id = found_version.company_id and reviewed) then raise insufficient_privilege; end if;
    update public.story_versions set status = 'withdrawn'
      where story_id = found_version.story_id and revision < found_version.revision and status <> 'withdrawn';
  end if;
  update public.story_versions set status = case when approve then 'approved' else 'withdrawn' end,
    refusal = case when approve then null else reason end where id = version;
end $$;

create or replace function public.withdraw_story(for_experience uuid) returns void
language sql security definer set search_path = '' as $$
  update public.story_versions set status = 'withdrawn', refusal = null
  where story_id in (select id from public.stories where experience_id = for_experience and user_id = (select auth.uid()))
$$;

revoke all on function public.companies_to_review(), public.review_company(text, text), public.review_story(uuid, boolean, text) from public, anon;
grant execute on function public.companies_to_review(), public.review_company(text, text), public.review_story(uuid, boolean, text) to authenticated;

-- One report hides a story at once (ARCH-61), so one person can't be allowed to hide them all.
create or replace function public.hide_reported_story() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.story_reports where reporter_id = new.reporter_id and created_at > now() - interval '1 day') > 5
    then raise exception 'daily report limit' using errcode = 'RL001'; end if;
  update public.story_versions set status = 'reported' where id = new.version_id and status = 'approved';
  return null;
end $$;

-- The same contact filter as lib/story.ts, for calls that skip our form (ARCH-58).
alter table public.story_versions add constraint story_versions_no_contact check (
  concat_ws(' ', advice, array_to_string(themes, ' ')) !~* 'https?:|www\.|(^|\s)@\w|\w\.(com|ma|fr)\y|\S@\S|(\+|\y0)\d[\d .-]{7,}\d');
