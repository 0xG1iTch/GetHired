-- Daily AI limits, so one student or one busy day can't empty the model credit (ARCH-74).
-- Per student: 10 questions, 3 skill extractions. Whole app: 100. Testers: 40 and 10, outside the app total.
create table public.ai_usage (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  kind text not null check (kind in ('question', 'extraction')),
  used int not null default 1,
  primary key (user_id, day, kind)
);
-- The app total holds no user, so deleting an account never gives credit back.
create table public.ai_days (day date primary key, used int not null default 1);
-- The two of us and the demo account, added by hand.
create table public.ai_testers (user_id uuid primary key references auth.users on delete cascade);

alter table public.ai_usage enable row level security;
alter table public.ai_days enable row level security;
alter table public.ai_testers enable row level security;
revoke all on public.ai_usage, public.ai_days, public.ai_testers from anon, authenticated;
grant all on public.ai_usage, public.ai_days, public.ai_testers to service_role;

-- Counts one AI use and says whether it is allowed. Each upsert is atomic, so parallel requests can't pass a limit.
create function public.take_ai_turn(for_kind text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  today date := (now() at time zone 'Africa/Casablanca')::date;
  tester boolean := exists (select from public.ai_testers where user_id = me);
  most int := case when for_kind = 'question' then case when tester then 40 else 10 end
                   else case when tester then 10 else 3 end end;
begin
  if me is null then raise insufficient_privilege; end if;
  insert into public.ai_usage as mine (user_id, day, kind) values (me, today, for_kind)
    on conflict (user_id, day, kind) do update set used = mine.used + 1 where mine.used < most;
  if not found then return false; end if;
  if tester then return true; end if;
  insert into public.ai_days as total (day) values (today)
    on conflict (day) do update set used = total.used + 1 where total.used < 100;
  return found;
end $$;
revoke all on function public.take_ai_turn(text) from public, anon;
grant execute on function public.take_ai_turn(text) to authenticated;
