-- UX-75: which skills the students a company hired have in common. A separate yes from being counted (PROD-02).
alter table public.experiences add column skills_consent boolean not null default false,
  add constraint second_hand_shows_no_skills check (not skills_consent or (told_by = 'me' and started_work));

-- Only names of skills, each confirmed by at least 3 different students who said yes, so no small group and no number can be read (ARCH-52).
-- The same people and the same 3 years as career_placements: tools change fast, and older hires would mislead.
create function public.hired_skills(company text) returns table(skill text)
language sql stable security definer set search_path = '' as $$
  select v.skill
  from public.experiences e join public.companies c on c.id = e.company_id
    join public.evidence v on v.user_id = e.user_id and v.status = 'confirmed'
  where c.id = company and c.reviewed and not c.is_fictional
    and e.skills_consent and e.kind = 'work' and e.started_work and e.outcome = 'started'
    and exists (select from public.provider_identities p where p.user_id = e.user_id and p.provider = '42' and p.status = 'connected')
    and e.year <= extract(year from current_date)
    and (e.year >= extract(year from current_date) - 2
      or (e.currently_working and extract(year from e.created_at) >= extract(year from current_date) - 2))
  group by v.skill having count(distinct e.user_id) >= 3
  order by v.skill
$$;
revoke all on function public.hired_skills(text) from public, anon;
grant execute on function public.hired_skills(text) to authenticated;
