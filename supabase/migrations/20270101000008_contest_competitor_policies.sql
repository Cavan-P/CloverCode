alter table public.contest_competitors enable row level security;

revoke all on public.contest_competitors from anon, authenticated;
grant select, insert, delete on public.contest_competitors to authenticated;

drop policy if exists "Authenticated users can view contest competitors" on public.contest_competitors;
create policy "Authenticated users can view contest competitors"
  on public.contest_competitors
  for select
  to authenticated
  using (true);

drop policy if exists "Contest hosts can add competitors" on public.contest_competitors;
create policy "Contest hosts can add competitors"
  on public.contest_competitors
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.contests
      join public.projects
        on projects.id = contests.project_id
      where contests.id = contest_competitors.contest_id
        and projects.author_id = (select auth.uid())
    )
  );

drop policy if exists "Contest hosts can remove competitors" on public.contest_competitors;
create policy "Contest hosts can remove competitors"
  on public.contest_competitors
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.contests
      join public.projects
        on projects.id = contests.project_id
      where contests.id = contest_competitors.contest_id
        and projects.author_id = (select auth.uid())
    )
  );
