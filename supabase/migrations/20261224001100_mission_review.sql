-- A path-only chat change needs a fresh review, without changing any other preferences.
create function public.review_mission_on_change() returns trigger language plpgsql set search_path='' as $$
begin
  if new.mission_approved_at is not distinct from old.mission_approved_at and
     row(new.active_path_id,new.engagement,new.cities,new.remote_ok,new.start_from,new.min_monthly_mad,new.qualification)
     is distinct from row(old.active_path_id,old.engagement,old.cities,old.remote_ok,old.start_from,old.min_monthly_mad,old.qualification) then
    new.mission_approved_at := null;
    new.mission_draft := null;
  end if;
  return new;
end $$;
revoke all on function public.review_mission_on_change() from public;
create trigger review_mission before update on public.profiles
  for each row execute function public.review_mission_on_change();
