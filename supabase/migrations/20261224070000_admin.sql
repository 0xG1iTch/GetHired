-- What a reviewer can do from an assistant such as Claude or ChatGPT (docs/admin-mcp.md): change, close, undo, and a few switches.
-- 1. An offer a reviewer closed. Its own mark, so the automatic check never reopens it.
alter table public.jobs add column hidden boolean not null default false;
drop policy permitted_listings on public.jobs;
create policy permitted_listings on public.jobs for select to authenticated using (
  not hidden
  and exists (select from public.sources s where s.id=jobs.source_id and s.allow_display
    and s.allow_retrieve and s.allow_store and s.is_fictional=jobs.is_fictional
    and (s.retention_days is null or jobs.last_checked_at + make_interval(days=>s.retention_days) >= now())
    and (s.scope='morocco' or s.is_fictional or exists (
      select from public.intra_offer_access a where a.job_id=jobs.id
      and a.user_id=(select auth.uid()) and a.valid_until>now()
    )))
  and (source_id <> 'my-offers' or exists (select from public.job_submissions m where m.job_id = jobs.id and m.user_id = (select auth.uid())))
);

-- 2. Every change made that way, with what was there before, so it can be undone.
create table public.admin_changes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete set null,
  at timestamptz not null default now(),
  action text not null check (char_length(action) between 2 and 40),
  kind text not null check (kind in ('offer', 'event', 'company', 'setting')),
  item_id text not null,
  label text not null default '',
  before jsonb,
  after jsonb,
  undone_at timestamptz
);
create index admin_changes_at_idx on public.admin_changes (at desc);
alter table public.admin_changes enable row level security;
revoke all on public.admin_changes from anon, authenticated;
grant select on public.admin_changes to authenticated;
grant all on public.admin_changes to service_role;
create policy "admin changes: reviewers read" on public.admin_changes for select to authenticated using (exists (select from public.reviewers where user_id = (select auth.uid())));

-- 3. Switches: 'on' or 'off' for the AI and the automatic check, and a line of text for everyone. No row: on, and no line.
create table public.settings (
  name text primary key check (name in ('ai', 'offer-check', 'notice')),
  value text not null check (char_length(value) <= 200 and (name = 'notice' or value in ('on', 'off'))),
  changed_at timestamptz not null default now()
);
alter table public.settings enable row level security;
revoke all on public.settings from anon, authenticated;
grant select on public.settings to authenticated;
grant all on public.settings to service_role;
create policy "settings: read" on public.settings for select to authenticated using (true);

-- As before, and nothing is spent while the AI is switched off. Every page works without it.
create or replace function public.take_ai_turn(for_kind text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  today date := (now() at time zone 'Africa/Casablanca')::date;
  tester boolean := exists (select from public.ai_testers where user_id = me);
  most int := case when for_kind = 'question' then case when tester then 40 else 10 end
                   else case when tester then 10 else 3 end end;
begin
  if me is null then raise insufficient_privilege; end if;
  if exists (select from public.settings where name = 'ai' and value = 'off') then return false; end if;
  insert into public.ai_usage as mine (user_id, day, kind) values (me, today, for_kind)
    on conflict (user_id, day, kind) do update set used = mine.used + 1 where mine.used < most;
  if not found then return false; end if;
  if tester then return true; end if;
  insert into public.ai_days as total (day) values (today)
    on conflict (day) do update set used = total.used + 1 where total.used < 100;
  return found;
end $$;
create or replace function public.start_offer_check() returns timestamptz language sql set search_path = '' as $$
  insert into public.offer_checks as c (slot)
    select date_bin('6 hours', now(), timestamptz '2026-01-01 00:00+00') where not exists (select from public.settings where name = 'offer-check' and value = 'off')
  on conflict (slot) do update set started_at = now() where c.finished_at is null and c.started_at < now() - interval '10 minutes'
  returning slot
$$;
