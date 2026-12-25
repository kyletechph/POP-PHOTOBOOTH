-- Run once in Supabase → SQL Editor. Safe to run again.
-- Uses its own pc_ tables, so it doesn't touch anything else in the project.
create table if not exists public.pc_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table if not exists public.pc_stats (
  day date not null,
  event text not null check (event in (
    'visit', 'improve', 'copy', 'helpful_yes', 'helpful_no',
    'check_coding', 'check_animation', 'check_graphic', 'check_uiux'
  )),
  count bigint not null default 0,
  primary key (day, event)
);

-- The published checklists: a single row
create table if not exists public.pc_checklists (
  id int primary key default 1 check (id = 1),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.pc_admins enable row level security;
alter table public.pc_stats enable row level security;
alter table public.pc_checklists enable row level security;
revoke all on public.pc_admins, public.pc_stats, public.pc_checklists from anon, authenticated;
grant select on public.pc_admins, public.pc_stats to authenticated;
grant select on public.pc_checklists to anon, authenticated;

drop policy if exists "see own admin row" on public.pc_admins;
create policy "see own admin row" on public.pc_admins
  for select to authenticated using (user_id = auth.uid());

-- Signing up is not enough: only users listed in pc_admins can read the numbers
drop policy if exists "admins read stats" on public.pc_stats;
create policy "admins read stats" on public.pc_stats
  for select to authenticated
  using (exists (select 1 from public.pc_admins a where a.user_id = auth.uid()));

drop policy if exists "anyone reads checklists" on public.pc_checklists;
create policy "anyone reads checklists" on public.pc_checklists
  for select to anon, authenticated using (true);

-- Visitors can only add one to today's counter
create or replace function public.pc_count(p_event text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.pc_stats (day, event, count)
  values ((now() at time zone 'utc')::date, p_event, 1)
  on conflict (day, event) do update set count = public.pc_stats.count + 1;
$$;

-- Only admins can publish
create or replace function public.pc_publish(p_data jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.pc_admins a where a.user_id = auth.uid()) then
    raise exception 'not an admin' using errcode = '42501';
  end if;
  if jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text) > 100000 then
    raise exception 'invalid checklists';
  end if;
  insert into public.pc_checklists (id, data) values (1, p_data)
  on conflict (id) do update set data = excluded.data, updated_at = now();
end;
$$;

revoke execute on function public.pc_count(text), public.pc_publish(jsonb) from public, anon, authenticated;
grant execute on function public.pc_count(text) to anon, authenticated;
grant execute on function public.pc_publish(jsonb) to authenticated;

-- LAST STEP: after adding your user under Authentication → Users
-- (your photobooth admin user works too), put the email below,
-- remove the two dashes and run these two lines.
-- insert into public.pc_admins (user_id)
-- select id from auth.users where email = 'you@example.com' on conflict do nothing;
