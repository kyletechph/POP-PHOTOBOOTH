-- Run once in Supabase → SQL Editor. Safe to run again.
create table if not exists public.booth_stats (
  day date not null,
  event text not null check (event in ('visit', 'strip', 'download')),
  count bigint not null default 0,
  primary key (day, event)
);

-- Who may read the numbers. Rows are added by you, here in the SQL Editor.
create table if not exists public.booth_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- From an earlier version of this script
drop table if exists public.booth_login_fails;

alter table public.booth_stats enable row level security;
alter table public.booth_admins enable row level security;
revoke all on public.booth_stats, public.booth_admins from anon, authenticated;
grant select on public.booth_stats, public.booth_admins to authenticated;

drop policy if exists "see own admin row" on public.booth_admins;
create policy "see own admin row" on public.booth_admins
  for select to authenticated using (user_id = auth.uid());

-- Signing up is not enough: only users listed in booth_admins can read
drop policy if exists "admins read stats" on public.booth_stats;
create policy "admins read stats" on public.booth_stats
  for select to authenticated
  using (exists (select 1 from public.booth_admins a where a.user_id = auth.uid()));

-- Visitors can only add one to today's counter
create or replace function public.booth_count(p_event text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.booth_stats (day, event, count)
  values ((now() at time zone 'utc')::date, p_event, 1)
  on conflict (day, event) do update set count = public.booth_stats.count + 1;
$$;

revoke execute on function public.booth_count(text) from public;
grant execute on function public.booth_count(text) to anon, authenticated;

-- LAST STEP: after adding your user under Authentication → Users,
-- put your email below, remove the two dashes and run these lines.
-- insert into public.booth_admins (user_id)
-- select id from auth.users where email = 'you@example.com';
