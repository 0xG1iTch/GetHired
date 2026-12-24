-- UX-89: what is new at the companies whose offers a student tracks. No new table: when a story and an offer became visible, and what the student has already seen.
alter table public.story_versions add column published_at timestamptz;
update public.story_versions set published_at = now() where status = 'approved';
-- The first approval counts: an edited story, or one put back after a report, is not new again.
create function public.date_published_story() returns trigger language plpgsql set search_path = '' as $$
begin
  new.published_at := coalesce((select min(v.published_at) from public.story_versions v where v.story_id = new.story_id), now());
  return new;
end $$;
revoke all on function public.date_published_story() from public, anon, authenticated;
create trigger date_published_story before insert or update of status on public.story_versions
  for each row when (new.status = 'approved') execute function public.date_published_story();

alter table public.jobs add column live_since timestamptz not null default now();
-- An offer a student added goes live for the others when a reviewer publishes it, not when it was typed.
create function public.date_live_offer() returns trigger language plpgsql set search_path = '' as $$
begin new.live_since := now(); return new; end $$;
revoke all on function public.date_live_offer() from public, anon, authenticated;
create trigger date_live_offer before update of source_id on public.jobs
  for each row when (old.source_id is distinct from new.source_id) execute function public.date_live_offer();

-- Private like the rest of the row: policy "own_decisions" (20261223160000). It starts when the student tracks the offer, so older things are never called new.
alter table public.career_decisions add column news_seen_at timestamptz not null default now();
