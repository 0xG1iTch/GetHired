-- UX-93: `set_switch demo off` in the admin connector hides every demo company, offer and story at once. On until someone switches it off.
-- Restrictive: each rule is added to the ones that already decide who reads what, and never opens anything.
alter table public.settings drop constraint settings_name_check, add constraint settings_name_check check (name in ('ai', 'offer-check', 'notice', 'demo'));

create function public.demo_hidden(company text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.settings where name = 'demo' and value = 'off') and exists (select from public.companies c where c.id = company and c.is_fictional)
$$;
revoke all on function public.demo_hidden(text) from public, anon;
grant execute on function public.demo_hidden(text) to authenticated;

-- A student who wrote about a demo company keeps their own record, so its name stays readable to them alone.
create policy "demo switch" on public.companies as restrictive for select to authenticated using (
  not is_fictional or not exists (select from public.settings where name = 'demo' and value = 'off') or exists (select from public.experiences e where e.company_id = companies.id));
create policy "demo switch" on public.jobs as restrictive for select to authenticated using (
  not is_fictional or not exists (select from public.settings where name = 'demo' and value = 'off'));
create policy "demo switch" on public.story_versions as restrictive for select to authenticated using (not public.demo_hidden(company_id));

update public.companies set sector = 'Software', cities = '{Casablanca,Rabat}', about = 'Builds booking and payment tools for small clinics.' where id = 'atlas-labs' and is_fictional;
update public.companies set sector = 'Web and mobile', cities = '{Rabat,Casablanca}', about = 'Makes web shops and dashboards for local brands.' where id = 'cedar-tech' and is_fictional;
update public.companies set sector = 'Cloud', cities = '{Casablanca,Marrakech}', about = 'Runs servers and backups for schools and shops.' where id = 'north-stack' and is_fictional;
