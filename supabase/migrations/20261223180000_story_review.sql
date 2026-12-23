-- Y4: the only ways a story version changes (ARCH-57 to 62). Each function checks the caller and does everything or nothing.
-- Every refusal looks the same, so it never tells the caller whether a record exists (ARCH-E19).

-- The author sends the text they previewed. Company, field and year come from the record, never from the caller.
create function public.submit_story(for_experience uuid, content jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  mine public.experiences;
  story uuid;
begin
  select * into mine from public.experiences where id = for_experience and user_id = (select auth.uid());
  if not found then raise insufficient_privilege; end if;
  insert into public.stories (user_id, experience_id, draft) values (mine.user_id, mine.id, content)
    on conflict (experience_id) do update set draft = excluded.draft returning id into story;
  -- A newer text replaces one still waiting. An approved one stays readable until the new one is approved (ARCH-59).
  update public.story_versions set status = 'withdrawn' where story_id = story and status = 'submitted';
  insert into public.story_versions
    (story_id, revision, company_id, field, engagement, year, kind, application_route, stages, themes, assessment_format, advice)
  values (story, (select coalesce(max(revision), 0) + 1 from public.story_versions where story_id = story),
    mine.company_id, mine.field, mine.engagement, mine.year, mine.kind, content ->> 'applicationRoute',
    array(select jsonb_array_elements_text(content -> 'stages')), array(select jsonb_array_elements_text(content -> 'themes')),
    content ->> 'assessmentFormat', content ->> 'advice');
end $$;

-- A reviewer publishes or refuses one exact version, never their own story (ARCH-57).
create function public.review_story(version uuid, approve boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare found_version public.story_versions;
begin
  if not exists (select from public.reviewers where user_id = (select auth.uid())) then raise insufficient_privilege; end if;
  select * into found_version from public.story_versions where id = version and status in ('submitted', 'reported') for update;
  if not found or exists (select from public.stories where id = found_version.story_id and user_id = (select auth.uid()))
    then raise insufficient_privilege; end if;
  if approve then
    -- Publishing would reveal a company name that is still hidden (ARCH-E6).
    if not exists (select from public.companies where id = found_version.company_id and reviewed) then raise insufficient_privilege; end if;
    update public.story_versions set status = 'withdrawn'
      where story_id = found_version.story_id and revision < found_version.revision and status <> 'withdrawn';
  end if;
  update public.story_versions set status = case when approve then 'approved' else 'withdrawn' end where id = version;
end $$;

-- The author takes every version back at once (ARCH-60).
create function public.withdraw_story(for_experience uuid) returns void
language sql security definer set search_path = '' as $$
  update public.story_versions set status = 'withdrawn'
  where story_id in (select id from public.stories where experience_id = for_experience and user_id = (select auth.uid()))
$$;

revoke all on function public.submit_story(uuid, jsonb), public.review_story(uuid, boolean), public.withdraw_story(uuid) from public, anon;
grant execute on function public.submit_story(uuid, jsonb), public.review_story(uuid, boolean), public.withdraw_story(uuid) to authenticated;

-- A report hides the story in the same transaction (ARCH-61).
create function public.hide_reported_story() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.story_versions set status = 'reported' where id = new.version_id and status = 'approved';
  return null;
end $$;
revoke all on function public.hide_reported_story() from public, anon, authenticated;
create trigger hide_reported_story after insert on public.story_reports for each row execute function public.hide_reported_story();
