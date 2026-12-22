-- Two students and a signed-out visitor try to reach what isn't theirs. Fictional data, rolled back at the end.
begin;
insert into auth.users (id) values
  ('00000000-0000-4000-8000-00000000000a'), ('00000000-0000-4000-8000-00000000000b');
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
end $$;
select pg_temp.refused('update public.evidence set claim = ''rewritten''');
select pg_temp.refused('update public.provider_identities set status = ''connected''');
select pg_temp.refused('update public.sources set allow_store = true');
select pg_temp.refused('delete from public.jobs');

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
end $$;
select pg_temp.refused($q$insert into public.profiles (user_id) values ('00000000-0000-4000-8000-00000000000a')$q$);
select pg_temp.refused($q$insert into public.evidence (user_id, project_id, skill, claim, source_ref) values ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-0000000000a1', 'sql', 'x', 'x')$q$);
select pg_temp.refused($q$insert into public.evidence (user_id, project_id, skill, claim, source_ref) values ('00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-0000000000a1', 'sql', 'x', 'x')$q$);
select pg_temp.refused($q$insert into public.provider_identities (user_id, provider, provider_user_id, login, status) values ('00000000-0000-4000-8000-00000000000b', '42', 'check-2', 'b', 'connected')$q$);

-- Signed out: nothing at all.
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select pg_temp.refused('select 1 from public.' || t)
  from unnest(array['profiles', 'provider_identities', 'projects', 'evidence', 'sources', 'jobs']) t;
rollback;
