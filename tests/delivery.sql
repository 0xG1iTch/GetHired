-- Run inside a test database. Confirm receipt ownership, rollback and lost-response protection.
begin;
insert into auth.users(id) values ('12345678-1234-4123-8123-000000000001'),('12345678-1234-4123-8123-000000000002');
set local role authenticated;
set local request.jwt.claim.sub='12345678-1234-4123-8123-000000000001';
do $$
declare
  op uuid := '12345678-1234-4123-8123-000000000003';
  failed uuid := '12345678-1234-4123-8123-000000000004';
begin
  assert public.claim_delivery('request',op);
  assert not public.claim_delivery('request',op);
  assert public.save_career_once(op,'{"action":"goal","goal":{"skill":"docker"}}');
  -- A replay after a newer edit cannot overwrite the newer value.
  update public.career_goals set skill='rust' where user_id=auth.uid();
  assert not public.save_career_once(op,'{"action":"goal","goal":{"skill":"docker"}}');
  assert (select skill='rust' from public.career_goals where user_id=auth.uid());
  begin
    perform public.save_career_once(failed,'{"action":"track","decision":{"jobId":"12345678-1234-4123-8123-000000000009","stage":"applied"}}');
    raise exception 'Invalid job unexpectedly saved';
  exception when insufficient_privilege or foreign_key_violation then null;
  end;
  assert public.save_career_once(failed,'{"action":"goal","goal":null}');
end $$;
set local request.jwt.claim.sub='12345678-1234-4123-8123-000000000002';
do $$ begin
  assert public.claim_delivery('request','12345678-1234-4123-8123-000000000003');
  assert public.save_career_once('12345678-1234-4123-8123-000000000003','{"action":"goal","goal":{"skill":"sql"}}');
end $$;
rollback;
