-- Run once in Supabase → SQL Editor. Safe to run again.
create table if not exists public.booth_stats (
  day date not null,
  event text not null check (event in ('visit', 'strip', 'download')),
  count bigint not null default 0,
  primary key (day, event)
);

-- Wrong admin passwords, for the 15-minute lockout (address is stored hashed)
create table if not exists public.booth_login_fails (
  address text not null,
  at timestamptz not null default now()
);

-- Row level security with no policies: only the server's secret key gets in
alter table public.booth_stats enable row level security;
alter table public.booth_login_fails enable row level security;
revoke all on public.booth_stats, public.booth_login_fails from anon, authenticated;
grant all on public.booth_stats, public.booth_login_fails to service_role;

create or replace function public.booth_count(p_event text)
returns void
language sql
set search_path = ''
as $$
  insert into public.booth_stats (day, event, count)
  values ((now() at time zone 'utc')::date, p_event, 1)
  on conflict (day, event) do update set count = public.booth_stats.count + 1;
$$;

revoke execute on function public.booth_count(text) from public, anon, authenticated;
grant execute on function public.booth_count(text) to service_role;
