-- Fails when a table in the public schema has no row level security.
do $$
declare missing text;
begin
  select string_agg(c.relname, ', ') into missing
  from pg_class c
  where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') and not c.relrowsecurity;
  if missing is not null then raise exception 'No row level security on: %', missing; end if;
end $$;
