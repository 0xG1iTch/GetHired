-- Search approved stories by meaning (pgvector, PostgreSQL licence). Vectors are made on the server at the first search.
-- No student can read them: a vector can be turned back into something close to its text.
create extension if not exists vector with schema extensions;
create table public.story_vectors (
  version_id uuid primary key references public.story_versions (id) on delete cascade,
  model text not null, -- vectors of two models can't be compared
  embedding extensions.vector(1536) not null
);
alter table public.story_vectors enable row level security;
revoke all on public.story_vectors from anon, authenticated;
grant all on public.story_vectors to service_role;

create function public.stories_without_vector(for_model text) returns setof uuid
language sql stable security invoker set search_path = '' as $$
  select v.id from public.story_versions v
  where v.status = 'approved' and not exists (select from public.story_vectors s where s.version_id = v.id and s.model = for_model)
  order by v.id limit 100
$$;

-- Reads the status at search time, so a withdrawn or reported story is out at once (ARCH-57 to ARCH-62).
-- shortcut: compares every story, add an HNSW index past about ten thousand.
create function public.closest_stories(question extensions.vector(1536), for_model text, how_many integer) returns setof uuid
language sql stable security invoker set search_path = '' as $$
  select v.id from public.story_vectors s join public.story_versions v on v.id = s.version_id
  where v.status = 'approved' and s.model = for_model
  order by s.embedding operator(extensions.<=>) question, v.id
  limit least(how_many, 10)
$$;
revoke all on function public.stories_without_vector(text), public.closest_stories(extensions.vector, text, integer) from public, anon, authenticated;
grant execute on function public.stories_without_vector(text), public.closest_stories(extensions.vector, text, integer) to service_role;
