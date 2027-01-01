-- Let the help index record Python programs.
alter table public.help_threads drop constraint if exists help_threads_language_check;
alter table public.help_threads add constraint help_threads_language_check
  check (language in ('pjs', 'web', 'js', 'cpp', 'wat', 'shader', 'python'));
notify pgrst, 'reload schema';
