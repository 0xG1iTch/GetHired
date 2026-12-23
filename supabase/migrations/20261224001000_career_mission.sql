-- Mohamed · PROD-13/14. Inherit existing per-account RLS on both tables.
alter table public.profiles
  add column qualification text not null default 'unknown'
    check (qualification in ('unknown','none','bachelor','master')),
  add column mission_approved_at timestamptz,
  add column mission_draft jsonb check (jsonb_typeof(mission_draft) = 'object' and octet_length(mission_draft::text) <= 4096);
alter table public.career_decisions add column dismissal_reason text
  check (dismissal_reason in ('field','city','education','other'));
