-- Distinguish the JavaScript renderers in the help index and populate legacy inserts.
alter table public.help_threads drop constraint if exists help_threads_language_check;
alter table public.help_threads add constraint help_threads_language_check
  check (language in ('pjs', 'p5', 'ctx2d', 'web', 'js', 'cpp', 'wat', 'shader', 'python'));

create or replace function public.help_project_language(p_code jsonb)
returns text language sql immutable set search_path = '' as $$
  select case
    when p_code->>'kind' in ('cpp', 'wat', 'shader', 'python') then p_code->>'kind'
    when p_code->>'renderer' in ('pjs', 'p5', 'ctx2d') then p_code->>'renderer'
    when p_code->>'format' = 'multifile' then 'web'
    when coalesce(p_code->>'source', '') ~ '(processing\.js|runPJS\(Program|///renderer:pjs)' then 'pjs'
    when coalesce(p_code->>'source', '') ~ '///renderer:ctx2d' then 'ctx2d'
    when p_code->>'format' = 'pjs' then 'p5'
    when p_code->>'format' = 'single' then 'js'
    else null end;
$$;

create or replace function public.populate_help_thread_language()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.language is null then
    select public.help_project_language(p.code) into new.language
      from public.projects p where p.id = new.project_id;
  end if;
  return new;
end;
$$;

drop trigger if exists help_threads_language on public.help_threads;
create trigger help_threads_language before insert on public.help_threads
  for each row execute function public.populate_help_thread_language();

-- Retain known renderer details when the program source has moved to object storage.
update public.help_threads t
set language = coalesce(public.help_project_language(p.code), t.language)
from public.projects p where p.id = t.project_id
  and p.code->>'_code_storage' is null;

create index if not exists help_threads_filter_page_idx
  on public.help_threads (category, language, solved, answered, created_at desc, id desc);

notify pgrst, 'reload schema';