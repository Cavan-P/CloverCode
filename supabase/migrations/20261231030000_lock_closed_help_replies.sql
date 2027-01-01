-- No new columns: stop replies anywhere under an already-closed legacy request.
create or replace function public.reject_closed_help_reply()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_root uuid;
  v_closed boolean;
begin
  if new.parent_id is null then return new; end if;
  with recursive ancestors as (
    select c.id, c.parent_id, array[c.id] as visited
    from public.project_comments c
    where c.id = new.parent_id and c.project_id = new.project_id
    union all
    select c.id, c.parent_id, a.visited || c.id
    from public.project_comments c join ancestors a on c.id = a.parent_id
    where c.project_id = new.project_id and not c.id = any(a.visited)
  ) select a.id into v_root from ancestors a where a.parent_id is null;
  -- Lock the same row changed by set_help_thread_solved, serializing the check.
  select t.solved into v_closed from public.help_threads t
  where t.id = v_root and t.category = 'help' for update;
  if v_closed then
    raise exception 'This request is closed. No more replies can be added.';
  end if;
  return new;
end;
$$;
create or replace trigger project_comments_closed_help
  before insert on public.project_comments
  for each row execute function public.reject_closed_help_reply();
notify pgrst, 'reload schema';