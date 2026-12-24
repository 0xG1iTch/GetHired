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
