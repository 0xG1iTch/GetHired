-- Offers a student adds. Private first: only the owner sees it. Shared with everyone only after a reviewer checks it.
insert into public.sources (id, name, scope, allow_retrieve, allow_display, allow_store, allow_rank, allow_send_to_model, permission_ref, attribution, reviewed_on, retention_days, is_fictional) values
  ('my-offers', 'Offers you added', 'morocco', true, true, true, true, true, 'docs/job-sourcing.md, student offers', 'Added by you, only you see it', '2026-12-24', null, false),
  ('added-by-students', 'Offers added by students', 'morocco', true, true, true, true, true, 'docs/job-sourcing.md, student offers', 'Added by a student, checked by a reviewer', '2026-12-24', 30, false);

-- Who added which offer. Readers of a published offer never see this row, so they never learn who shared it.
create table public.job_submissions (
  job_id uuid primary key references public.jobs on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  status text not null default 'private' check (status in ('private', 'waiting', 'published', 'refused')),
  reason text check (char_length(reason) <= 100),
  created_at timestamptz not null default now()
);
create index job_submissions_user_idx on public.job_submissions (user_id, created_at);
alter table public.job_submissions enable row level security;
revoke all on public.job_submissions from anon, authenticated;
grant select on public.job_submissions to authenticated;
grant all on public.job_submissions to service_role;
create policy "own submissions: read" on public.job_submissions for select to authenticated using ((select auth.uid()) = user_id);

-- Same rule as before, plus: an offer still in "my-offers" is visible to its owner alone.
drop policy permitted_listings on public.jobs;
create policy permitted_listings on public.jobs for select to authenticated using (
  exists (select from public.sources s where s.id=jobs.source_id and s.allow_display
    and s.allow_retrieve and s.allow_store and s.is_fictional=jobs.is_fictional
    and (s.retention_days is null or jobs.last_checked_at + make_interval(days=>s.retention_days) >= now())
    and (s.scope='morocco' or s.is_fictional or exists (
      select from public.intra_offer_access a where a.job_id=jobs.id
      and a.user_id=(select auth.uid()) and a.valid_until>now()
    )))
  and (source_id <> 'my-offers' or exists (select from public.job_submissions m where m.job_id = jobs.id and m.user_id = (select auth.uid())))
);

-- A new company typed in an offer stays hidden from everyone else, as it does for an experience (ARCH-E6).
drop policy "companies: read reviewed or own" on public.companies;
create policy "companies: read reviewed or own" on public.companies for select to authenticated using (
  reviewed or exists (select 1 from public.experiences e where e.company_id = companies.id)
  or exists (select 1 from public.jobs j where j.company_id = companies.id and j.source_id = 'my-offers')
);

-- Deleting the account, or the submission, takes the private offer with it. A published one stays: it names nobody.
create function public.remove_private_offer() returns trigger
language plpgsql security definer set search_path = '' as $$
begin delete from public.jobs where id = old.job_id and source_id = 'my-offers'; return null; end $$;
create trigger remove_private_offer after delete on public.job_submissions for each row execute function public.remove_private_offer();

create or replace function public.companies_to_review() returns table(id text, name text)
language sql stable security definer set search_path = '' as $$
  select c.id, c.name from public.companies c
  where not c.reviewed and not c.refused
    and exists (select from public.reviewers where user_id = (select auth.uid()))
    and (exists (select from public.experiences e where e.company_id = c.id)
      or exists (select from public.jobs j join public.job_submissions s on s.job_id = j.id where j.company_id = c.id and s.status = 'waiting'))
  order by lower(c.name), c.id
$$;

-- As before, and the offers move to the known company too.
create or replace function public.review_company(company text, approved_name text) returns void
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
    update public.jobs set company_id = known where company_id = company;
    insert into public.company_aliases (alias, company_id) values (lower(btrim(typed)), known) on conflict do nothing;
    delete from public.companies where id = company;
  end if;
end $$;

create function public.offers_to_review() returns table(id uuid, company_name text, company_ready boolean, title text, field text, engagement text, city text, remote text,
  required_skills text[], tasks text[], education_text text, monthly_mad integer, starts_on date, expires_on date, apply_url text, is_mine boolean)
language sql stable security definer set search_path = '' as $$
  select j.id, c.name, c.reviewed and not c.refused, j.title, j.field, j.engagement, j.city, j.remote, j.required_skills, j.tasks, j.education_text,
    j.monthly_mad, j.starts_on, j.expires_on, j.apply_url, s.user_id = (select auth.uid())
  from public.job_submissions s join public.jobs j on j.id = s.job_id join public.companies c on c.id = j.company_id
  where s.status = 'waiting' and exists (select from public.reviewers where user_id = (select auth.uid()))
  order by s.created_at
$$;

-- Publish a waiting offer, or send it back. A published one can also be taken down: it returns to its owner's private list.
create function public.review_offer(offer uuid, approve boolean, why text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare found_job public.jobs;
begin
  if not exists (select from public.reviewers where user_id = (select auth.uid())) then raise insufficient_privilege; end if;
  perform from public.job_submissions where job_id = offer and (status = 'waiting' or (status = 'published' and not approve)) for update;
  if not found then raise insufficient_privilege; end if;
  select * into found_job from public.jobs where id = offer;
  if approve then
    if not exists (select from public.companies where id = found_job.company_id and reviewed and not refused) then raise check_violation; end if;
    if exists (select from public.jobs where source_id <> 'my-offers' and lower(rtrim(apply_url, '/')) = lower(rtrim(found_job.apply_url, '/'))) then raise unique_violation; end if;
  end if;
  update public.jobs set source_id = case when approve then 'added-by-students' else 'my-offers' end, last_checked_at = now() where id = offer;
  update public.job_submissions set status = case when approve then 'published' else 'refused' end, reason = case when approve then null else why end where job_id = offer;
end $$;

revoke all on function public.remove_private_offer(), public.offers_to_review(), public.review_offer(uuid, boolean, text) from public, anon, authenticated;
grant execute on function public.offers_to_review(), public.review_offer(uuid, boolean, text) to authenticated;
