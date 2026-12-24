-- PROD-14: current enrollment is independent of completed qualifications.
alter table public.profiles add column enrollment text not null default 'unknown'
  check (enrollment in ('unknown','none','other','engineering-final','masters-final','masters-cs-final'));

create or replace function public.review_mission_on_change() returns trigger language plpgsql set search_path='' as $$
begin
  if new.mission_approved_at is not distinct from old.mission_approved_at and
     row(new.active_path_id,new.engagement,new.cities,new.remote_ok,new.start_from,new.min_monthly_mad,new.qualification,new.enrollment)
     is distinct from row(old.active_path_id,old.engagement,old.cities,old.remote_ok,old.start_from,old.min_monthly_mad,old.qualification,old.enrollment) then
    new.mission_approved_at := null;
    new.mission_draft := null;
  end if;
  return new;
end $$;
