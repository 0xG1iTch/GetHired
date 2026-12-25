-- UX-102: where a project stands, and one line on its idea. Only the projects a student gave a status can show on their public profile, and only if they tick that part (PROD-02).
alter table public.projects add column stage text check (stage in ('planning', 'working', 'finished')),
  add column about text check (char_length(about) between 2 and 160);
alter table public.public_profiles drop constraint public_profiles_shows_check,
  add constraint public_profiles_shows_check check (shows <@ array['42', 'github', 'linkedin', 'website', 'path', 'skills', 'stories', 'projects']);

-- Same function as before, plus the projects.
create or replace function public.student_profile(of_login text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('login', i.login, 'open', p.is_open, 'about', p.about, 'intra', '42' = any (p.shows),
    'github', case when 'github' = any (p.shows) then
      (select g.login from public.provider_identities g where g.user_id = p.user_id and g.provider = 'github' and g.status = 'connected' limit 1) end,
    'linkedin', case when 'linkedin' = any (p.shows) then p.linkedin end,
    'website', case when 'website' = any (p.shows) then p.website end,
    'path', case when 'path' = any (p.shows) then
      (select jsonb_build_object('id', c.active_path_id, 'engagement', c.engagement, 'cities', c.cities, 'remote', c.remote_ok) from public.profiles c where c.user_id = p.user_id) end,
    'skills', case when 'skills' = any (p.shows) then
      (select coalesce(jsonb_agg(distinct e.skill), '[]') from public.evidence e where e.user_id = p.user_id and e.status = 'confirmed') end,
    'stories', case when 'stories' = any (p.shows) then
      (select coalesce(jsonb_agg(jsonb_build_object('id', v.id, 'company', c.name) order by v.year desc, c.name), '[]')
        from public.story_versions v join public.stories s on s.id = v.story_id join public.companies c on c.id = v.company_id
        where s.user_id = p.user_id and v.status = 'approved' and s.show_login) end,
    'projects', case when 'projects' = any (p.shows) then
      (select coalesce(jsonb_agg(jsonb_build_object('name', j.name, 'about', j.about, 'stage', j.stage,
          'url', (select r.url from public.projects r where r.user_id = p.user_id and r.source = 'github' and not r.archived and (r.id = j.id or r.same_as = j.id) order by r.created_at limit 1),
          'skills', (select coalesce(jsonb_agg(distinct e.skill), '[]') from public.evidence e where e.user_id = p.user_id and e.status = 'confirmed'
            and e.project_id in (select r.id from public.projects r where r.user_id = p.user_id and (r.id = j.id or r.same_as = j.id))))
        order by array_position(array['working', 'finished', 'planning'], j.stage), j.name), '[]')
        from public.projects j where j.user_id = p.user_id and j.stage is not null) end)
  from public.provider_identities i join public.public_profiles p on p.user_id = i.user_id
  where i.provider = '42' and i.status = 'connected' and lower(i.login) = lower(of_login)
    and (select auth.uid()) is not null and (p.is_open or p.user_id = (select auth.uid()))
$$;
