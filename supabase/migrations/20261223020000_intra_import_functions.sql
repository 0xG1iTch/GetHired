-- A3 / ARCH-09/12/13/75: server-only, atomic imports. Aymane reviews before deployment.
create function public.import_intra_projects(owner_id uuid, provider_id text, provider_login text, project_rows jsonb)
returns void language plpgsql security invoker set search_path = public as $$
declare linked public.provider_identities; item jsonb;
begin
  -- Same owner lock is used by disconnect so transactions never interleave.
  perform 1 from public.profiles where user_id = owner_id for update;
  if not found then raise exception 'Profile unavailable'; end if;
  select * into linked from public.provider_identities where user_id = owner_id and provider = '42' for update;
  if found and linked.provider_user_id <> provider_id then
    raise exception 'Provider already linked' using errcode = '23505';
  end if;
  insert into public.provider_identities(user_id, provider, provider_user_id, login, status)
    values(owner_id, '42', provider_id, provider_login, 'connected')
    on conflict(user_id, provider) do update set status = 'connected', login = excluded.login;
  for item in select * from jsonb_array_elements(project_rows) loop
    insert into public.projects(user_id, source, external_id, name, url)
      values(owner_id, '42', item->>'externalId', item->>'name', item->>'url')
      on conflict(user_id, source, external_id) do update set name = excluded.name, url = excluded.url;
  end loop;
end $$;
create function public.disconnect_intra(owner_id uuid)
returns void language plpgsql security invoker set search_path = public as $$
begin
  perform 1 from public.profiles where user_id = owner_id for update;
  if not found then raise exception 'Profile unavailable'; end if;
  update public.provider_identities set status = 'not-connected' where user_id = owner_id and provider = '42';
  update public.evidence set status = 'proposed' where user_id = owner_id and status = 'confirmed'
    and project_id in (select id from public.projects where user_id = owner_id and source = '42');
end $$;
revoke all on function public.import_intra_projects(uuid,text,text,jsonb), public.disconnect_intra(uuid) from public, anon, authenticated;
grant execute on function public.import_intra_projects(uuid,text,text,jsonb), public.disconnect_intra(uuid) to service_role;
