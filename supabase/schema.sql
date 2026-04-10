-- Partytown core schema (sync with supabase/types.ts)

create extension if not exists "pgcrypto";

-- App profile linked to auth.users
create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'student'
    check (role in ('student', 'verified_bar', 'verified_frat', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references public.users (id) on delete set null,
  title text not null,
  description text,
  location text not null default '',
  event_date timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists events_event_date_idx on public.events (event_date asc);

alter table public.users enable row level security;
alter table public.events enable row level security;

-- Users: each user can read their own row (role for clients)
create policy "users_select_own"
  on public.users for select
  using (auth.uid() = id);

-- Events: public read for campus feed
create policy "events_select_all"
  on public.events for select
  using (true);

-- Events: venue roles may create
create policy "events_insert_venue_roles"
  on public.events for insert
  with check (
    exists (
      select 1
      from public.users u
      where u.id = auth.uid()
        and u.role in ('verified_bar', 'verified_frat', 'admin')
    )
  );
