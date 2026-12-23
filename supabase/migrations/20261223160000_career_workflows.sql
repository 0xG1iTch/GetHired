-- ARCH-20, ARCH-26. Explicit owner choices only. No chat transcripts or job text.
create table public.career_goals (
  user_id uuid primary key references auth.users on delete cascade,
  skill text not null check (length(skill) <= 64 and skill ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  target_day date
);
create table public.career_decisions (
  user_id uuid not null references auth.users on delete cascade,
  job_id uuid not null references public.jobs on delete cascade,
  stage text not null check (stage in ('seen','dismissed','saved','applied','interview','offer','rejected','withdrawn','accepted')),
  follow_up date,
  check (follow_up is null or stage in ('saved','applied','interview','offer')),
  primary key(user_id,job_id)
);
alter table public.career_goals enable row level security;
alter table public.career_decisions enable row level security;
revoke all on public.career_goals, public.career_decisions from public,anon,authenticated;
grant select,insert,update,delete on public.career_goals, public.career_decisions to authenticated;
create policy own_goal on public.career_goals for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_decisions on public.career_decisions for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (select from public.jobs j where j.id = job_id));

-- ARCH-49 to 52. Only field-level aggregates, never totals or private rows.
create function public.career_placements(company_ids text[], requested_field text)
returns table(company_id text, contributors bigint)
language sql stable security definer set search_path = '' as $$
  select c.id, count(distinct e.user_id)
  from public.experiences e join public.companies c on c.id=e.company_id
  where c.id = any(company_ids) and c.reviewed and not c.is_fictional
    and e.field=requested_field and e.aggregate_consent and e.kind='work'
    and e.started_work and e.outcome='started'
    and e.year <= extract(year from current_date)
    and (e.currently_working or e.year >= extract(year from current_date)-2)
  group by c.id having count(distinct e.user_id) >= 3
$$;
revoke all on function public.career_placements(text[],text) from public,anon;
grant execute on function public.career_placements(text[],text) to authenticated;

-- SRC-04. Real Intra catalogue entries need a current personal entitlement.
create table public.intra_offer_access (
  user_id uuid not null references auth.users on delete cascade,
  job_id uuid not null references public.jobs on delete cascade,
  valid_until timestamptz not null,
  primary key (user_id,job_id)
);
alter table public.intra_offer_access enable row level security;
revoke all on public.intra_offer_access from public,anon,authenticated;
grant select on public.intra_offer_access to authenticated;
grant all on public.intra_offer_access to service_role;
create policy own_access on public.intra_offer_access for select to authenticated
  using (user_id=(select auth.uid()) and valid_until>now());
create function public.reset_offer_access() returns trigger language plpgsql security definer set search_path='' as $$
begin
  delete from public.intra_offer_access where user_id=old.user_id;
  return null;
end $$;
revoke all on function public.reset_offer_access() from public,anon,authenticated;
create trigger clear_access after update or delete on public.provider_identities
  for each row when (old.provider='42') execute function public.reset_offer_access();
drop policy "jobs of visible sources that allow display" on public.jobs;
create policy permitted_listings on public.jobs for select to authenticated using (
  exists (select from public.sources s where s.id=jobs.source_id and s.allow_display
    and s.allow_retrieve and s.allow_store and s.is_fictional=jobs.is_fictional
    and (s.retention_days is null or jobs.last_checked_at + make_interval(days=>s.retention_days) >= now())
    and (s.scope='morocco' or s.is_fictional or exists (
      select from public.intra_offer_access a where a.job_id=jobs.id
      and a.user_id=(select auth.uid()) and a.valid_until>now()
    )))
);
