-- Who a story is about: the author, a friend, or something they heard (Aymane, 24 Dec). Older ones are the author's own.
-- The check keeps second-hand records out of every count, whatever the app sends (PROD-03, ARCH-49).
alter table public.experiences add column told_by text not null default 'me' check (told_by in ('me', 'friend', 'heard')),
  add constraint second_hand_never_counts check (told_by = 'me' or not (started_work or aggregate_consent));
alter table public.story_versions add column told_by text not null default 'me' check (told_by in ('me', 'friend', 'heard'));
alter table public.company_notes add column told_by text not null default 'friend' check (told_by in ('friend', 'heard'));
-- Two friends can have worked at the same place in the same year.
drop index public.experiences_once_idx;
create unique index experiences_once_idx on public.experiences (user_id, company_id, kind, engagement, field, year, lower(role_title)) where told_by = 'me';

-- Same function as before, plus who the story is about, copied from the author's record.
create or replace function public.submit_story(for_experience uuid, content jsonb, with_login boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare
  mine public.experiences;
  story uuid;
begin
  select * into mine from public.experiences where id = for_experience and user_id = (select auth.uid());
  if not found then raise insufficient_privilege; end if;
  insert into public.stories (user_id, experience_id, draft, show_login) values (mine.user_id, mine.id, content, coalesce(with_login, false))
    on conflict (experience_id) do update set draft = excluded.draft, show_login = excluded.show_login returning id into story;
  -- A newer text replaces one still waiting. An approved one stays readable until the new one is approved (ARCH-59).
  update public.story_versions set status = 'withdrawn' where story_id = story and status = 'submitted';
  insert into public.story_versions
    (story_id, revision, company_id, field, engagement, year, kind, told_by, application_route, stages, themes, assessment_format, advice)
  values (story, (select coalesce(max(revision), 0) + 1 from public.story_versions where story_id = story),
    mine.company_id, mine.field, mine.engagement, mine.year, mine.kind, mine.told_by, content ->> 'applicationRoute',
    array(select jsonb_array_elements_text(content -> 'stages')), array(select jsonb_array_elements_text(content -> 'themes')),
    content ->> 'assessmentFormat', content ->> 'advice');
end $$;

-- What other students see of a student. Closed until the student opens it, and each part is shown only if they chose it.
create table public.public_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  is_open boolean not null default false,
  about text check (char_length(about) between 2 and 160),
  linkedin text check (linkedin ~ '^https://www\.linkedin\.com/in/[^/?#[:space:]]{2,150}$'),
  website text check (website ~ '^https://[^[:space:]<>"]{4,190}$'),
  shows text[] not null default '{}' check (shows <@ array['42', 'github', 'linkedin', 'website', 'path', 'skills', 'stories'])
);
alter table public.public_profiles enable row level security;
create policy "own public profile" on public.public_profiles for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.public_profiles from anon, authenticated;
grant select, insert, update, delete on public.public_profiles to authenticated;

-- The only way to read someone else's: by 42 login, open, and only the parts they show. Never an account ID (CON-05).
-- The owner also gets it while it is closed, so the preview is exactly what others would see.
create function public.student_profile(of_login text) returns jsonb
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
        where s.user_id = p.user_id and v.status = 'approved' and s.show_login) end)
  from public.provider_identities i join public.public_profiles p on p.user_id = i.user_id
  where i.provider = '42' and i.status = 'connected' and lower(i.login) = lower(of_login)
    and (select auth.uid()) is not null and (p.is_open or p.user_id = (select auth.uid()))
$$;

-- Same rule as before, plus whether the author's profile is open, so a story links only to a page that exists.
drop function public.story_authors(uuid[]);
create function public.story_authors(versions uuid[]) returns table (version_id uuid, login text, has_profile boolean)
language sql stable security definer set search_path = '' as $$
  select v.id, i.login, exists (select from public.public_profiles p where p.user_id = s.user_id and p.is_open)
  from public.story_versions v
  join public.stories s on s.id = v.story_id
  join public.provider_identities i on i.user_id = s.user_id and i.provider = '42' and i.status = 'connected'
  where v.id = any(versions) and v.status = 'approved' and s.show_login
$$;
revoke all on function public.student_profile(text), public.story_authors(uuid[]) from public, anon;
grant execute on function public.student_profile(text), public.story_authors(uuid[]) to authenticated;
