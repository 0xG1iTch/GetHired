-- A3 atomic import, reservation, disconnect and server-only execute permissions.
begin;
insert into auth.users(id) values ('10000000-0000-4000-8000-000000000001'), ('10000000-0000-4000-8000-000000000002');
insert into public.profiles(user_id) select id from auth.users where id::text like '10000000-%';
set local role service_role;
select public.import_intra_projects('10000000-0000-4000-8000-000000000001','fictional-42','fictional',
  '[{"externalId":"42-project","name":"Fictional project","url":"https://example.com/project"}]');
select public.import_intra_projects('10000000-0000-4000-8000-000000000001','fictional-42','fictional',
  '[{"externalId":"42-project","name":"Fictional project","url":"https://example.com/project"}]');
do $$ begin
  assert (select count(*) from public.projects where user_id='10000000-0000-4000-8000-000000000001') = 1, 'Retry must not duplicate';
  begin
    perform public.import_intra_projects('10000000-0000-4000-8000-000000000002','fictional-42','fictional','[]');
    raise exception 'Identity collision should fail';
  exception when unique_violation then null; end;
  assert not exists(select 1 from public.provider_identities where user_id='10000000-0000-4000-8000-000000000002'), 'Failed import must be atomic';
end $$;
insert into public.projects(user_id,source,external_id,name) values('10000000-0000-4000-8000-000000000001','github','gh-project','Fictional GitHub');
insert into public.evidence(user_id,project_id,skill,claim,source_ref,status)
  select user_id,id,'http','Fictional work','student-reported','confirmed' from public.projects where user_id='10000000-0000-4000-8000-000000000001';
select public.disconnect_intra('10000000-0000-4000-8000-000000000001');
do $$ begin
  assert (select status from public.provider_identities where user_id='10000000-0000-4000-8000-000000000001')='not-connected';
  assert (select e.status from public.evidence e join public.projects p on p.id=e.project_id where p.source='42' and p.user_id='10000000-0000-4000-8000-000000000001')='proposed';
  assert (select e.status from public.evidence e join public.projects p on p.id=e.project_id where p.source='github' and p.user_id='10000000-0000-4000-8000-000000000001')='confirmed';
  begin
    perform public.import_intra_projects('10000000-0000-4000-8000-000000000002','fictional-42','fictional','[]');
    raise exception 'Disconnect must keep reservation';
  exception when unique_violation then null; end;
end $$;
set local role authenticated;
do $$ begin
  begin
    perform public.import_intra_projects('10000000-0000-4000-8000-000000000002','forged','forged','[]');
    raise exception 'Student must not call privileged import';
  exception when insufficient_privilege then null; end;
  begin
    perform public.disconnect_intra('10000000-0000-4000-8000-000000000001');
    raise exception 'Student must not call privileged disconnect';
  exception when insufficient_privilege then null; end;
end $$;
rollback;
