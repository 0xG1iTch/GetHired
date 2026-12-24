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

-- Signed out: nothing at all.
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select pg_temp.refused('select 1 from public.' || t)
  from unnest(array['profiles', 'provider_identities', 'projects', 'evidence', 'sources', 'jobs',
    'companies', 'company_aliases', 'reviewers', 'experiences', 'stories', 'story_versions', 'story_reports',
    'ai_usage', 'ai_days', 'ai_testers', 'story_vectors', 'job_submissions', 'company_submissions', 'offer_checks', 'events', 'event_submissions', 'admin_changes', 'settings']) t;
select pg_temp.refused($q$select * from public.events_to_review()$q$);
select pg_temp.refused($q$select public.review_event('00000000-0000-4000-8000-0000000000e9')$q$);
select pg_temp.refused($q$select public.start_offer_check()$q$);
select pg_temp.refused($q$select * from public.offers_to_review()$q$);
select pg_temp.refused($q$select public.review_offer('00000000-0000-4000-8000-0000000000b1', true)$q$);
select pg_temp.refused($q$select public.take_ai_turn('question')$q$);
select pg_temp.refused($q$select * from public.career_placements(array['check-count'], 'backend')$q$);
select pg_temp.refused($q$select * from public.hired_skills('check-count')$q$);
select pg_temp.refused($q$select public.submit_story('00000000-0000-4000-8000-0000000000e2', '{}')$q$);
select pg_temp.refused($q$select public.review_story('00000000-0000-4000-8000-0000000000f1', true)$q$);
select pg_temp.refused($q$select * from public.companies_to_review()$q$);
select pg_temp.refused($q$select public.review_company('check-new', 'Check New')$q$);
select pg_temp.refused($q$select public.withdraw_story('00000000-0000-4000-8000-0000000000e2')$q$);
rollback;
