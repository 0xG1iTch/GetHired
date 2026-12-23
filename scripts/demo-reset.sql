-- Y8: puts the demo back to its start. Run it in the Supabase SQL editor before each rehearsal; running it twice is safe.
-- It only touches records at fictional companies and jobs, and only those of the accounts in ai_testers (us and the demo account).
-- A published story stays, so the demo always has one to show.
begin;
create temp table real_before on commit drop as
  select (select md5(coalesce(string_agg(e::text, '|' order by e.id), '')) from public.experiences e join public.companies c on c.id = e.company_id where not c.is_fictional) as experiences,
         (select md5(coalesce(string_agg(d::text, '|' order by d.user_id, d.job_id), '')) from public.career_decisions d join public.jobs j on j.id = d.job_id where not j.is_fictional) as decisions;

delete from public.experiences e using public.companies c
where c.id = e.company_id and c.is_fictional and e.user_id in (select user_id from public.ai_testers)
  and not exists (select from public.stories s join public.story_versions v on v.story_id = s.id where s.experience_id = e.id and v.status = 'approved');
-- Kept for its story, but no longer counted, so Atlas starts below 3 again.
update public.experiences e set aggregate_consent = false from public.companies c
where c.id = e.company_id and c.is_fictional and e.user_id in (select user_id from public.ai_testers) and e.aggregate_consent;
delete from public.career_decisions d using public.jobs j
where j.id = d.job_id and j.is_fictional and d.user_id in (select user_id from public.ai_testers);

do $$ begin
  if not exists (select from real_before r
    where r.experiences = (select md5(coalesce(string_agg(e::text, '|' order by e.id), '')) from public.experiences e join public.companies c on c.id = e.company_id where not c.is_fictional)
      and r.decisions = (select md5(coalesce(string_agg(d::text, '|' order by d.user_id, d.job_id), '')) from public.career_decisions d join public.jobs j on j.id = d.job_id where not j.is_fictional))
  then raise exception 'A real record would have changed. Nothing was reset.'; end if;
end $$;
commit;

select case when exists (select from public.story_versions where company_id = 'atlas-labs' and field = 'backend' and status = 'approved')
  then 'Ready.' else 'Reset done, but Atlas Labs has no published story yet: see docs/demo.md, "Once, before the first rehearsal".' end as demo;
