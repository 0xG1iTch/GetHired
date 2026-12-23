-- A3/A4. Fictional users only. Run with psql -v ON_ERROR_STOP=1.
begin;
insert into auth.users(id) values ('10000000-0000-4000-8000-000000000001'),('10000000-0000-4000-8000-000000000002');
insert into auth.identities(user_id,provider,provider_id,identity_data)
values ('10000000-0000-4000-8000-000000000001','github','31900000000001','{}');
insert into public.profiles(user_id) values ('10000000-0000-4000-8000-000000000001'),('10000000-0000-4000-8000-000000000002');
set local request.jwt.claim.sub='10000000-0000-4000-8000-000000000001';
insert into public.projects(user_id,source,name) values (auth.uid(),'manual','Fictional');
select public.import_intra_projects(auth.uid(),'fictional-42','demo','[{"externalId":"1","name":"Piscine C"},{"externalId":"2","name":"libft"}]');
insert into public.evidence(user_id,project_id,skill,claim,source_ref,status)
select auth.uid(),id,'c','Fictional','student-reported','confirmed' from public.projects where user_id=auth.uid() and source='42';
set local role service_role;
select public.sync_cursus_projects(auth.uid(),'fictional-42','demo','[{"externalId":"2","name":"libft"}]');
select public.sync_public_repositories(auth.uid(),'31900000000001','[{"externalId":"1","name":"old"},{"externalId":"2","name":"gone"}]');
select public.sync_public_repositories(auth.uid(),'31900000000001','[{"externalId":"1","name":"renamed"}]');
do $$ begin
  begin
    perform public.sync_public_repositories('10000000-0000-4000-8000-000000000002','31900000000001','[]');
    raise exception 'foreign import succeeded';
  exception when raise_exception then
    if sqlerrm <> 'GitHub identity unavailable' then raise; end if;
  end;
end $$;
set local role authenticated;
do $$ begin
  assert (select count(*) from public.projects)=3;
  assert (select name from public.projects where source='github')='renamed';
  assert (select name from public.projects where source='42')='libft';
  assert (select count(*) from public.evidence where status='confirmed')=1;
  assert not has_function_privilege('authenticated','public.sync_public_repositories(uuid,text,jsonb)','execute');
end $$;
reset role;
do $$ begin
  assert (select count(*) from public.evidence where user_id=auth.uid())=2;
end $$;
rollback;
