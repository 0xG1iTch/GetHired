-- Students can call the API without our forms, so the size limits live here too. The forms allow less than this.
alter table public.experiences add constraint experiences_role_title_length check (char_length(role_title) between 2 and 100);
alter table public.stories add constraint stories_draft_size check (octet_length(draft::text) <= 8000);
alter table public.story_versions add constraint story_versions_size
  check (char_length(concat_ws(' ', application_route, assessment_format, advice, stages::text, themes::text)) <= 1500);
