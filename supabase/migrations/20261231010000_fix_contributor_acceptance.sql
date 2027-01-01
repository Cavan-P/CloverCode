-- Accepting a v2 invitation makes the content API write the membership row.
-- Give its server role what that write needs. Browser roles and RLS are unchanged.
grant usage on schema public to service_role;
grant select, insert on public.project_contributors to service_role;

-- "Insert once" needs a unique key on (project_id, user_id). Add one only if missing.
do $do$
begin
  if not exists (
    select 1
    from pg_index i
    where i.indrelid = 'public.project_contributors'::regclass
      and i.indisunique and i.indpred is null and i.indnkeyatts = 2
      and (select array_agg(a.attname::text order by a.attname)
           from pg_attribute a
           where a.attrelid = i.indrelid and a.attnum = any(i.indkey))
          = array['project_id', 'user_id']
  ) then
    create unique index project_contributors_project_user_idx
      on public.project_contributors (project_id, user_id);
  end if;
end;
$do$;

notify pgrst, 'reload schema';
