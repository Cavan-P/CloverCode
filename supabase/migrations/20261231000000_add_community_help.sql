-- An index of help requests and questions, plus a log of activity for profile stats.
-- Comment text and most new votes live on the storage server, so the app records them here.
create table if not exists public.help_threads (
  id uuid primary key, -- the comment's ID, in either store
  project_id uuid not null references public.projects (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  category text not null check (category in ('help', 'questions')),
  language text check (language in ('pjs', 'web', 'js', 'cpp', 'wat', 'shader')),
  answered boolean not null default false,
  solved boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists help_threads_category_created_idx
  on public.help_threads (category, created_at desc);

create table if not exists public.user_activity (
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('comment', 'answer', 'vote')),
  target_id uuid not null, -- comment, answered thread, or voted project
  primary key (user_id, kind, target_id)
);

alter table public.help_threads enable row level security;
alter table public.user_activity enable row level security;
revoke all on public.help_threads, public.user_activity from anon, authenticated;
grant select on public.help_threads to anon, authenticated;
grant insert (id, project_id, author_id, category, language, created_at), delete
  on public.help_threads to authenticated;
grant insert, delete on public.user_activity to authenticated;
grant select (user_id, kind, target_id) on public.user_activity to authenticated;

create policy "Help threads on published projects" on public.help_threads
  for select using (exists (
    select 1 from public.projects p where p.id = project_id and p.is_published));
create policy "Authors index their threads" on public.help_threads
  for insert to authenticated with check (
    author_id = (select auth.uid()) and exists (
      select 1 from public.projects p where p.id = project_id and p.is_published
        and (category = 'questions' or p.author_id = (select auth.uid()))));
create policy "Authors and moderators remove threads" on public.help_threads
  for delete to authenticated
  using (author_id = (select auth.uid()) or (select public.is_project_moderator()));
create policy "Own activity" on public.user_activity
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Browsers cannot date a thread in the future to stay on top.
create or replace function public.clamp_help_thread_date()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.created_at := least(coalesce(new.created_at, now()), now());
  return new;
end;
$$;
create or replace trigger help_threads_clamp_date before insert on public.help_threads
  for each row execute function public.clamp_help_thread_date();

create or replace function public.set_help_thread_solved(p_thread uuid, p_solved boolean)
returns void language sql security definer set search_path = '' as $$
  update public.help_threads set solved = p_solved
  where id = p_thread
    and (author_id = (select auth.uid()) or (select public.is_project_moderator()));
$$;

-- Replies on the storage server are reported by the browser.
create or replace function public.mark_help_thread_answered(p_thread uuid)
returns void language sql security definer set search_path = '' as $$
  update public.help_threads set answered = true
  where id = p_thread and author_id <> (select auth.uid());
$$;

-- Comments and votes still written to Supabase are recorded by triggers.
create or replace function public.index_legacy_comment()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    delete from public.help_threads where id = old.id;
    delete from public.user_activity where kind = 'comment' and target_id = old.id;
    return old;
  end if;
  insert into public.user_activity values (new.author_id, 'comment', new.id)
    on conflict do nothing;
  if new.parent_id is null then
    if new.category in ('help', 'questions') then
      insert into public.help_threads (id, project_id, author_id, category, created_at)
      values (new.id, new.project_id, new.author_id, new.category, new.created_at)
      on conflict do nothing;
    end if;
  else
    update public.help_threads set answered = true
    where id = new.parent_id and author_id <> new.author_id;
    if found then
      insert into public.user_activity values (new.author_id, 'answer', new.parent_id)
        on conflict do nothing;
    end if;
  end if;
  return new;
end;
$$;
create or replace trigger project_comments_index after insert or delete
  on public.project_comments for each row execute function public.index_legacy_comment();

create or replace function public.record_legacy_vote()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.user_activity values (new.user_id, 'vote', new.project_id)
    on conflict do nothing;
  return new;
end;
$$;
create or replace trigger project_votes_record after insert on public.project_votes
  for each row execute function public.record_legacy_vote();

-- Backfill what Supabase already holds.
insert into public.help_threads (id, project_id, author_id, category, language, answered, created_at)
select c.id, c.project_id, c.author_id, c.category,
  case when p.code->>'kind' in ('cpp', 'wat', 'shader') then p.code->>'kind'
       when p.code->>'format' = 'multifile' then 'web'
       when p.code->>'format' = 'pjs' then 'pjs'
       when p.code->>'format' = 'single' then 'js' end,
  exists (select 1 from public.project_comments r
          where r.parent_id = c.id and r.author_id <> c.author_id),
  c.created_at
from public.project_comments c join public.projects p on p.id = c.project_id
where c.parent_id is null and c.category in ('help', 'questions')
on conflict do nothing;

insert into public.user_activity
select author_id, 'comment', id from public.project_comments
union
select r.author_id, 'answer', c.id from public.project_comments r
  join public.project_comments c on c.id = r.parent_id
  where c.category in ('help', 'questions') and r.author_id <> c.author_id
union
select user_id, 'vote', project_id from public.project_votes
on conflict do nothing;

create or replace function public.get_profile_stats(p_user uuid)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'programs', (select count(*) from public.projects
                 where author_id = p_user and is_published),
    'votes_given', (select count(*) from public.user_activity
                    where user_id = p_user and kind = 'vote'),
    'comments', (select count(*) from public.user_activity
                 where user_id = p_user and kind = 'comment'),
    'answered', (select count(*) from public.user_activity
                 where user_id = p_user and kind = 'answer'),
    'asked', (select count(*) from public.help_threads t
              join public.projects p on p.id = t.project_id
              where t.author_id = p_user and p.is_published));
$$;

revoke all on function public.set_help_thread_solved(uuid, boolean),
  public.mark_help_thread_answered(uuid) from public, anon;
grant execute on function public.set_help_thread_solved(uuid, boolean),
  public.mark_help_thread_answered(uuid) to authenticated;
grant execute on function public.get_profile_stats(uuid) to anon, authenticated;

notify pgrst, 'reload schema';
