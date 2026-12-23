-- A3/A4: keep project IDs and evidence intact across refreshes. Archived projects
-- and their evidence must disappear from both the profile and matching queries.
alter table public.projects add column archived boolean not null default false;
update public.projects set archived=true
  where source='42' and (name ilike '%piscine%' or url ilike '%piscine%');

create policy "current imports" on public.projects as restrictive for select to authenticated
  using (not archived);
create policy "current project evidence" on public.evidence as restrictive for all to authenticated
  using (exists (select from public.projects p where p.id=project_id and p.user_id=(select auth.uid())))
  with check (exists (select from public.projects p where p.id=project_id and p.user_id=(select auth.uid())));

create function public.sync_cursus_projects(owner_id uuid, provider_id text, provider_login text, project_rows jsonb)
returns void language plpgsql security invoker set search_path='' as $$
begin
  -- Existing function locks the profile, checks provider ownership and upserts validated rows.
  perform public.import_intra_projects(owner_id,provider_id,provider_login,project_rows);
  update public.projects p set archived = not exists (
    select from jsonb_array_elements(project_rows) j where j->>'externalId'=p.external_id
  ) where p.user_id=owner_id and p.source='42';
end $$;

-- Definer access is needed to verify auth.identities. Only the trusted import service can invoke this.
create function public.sync_public_repositories(owner_id uuid, github_id text, project_rows jsonb)
returns void language plpgsql security definer set search_path='' as $$
begin
  perform 1 from public.profiles where user_id=owner_id for update;
  if not found or not exists (
    select from auth.identities i where i.provider='github' and i.user_id=owner_id and i.provider_id=github_id
  ) then raise exception 'GitHub identity unavailable'; end if;
  if jsonb_typeof(project_rows) is distinct from 'array' then raise exception 'Invalid repository list'; end if;
  update public.projects p set archived=true where p.user_id=owner_id and p.source='github' and not archived
    and not exists (select from jsonb_array_elements(project_rows) j where j->>'externalId'=p.external_id);
  insert into public.projects(user_id,source,external_id,name,url)
    select owner_id,'github',j->>'externalId',j->>'name',j->>'url' from jsonb_array_elements(project_rows) j
    on conflict (user_id,source,external_id) do update set name=excluded.name,url=excluded.url,archived=false;
end $$;

revoke all on function public.sync_cursus_projects(uuid,text,text,jsonb),
  public.sync_public_repositories(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.sync_cursus_projects(uuid,text,text,jsonb),
  public.sync_public_repositories(uuid,text,jsonb) to service_role;
