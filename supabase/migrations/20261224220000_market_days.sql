-- UX-99: what the offers asked for, saved once a day, so students can see it move. Counts of public offers only: nothing about any student.
create table public.market_days (
  day date not null,
  kind text not null check (kind in ('all', 'type', 'field', 'city', 'skill')),
  what text not null check (char_length(what) between 1 and 60),
  offers int not null check (offers > 0),
  primary key (day, kind, what)
);
alter table public.market_days enable row level security;
revoke all on public.market_days from anon, authenticated;
grant select on public.market_days to authenticated;
grant all on public.market_days to service_role;
create policy "market_days: students read" on public.market_days for select to authenticated using (true);
-- One step: a save that fails keeps the numbers of the check before.
create function public.save_market_day(the_day date, counts jsonb) returns void language sql security definer set search_path = '' as $$
  delete from public.market_days where day = the_day;
  insert into public.market_days (day, kind, what, offers) select the_day, c ->> 'kind', c ->> 'what', (c ->> 'offers')::int from jsonb_array_elements(counts) c;
$$;
revoke all on function public.save_market_day(date, jsonb) from public, anon, authenticated;
grant execute on function public.save_market_day(date, jsonb) to service_role;
