-- UX-90: "Students can ask me about this company". Its own yes, apart from being counted, from skills and from a story (PROD-02). Off by default.
-- Only the student's own started work. The other yes, for refused applicants, is UX-92 below.
alter table public.experiences
  add column open_to_questions boolean not null default false,
  add column refused_skills_consent boolean not null default false,
  add constraint only_who_worked_there_can_be_asked check (not open_to_questions or (told_by = 'me' and started_work)),
  add constraint only_own_application_shows_misses check (not refused_skills_consent or (told_by = 'me' and kind = 'application'));

-- The only way to read who said yes: exactly what the switch says, a login, a field and a type of work. Never an account ID, a year or a job title (CON-05).
-- Read fresh each time, so closing the profile, unlinking 42 or deleting the experience removes the person at once.
create function public.company_people(company text) returns table (login text, field text, engagement text)
language sql stable security definer set search_path = '' as $$
  select distinct i.login, e.field, e.engagement
  from public.experiences e join public.companies c on c.id = e.company_id
    join public.public_profiles p on p.user_id = e.user_id and p.is_open
    join public.provider_identities i on i.user_id = e.user_id and i.provider = '42' and i.status = 'connected'
  where c.id = company and c.reviewed and not c.is_fictional
    and e.open_to_questions and e.told_by = 'me' and e.kind = 'work' and e.started_work and e.outcome = 'started'
  order by 1, 2, 3
$$;
revoke all on function public.company_people(text) from public, anon;
grant execute on function public.company_people(text) to authenticated;

-- UX-91: a question about a company, or an answer to one (question_id is set). Both live the same life as a story: sent, checked, published, reported, withdrawn.
create table public.company_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  company_id text not null references public.companies (id) on delete cascade,
  question_id uuid references public.company_questions (id) on delete cascade,
  body text not null,
  show_login boolean not null default false check (not show_login or question_id is not null), -- a question is always anonymous
  status text not null default 'submitted' check (status in ('submitted', 'approved', 'reported', 'refused', 'withdrawn')),
  refusal text check (char_length(refusal) <= 100),
  created_at timestamptz not null default now(),
  -- withdrawn text is erased, the row stays so the daily limit still counts it
  constraint company_questions_size check (case when status = 'withdrawn' then body = '' else char_length(body) between 10 and case when question_id is null then 300 else 800 end end),
  -- the same contact filter as lib/story.ts, for calls that skip our form (ARCH-58)
  constraint company_questions_no_contact check (body !~* 'https?:|www\.|(^|\s)@\w|\w\.(com|ma|fr)\y|\S@\S|(\+|\y0)\d[\d .-]{7,}\d')
);
create index company_questions_company_idx on public.company_questions (company_id, status);
create index company_questions_user_idx on public.company_questions (user_id, created_at);
create unique index one_answer_each_idx on public.company_questions (question_id, user_id) where status in ('submitted', 'approved', 'reported');
create index company_questions_question_idx on public.company_questions (question_id);

create table public.question_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.company_questions (id) on delete cascade,
  reporter_id uuid not null references auth.users (id) on delete cascade,
  reason text not null check (char_length(reason) between 1 and 500),
  created_at timestamptz not null default now(),
  unique (post_id, reporter_id)
);
create index question_reports_reporter_idx on public.question_reports (reporter_id);

-- The table holds the author, so nobody else reads it, reviewers included. Everyone reads and writes through the functions below.
alter table public.company_questions enable row level security;
alter table public.question_reports enable row level security;
revoke all on public.company_questions, public.question_reports from anon, authenticated;
grant select on public.company_questions to authenticated;
grant all on public.company_questions, public.question_reports to service_role;
create policy "own questions and answers: read" on public.company_questions for select to authenticated using ((select auth.uid()) = user_id);

-- A question about a company we know, or an answer from a student with their own experience there. 5 texts a day, both together.
create function public.send_question(company text, content text, answers uuid default null, with_login boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare me constant uuid := (select auth.uid());
begin
  if me is null or not exists (select from public.companies c where c.id = company and c.reviewed and not c.is_fictional) then raise insufficient_privilege; end if;
  if answers is not null and not (
    exists (select from public.company_questions q where q.id = answers and q.company_id = company and q.question_id is null and q.status = 'approved')
    and exists (select from public.experiences e where e.user_id = me and e.company_id = company and e.told_by = 'me')
  ) then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtextextended('company_questions' || me, 0)); -- two at once can't both be the fifth
  if (select count(*) from public.company_questions where user_id = me and created_at > now() - interval '1 day') >= 5
    then raise exception 'daily question limit' using errcode = 'RL001'; end if;
  insert into public.company_questions (user_id, company_id, question_id, body, show_login)
    values (me, company, answers, btrim(content), answers is not null and coalesce(with_login, false));
end $$;

-- What readers see: published text only, with a login only where the answer's author chose it. Never an account ID or a date.
-- An answer goes with its question, and with its author's experience.
create function public.company_board(company text) returns table (id uuid, question_id uuid, body text, login text, has_profile boolean)
language sql stable security definer set search_path = '' as $$
  select b.id, b.question_id, b.body, i.login, i.login is not null and exists (select from public.public_profiles p where p.user_id = b.user_id and p.is_open)
  from public.company_questions b
    left join public.provider_identities i on b.show_login and i.user_id = b.user_id and i.provider = '42' and i.status = 'connected'
  where b.company_id = company and b.status = 'approved' and (b.question_id is null or (
    exists (select from public.company_questions q where q.id = b.question_id and q.status = 'approved')
    and exists (select from public.experiences e where e.user_id = b.user_id and e.company_id = b.company_id and e.told_by = 'me')))
  order by b.created_at desc, b.id
$$;

-- The author takes a text back at any time. Its words are erased, not only hidden.
create function public.withdraw_question(post uuid) returns void
language sql security definer set search_path = '' as $$
  update public.company_questions set status = 'withdrawn', body = '', show_login = false, refusal = null where id = post and user_id = (select auth.uid())
$$;

-- One report hides a text at once (ARCH-61), so one person can hide at most 5 a day.
create function public.report_question(post uuid, why text) returns void
language plpgsql security definer set search_path = '' as $$
declare me constant uuid := (select auth.uid());
begin
  if me is null or not exists (select from public.company_questions where id = post and status = 'approved') then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtextextended('question_reports' || me, 0));
  if (select count(*) from public.question_reports where reporter_id = me and created_at > now() - interval '1 day') >= 5
    then raise exception 'daily report limit' using errcode = 'RL001'; end if;
  insert into public.question_reports (post_id, reporter_id, reason) values (post, me, why);
  update public.company_questions set status = 'reported' where id = post and status = 'approved';
end $$;

-- What waits, for reviewers only. It says when a text is the reviewer's own, and never whose the others are.
create function public.questions_to_review() returns table (id uuid, company_name text, answer_to text, body text, shows_login boolean, reported boolean, reasons text[], is_mine boolean)
language sql stable security definer set search_path = '' as $$
  select b.id, c.name, q.body, b.body, b.show_login, b.status = 'reported',
    array(select r.reason from public.question_reports r where r.post_id = b.id order by r.created_at), b.user_id = (select auth.uid())
  from public.company_questions b join public.companies c on c.id = b.company_id left join public.company_questions q on q.id = b.question_id
  where b.status in ('submitted', 'reported') and (q.id is null or q.status <> 'withdrawn')
    and exists (select from public.reviewers where user_id = (select auth.uid()))
  order by b.created_at
$$;

-- Publish, or send back with a reason only the author reads. Never your own text (ARCH-57).
create function public.review_question(post uuid, approve boolean, reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select from public.reviewers where user_id = (select auth.uid())) then raise insufficient_privilege; end if;
  update public.company_questions set status = case when approve then 'approved' else 'refused' end, refusal = case when approve then null else reason end
    where id = post and status in ('submitted', 'reported') and user_id <> (select auth.uid());
  if not found then raise insufficient_privilege; end if;
end $$;

revoke all on function public.send_question(text, text, uuid, boolean), public.company_board(text), public.withdraw_question(uuid), public.report_question(uuid, text),
  public.questions_to_review(), public.review_question(uuid, boolean, text) from public, anon;
grant execute on function public.send_question(text, text, uuid, boolean), public.company_board(text), public.withdraw_question(uuid), public.report_question(uuid, text),
  public.questions_to_review(), public.review_question(uuid, boolean, text) to authenticated;

-- UX-92: of the skills hired_skills already shows, the ones refused applicants did not show. Names only, never a number (ARCH-52).
-- Both groups need 3 different people per skill: hired_skills guarantees the first, "lack >= 3" the second.
-- "have" must be 0 or at least 3: with 1 or 2 people on that side, someone who knows the size of the group could subtract and find them.
-- An applicant counts only with their own yes, a linked 42 account and at least one confirmed skill (an empty profile lacks everything and proves nothing),
-- and never when they also worked there. A skill left out says nothing about why.
create function public.missed_skills(company text) returns table (skill text)
language sql stable security definer set search_path = '' as $$
  with refused as (
    select distinct e.user_id from public.experiences e
    where e.company_id = company and e.refused_skills_consent and e.told_by = 'me' and e.kind = 'application' and e.outcome = 'rejected'
      and e.year between extract(year from current_date) - 2 and extract(year from current_date)
      and exists (select from public.provider_identities p where p.user_id = e.user_id and p.provider = '42' and p.status = 'connected')
      and exists (select from public.evidence v where v.user_id = e.user_id and v.status = 'confirmed')
      and not exists (select from public.experiences w where w.user_id = e.user_id and w.company_id = company and w.told_by = 'me' and w.started_work)
  )
  select h.skill from public.hired_skills(company) h
    cross join lateral (select count(*) filter (where s.has) as have, count(*) filter (where not s.has) as lack
      from (select exists (select from public.evidence v where v.user_id = r.user_id and v.skill = h.skill and v.status = 'confirmed') as has from refused r) s) n
  where n.lack >= 3 and (n.have = 0 or n.have >= 3)
  order by h.skill
$$;
revoke all on function public.missed_skills(text) from public, anon;
grant execute on function public.missed_skills(text) to authenticated;
