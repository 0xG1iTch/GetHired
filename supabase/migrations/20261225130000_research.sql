-- UX-105: what published research says about the job market in Morocco. Reviewers write it from the admin connector; every student reads it.
create table public.research (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('figure', 'news', 'resource')),
  title text not null check (char_length(title) between 5 and 140),
  detail text not null check (char_length(detail) between 10 and 500),
  points jsonb not null default '[]' check (jsonb_typeof(points) = 'array' and jsonb_array_length(points) <= 12),
  series text[] not null default '{}' check (cardinality(series) in (0, 2)),
  unit text not null default '' check (char_length(unit) <= 20),
  skills text[] not null default '{}' check (cardinality(skills) <= 15),
  cv boolean not null default false,
  source text not null check (char_length(source) between 2 and 120),
  url text not null check (url ~ '^https://' and char_length(url) <= 500),
  published_on date not null,
  data_from text not null default '' check (char_length(data_from) <= 120),
  checked_on date not null default current_date,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  unique (url, title)
);
alter table public.research enable row level security;
revoke all on public.research from anon, authenticated;
grant select on public.research to authenticated;
grant all on public.research to service_role;
create policy "research: read published" on public.research for select to authenticated using (published);
alter table public.admin_changes drop constraint admin_changes_kind_check, add constraint admin_changes_kind_check check (kind in ('offer', 'event', 'company', 'story', 'research', 'feedback', 'setting'));

-- The first facts, each read on its own page on 25 December 2026. From here on they change only through the connector.
insert into public.research (kind, title, detail, points, series, unit, skills, cv, source, url, published_on, data_from, checked_on) values
('figure', 'Job posts and hired people don''t show the same skills',
  'SQL is in 10% of posts, but 30% of the people hired list it. Name your technical skills clearly, and prove communication with a real example. It covers every kind of job on LinkedIn in Morocco, not only tech.',
  '[{"label":"SQL","other":30,"value":10},{"label":"Project management","other":27,"value":8},{"label":"Engineering","other":7,"value":24},{"label":"Communication","other":11,"value":42},{"label":"Analytical skills","other":8,"value":28}]',
  '{In job posts,Among people hired}', '%', '{sql}', true, 'World Bank, Digital Skills Demand in Morocco', 'https://documents1.worldbank.org/curated/en/099062326110142222/txt/P506868-5b9126bc-d5e3-43dd-9758-930a9d2baac7.txt', '2026-06-01', 'LinkedIn, May to October 2023', '2026-12-25'),
('figure', 'Web skills mark tech profiles in Morocco',
  'The skills that set tech profiles apart, in order: React, Laravel, PHP, JavaScript, CSS, French, Git, HTML5, MySQL and Node.js. Many people have them, so a finished project is what makes yours stand out.',
  '[]', '{}', '', '{react,php,javascript,css,git,nodejs}', true, 'World Bank, Digital Skills Demand in Morocco', 'https://documents1.worldbank.org/curated/en/099062326110142222/txt/P506868-5b9126bc-d5e3-43dd-9758-930a9d2baac7.txt', '2026-06-01', 'LinkedIn, 2023', '2026-12-25'),
('figure', 'Java, Angular, PHP, SQL and JavaScript are among the top digital skills in job posts',
  'Microsoft Excel leads the list, because offices ask for it too. Full stack development, DevOps and data analysis are also on it.',
  '[]', '{}', '', '{java,angular,php,sql,javascript}', true, 'World Bank, Digital Skills Demand in Morocco', 'https://documents1.worldbank.org/curated/en/099062326110142222/txt/P506868-5b9126bc-d5e3-43dd-9758-930a9d2baac7.txt', '2026-06-01', 'Lightcast, online job posts of 2024', '2026-12-25'),
('figure', 'Few job posts ask for AI yet, but the share grows',
  'The share of all online job posts in Morocco that name at least one AI skill, in every sector.',
  '[{"label":"2019","other":null,"value":0.38},{"label":"2025","other":null,"value":1.86}]',
  '{}', '%', '{}', false, 'World Bank, Digital Skills Demand in Morocco', 'https://documents1.worldbank.org/curated/en/099062326110142222/txt/P506868-5b9126bc-d5e3-43dd-9758-930a9d2baac7.txt', '2026-06-01', 'Lightcast, 2019 to 2025', '2026-12-25'),
('figure', 'Unemployment is about three times higher for people aged 15 to 24',
  'The strict unemployment rate, for all jobs in Morocco. It rose by 0.9 points in three months. HCP changed its survey in 2026, so older rates don''t compare.',
  '[{"label":"Everyone","other":null,"value":10.5},{"label":"Aged 15 to 24","other":null,"value":30.5}]',
  '{}', '%', '{}', false, 'HCP, labour force survey', 'https://www.hcp.ma/Situation-du-marche-du-travail-au-Maroc-au-troisieme-trimestre-2026-selon-l-enquete-sur-la-main-d-oeuvre-EMO2026_a4364.html', '2026-11-03', 'July to September 2026', '2026-12-25'),
('news', 'Digital Morocco 2030 aims for 240,000 digital jobs',
  'It is a goal of the national strategy, not a count of jobs that exist.',
  '[]', '{}', '', '{}', false, 'World Bank, Digital Skills Demand in Morocco', 'https://documents1.worldbank.org/curated/en/099062326110142222/txt/P506868-5b9126bc-d5e3-43dd-9758-930a9d2baac7.txt', '2026-06-01', '', '2026-12-25'),
('resource', 'Digital Skills Demand in Morocco, the full study',
  'Which digital skills employers ask for in Morocco, by sector and city, compared with France, the Gulf and other countries.',
  '[]', '{}', '', '{}', false, 'World Bank', 'https://documents1.worldbank.org/curated/en/099062326110142222/txt/P506868-5b9126bc-d5e3-43dd-9758-930a9d2baac7.txt', '2026-06-01', '', '2026-12-25');
