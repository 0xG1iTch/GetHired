-- Companies, experiences and stories (used by Y2 to Y4). Rules: docs/system-design.md, "Data model".

create table public.companies (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  is_fictional boolean not null default false -- keeps demo records and counts apart from real ones
);
create table public.company_aliases (
  alias text primary key check (alias = lower(btrim(alias)) and alias <> ''),
  company_id text not null references public.companies (id) on delete cascade
);
create index company_aliases_company_id_idx on public.company_aliases (company_id);
alter table public.jobs add foreign key (company_id) references public.companies (id);

-- People allowed to review stories. Added by hand in the dashboard; nobody can add themselves.
create table public.reviewers (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.experiences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  company_id text not null references public.companies (id),
  field text not null check (field in ('backend', 'frontend', 'fullstack', 'systems', 'devops', 'data-ai')),
  engagement text not null check (engagement in ('internship', 'job')),
  role_title text not null,
  year integer not null check (year >= 2018),
  kind text not null check (kind in ('work', 'application')),
  started_work boolean not null,
  currently_working boolean not null default false,
  stage_reached text,
  outcome text not null check (outcome in ('started', 'offer-not-started', 'rejected', 'no-reply', 'withdrew', 'pending')),
  aggregate_consent boolean not null default false, -- private unless the student says yes (PROD-02)
  created_at timestamptz not null default now(),
  check (started_work = (kind = 'work' and outcome = 'started')),
  check (not currently_working or started_work),
  unique (id, user_id) -- target of the stories foreign key
);
create index experiences_user_id_idx on public.experiences (user_id);
create index experiences_company_id_idx on public.experiences (company_id);

-- The author's private draft. This is the only link between a story and a person.
create table public.stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  experience_id uuid not null unique,
  draft jsonb not null default '{}',
  created_at timestamptz not null default now(),
  -- deleting the experience removes its story too (ARCH-53)
  foreign key (experience_id, user_id) references public.experiences (id, user_id) on delete cascade
);
create index stories_user_id_idx on public.stories (user_id);

-- The redacted text. Never add an author or reviewer column here: signed-in students read this table.
create table public.story_versions (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories (id) on delete cascade,
  revision integer not null check (revision > 0),
  status text not null default 'submitted' check (status in ('submitted', 'approved', 'reported', 'withdrawn')),
  company_id text not null references public.companies (id),
  field text not null check (field in ('backend', 'frontend', 'fullstack', 'systems', 'devops', 'data-ai')),
  engagement text not null check (engagement in ('internship', 'job')),
  year integer not null check (year >= 2018),
  kind text not null check (kind in ('work', 'application')),
  application_route text,
  stages text[] not null default '{}',
  themes text[] not null default '{}',
  assessment_format text,
  advice text,
  unique (story_id, revision)
);
create unique index story_versions_one_approved_idx on public.story_versions (story_id) where status = 'approved';
create index story_versions_company_id_idx on public.story_versions (company_id, field);

create table public.story_reports (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.story_versions (id) on delete cascade,
  reporter_id uuid not null references auth.users (id) on delete cascade,
  reason text not null check (char_length(reason) between 1 and 500),
  created_at timestamptz not null default now(),
  unique (version_id, reporter_id)
);
create index story_reports_reporter_id_idx on public.story_reports (reporter_id);

alter table public.companies enable row level security;
alter table public.company_aliases enable row level security;
alter table public.reviewers enable row level security;
alter table public.experiences enable row level security;
alter table public.stories enable row level security;
alter table public.story_versions enable row level security;
alter table public.story_reports enable row level security;

revoke all on public.companies, public.company_aliases, public.reviewers, public.experiences, public.stories,
  public.story_versions, public.story_reports from anon, authenticated;
grant select on public.companies, public.company_aliases, public.reviewers, public.story_versions to authenticated;
grant select, insert, update, delete on public.experiences, public.stories to authenticated;
-- No select on reporter_id: reviewers see the reason, not who reported.
grant select (id, version_id, reason, created_at), insert (version_id, reporter_id, reason)
  on public.story_reports to authenticated;
grant all on public.companies, public.company_aliases, public.reviewers, public.experiences, public.stories,
  public.story_versions, public.story_reports to service_role;

create policy "companies: read" on public.companies for select to authenticated using (true);
create policy "aliases: read" on public.company_aliases for select to authenticated using (true);
create policy "own reviewer row: read" on public.reviewers for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "own experiences" on public.experiences for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own stories" on public.stories for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Subqueries obey the policies above: only the author finds the story, only a reviewer finds a reviewer row.
create policy "approved for all, own for authors, open ones for reviewers" on public.story_versions
  for select to authenticated using (
    status = 'approved'
    or exists (select 1 from public.stories s where s.id = story_id)
    or (status <> 'withdrawn' and exists (select 1 from public.reviewers))
  );

create policy "reports: reviewers read" on public.story_reports for select to authenticated
  using (exists (select 1 from public.reviewers));
create policy "reports: send as yourself, on a published story" on public.story_reports for insert to authenticated
  with check (
    (select auth.uid()) = reporter_id
    and exists (select 1 from public.story_versions v where v.id = version_id and v.status = 'approved')
  );
