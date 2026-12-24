-- The company's own LinkedIn page, in one form (lib/people-links.ts). Never a person's profile: personal details stay out (SRC-56).
alter table public.companies add column linkedin text check (char_length(linkedin) <= 200 and linkedin ~ '^https://www\.linkedin\.com/company/[^/?#\s]+$');

drop function public.companies_to_review();
create function public.companies_to_review() returns table(id text, name text, website text, careers_url text, sector text, about text, cities text[],
  logo text, hires text[], country text, apply_email text, linkedin text, is_mine boolean)
language sql stable security definer set search_path = '' as $$
  select c.id, c.name, c.website, c.careers_url, c.sector, c.about, c.cities, c.logo, c.hires, c.country, c.apply_email, c.linkedin,
    exists (select from public.company_submissions s where s.company_id = c.id and s.user_id = (select auth.uid()))
  from public.companies c
  where not c.reviewed and not c.refused
    and exists (select from public.reviewers where user_id = (select auth.uid()))
    and (exists (select from public.experiences e where e.company_id = c.id)
      or exists (select from public.company_submissions s where s.company_id = c.id and s.status = 'waiting')
      or exists (select from public.jobs j join public.job_submissions s on s.job_id = j.id where j.company_id = c.id and s.status = 'waiting'))
  order by lower(c.name), c.id
$$;

-- As before, with the LinkedIn page. What a student wrote still goes public only through `facts`, after the reviewer checked it.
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
      logo = null, hires = '{}', country = null, apply_email = null, linkedin = null where id = company;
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
      logo = coalesce(facts->>'logo', logo), country = facts->>'country', apply_email = facts->>'apply_email', linkedin = facts->>'linkedin', facts_checked_on = current_date
    where id = coalesce(known, company) and facts_checked_on is null;
  end if;
end $$;
revoke all on function public.companies_to_review(), public.review_company(text, text, jsonb, text) from public, anon, authenticated;
grant execute on function public.companies_to_review(), public.review_company(text, text, jsonb, text) to authenticated;
