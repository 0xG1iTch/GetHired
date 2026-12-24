-- A student's CV as text. The file itself is never sent to us. Only its owner can read it: no reviewer, no agent tool, no other student (ARCH-20, ARCH-44).
create table public.cvs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 40 and 20000),
  source text not null check (source in ('pdf', 'word', 'text')),
  columns smallint check (columns between 1 and 4),
  saved_on date not null default current_date
);
alter table public.cvs enable row level security;
revoke all on public.cvs from public, anon, authenticated;
grant select, insert, update, delete on public.cvs to authenticated;
create policy own_cv on public.cvs for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
