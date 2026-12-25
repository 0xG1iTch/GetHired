-- Two students and a signed-out visitor try to reach what isn't theirs. Fictional data, rolled back at the end.
begin;
do $$ begin
  assert not has_table_privilege('authenticated','public.delivery_receipts','SELECT,INSERT,UPDATE,DELETE');
  assert not has_table_privilege('anon','public.delivery_receipts','SELECT,INSERT,UPDATE,DELETE');
  assert not has_function_privilege('anon','public.claim_delivery(text,uuid)','EXECUTE');
end $$;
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
insert into public.sources (id, name, scope, allow_retrieve, allow_store, allow_display, permission_ref, attribution, reviewed_on, is_fictional) values
  ('check-42', 'Check', '42', true, true, true, 'check', 'check', current_date, false),
  ('check-morocco', 'Check', 'morocco', true, true, true, 'check', 'check', current_date, true),
  ('check-hidden', 'Check', 'morocco', true, true, false, 'check', 'check', current_date, true);
insert into public.jobs (source_id, external_id, company_id, title, field, engagement, posted_on, last_checked_at, apply_url, is_fictional)
  select id, 'check', 'check', id, 'backend', 'internship', current_date, now(), 'https://example.com', is_fictional
  from public.sources where id like 'check-%';
-- Only A's own 42 account gave access to the 42 job.
insert into public.intra_offer_access (user_id, job_id, valid_until)
  select '00000000-0000-4000-8000-00000000000a', id, now() + interval '1 hour' from public.jobs where source_id = 'check-42';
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

-- Y3 placement count: distinct consenting people who started work, shown from 3 (ARCH-49 to 53, ARCH-E6).
-- A (two contracts) and B always count. Only C changes, so "hidden" below means C did not count.
insert into public.companies (id, name, reviewed) values ('check-count', 'Check Count', true);
insert into public.experiences (user_id, company_id, field, engagement, role_title, year, kind, started_work, outcome, aggregate_consent)
  select ('00000000-0000-4000-8000-00000000000' || who)::uuid, 'check-count', 'backend', engagement, 'Check',
    extract(year from current_date), 'work', true, 'started', who <> 'c'
  from (values ('a', 'internship'), ('a', 'job'), ('b', 'job'), ('c', 'job')) people (who, engagement);
insert into public.provider_identities (user_id, provider, provider_user_id, login, status) values
  ('00000000-0000-4000-8000-00000000000b', '42', 'check-2', 'student-b', 'connected'), ('00000000-0000-4000-8000-00000000000c', '42', 'check-3', 'student-c', 'connected');
create function pg_temp.shown() returns bigint language sql as
  $$ select contributors from public.career_placements(array['check-count'], 'backend') $$;
create function pg_temp.shown_after(change text) returns bigint language plpgsql as $$
begin
  execute 'update public.experiences set ' || change || $q$ where company_id = 'check-count' and user_id = '00000000-0000-4000-8000-00000000000c'$q$;
  return pg_temp.shown();
end $$;
do $$
declare this_year int := extract(year from current_date);
begin
  assert pg_temp.shown() is null, '2 people stay hidden, and A''s two contracts count once';
  assert pg_temp.shown_after('aggregate_consent = true') = 3, '3 consenting people show';
  assert pg_temp.shown_after($q$kind = 'application', started_work = false, outcome = 'rejected'$q$) is null, 'an interview doesn''t count';
  assert pg_temp.shown_after($q$kind = 'work', outcome = 'offer-not-started'$q$) is null, 'an unstarted offer doesn''t count';
  assert pg_temp.shown_after($q$started_work = true, outcome = 'started'$q$) = 3, 'started work counts';
  assert pg_temp.shown_after($q$field = 'frontend'$q$) is null, 'another field doesn''t count';
  assert pg_temp.shown_after($q$field = 'backend', year = $q$ || this_year - 2) = 3, 'two years ago counts';
  assert pg_temp.shown_after('year = ' || this_year - 3) is null, 'three years ago doesn''t';
  assert pg_temp.shown_after('currently_working = true') = 3, 'unless they still work there';
  assert pg_temp.shown_after($q$created_at = now() - interval '3 years'$q$) is null, 'and confirmed it inside the window';
  assert pg_temp.shown_after('created_at = now()') = 3, 'confirmed again';
  update public.provider_identities set status = 'failed' where user_id = '00000000-0000-4000-8000-00000000000c' and provider = '42';
  assert pg_temp.shown() is null, 'without a linked 42 account nobody is "from 1337"';
  update public.provider_identities set status = 'connected' where user_id = '00000000-0000-4000-8000-00000000000c' and provider = '42';
  update public.companies set reviewed = false where id = 'check-count';
  assert pg_temp.shown() is null, 'an unreviewed company has no count';
  update public.companies set reviewed = true, is_fictional = true where id = 'check-count';
  assert pg_temp.shown() is null, 'a fictional company has no real count';
  update public.companies set is_fictional = false where id = 'check-count';
end $$;
-- C, signed in, turns consent off and on again, and only for C.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000c","role":"authenticated"}', true);
do $$
declare changed int;
begin
  assert pg_temp.shown() = 3, 'C sees the number, not the people';
  update public.experiences set aggregate_consent = false where company_id = 'check-count';
  get diagnostics changed = row_count;
  assert changed = 1, 'C changes only C''s own consent';
  assert pg_temp.shown() is null, 'removing consent hides the count again';
end $$;
reset role;

-- UX-75: skills hired students share. A separate yes, and only a skill that 3 different people confirmed.
insert into public.projects (id, user_id, source, name)
  select ('00000000-0000-4000-8000-0000000000' || who || '8')::uuid, ('00000000-0000-4000-8000-00000000000' || who)::uuid, 'manual', 'Check' from unnest(array['a', 'b', 'c']) who;
insert into public.evidence (user_id, project_id, skill, claim, source_ref, status)
  select ('00000000-0000-4000-8000-00000000000' || who)::uuid, ('00000000-0000-4000-8000-0000000000' || who || '8')::uuid, skill, 'Fictional', 'student-reported', status
  from (values ('a', 'docker', 'confirmed'), ('b', 'docker', 'confirmed'), ('c', 'docker', 'confirmed'), ('a', 'java', 'confirmed'), ('b', 'java', 'confirmed'), ('c', 'java', 'proposed')) rows (who, skill, status);
create function pg_temp.hired() returns text[] language sql as $$ select array_agg(skill) from public.hired_skills('check-count') $$;
do $$
begin
  assert pg_temp.hired() is null, 'being counted is no yes for skills';
  update public.experiences set skills_consent = true where company_id = 'check-count' and user_id <> '00000000-0000-4000-8000-00000000000c';
  assert pg_temp.hired() is null, '2 people show no skill';
  update public.experiences set skills_consent = true where company_id = 'check-count';
  assert pg_temp.hired() = array['docker'], 'only the skill all 3 confirmed, not the one 2 did';
  update public.experiences set year = extract(year from current_date) - 3, currently_working = false where company_id = 'check-count' and user_id = '00000000-0000-4000-8000-00000000000c';
  assert pg_temp.hired() is null, 'older than 3 years is left out';
  update public.experiences set year = extract(year from current_date) where company_id = 'check-count';
  update public.companies set is_fictional = true where id = 'check-count';
  assert pg_temp.hired() is null, 'a fictional company shows none';
  update public.companies set is_fictional = false where id = 'check-count';
end $$;
set local role authenticated;
do $$ begin
  assert pg_temp.hired() = array['docker'], 'a student reads the names';
  update public.experiences set skills_consent = false where company_id = 'check-count';
  assert pg_temp.hired() is null, 'one person leaves and the skill is gone';
  begin
    update public.experiences set skills_consent = true, told_by = 'heard', started_work = false, outcome = 'pending' where company_id = 'check-count';
    raise exception 'a second-hand story shows no skills';
  exception when check_violation then null; end;
end $$;
reset role;
delete from public.projects where name = 'Check' and source = 'manual';

-- UX-98: how many worked there, when and as what. The number is "Count me"; when and what type is its own yes, in names only.
create function pg_temp.worked() returns text[] language sql as $$ select array_agg(part || ':' || coalesce(what, people::text) order by part, what) from public.work_history('check-count') $$;
do $$
declare this_year text := extract(year from current_date);
begin
  update public.experiences set aggregate_consent = true, told_by = 'me', started_work = true, outcome = 'started', field = 'backend', year = this_year::int where company_id = 'check-count';
  assert (select bool_and(not history_consent) from public.experiences), 'nobody is moved to the new yes';
  assert pg_temp.worked() = array['all:3'], 'the number alone, A''s two contracts once';
  update public.experiences set history_consent = true where company_id = 'check-count' and user_id <> '00000000-0000-4000-8000-00000000000c';
  assert pg_temp.worked() = array['all:3'], '2 people show no year and no type';
  update public.experiences set history_consent = true where company_id = 'check-count';
  assert pg_temp.worked() = array['all:3', 'type:job', 'year:' || this_year], '3 share the year and the job, only 1 was an intern';
  update public.experiences set field = 'frontend' where company_id = 'check-count' and user_id = '00000000-0000-4000-8000-00000000000c';
  assert 'all:3' = any(pg_temp.worked()), 'no field shows, so nothing can be subtracted';
  insert into public.experiences (user_id, company_id, field, engagement, role_title, year, kind, started_work, outcome, aggregate_consent)
    values ('00000000-0000-4000-8000-00000000000c', 'check-count', 'backend', 'job', 'Second', this_year::int, 'work', true, 'started', true);
  assert 'all:3' = any(pg_temp.worked()), 'someone in two fields counts once and leaves no rest';
  delete from public.experiences where company_id = 'check-count' and role_title = 'Second';
  insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000d7', 'check-d7@example.com');
  insert into public.provider_identities (user_id, provider, provider_user_id, login, status) values ('00000000-0000-4000-8000-0000000000d7', '42', 'check-d7', 'student-d7', 'connected');
  insert into public.experiences (user_id, company_id, field, engagement, role_title, year, kind, started_work, outcome, aggregate_consent)
    values ('00000000-0000-4000-8000-0000000000d7', 'check-count', 'backend', 'job', 'Fourth', this_year::int, 'work', true, 'started', true);
  assert pg_temp.shown() = 3 and not coalesce('all:4' = any(pg_temp.worked()), false), '4 in all minus 3 in backend would point at one person, so the total stays hidden';
  delete from auth.users where id = '00000000-0000-4000-8000-0000000000d7';
  update public.experiences set field = 'backend' where company_id = 'check-count';
  update public.companies set is_fictional = true where id = 'check-count';
  assert pg_temp.worked() is null, 'a fictional company shows none';
  update public.companies set is_fictional = false where id = 'check-count';
end $$;
set local role authenticated;
do $$ begin
  assert 'all:3' = any(pg_temp.worked()), 'a student reads the number';
  update public.experiences set aggregate_consent = false, history_consent = false where company_id = 'check-count';
  assert pg_temp.worked() is null, 'one person leaves and all of it is gone';
  begin
    update public.experiences set history_consent = true, told_by = 'heard', started_work = false, outcome = 'pending' where company_id = 'check-count';
    raise exception 'a second-hand story has no history';
  exception when check_violation then null; end;
end $$;
reset role;

-- Y4: the whole life of a story (ARCH-57 to 62). A writes, B reads, C reviews.
insert into public.experiences (id, user_id, company_id, field, engagement, role_title, year, kind, started_work, outcome)
  values ('00000000-0000-4000-8000-0000000000e4', '00000000-0000-4000-8000-00000000000c', 'check', 'backend', 'job', 'Check', 2026, 'application', false, 'pending');
create function pg_temp.act_as(who text) returns void language sql as $$
  select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000' || who || '","role":"authenticated"}', true) $$;
create function pg_temp.told(advice text) returns jsonb language sql as $$
  select jsonb_build_object('applicationRoute', null, 'stages', '["Offer"]'::jsonb, 'themes', '["SQL"]'::jsonb, 'assessmentFormat', null, 'advice', advice) $$;
-- What a student finds: every advice they can read at this company, or null.
create function pg_temp.reads(who text) returns text language plpgsql as $$
begin
  perform pg_temp.act_as(who);
  return (select string_agg(advice, ',' order by revision) from public.story_versions where company_id = 'check');
end $$;
-- The version waiting for C, whatever its number.
create function pg_temp.review(approve boolean) returns void language plpgsql as $$
begin
  perform pg_temp.act_as('c');
  perform public.review_story((select id from public.story_versions where status in ('submitted', 'reported') order by revision desc limit 1), approve);
end $$;
set local role authenticated;
do $$
declare
  job constant uuid := '00000000-0000-4000-8000-0000000000e2';
  waiting uuid;
begin
  perform pg_temp.act_as('a');
  perform public.submit_story(job, pg_temp.told('one'));
  assert pg_temp.reads('b') is null, 'nobody reads a story before approval';
  assert pg_temp.reads('c') = 'one', 'the reviewer does';
  select id into waiting from public.story_versions where status = 'submitted';

  perform pg_temp.act_as('b');
  perform pg_temp.refused(format('select public.submit_story(%L, pg_temp.told(''stolen''))', job));
  perform pg_temp.refused(format('select public.review_story(%L, true)', waiting));
  perform public.withdraw_story(job);
  perform pg_temp.act_as('a');
  perform pg_temp.refused(format('select public.review_story(%L, true)', waiting));
  assert pg_temp.reads('c') = 'one', 'B and A changed nothing';

  perform pg_temp.review(true);
  assert pg_temp.reads('b') = 'one', 'approved: B reads it';
  perform pg_temp.act_as('a');
  perform public.submit_story(job, pg_temp.told('two'));
  perform public.submit_story(job, pg_temp.told('three'));
  assert pg_temp.reads('b') = 'one', 'an edit leaves the approved text in place';
  assert pg_temp.reads('c') = 'one,three', 'only the newest edit waits';
  perform pg_temp.review(false);
  assert pg_temp.reads('b') = 'one', 'a refused edit never publishes';
  perform pg_temp.act_as('a');
  perform public.submit_story(job, pg_temp.told('four'));
  perform pg_temp.review(true);
  assert pg_temp.reads('b') = 'four', 'an approved edit replaces the old text';

  perform pg_temp.act_as('b');
  insert into public.story_reports (version_id, reporter_id, reason)
    select id, '00000000-0000-4000-8000-00000000000b', 'y4' from public.story_versions where status = 'approved';
  assert pg_temp.reads('b') is null, 'a report hides the story at once';
  perform pg_temp.act_as('c');
  assert (select count(id) from public.story_reports where reason = 'y4') = 1, 'the reviewer reads the reason';
  perform pg_temp.review(true);
  assert pg_temp.reads('b') = 'four', 'and can bring it back';

  perform pg_temp.act_as('c');
  select id into waiting from public.story_versions where status = 'approved';
  perform pg_temp.act_as('a');
  perform public.withdraw_story(job);
  assert pg_temp.reads('b') is null, 'withdrawn: gone at once';
  assert pg_temp.reads('c') is null, 'for the reviewer too';
  perform pg_temp.refused(format('select public.review_story(%L, true)', waiting));

  -- C can't publish C's own story, nor one that would reveal an unreviewed company.
  perform public.submit_story('00000000-0000-4000-8000-0000000000e4', pg_temp.told('mine'));
  select id into waiting from public.story_versions where advice = 'mine';
  perform pg_temp.refused(format('select public.review_story(%L, true)', waiting));
  perform public.withdraw_story('00000000-0000-4000-8000-0000000000e4');
  perform pg_temp.act_as('a');
  perform public.submit_story('00000000-0000-4000-8000-0000000000e3', pg_temp.told('new company'));
  perform pg_temp.act_as('c');
  select id into waiting from public.story_versions where advice = 'new company';
  perform pg_temp.refused(format('select public.review_story(%L, true)', waiting));

  -- Text far larger than any form allows is refused, even without our forms.
  perform pg_temp.act_as('a');
  begin
    perform public.submit_story(job, pg_temp.told(repeat('x', 5000)));
    raise exception 'an oversized story was stored';
  exception when check_violation then null; end;
  begin
    update public.experiences set role_title = repeat('x', 101) where id = job;
    raise exception 'an oversized role was stored';
  exception when check_violation then null; end;
  begin
    perform public.submit_story(job, pg_temp.told('Write to someone@example.com'));
    raise exception 'an email was stored';
  exception when check_violation then null; end;

  -- A refusal tells the author why, and a withdrawal clears it.
  perform public.submit_story(job, pg_temp.told('unclear'));
  select id into waiting from public.story_versions where advice = 'unclear';
  perform pg_temp.act_as('c');
  perform public.review_story(waiting, false, 'It is hard to understand');
  perform pg_temp.act_as('a');
  assert (select refusal from public.story_versions where id = waiting) = 'It is hard to understand', 'the author reads the reason';
  perform public.withdraw_story(job);
  assert (select refusal from public.story_versions where id = waiting) is null, 'withdrawn by the author instead';

  -- Only a reviewer sees or decides a new company (ARCH-E6). Joining a known one moves its record and story, and keeps the name as an alias.
  assert not exists (select from public.companies_to_review()), 'its author gets no review list';
  perform pg_temp.refused($q$select public.review_company('check-new', 'Check New')$q$);
  perform pg_temp.act_as('c');
  assert (select array_agg(id) from public.companies_to_review()) = array['check-new'], 'the reviewer sees it';
  perform public.review_company('check-new', null);
  assert not exists (select from public.companies_to_review()), 'refused: off the list';
  perform pg_temp.refused($q$select public.review_company('check-count', 'Renamed')$q$);
  perform public.review_company('check-new', '  check   COUNT ');
  perform pg_temp.refused($q$select public.review_company('check-new', 'Check New')$q$);
  perform public.review_story((select id from public.story_versions where advice = 'new company'), true);
  perform pg_temp.act_as('a');
  assert (select company_id from public.experiences where id = '00000000-0000-4000-8000-0000000000e3') = 'check-count', 'the record moved';
  perform pg_temp.act_as('b');
  assert (select company_id from public.story_versions where advice = 'new company') = 'check-count', 'and its story can be read there';
  assert (select company_id from public.company_aliases where alias = 'check new') = 'check-count', 'the typed name finds it next time';
  perform pg_temp.act_as('a');

  -- A login shows only on a published story whose author chose it, and hiding it works at once.
  perform public.submit_story(job, pg_temp.told('five'), true);
  select id into waiting from public.story_versions where advice = 'five';
  perform pg_temp.act_as('c');
  assert not exists (select from public.story_authors(array[waiting])), 'no login before approval, not even for the reviewer';
  perform pg_temp.review(true);
  reset role;
  insert into public.provider_identities (user_id, provider, provider_user_id, login, status)
    values ('00000000-0000-4000-8000-00000000000a', '42', 'check-author', 'check-login', 'connected')
    on conflict (user_id, provider) do update set login = 'check-login', status = 'connected';
  set local role authenticated;
  perform pg_temp.act_as('b');
  assert (select login from public.story_authors(array[waiting])) = 'check-login', 'the author chose to show it';
  update public.stories set show_login = false;
  assert (select login from public.story_authors(array[waiting])) = 'check-login', 'B cannot change A''s choice';
  perform pg_temp.act_as('a');
  update public.stories set show_login = false where experience_id = job;
  perform pg_temp.act_as('b');
  assert not exists (select from public.story_authors(array[waiting])), 'hidden again at once';

  -- A profile is closed until its owner opens it, shows only the parts they ticked, and never an account ID.
  perform pg_temp.act_as('a');
  insert into public.public_profiles (user_id, about, website, shows) values (auth.uid(), 'Card of A', 'https://example.com', '{42}');
  assert (public.student_profile('check-login') ->> 'about') = 'Card of A', 'the owner previews it while it is closed';
  perform pg_temp.act_as('b');
  assert public.student_profile('check-login') is null, 'closed for everyone else';
  assert not exists (select from public.public_profiles), 'B cannot read the row of A';
  perform pg_temp.act_as('a');
  update public.public_profiles set is_open = true;
  perform pg_temp.act_as('b');
  assert (public.student_profile('CHECK-LOGIN') ->> 'about') = 'Card of A', 'open for signed-in students';
  assert jsonb_strip_nulls(public.student_profile('check-login')) - '{login,open,about,intra}'::text[] = '{}', 'and nothing they did not tick';
  assert public.student_profile('check-login')::text !~ '[0-9a-f]{8}-[0-9a-f]{4}-', 'and no account ID';

  -- A friend's story can be published, but its record can never be counted (PROD-03).
  perform pg_temp.act_as('a');
  insert into public.experiences (id, user_id, company_id, field, engagement, role_title, year, kind, started_work, outcome, told_by)
    values ('00000000-0000-4000-8000-0000000000e9', auth.uid(), 'check', 'backend', 'job', 'Check', 2026, 'work', false, 'pending', 'friend');
  begin
    update public.experiences set aggregate_consent = true where id = '00000000-0000-4000-8000-0000000000e9';
    raise exception 'a second-hand record was counted';
  exception when check_violation then null;
  end;
  perform public.submit_story('00000000-0000-4000-8000-0000000000e9', pg_temp.told('from a friend'));
  assert (select told_by from public.story_versions where advice = 'from a friend') = 'friend', 'readers are told it is second-hand';
  delete from public.experiences where id = '00000000-0000-4000-8000-0000000000e9';
  perform pg_temp.act_as('b');

  -- Deleting the record takes the published story with it, and nobody else can do it (UX-26, ARCH-53).
  perform pg_temp.act_as('b');
  delete from public.experiences where id = job;
  assert pg_temp.reads('b') = 'five', 'B cannot delete A''s record';
  perform pg_temp.act_as('a');
  delete from public.experiences where id = job;
  assert pg_temp.reads('b') is null, 'deleted: the story is gone';
end $$;
reset role;

-- A new name is confirmed under the spelling the reviewer gives.
insert into public.companies (id, name, reviewed) values ('check-typed', 'zeta labs', false);
insert into public.experiences (user_id, company_id, field, engagement, role_title, year, kind, started_work, outcome)
  values ('00000000-0000-4000-8000-00000000000a', 'check-typed', 'backend', 'job', 'Check', 2026, 'application', false, 'pending');
-- One student can hide at most 5 stories a day.
insert into public.experiences (id, user_id, company_id, field, engagement, role_title, year, kind, started_work, outcome)
  select ('00000000-0000-4000-8000-0000000001e' || n)::uuid, '00000000-0000-4000-8000-00000000000a', 'check', 'devops', 'job', 'Report ' || n, 2026, 'application', false, 'pending' from generate_series(1, 6) n;
insert into public.stories (id, user_id, experience_id)
  select ('00000000-0000-4000-8000-0000000001d' || n)::uuid, '00000000-0000-4000-8000-00000000000a', ('00000000-0000-4000-8000-0000000001e' || n)::uuid from generate_series(1, 6) n;
insert into public.story_versions (id, story_id, revision, status, company_id, field, engagement, year, kind)
  select ('00000000-0000-4000-8000-0000000001f' || n)::uuid, ('00000000-0000-4000-8000-0000000001d' || n)::uuid, 1, 'approved', 'check', 'devops', 'job', 2026, 'application' from generate_series(1, 6) n;
delete from public.story_reports;
set local role authenticated;
do $$
begin
  perform pg_temp.act_as('c');
  perform public.review_company('check-typed', 'Zeta  Labs');
  perform pg_temp.act_as('b');
  assert (select name from public.companies where id = 'check-typed') = 'Zeta Labs', 'confirmed, and everyone finds it';
  for n in 1..5 loop
    insert into public.story_reports (version_id, reporter_id, reason) values (('00000000-0000-4000-8000-0000000001f' || n)::uuid, '00000000-0000-4000-8000-00000000000b', 'limit');
  end loop;
  begin
    insert into public.story_reports (version_id, reporter_id, reason) values ('00000000-0000-4000-8000-0000000001f6', '00000000-0000-4000-8000-00000000000b', 'limit');
    raise exception 'a sixth report went through';
  exception when sqlstate 'RL001' then null; end;
  assert (select status from public.story_versions where id = '00000000-0000-4000-8000-0000000001f6') = 'approved', 'the sixth story stays up';
end $$;
reset role;

-- Daily AI limits: 10 questions each, 3 extractions, 100 for the app, testers apart (ARCH-74).
delete from public.ai_usage; delete from public.ai_days; delete from public.ai_testers;
set local role authenticated;
do $$
begin
  perform pg_temp.act_as('a');
  for n in 1..10 loop assert public.take_ai_turn('question'), 'question ' || n; end loop;
  assert not public.take_ai_turn('question'), 'the eleventh question is refused';
  for n in 1..3 loop assert public.take_ai_turn('extraction'), 'extraction ' || n; end loop;
  assert not public.take_ai_turn('extraction'), 'the fourth extraction is refused';
  perform pg_temp.act_as('b');
  assert public.take_ai_turn('question'), 'each student has their own limit';
end $$;
select pg_temp.refused('select 1 from public.' || t) from unnest(array['ai_usage', 'ai_days', 'ai_testers']) t;
reset role;
do $$ begin
  assert (select used from public.ai_days) = 14, 'refused questions do not use the app total';
  assert (select day from public.ai_days) = (now() at time zone 'Africa/Casablanca')::date, 'the day is today in Morocco';
  update public.ai_days set used = 100;
  insert into public.ai_testers values ('00000000-0000-4000-8000-00000000000c');
end $$;
set local role authenticated;
do $$
begin
  perform pg_temp.act_as('b');
  assert not public.take_ai_turn('question'), 'the app total stops everyone';
  perform pg_temp.act_as('c');
  for n in 1..40 loop assert public.take_ai_turn('question'), 'tester question ' || n; end loop;
  assert not public.take_ai_turn('question'), 'testers have a limit too';
end $$;
reset role;
update public.ai_usage set day = day - 1;
update public.ai_days set day = day - 1;
set local role authenticated;
do $$ begin
  perform pg_temp.act_as('a');
  assert public.take_ai_turn('question'), 'a new day starts again';
end $$;
reset role;

-- Story search: students can't read vectors or call the search directly, and only approved stories are found.
set local role authenticated;
select pg_temp.act_as('a');
select pg_temp.refused('select 1 from public.story_vectors');
select pg_temp.refused($q$select public.closest_stories(null, 'm', 5)$q$);
select pg_temp.refused($q$select public.stories_without_vector('m')$q$);
reset role;
do $$ declare one uuid; before text;
begin
  select id, status into one, before from public.story_versions where status = 'approved' limit 1;
  if one is null then select id, status into one, before from public.story_versions limit 1; update public.story_versions set status = 'approved' where id = one; end if;
  assert one is not null, 'the checks need a story';
  assert one in (select public.stories_without_vector('m')), 'a new approved story waits for its vector';
  insert into public.story_vectors values (one, 'm', (select ('[' || string_agg('1', ',') || ']')::extensions.vector from generate_series(1, 1536)));
  assert one not in (select public.stories_without_vector('m')), 'one vector is enough';
  assert one in (select public.closest_stories((select embedding from public.story_vectors where version_id = one), 'm', 5)), 'an approved story is found';
  assert not exists (select public.closest_stories((select embedding from public.story_vectors where version_id = one), 'other', 5)), 'models never mix';
  update public.story_versions set status = 'withdrawn' where id = one;
  assert one not in (select public.closest_stories((select embedding from public.story_vectors where version_id = one), 'm', 5)), 'a withdrawn story is gone at once';
  update public.story_versions set status = 'reported' where id = one;
  assert one not in (select public.closest_stories((select embedding from public.story_vectors where version_id = one), 'm', 5)), 'so is a reported one';
  update public.story_versions set status = before where id = one;
end $$;

-- Offers students add: private to their owner, public only after a reviewer, and never signed with a name.
reset role;
insert into public.companies (id, name, reviewed) values ('check-offer', 'Check Offer', false);
insert into public.jobs (id, source_id, external_id, company_id, title, field, engagement, country, posted_on, last_checked_at, apply_url)
  values ('00000000-0000-4000-8000-0000000000b1', 'my-offers', 'check-1', 'check-offer', 'Check offer', 'backend', 'internship', 'MA', current_date, now(), 'https://example.com/check-offer');
insert into public.job_submissions (job_id, user_id) values ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-00000000000a');
insert into public.career_decisions (user_id, job_id, stage) values ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-0000000000b1', 'saved');
create function pg_temp.sees_offer(who text) returns boolean language plpgsql as $$
begin perform pg_temp.act_as(who); return exists (select from public.jobs where id = '00000000-0000-4000-8000-0000000000b1'); end $$;
set local role authenticated;
do $$ begin
  assert pg_temp.sees_offer('a') and exists (select from public.companies where id = 'check-offer'), 'A sees their own offer and its new company';
  assert not pg_temp.sees_offer('b') and not exists (select from public.companies where id = 'check-offer'), 'B sees neither';
  assert not exists (select from public.job_submissions), 'B can''t read who added what';
  assert not exists (select from public.offers_to_review()), 'only reviewers list offers';
  assert not pg_temp.sees_offer('c') and not exists (select from public.offers_to_review()), 'a private offer is hidden from reviewers too';
  assert not exists (select from public.companies_to_review() r where r.id = 'check-offer'), 'and so is its company';
end $$;
select pg_temp.act_as('c');
select pg_temp.refused($q$select public.review_offer('00000000-0000-4000-8000-0000000000b1', true)$q$); -- not sent yet
select pg_temp.act_as('a');
select pg_temp.refused($q$update public.job_submissions set status = 'published'$q$);
select pg_temp.refused($q$insert into public.job_submissions (job_id, user_id) select id, '00000000-0000-4000-8000-00000000000a' from public.jobs limit 1$q$);
reset role;
update public.job_submissions set status = 'waiting' where job_id = '00000000-0000-4000-8000-0000000000b1';
set local role authenticated;
select pg_temp.act_as('a');
select pg_temp.refused($q$select public.review_offer('00000000-0000-4000-8000-0000000000b1', true)$q$); -- a student can't publish
select pg_temp.act_as('c');
do $$ begin
  assert (select not company_ready and not is_mine from public.offers_to_review()), 'the reviewer sees it, without a name';
  assert exists (select from public.companies_to_review() r where r.id = 'check-offer'), 'its company waits too';
  begin perform public.review_offer('00000000-0000-4000-8000-0000000000b1', true); assert false, 'an unknown company can''t be published';
  exception when check_violation then null; end;
  perform public.review_company('check-offer', 'Check Offer');
  perform public.review_offer('00000000-0000-4000-8000-0000000000b1', true);
  assert pg_temp.sees_offer('b') and pg_temp.sees_offer('a'), 'everyone sees a published offer';
  perform pg_temp.act_as('b');
  assert not exists (select from public.job_submissions), 'and nobody learns who added it';
  perform pg_temp.act_as('c');
  perform public.review_offer('00000000-0000-4000-8000-0000000000b1', false, 'The offer is closed');
  assert not pg_temp.sees_offer('b') and pg_temp.sees_offer('a'), 'taken down: back to its owner alone';
  assert (select status = 'refused' and reason = 'The offer is closed' from public.job_submissions), 'the owner reads why';
end $$;
reset role;
insert into public.jobs (id, source_id, external_id, company_id, title, field, engagement, country, posted_on, last_checked_at, apply_url)
  values ('00000000-0000-4000-8000-0000000000b2', 'added-by-students', 'check-2', 'check-offer', 'Check offer', 'backend', 'internship', 'MA', current_date, now(), 'https://EXAMPLE.com/check-offer/');
update public.job_submissions set status = 'waiting' where job_id = '00000000-0000-4000-8000-0000000000b1';
set local role authenticated;
select pg_temp.act_as('c');
do $$ begin
  begin perform public.review_offer('00000000-0000-4000-8000-0000000000b1', true); assert false, 'the same link twice';
  exception when unique_violation then null; end;
end $$;
reset role;
delete from public.job_submissions where job_id = '00000000-0000-4000-8000-0000000000b1';
do $$ begin
  assert not exists (select from public.jobs where id = '00000000-0000-4000-8000-0000000000b1'), 'deleting it, or the account, removes the private offer';
  assert not exists (select from public.career_decisions where job_id = '00000000-0000-4000-8000-0000000000b1'), 'and its tracked application';
end $$;

-- A company a student adds: theirs alone until a reviewer confirms it. Only the facts the reviewer checked go public.
insert into public.companies (id, name, reviewed, about) values ('check-sent', 'Check Sent', false, 'Written by a student.');
insert into public.company_submissions (company_id, user_id) values ('check-sent', '00000000-0000-4000-8000-00000000000a');
set local role authenticated;
do $$ begin
  perform pg_temp.act_as('a');
  assert exists (select from public.companies where id = 'check-sent') and exists (select from public.company_submissions), 'A sees the company they added';
  perform pg_temp.refused($q$update public.company_submissions set status = 'published'$q$);
  perform pg_temp.refused($q$insert into public.company_submissions (company_id, user_id) values ('check-count', '00000000-0000-4000-8000-00000000000a')$q$);
  perform pg_temp.refused($q$select public.review_company('check-sent', 'Check Sent', '{}')$q$);
  perform pg_temp.act_as('b');
  assert not exists (select from public.companies where id = 'check-sent') and not exists (select from public.company_submissions), 'B sees neither';
  perform pg_temp.act_as('c');
  assert (select about = 'Written by a student.' and not is_mine from public.companies_to_review() where id = 'check-sent'), 'the reviewer reads the facts, not who sent them';
  perform public.review_company('check-sent', null, null, 'We can''t find this company');
  perform pg_temp.act_as('a');
  assert (select status = 'refused' and reason = 'We can''t find this company' from public.company_submissions), 'the student reads why';
  perform pg_temp.act_as('c');
  perform public.review_company('check-sent', 'Check Sent');
  perform pg_temp.act_as('b');
  assert (select about is null and facts_checked_on is null from public.companies where id = 'check-sent'), 'confirming the name alone publishes nothing the student wrote';
  assert not exists (select from public.company_submissions), 'and nobody learns who added it';
end $$;
reset role;
-- The same company sent again joins the known one, fills in its missing facts once, and never replaces them.
insert into public.companies (id, name, reviewed) values ('check-sent-2', 'Check sent', false), ('check-sent-3', 'CHECK SENT', false), ('check-gone', 'Check Gone', false);
insert into public.company_submissions (company_id, user_id) select id, '00000000-0000-4000-8000-00000000000b' from unnest(array['check-sent-2', 'check-sent-3', 'check-gone']) id;
set local role authenticated;
do $$ begin
  perform pg_temp.act_as('c');
  perform public.review_company('check-sent-2', 'Check Sent', '{"website": "https://example.com", "sector": "IT services", "about": "Checked by us.", "cities": ["Rabat"], "linkedin": "https://www.linkedin.com/company/check"}');
  perform public.review_company('check-sent-3', 'Check Sent', '{"website": "https://example.org", "about": "Something else."}');
  assert (select about = 'Checked by us.' and website = 'https://example.com' and cities = '{Rabat}' and linkedin = 'https://www.linkedin.com/company/check' and facts_checked_on = current_date from public.companies where id = 'check-sent'), 'checked facts are saved once';
  perform pg_temp.act_as('b');
  assert (select status = 'published' from public.company_submissions where company_id = 'check-sent'), 'B follows it to the known company';
end $$;
reset role;
delete from public.company_submissions where company_id in ('check-sent', 'check-gone');
do $$ begin
  assert exists (select from public.companies where id = 'check-sent'), 'a confirmed company stays';
  assert not exists (select from public.companies where id = 'check-gone'), 'an unconfirmed one that nobody uses goes with its submission';
end $$;

-- Events: a student's own until a reviewer publishes the facts they checked, and never signed with a name.
insert into public.events (id, title, kind, place, url) values ('00000000-0000-4000-8000-0000000000e9', 'Check event', 'hackathon', 'online', 'https://example.com/check-event');
insert into public.event_submissions (event_id, user_id) values ('00000000-0000-4000-8000-0000000000e9', '00000000-0000-4000-8000-00000000000a');
set local role authenticated;
do $$ declare one constant uuid := '00000000-0000-4000-8000-0000000000e9'; begin
  perform pg_temp.act_as('a');
  assert exists (select from public.events where id = one) and exists (select from public.event_submissions), 'A sees the event they added';
  perform pg_temp.refused($q$update public.events set published = true$q$);
  perform pg_temp.refused($q$update public.event_submissions set status = 'published'$q$);
  perform pg_temp.refused($q$insert into public.events (title, kind, place, url, published) values ('Mine', 'meetup', 'online', 'https://example.com', true)$q$);
  perform pg_temp.refused($q$select public.review_event('00000000-0000-4000-8000-0000000000e9', '{}')$q$);
  perform pg_temp.act_as('b');
  assert not exists (select from public.events where id = one) and not exists (select from public.event_submissions) and not exists (select from public.events_to_review()), 'B sees nothing of it';
  perform pg_temp.act_as('c');
  assert (select not is_mine from public.events_to_review() where id = one), 'the reviewer sees it, without a name';
  perform public.review_event(one, '{"title": "Check event, checked", "kind": "hackathon", "topics": ["ai"], "place": "online", "url": "https://example.com/check-event"}');
  perform pg_temp.act_as('b');
  assert (select title = 'Check event, checked' and checked_on = current_date from public.events where id = one), 'everyone reads what the reviewer checked';
  assert not exists (select from public.event_submissions), 'and nobody learns who added it';
  perform pg_temp.act_as('c');
  perform public.review_event(one, null, 'The event is over');
  perform pg_temp.act_as('b');
  assert not exists (select from public.events where id = one), 'taken down: gone for everyone else';
  perform pg_temp.act_as('a');
  assert (select status = 'refused' and reason = 'The event is over' from public.event_submissions), 'its author reads why';
end $$;
reset role;
delete from public.event_submissions where event_id = '00000000-0000-4000-8000-0000000000e9';
do $$ begin assert not exists (select from public.events where id = '00000000-0000-4000-8000-0000000000e9'), 'an unpublished event goes with its submission'; end $$;

-- News at followed companies: what a student follows and has seen is theirs alone. A story is new at its first approval only, and an added offer when it is published.
insert into public.companies (id, name, reviewed) values ('check-news', 'Check News', true);
insert into public.jobs (id, source_id, external_id, company_id, title, field, engagement, country, posted_on, last_checked_at, apply_url, live_since)
  values ('00000000-0000-4000-8000-0000000000c7', 'my-offers', 'check-news', 'check-news', 'Check news', 'backend', 'job', 'MA', current_date, now(), 'https://example.com/check-news', '2026-01-01');
insert into public.career_decisions (user_id, job_id, stage, news_seen_at) values ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-0000000000c7', 'interview', '2026-01-01');
insert into public.experiences (id, user_id, company_id, field, engagement, role_title, year, kind, started_work, outcome)
  values ('00000000-0000-4000-8000-0000000000c8', '00000000-0000-4000-8000-00000000000a', 'check-news', 'backend', 'job', 'Check', 2026, 'application', false, 'pending');
insert into public.stories (id, user_id, experience_id) values ('00000000-0000-4000-8000-0000000000c9', '00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-0000000000c8');
insert into public.story_versions (story_id, revision, status, company_id, field, engagement, year, kind) values ('00000000-0000-4000-8000-0000000000c9', 1, 'submitted', 'check-news', 'backend', 'job', 2026, 'application');
do $$ declare story constant uuid := '00000000-0000-4000-8000-0000000000c9'; begin
  assert (select published_at is null from public.story_versions where story_id = story), 'a waiting story has no date';
  update public.story_versions set status = 'approved' where story_id = story;
  assert (select published_at = now() from public.story_versions where story_id = story), 'approval dates it';
  update public.story_versions set published_at = '2026-01-02' where story_id = story;
  update public.story_versions set status = 'reported' where story_id = story;
  update public.story_versions set status = 'approved' where story_id = story;
  assert (select published_at = '2026-01-02' from public.story_versions where story_id = story), 'put back after a report: not new again';
  update public.story_versions set status = 'withdrawn' where story_id = story;
  insert into public.story_versions (story_id, revision, status, company_id, field, engagement, year, kind) values (story, 2, 'approved', 'check-news', 'backend', 'job', 2026, 'application');
  assert (select published_at = '2026-01-02' from public.story_versions where story_id = story and revision = 2), 'an edited story: not new again';
  update public.jobs set source_id = 'added-by-students' where id = '00000000-0000-4000-8000-0000000000c7';
  assert (select live_since = now() from public.jobs where id = '00000000-0000-4000-8000-0000000000c7'), 'an added offer is new when it is published';
end $$;
set local role authenticated;
do $$ declare changed int; offer constant uuid := '00000000-0000-4000-8000-0000000000c7'; begin
  perform pg_temp.act_as('b');
  assert not exists (select from public.career_decisions where job_id = offer), 'B can''t read what A follows';
  update public.career_decisions set news_seen_at = now() where job_id = offer;
  get diagnostics changed = row_count;
  assert changed = 0, 'nor mark it as seen';
  perform pg_temp.refused($q$update public.story_versions set published_at = now()$q$);
  perform pg_temp.refused($q$update public.jobs set live_since = now()$q$);
  perform pg_temp.act_as('a');
  update public.career_decisions set news_seen_at = now() where job_id = offer;
  get diagnostics changed = row_count;
  assert changed = 1, 'A marks their own';
end $$;
reset role;

-- Admin: an offer a reviewer closed is gone for everyone, only reviewers read the log, and nobody writes to it or to the switches.
insert into public.jobs (id, source_id, external_id, company_id, title, field, engagement, country, posted_on, last_checked_at, apply_url)
  values ('00000000-0000-4000-8000-0000000000b7', 'employer-careers', 'check-7', 'check-sent', 'Check hidden', 'backend', 'job', 'MA', current_date, now(), 'https://example.com/check-hidden');
insert into public.admin_changes (user_id, action, kind, item_id, label) values ('00000000-0000-4000-8000-00000000000c', 'close', 'offer', '00000000-0000-4000-8000-0000000000b7', 'Check hidden');
insert into public.settings (name, value) values ('ai', 'off') on conflict (name) do update set value = 'off';
set local role authenticated;
do $$ begin
  perform pg_temp.act_as('b');
  assert exists (select from public.jobs where title = 'Check hidden'), 'an open offer is seen';
  assert not exists (select from public.admin_changes), 'a student can''t read the log';
  assert not public.take_ai_turn('question'), 'no AI turn while it is switched off';
  perform pg_temp.refused($q$update public.jobs set hidden = true$q$);
  perform pg_temp.refused($q$insert into public.settings (name, value) values ('notice', 'hello')$q$);
  perform pg_temp.refused($q$insert into public.admin_changes (action, kind, item_id) values ('add', 'offer', 'x')$q$);
  perform pg_temp.act_as('c');
  assert exists (select from public.admin_changes), 'a reviewer reads the log';
  perform pg_temp.refused($q$delete from public.admin_changes$q$);
  perform pg_temp.refused($q$update public.settings set value = 'on'$q$);
end $$;
reset role;
update public.jobs set hidden = true where id = '00000000-0000-4000-8000-0000000000b7';
set local role authenticated;
do $$ begin perform pg_temp.act_as('b'); assert not exists (select from public.jobs where title = 'Check hidden'), 'a closed one is not'; end $$;
reset role;

-- UX-90 to UX-92 at their own company. A and B worked there, C is the reviewer, 4 to 9 were refused. All fictional people.
insert into public.companies (id, name, reviewed) values ('check-ask', 'Check Ask', true);
insert into auth.users (id) select ('00000000-0000-4000-8000-00000000000' || n)::uuid from generate_series(4, 9) n;
insert into public.provider_identities (user_id, provider, provider_user_id, login, status)
  select ('00000000-0000-4000-8000-00000000000' || who)::uuid, '42', 'check-ask-' || who, 'ask-' || who, 'connected' from unnest(array['a', 'b', 'c', '4', '5', '6', '7', '8', '9']) who
  on conflict (user_id, provider) do update set login = excluded.login, status = 'connected';
insert into public.experiences (id, user_id, company_id, field, engagement, role_title, year, kind, started_work, outcome)
  select ('00000000-0000-4000-8000-0000000002e' || who)::uuid, ('00000000-0000-4000-8000-00000000000' || who)::uuid, 'check-ask', 'backend', 'internship', 'Private title',
    extract(year from current_date), case when worked then 'work' else 'application' end, worked, case when worked then 'started' else 'rejected' end
  from (values ('a', true), ('b', true), ('4', false), ('5', false), ('6', false), ('7', false), ('8', false), ('9', false)) people (who, worked);
insert into public.public_profiles (user_id, is_open) values ('00000000-0000-4000-8000-00000000000a', true) on conflict (user_id) do update set is_open = true;

-- UX-90. Listed only with their own yes and an open profile, and gone at once without either.
set local role authenticated;
do $$
declare a_there constant uuid := '00000000-0000-4000-8000-0000000002ea';
begin
  perform pg_temp.act_as('b');
  assert not exists (select from public.company_people('check-ask')), 'off by default, an open profile is no yes';
  update public.experiences set open_to_questions = true where id = a_there;
  assert not exists (select from public.company_people('check-ask')), 'B cannot say yes for A';
  perform pg_temp.act_as('a');
  update public.experiences set open_to_questions = true where id = a_there;
  perform pg_temp.act_as('b');
  assert (select array_agg(p::text) from public.company_people('check-ask') p) = array['(ask-a,backend,internship)'], 'exactly the login, the field and the type of work';
  update public.experiences set open_to_questions = true where id = '00000000-0000-4000-8000-0000000002eb';
  assert (select count(*) from public.company_people('check-ask')) = 1, 'a yes without an open profile shows nobody';
  perform pg_temp.act_as('a');
  update public.public_profiles set is_open = false;
  assert not exists (select from public.company_people('check-ask')), 'closing the profile removes them at once';
  update public.public_profiles set is_open = true;
  update public.experiences set open_to_questions = false where id = a_there;
  assert not exists (select from public.company_people('check-ask')), 'and so does the switch';
  update public.experiences set open_to_questions = true where id = a_there;
  perform pg_temp.act_as('4');
  begin
    update public.experiences set open_to_questions = true where company_id = 'check-ask';
    raise exception 'an applicant was listed as someone who worked there';
  exception when check_violation then null; end;
end $$;

-- UX-91. A asks, B (who worked there) answers, C reviews, 4 reads.
create function pg_temp.board(who text) returns text language plpgsql as $$
begin
  perform pg_temp.act_as(who);
  return (select string_agg(body || coalesce(' by ' || login, ''), ',' order by body) from public.company_board('check-ask'));
end $$;
do $$
declare q uuid; answer uuid;
begin
  perform pg_temp.act_as('c');
  perform pg_temp.refused($q$select public.send_question('check-new', 'A company nobody checked yet?')$q$);
  perform pg_temp.act_as('a');
  perform public.send_question('check-ask', 'What is the first week like?', null, true); -- a question drops the login choice
  select id into q from public.company_questions;
  assert pg_temp.board('4') is null, 'nobody reads a question before review';
  assert not exists (select from public.company_questions) and not exists (select from public.questions_to_review()), 'not in the table, not in the queue';
  perform pg_temp.refused(format('select public.review_question(%L, true)', q));
  perform pg_temp.refused(format('select public.send_question(%L, %L, %L)', 'check-ask', 'An answer to a hidden question', q));
  perform pg_temp.refused(format('select public.report_question(%L, %L)', q, 'x'));
  perform public.withdraw_question(q);
  perform pg_temp.refused($q$insert into public.company_questions (user_id, company_id, body, status) values (auth.uid(), 'check-ask', 'Published by myself', 'approved')$q$);
  perform pg_temp.refused($q$update public.company_questions set status = 'approved'$q$);
  perform pg_temp.refused('select * from public.question_reports');
  perform pg_temp.act_as('c');
  assert not exists (select from public.company_questions), 'the reviewer never reads the table, which names the author';
  assert (select body from public.questions_to_review()) = 'What is the first week like?', 'B, 4 and strangers changed nothing';
  assert (select r::text from public.questions_to_review() r) !~ '00000000000a', 'and the queue never says who';
  perform public.review_question(q, true);
  assert pg_temp.board('4') = 'What is the first week like?', 'published, without a login';

  perform pg_temp.act_as('c');
  perform pg_temp.refused(format('select public.send_question(%L, %L, %L)', 'check-ask', 'I was never there myself', q));
  perform pg_temp.act_as('b');
  perform public.send_question('check-ask', 'You meet your team first.', q, true);
  begin
    perform public.send_question('check-ask', 'A second answer to it.', q);
    raise exception 'two answers from one student';
  exception when unique_violation then null; end;
  begin
    perform public.send_question('check-ask', 'Write to me at someone@example.com');
    raise exception 'an email was stored';
  exception when check_violation then null; end;
  begin
    perform public.send_question('check-ask', repeat('long ', 100));
    raise exception 'an oversized question was stored';
  exception when check_violation then null; end;
  select id into answer from public.company_questions where question_id = q;
  assert pg_temp.board('4') = 'What is the first week like?', 'an answer waits too';
  perform pg_temp.act_as('c');
  perform public.review_question(answer, true);
  assert pg_temp.board('4') = 'What is the first week like?,You meet your team first. by ask-b', 'the answerer chose to show their login';

  -- One report hides it, a reviewer decides, and can send it back with a reason only the author reads.
  perform pg_temp.act_as('4');
  perform public.report_question(answer, 'It looks false');
  assert pg_temp.board('5') = 'What is the first week like?', 'hidden at once';
  perform pg_temp.act_as('c');
  assert (select reasons from public.questions_to_review()) = array['It looks false'], 'the reviewer reads why';
  perform public.review_question(answer, false, 'It is hard to understand');
  perform pg_temp.act_as('b');
  assert (select refusal from public.company_questions where id = answer) = 'It is hard to understand', 'the author reads why';
  perform public.send_question('check-ask', 'You meet the whole team.', q);
  select id into answer from public.company_questions where status = 'submitted';
  perform pg_temp.act_as('c');
  perform public.review_question(answer, true);
  assert pg_temp.board('4') = 'What is the first week like?,You meet the whole team.', 'no login without the choice';

  -- The answer goes with its author's experience, and with its question. Withdrawn words are erased.
  reset role;
  update public.experiences set company_id = 'check' where id = '00000000-0000-4000-8000-0000000002eb';
  set local role authenticated;
  assert pg_temp.board('4') = 'What is the first week like?', 'no experience there, no answer';
  reset role;
  update public.experiences set company_id = 'check-ask' where id = '00000000-0000-4000-8000-0000000002eb';
  set local role authenticated;
  perform pg_temp.act_as('a');
  perform public.withdraw_question(q);
  assert pg_temp.board('4') is null, 'withdrawn: gone at once, with its answers';
  perform pg_temp.act_as('a');
  assert (select status = 'withdrawn' and body = '' from public.company_questions where id = q), 'and the words are erased';

  -- C asks: C can't publish it. Then the daily limit.
  perform pg_temp.act_as('c');
  perform public.send_question('check-ask', 'Can a reviewer publish this?');
  select id into q from public.company_questions;
  assert (select is_mine from public.questions_to_review()), 'the queue tells C it is theirs';
  perform pg_temp.refused(format('select public.review_question(%L, true)', q));
  for n in 2..5 loop perform public.send_question('check-ask', 'Question number ' || n); end loop;
end $$;
do $$ begin
  perform pg_temp.act_as('c');
  perform public.withdraw_question((select id from public.company_questions where body = 'Question number 5'));
  begin
    perform public.send_question('check-ask', 'Question number six');
    raise exception 'a sixth text in a day';
  exception when sqlstate 'RL001' then null; end;
end $$;
reset role;

-- UX-92. Three hired people (a, b, 9) all show docker and git; only refused people change below.
delete from public.experiences where id = '00000000-0000-4000-8000-0000000002e9';
insert into public.experiences (user_id, company_id, field, engagement, role_title, year, kind, started_work, outcome)
  values ('00000000-0000-4000-8000-000000000009', 'check-ask', 'backend', 'job', 'Check', extract(year from current_date), 'work', true, 'started');
insert into public.projects (id, user_id, source, name)
  select ('00000000-0000-4000-8000-0000000002d' || who)::uuid, ('00000000-0000-4000-8000-00000000000' || who)::uuid, 'manual', 'Check Ask' from unnest(array['a', 'b', '9', '4', '5', '6', '7', '8']) who;
insert into public.evidence (user_id, project_id, skill, claim, source_ref, status)
  select ('00000000-0000-4000-8000-00000000000' || who)::uuid, ('00000000-0000-4000-8000-0000000002d' || who)::uuid, skill, 'Fictional', 'student-reported', 'confirmed'
  from (values ('a', 'docker'), ('b', 'docker'), ('9', 'docker'), ('a', 'git'), ('b', 'git'), ('9', 'git'), ('4', 'git'), ('5', 'git'), ('6', 'git'), ('6', 'http'), ('7', 'http')) rows (who, skill);
create function pg_temp.missed() returns text[] language sql as $$ select array_agg(skill) from public.missed_skills('check-ask') $$;
create function pg_temp.refused_yes(who text, yes boolean) returns void language sql as
  $$ update public.experiences set refused_skills_consent = yes where company_id = 'check-ask' and user_id = ('00000000-0000-4000-8000-00000000000' || who)::uuid $$;
do $$
begin
  update public.experiences set skills_consent = true where company_id = 'check-ask' and kind = 'work';
  assert (select array_agg(skill) from public.hired_skills('check-ask')) = array['docker', 'git'], 'three hired people share two skills';
  assert pg_temp.missed() is null, 'applicants said nothing yet, and the hired people''s yes is not theirs';
  perform pg_temp.refused_yes('4', true), pg_temp.refused_yes('5', true);
  assert pg_temp.missed() is null, '2 applicants show nothing';
  perform pg_temp.refused_yes('8', true);
  assert pg_temp.missed() is null, 'an applicant with no confirmed skill is no third person';
  perform pg_temp.refused_yes('6', true);
  assert pg_temp.missed() = array['docker'], '3 applicants did not show docker, and all 3 show git';
  update public.evidence set status = 'rejected' where skill = 'git' and user_id = '00000000-0000-4000-8000-000000000006';
  assert pg_temp.missed() = array['docker'], 'one person missing git stays unsaid';
  update public.evidence set status = 'confirmed' where skill = 'git' and user_id = '00000000-0000-4000-8000-000000000006';
  update public.evidence set skill = 'docker' where user_id = '00000000-0000-4000-8000-000000000007';
  perform pg_temp.refused_yes('7', true);
  assert pg_temp.missed() is null, '3 without docker and 1 with it: subtracting would find that one';
  perform pg_temp.refused_yes('7', false);
  assert pg_temp.missed() = array['docker'], 'back without that person';
  update public.experiences set outcome = 'no-reply' where company_id = 'check-ask' and user_id = '00000000-0000-4000-8000-000000000006';
  assert pg_temp.missed() is null, 'only a refusal counts as one';
  update public.experiences set outcome = 'rejected', year = extract(year from current_date) - 3 where company_id = 'check-ask' and user_id = '00000000-0000-4000-8000-000000000006';
  assert pg_temp.missed() is null, 'older than 3 years is left out';
  update public.experiences set year = extract(year from current_date) where company_id = 'check-ask' and user_id = '00000000-0000-4000-8000-000000000006';
  insert into public.experiences (id, user_id, company_id, field, engagement, role_title, year, kind, started_work, outcome)
    values ('00000000-0000-4000-8000-0000000002f6', '00000000-0000-4000-8000-000000000006', 'check-ask', 'backend', 'job', 'Check', extract(year from current_date), 'work', true, 'started');
  assert pg_temp.missed() is null, 'refused once, then hired: not in the refused group';
  delete from public.experiences where id = '00000000-0000-4000-8000-0000000002f6';
  update public.experiences set skills_consent = false where company_id = 'check-ask' and user_id = '00000000-0000-4000-8000-000000000009';
  assert pg_temp.missed() is null, '2 hired people show nothing either';
  update public.experiences set skills_consent = true where company_id = 'check-ask' and user_id = '00000000-0000-4000-8000-000000000009';
  begin
    perform pg_temp.refused_yes('a', true);
    raise exception 'a hired person said yes as an applicant';
  exception when check_violation then null; end;
end $$;
set local role authenticated;
do $$ begin
  perform pg_temp.act_as('5');
  assert pg_temp.missed() = array['docker'], 'a student reads the name';
  assert (select count(*) from public.experiences where company_id = 'check-ask') = 1, 'and only their own record';
  update public.experiences set refused_skills_consent = false where company_id = 'check-ask';
  assert pg_temp.missed() is null, 'one person leaves and it is gone';
end $$;
reset role;

-- UX-93: the demo switch hides every demo company, offer and story, and nothing real. A student keeps the name of a demo company in their own record.
insert into public.companies (id, name, is_fictional, reviewed) values ('check-demo', 'Check Demo', true, true);
insert into public.experiences (id, user_id, company_id, field, engagement, role_title, year, kind, started_work, outcome)
  values ('00000000-0000-4000-8000-0000000002f7', '00000000-0000-4000-8000-000000000004', 'check-demo', 'backend', 'job', 'Check', 2026, 'application', false, 'pending');
insert into public.stories (id, user_id, experience_id) values ('00000000-0000-4000-8000-0000000002f8', '00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-0000000002f7');
insert into public.story_versions (story_id, revision, status, company_id, field, engagement, year, kind) values ('00000000-0000-4000-8000-0000000002f8', 1, 'approved', 'check-demo', 'backend', 'job', 2026, 'application');
create function pg_temp.demo_seen(who text) returns text language plpgsql as $$ begin
  perform pg_temp.act_as(who);
  return concat_ws(',', (select 'company' from public.companies where id = 'check-demo'), (select 'offers' where exists (select from public.jobs where is_fictional)),
    (select 'story' from public.story_versions where company_id = 'check-demo'), (select 'real' where exists (select from public.companies where not is_fictional) and exists (select from public.jobs where not is_fictional)));
end $$;
set local role authenticated;
do $$ begin assert pg_temp.demo_seen('5') = 'company,offers,story,real', 'on by default'; end $$;
reset role;
insert into public.settings (name, value) values ('demo', 'off') on conflict (name) do update set value = 'off';
set local role authenticated;
do $$ begin
  assert pg_temp.demo_seen('5') = 'real', 'off: only what is real';
  assert pg_temp.demo_seen('4') = 'company,real', 'off: the author keeps the name of the company they wrote about, for their own list';
  perform pg_temp.refused($q$update public.settings set value = 'on' where name = 'demo'$q$);
end $$;
reset role;
update public.settings set value = 'on' where name = 'demo';
set local role authenticated;
do $$ begin assert pg_temp.demo_seen('5') = 'company,offers,story,real', 'on again: all of it is back'; end $$;
reset role;

-- UX-94: students read a published team story and never a hidden one, and nobody writes one from the app.
insert into public.collected_stories (id, company_id, title, kind, source, url, agreed_on, advice, published) values
  ('00000000-0000-4000-8000-0000000003a1', 'check-demo', 'Shown', 'work', 'online', 'https://example.com/shown', null, 'Text', true),
  ('00000000-0000-4000-8000-0000000003a2', 'check-demo', 'Hidden', 'work', 'friend', null, '2026-12-24', 'Text', false);
set local role authenticated;
do $$ begin
  assert (select array_agg(title) from public.collected_stories where company_id = 'check-demo') = '{Shown}', 'a hidden team story can be read';
  begin update public.collected_stories set published = true; assert false, 'a student changed a team story'; exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
  begin insert into public.collected_stories (company_id, title, kind, source, advice) values ('check-demo', 'No yes', 'work', 'friend', 'Text'); assert false, 'a friend''s story without their yes was saved'; exception when check_violation then null; end;
  begin insert into public.collected_stories (company_id, title, kind, source, advice) values ('check-demo', 'No link', 'work', 'online', 'Text'); assert false, 'an online story without its link was saved'; exception when check_violation then null; end;
end $$;

-- UX-95, UX-96: nobody reads or changes the counts from the app. A student sends feedback as themselves only, can't answer it, and reads only their own.
insert into public.feedback (user_id, kind, body, status) values ('00000000-0000-4000-8000-000000000004', 'idea', 'Another student''s idea', 'planned');
select public.count_use('[{"kind":"page","what":"check","first":true}]'), public.count_use('[{"kind":"page","what":"check","first":false}]');
do $$ begin assert (select (times, people) = (2::bigint, 1::bigint) from public.usage_between(current_date - 1, current_date + 1) where what = 'check'), 'two uses by one browser'; end $$;
insert into public.usage_counts (day, kind, what, times, people) select current_date - n, 'company', 'check-days', 1, 1 from generate_series(0, 2) n;
do $$ begin
  assert (select (people, most) = (3::bigint, 1::bigint) from public.usage_between(current_date - 2, current_date) where what = 'check-days'), 'one student on 3 days is one person at most';
  assert (select students from public.students_using() where feature = 'cvs') = (select count(distinct user_id) from public.cvs), 'students per feature';
  perform public.save_market_day('2020-01-01', '[{"kind":"skill","what":"old","offers":2}]'); perform public.save_market_day('2020-01-01', '[{"kind":"skill","what":"new","offers":3}]');
  begin perform public.save_market_day('2020-01-01', '[{"kind":"made-up","what":"x","offers":1}]'); assert false, 'a kind we do not know was saved'; exception when check_violation then null; end;
  assert (select array_agg(what) = '{new}' from public.market_days where day = '2020-01-01'), 'a save replaces the day, and a failed one keeps it';
end $$;
set local role authenticated;
do $$ begin
  perform pg_temp.act_as('5');
  insert into public.feedback (kind, body) values ('problem', 'My own problem');
  assert (select array_agg(body) from public.feedback) = array['My own problem'], 'a student reads only their own feedback';
  perform pg_temp.refused($q$insert into public.feedback (kind, body, status) values ('idea', 'Answered by me', 'done')$q$);
  perform pg_temp.refused($q$insert into public.feedback (user_id, kind, body) values ('00000000-0000-4000-8000-000000000004', 'idea', 'As somebody else')$q$);
  perform pg_temp.refused($q$update public.feedback set status = 'done'$q$);
  perform pg_temp.refused($q$select * from public.usage_counts$q$);
  perform 1 from public.market_days; -- UX-99: every student reads it, only the daily check writes it
  perform pg_temp.refused($q$insert into public.market_days values (current_date, 'skill', 'made-up', 9)$q$);
  perform pg_temp.refused($q$delete from public.market_days$q$);
  perform 1 from public.research; -- UX-105: every student reads it, only the reviewers' connector writes it
  perform pg_temp.refused($q$update public.research set title = 'Made up by a student'$q$);
  perform pg_temp.refused($q$delete from public.research$q$);
  perform pg_temp.refused($q$select public.save_market_day(current_date, '[]')$q$);
  perform pg_temp.refused($q$select * from public.students_using()$q$);
  perform pg_temp.refused($q$select public.count_use('[]')$q$);
  perform pg_temp.refused($q$select * from public.usage_between(current_date, current_date)$q$);
  insert into public.feedback (kind, body) select 'idea', 'Number ' || n from generate_series(2, 5) n;
  begin insert into public.feedback (kind, body) values ('idea', 'One too many'); assert false, 'a sixth feedback in a day was saved'; exception when sqlstate 'RL001' then null; end;
end $$;
reset role;

-- Deleting an account takes everything with it.
delete from auth.users where id = '00000000-0000-4000-8000-00000000000a';
do $$ begin assert not exists (select from public.company_questions where user_id = '00000000-0000-4000-8000-00000000000a') and not exists (select from public.company_people('check-ask')), 'account deleted: no text, not listed'; end $$;

-- Signed out: nothing at all.
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select pg_temp.refused('select 1 from public.' || t)
  from unnest(array['profiles', 'provider_identities', 'projects', 'evidence', 'sources', 'jobs',
    'companies', 'company_aliases', 'reviewers', 'experiences', 'stories', 'story_versions', 'story_reports',
    'ai_usage', 'ai_days', 'ai_testers', 'story_vectors', 'job_submissions', 'company_submissions', 'offer_checks', 'events', 'event_submissions', 'admin_changes', 'settings', 'company_questions', 'question_reports', 'collected_stories', 'feedback', 'usage_counts', 'market_days', 'research']) t;
select pg_temp.refused('select ' || call) from unnest(array[$q$public.company_people('check-ask')$q$, $q$public.company_board('check-ask')$q$, $q$public.missed_skills('check-ask')$q$, 'public.questions_to_review()',
  $q$public.send_question('check-ask', 'A signed-out question')$q$, $q$public.withdraw_question(gen_random_uuid())$q$, $q$public.report_question(gen_random_uuid(), 'x')$q$, 'public.review_question(gen_random_uuid(), true)']) call;
select pg_temp.refused($q$select * from public.events_to_review()$q$);
select pg_temp.refused($q$select public.review_event('00000000-0000-4000-8000-0000000000e9')$q$);
select pg_temp.refused($q$select public.start_offer_check()$q$);
select pg_temp.refused($q$select * from public.offers_to_review()$q$);
select pg_temp.refused($q$select public.review_offer('00000000-0000-4000-8000-0000000000b1', true)$q$);
select pg_temp.refused($q$select public.take_ai_turn('question')$q$);
select pg_temp.refused($q$select * from public.career_placements(array['check-count'], 'backend')$q$);
select pg_temp.refused($q$select * from public.hired_skills('check-count')$q$);
select pg_temp.refused($q$select * from public.work_history('check-count')$q$);
select pg_temp.refused($q$select public.submit_story('00000000-0000-4000-8000-0000000000e2', '{}')$q$);
select pg_temp.refused($q$select public.review_story('00000000-0000-4000-8000-0000000000f1', true)$q$);
select pg_temp.refused($q$select * from public.companies_to_review()$q$);
select pg_temp.refused($q$select public.review_company('check-new', 'Check New')$q$);
select pg_temp.refused($q$select public.withdraw_story('00000000-0000-4000-8000-0000000000e2')$q$);
rollback;
