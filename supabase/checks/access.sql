-- Two students and a signed-out visitor try to reach what isn't theirs. Fictional data, rolled back at the end.
begin;
insert into auth.users (id) values
  ('00000000-0000-4000-8000-00000000000a'), ('00000000-0000-4000-8000-00000000000b'),
  ('00000000-0000-4000-8000-00000000000c');
insert into public.companies (id, name, is_fictional, reviewed) values ('check', 'Check', true, true), ('check-new', 'Check New', true, false);
insert into public.profiles (user_id)
  values ('00000000-0000-4000-8000-00000000000a');
insert into public.provider_identities (user_id, provider, provider_user_id, login, status)
  values ('00000000-0000-4000-8000-00000000000a', '42', 'check-1', 'student-a', 'connected');
insert into public.projects (id, user_id, source, name)
  values ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-00000000000a', 'manual', 'A''s project');
insert into public.evidence (user_id, project_id, skill, claim, source_ref)
  values ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-0000000000a1', 'http', 'Fictional', 'student-reported');
insert into public.sources (id, name, scope, allow_display, permission_ref, attribution, reviewed_on, is_fictional) values
  ('check-42', 'Check', '42', true, 'check', 'check', current_date, true),
  ('check-morocco', 'Check', 'morocco', true, 'check', 'check', current_date, true),
  ('check-hidden', 'Check', 'morocco', false, 'check', 'check', current_date, true);
insert into public.jobs (source_id, external_id, company_id, title, field, engagement, posted_on, last_checked_at, apply_url, is_fictional)
  select id, 'check', 'check', id, 'backend', 'internship', current_date, now(), 'https://example.com', true
  from public.sources where id like 'check-%';
-- C is a reviewer. A has one approved and one submitted version of a story.
insert into public.reviewers (user_id) values ('00000000-0000-4000-8000-00000000000c');
insert into public.experiences (id, user_id, company_id, field, engagement, role_title, year, kind, started_work, outcome)
  values ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-00000000000a', 'check', 'backend', 'internship', 'Check', 2026, 'work', true, 'started'),
    ('00000000-0000-4000-8000-0000000000e2', '00000000-0000-4000-8000-00000000000a', 'check', 'backend', 'job', 'Check', 2026, 'work', true, 'started'),
    ('00000000-0000-4000-8000-0000000000e3', '00000000-0000-4000-8000-00000000000a', 'check-new', 'backend', 'job', 'Check', 2026, 'application', false, 'pending');
insert into public.stories (id, user_id, experience_id)
  values ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-0000000000e1');
insert into public.story_versions (id, story_id, revision, status, company_id, field, engagement, year, kind) values
  ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-0000000000d1', 1, 'approved', 'check', 'backend', 'internship', 2026, 'work'),
  ('00000000-0000-4000-8000-0000000000f2', '00000000-0000-4000-8000-0000000000d1', 2, 'submitted', 'check', 'backend', 'internship', 2026, 'work');

create function pg_temp.refused(statement text) returns void language plpgsql as $$
begin
  begin
    execute statement;
  exception when insufficient_privilege or foreign_key_violation then return;
  end;
  raise exception 'Should have been refused: %', statement;
end $$;

-- Student A: sees their own data and the 42 job, can confirm evidence but not rewrite it.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
do $$
declare changed int;
begin
  assert (select count(*) from public.profiles) = 1, 'A reads own profile';
  assert (select count(*) from public.provider_identities) = 1, 'A reads own connection';
  assert (select count(*) from public.projects) = 1, 'A reads own project';
  assert (select count(*) from public.jobs where source_id = 'check-42') = 1, 'A sees the 42 job';
  assert (select count(*) from public.jobs where source_id = 'check-hidden') = 0, 'no display permission, no job';
  update public.evidence set status = 'confirmed';
  get diagnostics changed = row_count;
  assert changed = 1, 'A confirms own evidence';
  assert (select not bool_or(aggregate_consent) from public.experiences), 'counting is off until A says yes';
  assert (select count(*) from public.companies where id = 'check-new') = 1, 'A sees the company A suggested';
  assert (select count(*) from public.stories) = 1, 'A reads own story';
  assert (select count(*) from public.story_versions where company_id = 'check') = 2, 'A reads own versions';
end $$;
select pg_temp.refused('update public.evidence set claim = ''rewritten''');
select pg_temp.refused('update public.provider_identities set status = ''connected''');
select pg_temp.refused('update public.sources set allow_store = true');
select pg_temp.refused('delete from public.jobs');
select pg_temp.refused('update public.companies set reviewed = true');
select pg_temp.refused('update public.story_versions set status = ''approved''');
select pg_temp.refused($q$insert into public.reviewers (user_id) values ('00000000-0000-4000-8000-00000000000a')$q$);

-- Student B, 42 not linked: sees none of A's rows and can't write into A's account.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
do $$
declare changed int;
begin
  assert (select count(*) from public.profiles) = 0, 'B reads no profile of A';
  assert (select count(*) from public.provider_identities) = 0, 'B reads no connection of A';
  assert (select count(*) from public.projects) = 0, 'B reads no project of A';
  assert (select count(*) from public.evidence) = 0, 'B reads no evidence of A';
  assert (select count(*) from public.jobs where source_id = 'check-42') = 0, 'B sees no 42 job';
  assert (select count(*) from public.jobs where source_id = 'check-morocco') = 1, 'B sees the Morocco job';
  update public.evidence set status = 'rejected';
  get diagnostics changed = row_count;
  assert changed = 0, 'B changes no evidence of A';
  delete from public.evidence;
  get diagnostics changed = row_count;
  assert changed = 0, 'B deletes no evidence of A';
  assert (select count(*) from public.experiences) = 0, 'B reads no experience of A';
  assert (select count(*) from public.companies where id like 'check%') = 1, 'B sees no unreviewed company';
  assert (select count(*) from public.stories) = 0, 'B can''t find who wrote a story';
  assert (select array_agg(revision) from public.story_versions where company_id = 'check') = array[1], 'B reads the approved version only';
  assert (select count(*) from public.reviewers) = 0, 'B sees no reviewers';
  insert into public.story_reports (version_id, reporter_id, reason)
    values ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-00000000000b', 'check');
  assert (select count(id) from public.story_reports) = 0, 'B reads no reports';
end $$;
select pg_temp.refused($q$insert into public.profiles (user_id) values ('00000000-0000-4000-8000-00000000000a')$q$);
select pg_temp.refused($q$insert into public.evidence (user_id, project_id, skill, claim, source_ref) values ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-0000000000a1', 'sql', 'x', 'x')$q$);
select pg_temp.refused($q$insert into public.evidence (user_id, project_id, skill, claim, source_ref) values ('00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-0000000000a1', 'sql', 'x', 'x')$q$);
select pg_temp.refused($q$insert into public.provider_identities (user_id, provider, provider_user_id, login, status) values ('00000000-0000-4000-8000-00000000000b', '42', 'check-2', 'b', 'connected')$q$);
select pg_temp.refused($q$insert into public.stories (user_id, experience_id) values ('00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-0000000000e2')$q$);
select pg_temp.refused($q$insert into public.story_reports (version_id, reporter_id, reason) values ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-00000000000a', 'as A')$q$);
select pg_temp.refused($q$insert into public.story_reports (version_id, reporter_id, reason) values ('00000000-0000-4000-8000-0000000000f2', '00000000-0000-4000-8000-00000000000b', 'not published')$q$);

-- Reviewer C: reads submitted text and reports, never the author or the reporter.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000c","role":"authenticated"}', true);
do $$
begin
  assert (select count(*) from public.story_versions where company_id = 'check') = 2, 'C reads both versions';
  assert (select count(id) from public.story_reports where reason = 'check') = 1, 'C reads the report';
  assert (select count(*) from public.stories) = 0, 'C can''t find the author';
  assert (select count(*) from public.experiences) = 0, 'C reads no private experience';
end $$;
select pg_temp.refused('select reporter_id from public.story_reports');

-- Withdrawn: gone for everyone but the author. Deleting the experience deletes the story.
reset role;
update public.story_versions set status = 'withdrawn' where story_id = '00000000-0000-4000-8000-0000000000d1';
set local role authenticated;
do $$ begin
  assert (select count(*) from public.story_versions where company_id = 'check') = 0, 'withdrawn is hidden, even from C';
end $$;
reset role;
delete from public.experiences where id = '00000000-0000-4000-8000-0000000000e1';
do $$ begin
  assert (select count(*) from public.story_versions where company_id = 'check') = 0, 'no story survives its experience';
end $$;

-- Signed out: nothing at all.
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select pg_temp.refused('select 1 from public.' || t)
  from unnest(array['profiles', 'provider_identities', 'projects', 'evidence', 'sources', 'jobs',
    'companies', 'company_aliases', 'reviewers', 'experiences', 'stories', 'story_versions', 'story_reports']) t;
rollback;
