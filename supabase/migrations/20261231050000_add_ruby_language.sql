-- Let the help index record Ruby programs.
alter table public.help_threads drop constraint if exists help_threads_language_check;
alter table public.help_threads add constraint help_threads_language_check
  check (language in ('pjs', 'p5', 'ctx2d', 'web', 'js', 'cpp', 'wat', 'shader', 'python', 'ruby'));

create or replace function public.help_project_language(p_code jsonb)
returns text language sql immutable set search_path = '' as $$
  select case
    when p_code->>'kind' in ('cpp', 'wat', 'shader', 'python', 'ruby') then p_code->>'kind'
    when p_code->>'renderer' in ('pjs', 'p5', 'ctx2d') then p_code->>'renderer'
    when p_code->>'format' = 'multifile' then 'web'
    when coalesce(p_code->>'source', '') ~ '(processing\.js|runPJS\(Program|///renderer:pjs)' then 'pjs'
    when coalesce(p_code->>'source', '') ~ '///renderer:ctx2d' then 'ctx2d'
    when p_code->>'format' = 'pjs' then 'p5'
    when p_code->>'format' = 'single' then 'js'
    else null end;
$$;

notify pgrst, 'reload schema';