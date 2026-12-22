-- S2: accounts, evidence and jobs. Shapes follow lib/contracts.ts; access follows docs/system-design.md, "Data model".

-- Closed by default: a new table is unreachable from the browser until its migration grants access.
alter default privileges in schema public revoke all on tables from anon, authenticated;

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  active_path_id text,
  engagement text check (engagement in ('internship', 'job')),
  cities text[] not null default '{}',
  remote_ok boolean not null default false,
  start_from date,
  min_monthly_mad integer check (min_monthly_mad > 0),
  created_at timestamptz not null default now()
);

-- Provider tokens are never stored (ARCH-12).
create table public.provider_identities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null check (provider in ('github', '42')),
  provider_user_id text not null check (provider_user_id <> ''),
  login text not null check (login <> ''),
  status text not null check (status in ('not-connected', 'importing', 'connected', 'failed')),
  created_at timestamptz not null default now(),
  unique (provider, provider_user_id), -- one 42 account can't belong to two students
  unique (user_id, provider)
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  source text not null check (source in ('github', '42', 'manual')),
  external_id text check (source = 'manual' or external_id is not null),
  name text not null,
  url text check (url ~ '^https?://'),
  created_at timestamptz not null default now(),
  unique (user_id, source, external_id), -- importing twice creates no duplicates
  unique (id, user_id) -- target of the evidence foreign key
);

create table public.evidence (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null,
  skill text not null check (skill ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  claim text not null check (char_length(claim) <= 300),
  source_ref text not null,
  status text not null default 'proposed' check (status in ('proposed', 'confirmed', 'rejected')),
  created_at timestamptz not null default now(),
  unique (project_id, skill, source_ref),
  -- both columns, so evidence can't point at another student's project
  foreign key (project_id, user_id) references public.projects (id, user_id) on delete cascade
);
create index evidence_user_id_idx on public.evidence (user_id);

-- One permission per capability; anything not granted is refused (SRC-06, SRC-07, SRC-09).
create table public.sources (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  scope text not null check (scope in ('42', 'morocco')),
  allow_retrieve boolean not null default false,
  allow_display boolean not null default false,
  allow_store boolean not null default false,
  allow_rank boolean not null default false,
  allow_send_to_model boolean not null default false,
  permission_ref text not null check (permission_ref <> ''),
  attribution text not null,
  reviewed_on date not null,
  retention_days integer check (retention_days > 0),
  is_fictional boolean not null default false
);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  source_id text not null references public.sources (id) on delete cascade,
  external_id text not null,
  company_id text not null, -- the companies table comes with Y2, which adds the foreign key
  title text not null,
  field text not null check (field in ('backend', 'frontend', 'fullstack', 'systems', 'devops', 'data-ai')),
  engagement text not null check (engagement in ('internship', 'job')),
  country text check (country ~ '^[A-Z]{2}$'), -- null = unknown, stays out of the Morocco pool
  city text,
  remote text not null default 'unknown' check (remote in ('no', 'morocco-only', 'wider', 'unknown')),
  required_skills text[] not null default '{}',
  preferred_skills text[] not null default '{}',
  tasks text[] not null default '{}',
  education_text text,
  monthly_mad integer check (monthly_mad > 0),
  starts_on date,
  posted_on date not null,
  expires_on date,
  last_checked_at timestamptz not null,
  apply_url text not null check (apply_url ~ '^https?://'),
  is_fictional boolean not null default false,
  unique (source_id, external_id) -- fetching again updates the same job (SRC-27)
);
create index jobs_company_id_idx on public.jobs (company_id);

alter table public.profiles enable row level security;
alter table public.provider_identities enable row level security;
alter table public.projects enable row level security;
alter table public.evidence enable row level security;
alter table public.sources enable row level security;
alter table public.jobs enable row level security;

-- What a signed-in student may do at all. Signed-out visitors get nothing.
revoke all on public.profiles, public.provider_identities, public.projects, public.evidence, public.sources, public.jobs
  from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.provider_identities, public.projects, public.sources, public.jobs to authenticated;
grant select, insert, delete on public.evidence to authenticated;
grant update (status) on public.evidence to authenticated; -- confirm or reject, never rewrite a claim
grant all on public.profiles, public.provider_identities, public.projects, public.evidence, public.sources, public.jobs
  to service_role;

-- Which rows.
create policy "own profile: read" on public.profiles for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "own profile: create" on public.profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "own profile: change" on public.profiles for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "own connections: read" on public.provider_identities for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "own projects: read" on public.projects for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "own evidence: read" on public.evidence for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "own evidence: add" on public.evidence for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "own evidence: change" on public.evidence for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own evidence: remove" on public.evidence for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "Morocco for all, 42 for linked students" on public.sources for select to authenticated
  using (
    scope = 'morocco'
    or exists (
      select 1 from public.provider_identities p
      where p.user_id = (select auth.uid()) and p.provider = '42' and p.status = 'connected'
    )
  );
-- The policy above also applies inside this subquery, so a hidden source hides its jobs.
create policy "jobs of visible sources that allow display" on public.jobs for select to authenticated
  using (exists (select 1 from public.sources s where s.id = source_id and s.allow_display));
