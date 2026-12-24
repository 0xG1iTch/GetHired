-- UX-94: stories the team collected, from a friend who agreed or from a page their author published. Added in the admin connector (add_story).
-- They live apart from story_versions: they are in no count, no ranking and no AI answer, because no student confirmed them here.
create table public.collected_stories (
  id uuid primary key default gen_random_uuid(),
  company_id text not null references public.companies on delete cascade,
  title text not null check (char_length(title) between 3 and 120), -- the role, such as "Backend internship (PFE)"
  kind text not null check (kind in ('work', 'application')),
  field text check (char_length(field) between 2 and 30),
  source text not null check (source in ('friend', 'online')),
  url text check (url ~ '^https://' and char_length(url) <= 500),
  agreed_on date, -- the day the friend said yes
  from_1337 boolean, -- null: we don't know
  year int check (year between 2010 and 2100),
  route text check (char_length(route) between 2 and 200),
  steps text[] not null default '{}' check (cardinality(steps) <= 8),
  asked text[] not null default '{}' check (cardinality(asked) <= 10),
  ending text check (char_length(ending) between 2 and 300),
  advice text check (char_length(advice) between 2 and 600),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  check (case source when 'online' then url is not null else url is null and agreed_on is not null end),
  check (cardinality(steps) + cardinality(asked) > 0 or ending is not null or advice is not null)
);
create unique index collected_stories_once_idx on public.collected_stories (company_id, url);
alter table public.collected_stories enable row level security;
revoke all on public.collected_stories from anon, authenticated;
grant select on public.collected_stories to authenticated;
grant all on public.collected_stories to service_role;
create policy "collected stories: read published" on public.collected_stories for select to authenticated using (published);

alter table public.admin_changes drop constraint admin_changes_kind_check, add constraint admin_changes_kind_check check (kind in ('offer', 'event', 'company', 'story', 'setting'));
