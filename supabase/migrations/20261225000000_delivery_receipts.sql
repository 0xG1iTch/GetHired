-- Operation IDs only. No request bodies, prompts, form data or provider responses.
create table public.delivery_receipts (
  owner uuid not null references auth.users(id) on delete cascade,
  channel text not null check(channel in ('request','career')),
  operation uuid not null,
  received_at timestamptz not null default now(),
  primary key(owner, channel, operation)
);
alter table public.delivery_receipts enable row level security;
revoke all on public.delivery_receipts from public,anon,authenticated;
create index delivery_expiry on public.delivery_receipts(received_at);

-- Bound user and timestamp are server-derived. Keep receipts longer than the browser queue.
create function public.claim_delivery(channel_name text, operation_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  delete from public.delivery_receipts where received_at < now() - interval '48 hours';
  insert into public.delivery_receipts(owner,channel,operation)
    values(auth.uid(),channel_name,operation_id) on conflict do nothing;
  return found;
end $$;
revoke all on function public.claim_delivery(text,uuid) from public,anon;
grant execute on function public.claim_delivery(text,uuid) to authenticated;

-- The receipt rolls back if the change fails. Existing job/owner RLS still applies.
create function public.save_career_once(operation_id uuid, change_data jsonb)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  person uuid := auth.uid();
  decision jsonb := change_data->'decision';
  goal jsonb := change_data->'goal';
begin
  if not public.claim_delivery('career',operation_id) then return false; end if;
  if change_data->>'action' = 'track' then
    insert into public.career_decisions(user_id,job_id,stage,follow_up,dismissal_reason)
    values(person,(decision->>'jobId')::uuid,decision->>'stage',(decision->>'followUp')::date,null)
    on conflict(user_id,job_id) do update set stage=excluded.stage,follow_up=excluded.follow_up,dismissal_reason=null;
  elsif change_data->>'action' = 'goal' then
    if goal = 'null'::jsonb then
      delete from public.career_goals where user_id=person;
    else
      insert into public.career_goals(user_id,skill,target_day)
      values(person,goal->>'skill',(goal->>'targetDay')::date)
      on conflict(user_id) do update set skill=excluded.skill,target_day=excluded.target_day;
    end if;
  else raise exception 'Unsupported operation'; end if;
  return true;
end $$;
revoke all on function public.save_career_once(uuid,jsonb) from public,anon;
grant execute on function public.save_career_once(uuid,jsonb) to authenticated;
