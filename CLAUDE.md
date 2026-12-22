# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Partytown is a college campus social connectivity app with three parts:
- **`apps/web`** — Next.js 16 web app (TypeScript, Tailwind CSS v4)
- **`apps/mobile`** — Expo/React Native mobile app (TypeScript)
- **`supabase/`** — Supabase backend (schema and generated types)

There is no monorepo tooling (no Turborepo/Nx). Each app is managed independently with its own `package.json`.

## Commands

### Web (`apps/web`)
```bash
npm run dev       # Start dev server
npm run build     # Production build
npm run lint      # ESLint
```

### Mobile (`apps/mobile`)
```bash
npm start         # Start Expo dev server
npm run ios       # Run on iOS simulator
npm run android   # Run on Android emulator
```

## Important: Next.js 16

`apps/web` uses **Next.js 16**, which has breaking changes from prior versions. APIs, conventions, and file structure may differ from training data. Before writing any Next.js code, check `node_modules/next/dist/docs/` for the current documentation. Heed deprecation notices.

## Backend

Supabase is the backend. The **authoritative schema** for the current app is in `supabase/migrations/` (for example `20260410020359_initial_schema.sql`). Generated TypeScript types live in `supabase/types.ts` (and `packages/types/` where referenced by the web app). Keep these in sync when modifying the database.

---

## Local development (web): env, sign-in, route map, demo data

### 1. Supabase project

1. Create a project at [supabase.com](https://supabase.com) (or use an existing dev project).
2. Open **SQL** → **New query**, paste and **Run** each file in `supabase/migrations/` in filename order (`20260410020359_initial_schema.sql`, then `20261212000000_lock_privileged_columns.sql`) (creates `profiles`, `organizations`, `events`, RLS, and the `handle_new_user` trigger).

### 2. Web environment (`apps/web`)

```bash
cd apps/web
cp .env.example .env.local
```

Set in `.env.local`:

- `NEXT_PUBLIC_SUPABASE_URL` — **Project Settings → API → Project URL**
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — **Project Settings → API → anon public** key

In **Authentication → URL configuration**:

- **Site URL:** `http://localhost:3000`
- **Redirect URLs:** include `http://localhost:3000/auth/callback`

For the fastest loop locally, under **Authentication → Providers → Email**, you can **disable “Confirm email”** so sign-up logs you in immediately (re-enable for production).

### 3. Run the web app

```bash
cd apps/web
npm install
npm run dev
```

Open **http://localhost:3000**. Middleware sends `/` to **`/login`** (signed out) or **`/dashboard`** (signed in).

### 4. Exact sign-in / sign-up steps (no shared password in repo)

There is **no** checked-in username or password. You choose them when you register.

**Recommended demo account (works with the seed script):**

| Field | Value |
|--------|--------|
| Email | `demo@partytown.test` |
| Password | `DemoTest123!` (or any password that satisfies your Supabase project’s minimum rules) |

Steps:

1. Go to **http://localhost:3000/signup**.
2. Enter the email and password above → submit (**Sign up**).
3. If email confirmation is **off**, you are redirected to **`/dashboard`**. If it is **on**, confirm the email from the inbox (or use Supabase **Authentication → Users** to confirm manually), then open **http://localhost:3000/login** and sign in.

Signing up creates **`auth.users`** and a **`public.profiles`** row automatically (trigger in the migration).

### 5. Populate fake feed data (SQL seed)

After the demo user exists, in Supabase **SQL → New query**, run the full contents of:

**`supabase/seed_dev_data.sql`**

That script is **idempotent** for the demo org name: it removes old seed rows, inserts one **verified** organization (`Campus Pub (Demo Seed)`), and three **published** events. Reload **`/dashboard`** to see them; open an event row to hit **`/events/[id]`**.

### 6. App route map (walkthrough)

Use this as a navigation checklist:

```mermaid
flowchart LR
  A["/"] --> B["/login or /dashboard"]
  B --> C["/signup"]
  B --> D["/dashboard"]
  D --> E["/events/create"]
  D --> F["/events/id"]
  D --> G["/messages"]
```

| Route | What you do |
|--------|--------------|
| **`/`** | Redirects to `/login` or `/dashboard` depending on session. |
| **`/signup`** | Create the `demo@partytown.test` account (or any email). |
| **`/login`** | Sign in with the same email/password. |
| **`/dashboard`** | Campus feed: published events (after seed), **+ Create** if you have a verified org. |
| **`/events/create`** | Create a new event (requires **verified** org — included in the seed). |
| **`/events/[id]`** | Event detail (click a card on the dashboard). |
| **`/messages`** | Messages UI (stub / work in progress). |

After seeding: **Dashboard** → click an event → **detail** → use **+ Create** to add another event and see it on the feed.

### 7. Mobile (`apps/mobile`)

```bash
cd apps/mobile
cp .env.example .env
# Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY (same project as web)
npm install
npm start
```

Use the **same** Supabase project and the same demo credentials if you test on device/simulator.

## Shared agent instructions

@AGENTS.md
