-- SRC-04: only explicit, server-managed mappings. No public directory of Intra employers.
create table public.intra_employers (
  provider_id bigint primary key check (provider_id > 0),
  company_id text not null references public.companies(id) on delete cascade
);
alter table public.intra_employers enable row level security;
revoke all on public.intra_employers from public, anon, authenticated;
grant all on public.intra_employers to service_role;
