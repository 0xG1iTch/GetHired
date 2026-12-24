-- UX-98: how many 1337 students worked at a company, when, and as interns or in a job.
-- The number is "Count me", the same yes as career_placements. When and what type is a separate yes (PROD-02), off for everyone who said yes to the old text.
alter table public.experiences add column history_consent boolean not null default false,
  add constraint second_hand_has_no_history check (not history_consent or (told_by = 'me' and started_work));

-- One row for the number, then names only: a year or a type shows without a number, and only when 3 different students share it (ARCH-52).
-- The number is counted on its own, never a sum of fields (ARCH-51), and stays hidden while subtracting the fields we show would leave 1 or 2 people.
create function public.work_history(company text) returns table(part text, what text, people bigint)
language sql stable security definer set search_path = '' as $$
  with work as (
    select e.user_id, e.field, e.engagement, e.year, e.aggregate_consent, e.history_consent
    from public.experiences e join public.companies c on c.id = e.company_id
    where c.id = company and c.reviewed and not c.is_fictional
      and e.kind = 'work' and e.started_work and e.outcome = 'started'
      and exists (select from public.provider_identities p where p.user_id = e.user_id and p.provider = '42' and p.status = 'connected')
      and e.year <= extract(year from current_date)
      and (e.year >= extract(year from current_date) - 2
        or (e.currently_working and extract(year from e.created_at) >= extract(year from current_date) - 2))
  ), counted as (select * from work where aggregate_consent),
  open_fields as (select field from counted group by field having count(distinct user_id) >= 3),
  rest as (select count(distinct user_id) n from counted where user_id not in (select user_id from counted where field in (select field from open_fields)))
  select 'all', null, count(distinct user_id) from counted having count(distinct user_id) >= 3 and (select n = 0 or n >= 3 from rest)
  union all select 'year', year::text, null from work where history_consent group by year having count(distinct user_id) >= 3
  union all select 'type', engagement, null from work where history_consent group by engagement having count(distinct user_id) >= 3
  order by 1, 2
$$;
revoke all on function public.work_history(text) from public, anon;
grant execute on function public.work_history(text) to authenticated, service_role;
