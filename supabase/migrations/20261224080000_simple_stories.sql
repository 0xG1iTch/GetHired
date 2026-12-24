-- A story is one text, shown with the author's 42 login or without it. The student picks each time (Aymane, 24 Dec). Older stories stay anonymous.
alter table public.stories add column show_login boolean not null default false;

-- Same function as before, plus the choice, so the text and the choice are saved together or not at all.
drop function public.submit_story(uuid, jsonb);
create function public.submit_story(for_experience uuid, content jsonb, with_login boolean default false) returns void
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
    (story_id, revision, company_id, field, engagement, year, kind, application_route, stages, themes, assessment_format, advice)
  values (story, (select coalesce(max(revision), 0) + 1 from public.story_versions where story_id = story),
    mine.company_id, mine.field, mine.engagement, mine.year, mine.kind, content ->> 'applicationRoute',
    array(select jsonb_array_elements_text(content -> 'stages')), array(select jsonb_array_elements_text(content -> 'themes')),
    content ->> 'assessmentFormat', content ->> 'advice');
end $$;

-- The only way to learn who wrote a story: published, and the author chose to show their login. Never an account ID.
create function public.story_authors(versions uuid[]) returns table (version_id uuid, login text)
language sql stable security definer set search_path = '' as $$
  select v.id, i.login from public.story_versions v
  join public.stories s on s.id = v.story_id
  join public.provider_identities i on i.user_id = s.user_id and i.provider = '42' and i.status = 'connected'
  where v.id = any(versions) and v.status = 'approved' and s.show_login
$$;
revoke all on function public.submit_story(uuid, jsonb, boolean), public.story_authors(uuid[]) from public, anon;
grant execute on function public.submit_story(uuid, jsonb, boolean), public.story_authors(uuid[]) to authenticated;
