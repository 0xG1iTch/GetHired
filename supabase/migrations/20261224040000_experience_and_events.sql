-- 1. The years of experience an offer asks for, so the fit score can take them into account. Null: the listing doesn't say.
alter table public.jobs add column min_years smallint check (min_years between 0 and 20);

drop function public.offers_to_review();
create function public.offers_to_review() returns table(id uuid, company_id text, company_name text, company_ready boolean, title text, field text, engagement text, city text, remote text,
  required_skills text[], preferred_skills text[], tasks text[], education_text text, monthly_mad integer, min_years smallint, starts_on date, expires_on date, apply_url text, is_mine boolean)
language sql stable security definer set search_path = '' as $$
  select j.id, c.id, c.name, c.reviewed and not c.refused, j.title, j.field, j.engagement, j.city, j.remote, j.required_skills, j.preferred_skills, j.tasks, j.education_text,
    j.monthly_mad, j.min_years, j.starts_on, j.expires_on, j.apply_url, s.user_id = (select auth.uid())
  from public.job_submissions s join public.jobs j on j.id = s.job_id join public.companies c on c.id = j.company_id
  where s.status = 'waiting' and exists (select from public.reviewers where user_id = (select auth.uid()))
  order by s.created_at
$$;
revoke all on function public.offers_to_review() from public, anon, authenticated;
grant execute on function public.offers_to_review() to authenticated;

-- 2. Hackathons, competitions, conferences and meetups. Same rule as offers: a student's own until a reviewer publishes it.
create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 120),
  kind text not null check (kind in ('hackathon', 'competition', 'conference', 'workshop', 'meetup', 'career-fair', 'program')),
  organizer text check (char_length(organizer) between 2 and 100),
  about text check (char_length(about) between 5 and 200),
  topics text[] not null default '{}' check (cardinality(topics) <= 4 and topics <@ array['ai', 'data', 'web', 'mobile', 'cloud', 'security', 'systems', 'games', 'design', 'startups', 'careers']),
  starts_on date, -- null: not announced yet
  ends_on date check (ends_on >= starts_on),
  register_by date,
  place text not null check (place in ('morocco', 'online', 'abroad')),
  city text check (char_length(city) between 1 and 80),
  country text check (char_length(country) between 2 and 40),
  url text not null check (url ~ '^https://' and char_length(url) <= 300),
  logo text check (logo ~ '^/logos/[a-z0-9-]+\.png$' or (char_length(logo) <= 40000 and logo ~ '^data:image/png;base64,[A-Za-z0-9+/]+={0,2}$')),
  published boolean not null default false,
  checked_on date, -- the day someone read these facts on the organizer's own page
  created_at timestamptz not null default now(),
  check (place <> 'abroad' or country is not null)
);
create table public.event_submissions (
  event_id uuid primary key references public.events on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  status text not null default 'waiting' check (status in ('waiting', 'published', 'refused')),
  reason text check (char_length(reason) <= 100),
  created_at timestamptz not null default now()
);
create index event_submissions_user_idx on public.event_submissions (user_id, created_at);
alter table public.events enable row level security;
alter table public.event_submissions enable row level security;
revoke all on public.events, public.event_submissions from anon, authenticated;
grant select on public.events, public.event_submissions to authenticated;
grant all on public.events, public.event_submissions to service_role;
create policy "own event submissions: read" on public.event_submissions for select to authenticated using ((select auth.uid()) = user_id);
create policy "events: read published or own" on public.events for select to authenticated using (
  published or exists (select from public.event_submissions s where s.event_id = events.id and s.user_id = (select auth.uid())));

-- Deleting the account, or the submission, takes an unpublished event with it. A published one stays: it names nobody.
create function public.remove_private_event() returns trigger
language plpgsql security definer set search_path = '' as $$
begin delete from public.events where id = old.event_id and not published; return null; end $$;
create trigger remove_private_event after delete on public.event_submissions for each row execute function public.remove_private_event();

create function public.events_to_review() returns table(id uuid, title text, kind text, organizer text, about text, topics text[], starts_on date, ends_on date, register_by date,
  place text, city text, country text, url text, logo text, is_mine boolean)
language sql stable security definer set search_path = '' as $$
  select e.id, e.title, e.kind, e.organizer, e.about, e.topics, e.starts_on, e.ends_on, e.register_by, e.place, e.city, e.country, e.url, e.logo, s.user_id = (select auth.uid())
  from public.event_submissions s join public.events e on e.id = s.event_id
  where s.status = 'waiting' and exists (select from public.reviewers where user_id = (select auth.uid()))
  order by s.created_at
$$;
-- Publish a waiting event with the facts the reviewer checked, refuse it, or take a published one down.
create function public.review_event(event uuid, facts jsonb default null, why text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select from public.reviewers where user_id = (select auth.uid())) then raise insufficient_privilege; end if;
  if facts is null then
    perform from public.events e left join public.event_submissions s on s.event_id = e.id where e.id = event and (e.published or s.status = 'waiting');
    if not found then raise insufficient_privilege; end if;
    update public.events set published = false where id = event;
    update public.event_submissions set status = 'refused', reason = why where event_id = event;
    return;
  end if;
  perform from public.event_submissions where event_id = event and status = 'waiting' for update;
  if not found then raise insufficient_privilege; end if;
  update public.events set title = facts->>'title', kind = facts->>'kind', organizer = facts->>'organizer', about = facts->>'about',
    topics = array(select jsonb_array_elements_text(coalesce(facts->'topics', '[]'))), starts_on = (facts->>'starts_on')::date, ends_on = (facts->>'ends_on')::date, register_by = (facts->>'register_by')::date,
    place = facts->>'place', city = facts->>'city', country = facts->>'country', url = facts->>'url', logo = coalesce(facts->>'logo', logo), published = true, checked_on = current_date where id = event;
  update public.event_submissions set status = 'published', reason = null where event_id = event;
end $$;
revoke all on function public.remove_private_event(), public.events_to_review(), public.review_event(uuid, jsonb, text) from public, anon, authenticated;
grant execute on function public.events_to_review(), public.review_event(uuid, jsonb, text) to authenticated;

-- 3. What a student wants to hear about. Only they read it.
alter table public.profiles add column interests text[] not null default '{}'
  check (interests <@ array['ai', 'data', 'web', 'mobile', 'cloud', 'security', 'systems', 'games', 'design', 'startups', 'careers']);

-- 4. The first events. Every fact was read on the organizer's own page on 24 December 2026.
insert into public.events (title, kind, organizer, about, topics, starts_on, ends_on, register_by, place, city, url, logo, published, checked_on) values
  ('Global Hack Week: Beginners', 'hackathon', 'Major League Hacking', 'A free week of live sessions and small challenges for people who are starting to build.', '{}', '2027-01-08', '2027-01-15', null, 'online', null, 'https://ghw.mlh.com/', '/logos/event-mlh.png', true, '2026-12-24'),
  ('Agentic AI Engineering Summit', 'conference', 'AIERA', 'Sessions on building and connecting AI agents, at SIST Business Technology School.', '{ai}', '2027-01-23', null, null, 'morocco', 'Casablanca', 'https://sessionize.com/ai-engineering-summit-2027', null, true, '2026-12-24'),
  ('DeveloperWeek 2027 Hackathon', 'hackathon', 'DeveloperWeek', 'Build an app for one of the sponsors'' challenges. Open to everyone, online or in Santa Clara.', '{web,mobile}', '2027-01-25', '2027-02-11', null, 'online', null, 'https://www.developerweek.com/hackathon/', '/logos/event-developerweek.png', true, '2026-12-24'),
  ('Global Hack Week: Agents', 'hackathon', 'Major League Hacking', 'A free week of live sessions and challenges about AI agents.', '{ai}', '2027-02-05', '2027-02-11', null, 'online', null, 'https://ghw.mlh.com/', '/logos/event-mlh.png', true, '2026-12-24'),
  ('AICD Global Hackathon, Morocco round', 'hackathon', 'AI Community Days', 'Ten teams build an app and its AI agent, then show it live to the Morocco jury, online.', '{ai}', '2027-02-08', '2027-02-21', '2027-01-05', 'online', null, 'https://aicommunitydays.ai/hackathon/morocco', '/logos/event-aicd.png', true, '2026-12-24'),
  ('Global AI Hackathon 8', 'hackathon', 'Hack-Nation', 'Build for 24 hours with mentors and partner challenges, online or in one of 18 cities.', '{ai,startups}', '2027-02-27', '2027-02-28', null, 'online', null, 'https://hack-nation.ai/', '/logos/event-hack-nation.png', true, '2026-12-24'),
  ('Google Summer of Code 2027', 'program', 'Google', 'Paid remote work on an open source project, with a mentor. These are the application dates.', '{web,systems,data,ai}', '2027-03-15', '2027-03-30', '2027-03-30', 'online', null, 'https://summerofcode.withgoogle.com/', '/logos/event-gsoc.png', true, '2026-12-24'),
  ('EuroSys 2027', 'conference', 'EuroSys', 'A research conference on computer systems, in Rabat this year. Workshops are on 19 April.', '{systems,cloud}', '2027-04-19', '2027-04-22', null, 'morocco', 'Rabat', 'https://2027.eurosys.org/', null, true, '2026-12-24'),
  ('GITEX Africa Morocco 2027', 'conference', 'GITEX Africa', 'A tech and startup show with exhibitors, investors and talks. You can pre-register to attend.', '{startups,ai,security}', '2027-04-26', '2027-04-28', null, 'morocco', 'Marrakech', 'https://gitexafrica.com/', '/logos/event-gitex-africa.png', true, '2026-12-24'),
  ('AISEC 2027 summit', 'conference', 'ENSA Marrakech', 'A summit on artificial intelligence and cybersecurity, in Laâyoune and Dakhla.', '{ai,security}', '2027-05-07', '2027-05-09', null, 'morocco', 'Dakhla', 'https://aisec.uca.ma/', '/logos/event-aisec.png', true, '2026-12-24'),
  ('AISEC CTF 2027: Secure the Dune', 'competition', 'ENSA Marrakech', 'A national security contest: web, crypto, reverse, forensics and pwn. Registration opens on their Discord.', '{security}', '2027-05-09', null, null, 'morocco', 'Dakhla', 'https://aisec.uca.ma/ctf/index.html', '/logos/event-aisec.png', true, '2026-12-24'),
  ('Hack The Intelligence', 'hackathon', 'ENSA Marrakech', 'A national contest for students. Build your project first, alone or in a team, then pitch it in Dakhla.', '{ai,security,systems}', null, null, null, 'morocco', 'Dakhla', 'https://aisec.uca.ma/hackathon/index.html', '/logos/event-aisec.png', true, '2026-12-24');
