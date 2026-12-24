-- UX-95: how the app is used, as daily counts. No account, address, device or text somebody typed is saved, so a row can't lead to a student.
create table public.usage_counts (
  day date not null,
  kind text not null check (kind in ('visit', 'page', 'company', 'offer', 'search', 'filter', 'action')),
  what text not null check (char_length(what) between 1 and 100),
  times int not null default 0,
  people int not null default 0, -- browsers that did it for the first time that day
  primary key (day, kind, what)
);
alter table public.usage_counts enable row level security;
revoke all on public.usage_counts from anon, authenticated;
grant all on public.usage_counts to service_role;

create function public.count_use(items jsonb) returns void language sql security definer set search_path = '' as $$
  insert into public.usage_counts as c (day, kind, what, times, people)
    select (now() at time zone 'Africa/Casablanca')::date, i ->> 'kind', i ->> 'what', 1, (i ->> 'first')::boolean::int from jsonb_array_elements(items) i
  on conflict (day, kind, what) do update set times = c.times + 1, people = c.people + excluded.people
$$;
create function public.usage_between(first_day date, last_day date) returns table (kind text, what text, times bigint, people bigint, most bigint) -- most: people on the best single day, because one person on 3 days is 3 in people
language sql stable security definer set search_path = '' as $$
  select c.kind, c.what, sum(c.times), sum(c.people), max(c.people)::bigint from public.usage_counts c where c.day between first_day and last_day group by 1, 2 order by 4 desc, 3 desc
$$;
-- How many different students use each part. Counted here, because the API returns at most 1,000 rows and one student can have many.
create function public.students_using() returns table (feature text, students bigint) language sql stable security definer set search_path = '' as $$
  select 'projects', count(distinct user_id) from public.projects
  union all select 'cvs', count(distinct user_id) from public.cvs
  union all select 'career_decisions', count(distinct user_id) from public.career_decisions
  union all select 'career_goals', count(distinct user_id) from public.career_goals
  union all select 'experiences', count(distinct user_id) from public.experiences
  union all select 'stories', count(distinct user_id) from public.stories
  union all select 'company_questions', count(distinct user_id) from public.company_questions
  union all select 'public_profiles', count(distinct user_id) from public.public_profiles
$$;
revoke all on function public.count_use(jsonb), public.usage_between(date, date), public.students_using() from public, anon, authenticated;
grant execute on function public.count_use(jsonb), public.usage_between(date, date), public.students_using() to service_role;

-- UX-96: what students tell us about the app. Its author reads the answer and can delete it. A reviewer never sees who wrote it.
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('idea', 'problem', 'love')),
  body text not null check (char_length(body) between 5 and 600),
  status text not null default 'new' check (status in ('new', 'planned', 'done', 'declined')),
  answer text check (char_length(answer) between 2 and 300),
  created_at timestamptz not null default now()
);
create index feedback_user_idx on public.feedback (user_id, created_at);
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;
grant select, delete on public.feedback to authenticated;
grant insert (kind, body) on public.feedback to authenticated;
grant all on public.feedback to service_role;
create policy "feedback: read own" on public.feedback for select to authenticated using (user_id = (select auth.uid()));
create policy "feedback: send own" on public.feedback for insert to authenticated with check (user_id = (select auth.uid()));
create policy "feedback: delete own" on public.feedback for delete to authenticated using (user_id = (select auth.uid()));
create function public.feedback_limit() returns trigger language plpgsql security definer set search_path = '' as $$ begin
  if (select count(*) from public.feedback where user_id = new.user_id and created_at > now() - interval '1 day') >= 5 then raise exception 'feedback limit' using errcode = 'RL001'; end if;
  return new;
end $$;
revoke all on function public.feedback_limit() from public, anon, authenticated;
create trigger feedback_limit before insert on public.feedback for each row execute function public.feedback_limit();

alter table public.admin_changes drop constraint admin_changes_kind_check, add constraint admin_changes_kind_check check (kind in ('offer', 'event', 'company', 'story', 'feedback', 'setting'));
