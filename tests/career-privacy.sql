-- Fictional, disposable RLS / suppression checks. Run with psql -v ON_ERROR_STOP=1.
begin;
insert into auth.users(id) select ('00000000-0eef-4000-8000-00000000000'||i)::uuid from generate_series(1,3) i;
insert into public.companies(id,name) values ('test-career','Fictional test');
insert into public.experiences(user_id,company_id,field,engagement,role_title,year,kind,started_work,outcome,aggregate_consent)
select ('00000000-0eef-4000-8000-00000000000'||i)::uuid, 'test-career','backend','job','Fictional role '||n,extract(year from current_date),'work',true,'started',i<3
from generate_series(1,3) i, generate_series(1,2) n;
insert into public.sources(id,name,scope,allow_retrieve,allow_store,allow_rank,allow_display,permission_ref,attribution,reviewed_on)
values ('test-private','Fictional test','42',true,true,true,true,'test','test',current_date);
insert into public.jobs(source_id,external_id,company_id,title,field,engagement,posted_on,last_checked_at,apply_url)
values ('test-private','1','test-career','Fictional','backend','job',current_date,now(),'https://example.com');
insert into public.provider_identities(user_id,provider,provider_user_id,login,status)
select ('00000000-0eef-4000-8000-00000000000'||i)::uuid,'42','test-career-'||i,'fictional','connected' from generate_series(1,3) i; -- only linked 42 accounts count
insert into public.intra_offer_access select '00000000-0eef-4000-8000-000000000001',id,now()+interval '1 minute' from public.jobs where source_id='test-private';
set local role authenticated;
set local request.jwt.claim.sub='00000000-0eef-4000-8000-000000000001';
insert into public.career_goals values(auth.uid(),'sql',null);
insert into public.career_decisions select auth.uid(),id,'applied',current_date from public.jobs where source_id='test-private';
do $$ begin
  assert (select count(*) from public.career_decisions)=1;
  assert not exists(select from public.career_placements(array['test-career'],'backend'));
end $$;
set local request.jwt.claim.sub='00000000-0eef-4000-8000-000000000002';
do $$ begin
  assert not exists(select from public.career_goals);
  assert not exists(select from public.career_decisions);
  assert not exists(select from public.jobs where source_id='test-private');
  begin
    insert into public.career_goals values('00000000-0eef-4000-8000-000000000003','http',null);
    raise exception 'cross-account write allowed';
  exception when insufficient_privilege then null; end;
end $$;
set local request.jwt.claim.sub='00000000-0eef-4000-8000-000000000003';
update public.experiences set aggregate_consent=true where user_id=auth.uid();
do $$ begin
  assert (select contributors from public.career_placements(array['test-career'],'backend'))=3;
end $$;
update public.experiences set aggregate_consent=false where user_id=auth.uid();
do $$ begin
  assert not exists(select from public.career_placements(array['test-career'],'backend'));
end $$;
rollback;
