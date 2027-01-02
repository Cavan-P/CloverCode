begin;

create or replace function public.protect_contest_official()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon', 'authenticated')
     and new.official is distinct from old.official
     and not coalesce(public.is_project_moderator(), false) then
    raise exception 'Only moderators can change official status';
  end if;
  return new;
end;
$$;

create or replace trigger contests_protect_official
  before update on public.contests
  for each row execute function public.protect_contest_official();

alter policy "Users can submit contest entries" on public.contest_entries
with check (
  exists (select 1 from public.projects p
    where p.id = contest_entries.project_id and p.author_id = auth.uid())
  and exists (select 1 from public.contests c
    where c.id = contest_entries.contest_id
      and (c.start_date is null or now() >= c.start_date)
      and (c.end_date is null or now() <= c.end_date))
  and (
    not exists (select 1 from public.contest_competitors cc
      where cc.contest_id = contest_entries.contest_id)
    or exists (select 1 from public.contest_competitors cc
      where cc.contest_id = contest_entries.contest_id
        and cc.profile_id = auth.uid())
  )
);

create or replace function public.limit_community_contests()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.official is not true and (
    select count(*)
    from public.contests c
    join public.projects p on p.id = c.project_id
    where c.official is not true
      and (c.end_date is null or c.end_date >= now())
      and p.author_id = auth.uid()
  ) >= 2 then
    raise exception 'You can have at most two active or upcoming community contests.';
  end if;
  return new;
end;
$$;

create or replace trigger contests_limit_community
  before insert on public.contests
  for each row execute function public.limit_community_contests();

commit;