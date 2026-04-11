-- Partytown core schema (sync with supabase/types.ts)
-- Apply in Supabase SQL Editor or via CLI migrations.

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
drop policy if exists "users_select_own" on public.users;
create policy "users_select_own"
  on public.users for select
  using (auth.uid() = id);

-- Events: public read for campus feed
drop policy if exists "events_select_all" on public.events;
create policy "events_select_all"
  on public.events for select
  using (true);

-- Events: venue roles may create
drop policy if exists "events_insert_venue_roles" on public.events;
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

-- Events: creators with venue roles may update their own rows
drop policy if exists "events_update_own_venue" on public.events;
create policy "events_update_own_venue"
  on public.events for update
  using (
    created_by = auth.uid()
    and exists (
      select 1
      from public.users u
      where u.id = auth.uid()
        and u.role in ('verified_bar', 'verified_frat', 'admin')
    )
  )
  with check (
    created_by = auth.uid()
    and exists (
      select 1
      from public.users u
      where u.id = auth.uid()
        and u.role in ('verified_bar', 'verified_frat', 'admin')
    )
  );

-- Events: creators with venue roles may delete their own rows
drop policy if exists "events_delete_own_venue" on public.events;
create policy "events_delete_own_venue"
  on public.events for delete
  using (
    created_by = auth.uid()
    and exists (
      select 1
      from public.users u
      where u.id = auth.uid()
        and u.role in ('verified_bar', 'verified_frat', 'admin')
    )
  );

-- ---------------------------------------------------------------------------
-- Auto-create public.users when a new auth.users row is inserted (signup).
-- Runs with definer rights so RLS does not block the insert.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, role)
  values (new.id, 'student')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
-- PostgreSQL 14+ supports EXECUTE FUNCTION; use EXECUTE PROCEDURE on older versions if needed.
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
