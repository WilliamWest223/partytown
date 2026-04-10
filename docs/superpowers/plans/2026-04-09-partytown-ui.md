# Partytown UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build all screens for Partytown across web (Next.js 16) and mobile (Expo 54 + Expo Router), with a polished black/red/white consumer aesthetic and role-aware navigation.

**Architecture:** Web uses Next.js App Router with route groups `(auth)` and `(app)`, server components for data fetching, client components for forms. Mobile migrates from bare App.tsx to Expo Router with `(auth)` and `(tabs)` groups gated by session state. Both platforms read types from `supabase/types.ts` and call `get_my_role()` for role-aware UI.

**Tech Stack:** Next.js 16, React 19, Tailwind v4, @supabase/ssr, Expo SDK 54, Expo Router ~4.x, @supabase/supabase-js, @expo/vector-icons

---

## File Map

### Web — create
- `apps/web/app/(auth)/layout.tsx` — centered card shell, no nav
- `apps/web/app/(auth)/login/page.tsx` — email+password login form (client)
- `apps/web/app/(auth)/signup/page.tsx` — email+password signup form (client)
- `apps/web/app/(app)/layout.tsx` — top nav bar with role-aware links
- `apps/web/app/(app)/dashboard/page.tsx` — events feed (server)
- `apps/web/app/(app)/events/[id]/page.tsx` — event detail (server)
- `apps/web/app/(app)/events/create/page.tsx` — create event form (client, verified only)
- `apps/web/app/(app)/messages/page.tsx` — messages list (client, verified only)
- `apps/web/lib/supabaseBrowserClient.ts` — browser-side Supabase client for client components

### Web — modify
- `apps/web/app/globals.css` — replace tokens with Partytown design system
- `apps/web/app/layout.tsx` — update metadata title
- `apps/web/middleware.ts` — protect all `(app)` routes, not just /dashboard
- `apps/web/app/actions.ts` — add `signup` server action

### Mobile — create
- `apps/mobile/app/_layout.tsx` — root layout: AuthProvider + session-based redirect
- `apps/mobile/app/(auth)/_layout.tsx` — stack layout for auth screens
- `apps/mobile/app/(auth)/login.tsx` — login screen
- `apps/mobile/app/(auth)/signup.tsx` — signup screen
- `apps/mobile/app/(tabs)/_layout.tsx` — tab bar, role-aware tab visibility
- `apps/mobile/app/(tabs)/index.tsx` — events feed
- `apps/mobile/app/(tabs)/events/[id].tsx` — event detail
- `apps/mobile/app/(tabs)/create.tsx` — create event form
- `apps/mobile/app/(tabs)/messages.tsx` — messages list
- `apps/mobile/app/(tabs)/profile.tsx` — profile + logout
- `apps/mobile/lib/useRole.ts` — hook: fetches current user role via RPC

### Mobile — modify
- `apps/mobile/package.json` — add expo-router + deps, change `main`
- `apps/mobile/app.json` — add scheme, expo-router plugin, dark splash

### Mobile — delete
- `apps/mobile/App.tsx` — replaced by expo-router/entry
- `apps/mobile/index.ts` — replaced by expo-router/entry

---

## Task 1: Web — Design tokens

**Files:**
- Modify: `apps/web/app/globals.css`
- Modify: `apps/web/app/layout.tsx`

- [ ] **Replace globals.css with Partytown design tokens**

```css
@import "tailwindcss";

:root {
  --background: #000000;
  --surface: #111111;
  --surface-2: #1a1a1a;
  --accent: #dc2626;
  --accent-hover: #b91c1c;
  --text: #ffffff;
  --text-muted: #9ca3af;
  --border: #2a2a2a;
}

@theme inline {
  --color-background: var(--background);
  --color-surface: var(--surface);
  --color-surface-2: var(--surface-2);
  --color-accent: var(--accent);
  --color-accent-hover: var(--accent-hover);
  --color-text: var(--text);
  --color-text-muted: var(--text-muted);
  --color-border: var(--border);
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
}

body {
  background: var(--background);
  color: var(--text);
  font-family: var(--font-sans), Arial, Helvetica, sans-serif;
}

.text-outlined {
  -webkit-text-stroke: 1.5px #000000;
  text-stroke: 1.5px #000000;
  paint-order: stroke fill;
}
```

- [ ] **Update root layout metadata**

In `apps/web/app/layout.tsx`, change:
```tsx
export const metadata: Metadata = {
  title: "Partytown",
  description: "Your campus social scene",
};
```

- [ ] **Verify build**

```bash
cd apps/web && npm run lint 2>&1 | head -20
```
Expected: no errors.

- [ ] **Commit**
```bash
git add apps/web/app/globals.css apps/web/app/layout.tsx
git commit -m "feat: add Partytown design tokens to web"
```

---

## Task 2: Web — Auth layout + login page

**Files:**
- Create: `apps/web/app/(auth)/layout.tsx`
- Create: `apps/web/app/(auth)/login/page.tsx`
- Modify: `apps/web/app/actions.ts`

- [ ] **Create auth layout**

`apps/web/app/(auth)/layout.tsx`:
```tsx
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <h1 className="text-6xl font-black tracking-tighter text-outlined">
            PARTY<span className="text-accent">TOWN</span>
          </h1>
          <p className="text-text-muted mt-2 text-sm tracking-widest uppercase">Your campus social scene</p>
        </div>
        <div className="bg-surface border border-border rounded-xl p-8">
          {children}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Create login page**

`apps/web/app/(auth)/login/page.tsx`:
```tsx
'use client'

import { login } from '../../actions'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

function LoginForm() {
  const searchParams = useSearchParams()
  const message = searchParams.get('message')

  return (
    <form action={login} className="flex flex-col gap-4">
      <div>
        <label className="block text-sm font-medium text-text-muted mb-1">Email</label>
        <input
          name="email"
          type="email"
          required
          className="w-full bg-surface-2 border border-border rounded-lg px-4 py-3 text-text placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
          placeholder="you@university.edu"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-text-muted mb-1">Password</label>
        <input
          name="password"
          type="password"
          required
          className="w-full bg-surface-2 border border-border rounded-lg px-4 py-3 text-text placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
          placeholder="••••••••"
        />
      </div>
      {message && (
        <p className="text-sm text-accent bg-accent/10 border border-accent/20 rounded-lg px-4 py-3">
          {message}
        </p>
      )}
      <button
        type="submit"
        className="w-full bg-accent hover:bg-accent-hover text-white font-bold py-3 rounded-lg transition-colors mt-2"
      >
        Sign In
      </button>
      <p className="text-center text-text-muted text-sm">
        No account?{' '}
        <Link href="/signup" className="text-accent hover:underline">
          Sign up
        </Link>
      </p>
    </form>
  )
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  )
}
```

- [ ] **Update middleware to redirect / to /login and protect all (app) routes**

Replace `apps/web/middleware.ts`:
```ts
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { Database } from '../../supabase/types'

const PROTECTED_PREFIXES = ['/dashboard', '/events', '/messages']

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value)
            supabaseResponse.cookies.set(name, value, options)
          })
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const { pathname } = request.nextUrl

  const isProtected = PROTECTED_PREFIXES.some(p => pathname.startsWith(p))

  if (!user && isProtected) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  if (user && (pathname === '/login' || pathname === '/signup')) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  if (pathname === '/') {
    const url = request.nextUrl.clone()
    url.pathname = user ? '/dashboard' : '/login'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
```

- [ ] **Verify TypeScript**
```bash
cd apps/web && npx tsc --noEmit 2>&1 | head -20
```
Expected: no errors.

- [ ] **Commit**
```bash
git add apps/web/app/'(auth)' apps/web/middleware.ts
git commit -m "feat: add web auth layout and login page"
```

---

## Task 3: Web — Signup page + action

**Files:**
- Create: `apps/web/app/(auth)/signup/page.tsx`
- Modify: `apps/web/app/actions.ts`

- [ ] **Add signup server action to actions.ts**

Append to `apps/web/app/actions.ts`:
```ts
export async function signup(formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  const supabase = await createClient()

  const { data, error } = await supabase.auth.signUp({ email, password })

  if (error) {
    redirect(`/signup?message=${encodeURIComponent(error.message)}`)
  }

  if (data.user) {
    await supabase.from('users').insert({ id: data.user.id, email })
  }

  revalidatePath('/', 'layout')
  redirect('/dashboard')
}
```

- [ ] **Create signup page**

`apps/web/app/(auth)/signup/page.tsx`:
```tsx
'use client'

import { signup } from '../../actions'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

function SignupForm() {
  const searchParams = useSearchParams()
  const message = searchParams.get('message')

  return (
    <form action={signup} className="flex flex-col gap-4">
      <div>
        <label className="block text-sm font-medium text-text-muted mb-1">Email</label>
        <input
          name="email"
          type="email"
          required
          className="w-full bg-surface-2 border border-border rounded-lg px-4 py-3 text-text placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
          placeholder="you@university.edu"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-text-muted mb-1">Password</label>
        <input
          name="password"
          type="password"
          required
          minLength={6}
          className="w-full bg-surface-2 border border-border rounded-lg px-4 py-3 text-text placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
          placeholder="min 6 characters"
        />
      </div>
      {message && (
        <p className="text-sm text-accent bg-accent/10 border border-accent/20 rounded-lg px-4 py-3">
          {message}
        </p>
      )}
      <button
        type="submit"
        className="w-full bg-accent hover:bg-accent-hover text-white font-bold py-3 rounded-lg transition-colors mt-2"
      >
        Create Account
      </button>
      <p className="text-center text-text-muted text-sm">
        Already have an account?{' '}
        <Link href="/login" className="text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  )
}

export default function SignupPage() {
  return (
    <Suspense>
      <SignupForm />
    </Suspense>
  )
}
```

- [ ] **Verify TypeScript**
```bash
cd apps/web && npx tsc --noEmit 2>&1 | head -20
```

- [ ] **Commit**
```bash
git add apps/web/app/'(auth)'/signup apps/web/app/actions.ts
git commit -m "feat: add signup page and server action"
```

---

## Task 4: Web — App layout + nav bar

**Files:**
- Create: `apps/web/app/(app)/layout.tsx`
- Create: `apps/web/lib/supabaseBrowserClient.ts`

- [ ] **Create browser Supabase client**

`apps/web/lib/supabaseBrowserClient.ts`:
```ts
import { createBrowserClient } from '@supabase/ssr'
import { Database } from '../../../supabase/types'

export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

- [ ] **Create app layout with role-aware nav**

`apps/web/app/(app)/layout.tsx`:
```tsx
import { createClient } from '../lib/supabaseClient'
import { logout } from '../actions'
import Link from 'next/link'
import { redirect } from 'next/navigation'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: role } = await supabase.rpc('get_my_role')
  const isVerified = role === 'verified_bar' || role === 'verified_frat' || role === 'admin'

  return (
    <div className="min-h-screen bg-background text-text">
      <nav className="border-b border-border bg-surface sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/dashboard" className="text-2xl font-black tracking-tighter text-outlined">
            PARTY<span className="text-accent">TOWN</span>
          </Link>
          <div className="flex items-center gap-6 text-sm font-medium">
            <Link href="/dashboard" className="text-text-muted hover:text-text transition-colors">
              Feed
            </Link>
            {isVerified && (
              <>
                <Link href="/messages" className="text-text-muted hover:text-text transition-colors">
                  Messages
                </Link>
                <Link
                  href="/events/create"
                  className="bg-accent hover:bg-accent-hover text-white px-4 py-1.5 rounded-full text-sm font-semibold transition-colors"
                >
                  + Event
                </Link>
              </>
            )}
            <form action={logout}>
              <button
                type="submit"
                className="text-text-muted hover:text-text transition-colors"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </nav>
      <main className="max-w-6xl mx-auto px-4 py-8">
        {children}
      </main>
    </div>
  )
}
```

- [ ] **Verify TypeScript**
```bash
cd apps/web && npx tsc --noEmit 2>&1 | head -20
```

- [ ] **Commit**
```bash
git add apps/web/app/'(app)'/layout.tsx apps/web/lib/supabaseBrowserClient.ts
git commit -m "feat: add web app layout with role-aware nav"
```

---

## Task 5: Web — Events feed (dashboard)

**Files:**
- Create: `apps/web/app/(app)/dashboard/page.tsx`

- [ ] **Create dashboard page**

`apps/web/app/(app)/dashboard/page.tsx`:
```tsx
import { createClient } from '../../lib/supabaseClient'
import Link from 'next/link'

export default async function DashboardPage() {
  const supabase = await createClient()

  const { data: events } = await supabase
    .from('events')
    .select('id, title, description, location, event_date, creator_id')
    .order('event_date', { ascending: true })

  const now = new Date().toISOString()
  const upcoming = events?.filter(e => e.event_date >= now) ?? []
  const past = events?.filter(e => e.event_date < now) ?? []

  return (
    <div>
      <h2 className="text-4xl font-black tracking-tight text-outlined mb-8">
        UPCOMING <span className="text-accent">EVENTS</span>
      </h2>

      {upcoming.length === 0 && (
        <p className="text-text-muted">No upcoming events. Check back soon.</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {upcoming.map(event => (
          <EventCard key={event.id} event={event} />
        ))}
      </div>

      {past.length > 0 && (
        <>
          <h3 className="text-2xl font-bold text-text-muted mt-12 mb-4">Past Events</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 opacity-60">
            {past.map(event => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function EventCard({ event }: {
  event: {
    id: string
    title: string
    description: string | null
    location: string | null
    event_date: string
  }
}) {
  const date = new Date(event.event_date)
  const formatted = date.toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit',
  })

  return (
    <Link href={`/events/${event.id}`}>
      <div className="bg-surface border border-border rounded-xl p-5 hover:border-accent transition-colors group cursor-pointer h-full flex flex-col">
        <div className="w-8 h-1 bg-accent rounded-full mb-4" />
        <h3 className="text-lg font-bold text-text group-hover:text-accent transition-colors line-clamp-2 mb-2">
          {event.title}
        </h3>
        {event.description && (
          <p className="text-text-muted text-sm line-clamp-2 mb-4 flex-1">
            {event.description}
          </p>
        )}
        <div className="mt-auto space-y-1">
          <p className="text-xs text-accent font-medium">{formatted}</p>
          {event.location && (
            <p className="text-xs text-text-muted">📍 {event.location}</p>
          )}
        </div>
      </div>
    </Link>
  )
}
```

- [ ] **Verify TypeScript**
```bash
cd apps/web && npx tsc --noEmit 2>&1 | head -20
```

- [ ] **Commit**
```bash
git add apps/web/app/'(app)'/dashboard
git commit -m "feat: add events feed dashboard"
```

---

## Task 6: Web — Event detail page

**Files:**
- Create: `apps/web/app/(app)/events/[id]/page.tsx`

- [ ] **Create event detail page**

`apps/web/app/(app)/events/[id]/page.tsx`:
```tsx
import { createClient } from '../../../lib/supabaseClient'
import Link from 'next/link'
import { notFound } from 'next/navigation'

export default async function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: event } = await supabase
    .from('events')
    .select('*, users(email)')
    .eq('id', id)
    .single()

  if (!event) notFound()

  const date = new Date(event.event_date)
  const formatted = date.toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: 'numeric', minute: '2-digit',
  })

  return (
    <div className="max-w-2xl mx-auto">
      <Link href="/dashboard" className="text-text-muted hover:text-text text-sm mb-6 inline-flex items-center gap-1 transition-colors">
        ← Back to Feed
      </Link>

      <div className="mt-4">
        <div className="w-12 h-1.5 bg-accent rounded-full mb-6" />
        <h1 className="text-5xl font-black tracking-tight text-outlined leading-tight mb-4">
          {event.title}
        </h1>

        <div className="flex flex-wrap gap-3 mb-8">
          <span className="bg-surface border border-border rounded-full px-4 py-1.5 text-sm text-accent font-medium">
            {formatted}
          </span>
          {event.location && (
            <span className="bg-surface border border-border rounded-full px-4 py-1.5 text-sm text-text-muted">
              📍 {event.location}
            </span>
          )}
        </div>

        {event.description && (
          <div className="bg-surface border border-border rounded-xl p-6">
            <p className="text-text leading-relaxed whitespace-pre-wrap">{event.description}</p>
          </div>
        )}

        <p className="text-text-muted text-xs mt-6">
          Posted by {(event.users as { email: string } | null)?.email ?? 'unknown'}
        </p>
      </div>
    </div>
  )
}
```

- [ ] **Verify TypeScript**
```bash
cd apps/web && npx tsc --noEmit 2>&1 | head -20
```

- [ ] **Commit**
```bash
git add apps/web/app/'(app)'/events
git commit -m "feat: add event detail page"
```

---

## Task 7: Web — Create event page

**Files:**
- Create: `apps/web/app/(app)/events/create/page.tsx`
- Modify: `apps/web/app/actions.ts`

- [ ] **Add createEvent server action**

Append to `apps/web/app/actions.ts`:
```ts
export async function createEvent(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: role } = await supabase.rpc('get_my_role')
  if (role !== 'verified_bar' && role !== 'verified_frat' && role !== 'admin') {
    redirect('/dashboard')
  }

  const title = formData.get('title') as string
  const description = formData.get('description') as string
  const location = formData.get('location') as string
  const event_date = formData.get('event_date') as string

  const { data: event, error } = await supabase
    .from('events')
    .insert({ creator_id: user.id, title, description, location, event_date })
    .select('id')
    .single()

  if (error) redirect(`/events/create?message=${encodeURIComponent(error.message)}`)

  revalidatePath('/dashboard')
  redirect(`/events/${event.id}`)
}
```

- [ ] **Create create event page**

`apps/web/app/(app)/events/create/page.tsx`:
```tsx
'use client'

import { createEvent } from '../../../actions'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

function CreateEventForm() {
  const searchParams = useSearchParams()
  const message = searchParams.get('message')

  return (
    <div className="max-w-2xl mx-auto">
      <Link href="/dashboard" className="text-text-muted hover:text-text text-sm mb-6 inline-flex items-center gap-1 transition-colors">
        ← Back to Feed
      </Link>
      <div className="mt-4">
        <div className="w-12 h-1.5 bg-accent rounded-full mb-6" />
        <h1 className="text-4xl font-black tracking-tight text-outlined mb-8">
          CREATE <span className="text-accent">EVENT</span>
        </h1>
        <form action={createEvent} className="flex flex-col gap-5">
          <div>
            <label className="block text-sm font-medium text-text-muted mb-1">Event Name *</label>
            <input
              name="title"
              type="text"
              required
              className="w-full bg-surface border border-border rounded-lg px-4 py-3 text-text placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
              placeholder="Sigma Spring Kickoff"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-muted mb-1">Date & Time *</label>
            <input
              name="event_date"
              type="datetime-local"
              required
              className="w-full bg-surface border border-border rounded-lg px-4 py-3 text-text focus:outline-none focus:border-accent transition-colors [color-scheme:dark]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-muted mb-1">Location</label>
            <input
              name="location"
              type="text"
              className="w-full bg-surface border border-border rounded-lg px-4 py-3 text-text placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
              placeholder="123 Greek Row"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-muted mb-1">Description</label>
            <textarea
              name="description"
              rows={4}
              className="w-full bg-surface border border-border rounded-lg px-4 py-3 text-text placeholder-text-muted focus:outline-none focus:border-accent transition-colors resize-none"
              placeholder="Tell everyone what to expect..."
            />
          </div>
          {message && (
            <p className="text-sm text-accent bg-accent/10 border border-accent/20 rounded-lg px-4 py-3">
              {message}
            </p>
          )}
          <button
            type="submit"
            className="w-full bg-accent hover:bg-accent-hover text-white font-bold py-3 rounded-lg transition-colors mt-2"
          >
            Post Event
          </button>
        </form>
      </div>
    </div>
  )
}

export default function CreateEventPage() {
  return <Suspense><CreateEventForm /></Suspense>
}
```

- [ ] **Verify TypeScript**
```bash
cd apps/web && npx tsc --noEmit 2>&1 | head -20
```

- [ ] **Commit**
```bash
git add apps/web/app/'(app)'/events/create apps/web/app/actions.ts
git commit -m "feat: add create event page and server action"
```

---

## Task 8: Web — Messages page

**Files:**
- Create: `apps/web/app/(app)/messages/page.tsx`
- Modify: `apps/web/app/actions.ts`

- [ ] **Add sendMessage server action**

Append to `apps/web/app/actions.ts`:
```ts
export async function sendMessage(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const receiver_id = formData.get('receiver_id') as string
  const content = formData.get('content') as string

  await supabase.from('messages').insert({ sender_id: user.id, receiver_id, content })
  revalidatePath('/messages')
}
```

- [ ] **Create messages page**

`apps/web/app/(app)/messages/page.tsx`:
```tsx
import { createClient } from '../../lib/supabaseClient'
import { redirect } from 'next/navigation'
import { sendMessage } from '../../actions'

export default async function MessagesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: role } = await supabase.rpc('get_my_role')
  const isVerified = role === 'verified_bar' || role === 'verified_frat' || role === 'admin'
  if (!isVerified) redirect('/dashboard')

  const { data: messages } = await supabase
    .from('messages')
    .select('*, sender:users!messages_sender_id_fkey(email), receiver:users!messages_receiver_id_fkey(email)')
    .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
    .order('created_at', { ascending: false })

  const { data: verifiedUsers } = await supabase
    .from('users')
    .select('id, email')
    .in('role', ['verified_bar', 'verified_frat', 'admin'])
    .neq('id', user.id)

  return (
    <div className="max-w-2xl mx-auto">
      <div className="w-12 h-1.5 bg-accent rounded-full mb-6" />
      <h1 className="text-4xl font-black tracking-tight text-outlined mb-8">
        MESS<span className="text-accent">AGES</span>
      </h1>

      <form action={sendMessage} className="bg-surface border border-border rounded-xl p-5 mb-8 flex flex-col gap-4">
        <select
          name="receiver_id"
          required
          className="w-full bg-surface-2 border border-border rounded-lg px-4 py-3 text-text focus:outline-none focus:border-accent transition-colors"
        >
          <option value="">Send to...</option>
          {verifiedUsers?.map(u => (
            <option key={u.id} value={u.id}>{u.email}</option>
          ))}
        </select>
        <div className="flex gap-3">
          <input
            name="content"
            type="text"
            required
            placeholder="Type a message..."
            className="flex-1 bg-surface-2 border border-border rounded-lg px-4 py-3 text-text placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
          />
          <button
            type="submit"
            className="bg-accent hover:bg-accent-hover text-white font-bold px-6 rounded-lg transition-colors"
          >
            Send
          </button>
        </div>
      </form>

      <div className="flex flex-col gap-3">
        {messages?.map(msg => {
          const isMine = msg.sender_id === user.id
          const sender = (msg.sender as { email: string } | null)?.email ?? 'unknown'
          const receiver = (msg.receiver as { email: string } | null)?.email ?? 'unknown'
          return (
            <div
              key={msg.id}
              className={`p-4 rounded-xl border ${isMine ? 'bg-accent/10 border-accent/30 ml-8' : 'bg-surface border-border mr-8'}`}
            >
              <p className="text-xs text-text-muted mb-1">
                {isMine ? `You → ${receiver}` : `${sender} → You`}
              </p>
              <p className="text-text">{msg.content}</p>
            </div>
          )
        })}
        {(!messages || messages.length === 0) && (
          <p className="text-text-muted text-center py-8">No messages yet.</p>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Verify TypeScript**
```bash
cd apps/web && npx tsc --noEmit 2>&1 | head -20
```

- [ ] **Commit**
```bash
git add apps/web/app/'(app)'/messages apps/web/app/actions.ts
git commit -m "feat: add messages page"
```

---

## Task 9: Mobile — Install Expo Router and configure

**Files:**
- Modify: `apps/mobile/package.json`
- Modify: `apps/mobile/app.json`
- Delete: `apps/mobile/App.tsx`, `apps/mobile/index.ts`

- [ ] **Install Expo Router and required dependencies**
```bash
cd apps/mobile && npx expo install expo-router react-native-safe-area-context react-native-screens expo-constants expo-linking expo-splash-screen 2>&1 | tail -10
```
Expected: packages installed, no peer dep errors.

- [ ] **Update package.json main field**

In `apps/mobile/package.json`, change `"main": "index.ts"` to:
```json
"main": "expo-router/entry"
```

- [ ] **Update app.json**

Replace `apps/mobile/app.json` with:
```json
{
  "expo": {
    "name": "Partytown",
    "slug": "partytown",
    "scheme": "partytown",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/icon.png",
    "userInterfaceStyle": "dark",
    "newArchEnabled": true,
    "splash": {
      "image": "./assets/splash-icon.png",
      "resizeMode": "contain",
      "backgroundColor": "#000000"
    },
    "ios": {
      "supportsTablet": true,
      "bundleIdentifier": "com.partytown.app"
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#000000"
      },
      "package": "com.partytown.app",
      "edgeToEdgeEnabled": true
    },
    "web": {
      "bundler": "metro",
      "favicon": "./assets/favicon.png"
    },
    "plugins": ["expo-router"],
    "experiments": {
      "typedRoutes": true
    }
  }
}
```

- [ ] **Delete old entry files**
```bash
rm apps/mobile/App.tsx apps/mobile/index.ts
```

- [ ] **Verify Expo starts without error**
```bash
cd apps/mobile && npm start -- --clear 2>&1 | head -20
```
Expected: Metro starts, no module resolution errors for expo-router.

- [ ] **Commit**
```bash
git add apps/mobile/package.json apps/mobile/app.json
git rm apps/mobile/App.tsx apps/mobile/index.ts
git commit -m "feat: migrate mobile to Expo Router"
```

---

## Task 10: Mobile — Root layout + auth gate

**Files:**
- Create: `apps/mobile/app/_layout.tsx`
- Create: `apps/mobile/lib/useRole.ts`

- [ ] **Create useRole hook**

`apps/mobile/lib/useRole.ts`:
```ts
import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import { useAuth } from './AuthContext'

type Role = 'admin' | 'student' | 'verified_bar' | 'verified_frat' | null

export function useRole(): { role: Role; isLoading: boolean } {
  const { session } = useAuth()
  const [role, setRole] = useState<Role>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!session) {
      setRole(null)
      setIsLoading(false)
      return
    }
    supabase.rpc('get_my_role').then(({ data }) => {
      setRole(data as Role)
      setIsLoading(false)
    })
  }, [session])

  return { role, isLoading }
}
```

- [ ] **Create root layout with auth gate**

`apps/mobile/app/_layout.tsx`:
```tsx
import { Slot, useRouter, useSegments } from 'expo-router'
import { useEffect } from 'react'
import { AuthProvider, useAuth } from '../lib/AuthContext'

function RootLayoutNav() {
  const { session, isLoading } = useAuth()
  const segments = useSegments()
  const router = useRouter()

  useEffect(() => {
    if (isLoading) return

    const inAuthGroup = segments[0] === '(auth)'

    if (!session && !inAuthGroup) {
      router.replace('/(auth)/login')
    } else if (session && inAuthGroup) {
      router.replace('/(tabs)')
    }
  }, [session, isLoading, segments])

  return <Slot />
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  )
}
```

- [ ] **Commit**
```bash
git add apps/mobile/app/_layout.tsx apps/mobile/lib/useRole.ts
git commit -m "feat: add mobile root layout with auth gate"
```

---

## Task 11: Mobile — Auth screens

**Files:**
- Create: `apps/mobile/app/(auth)/_layout.tsx`
- Create: `apps/mobile/app/(auth)/login.tsx`
- Create: `apps/mobile/app/(auth)/signup.tsx`

- [ ] **Create auth stack layout**

`apps/mobile/app/(auth)/_layout.tsx`:
```tsx
import { Stack } from 'expo-router'

export default function AuthLayout() {
  return (
    <Stack screenOptions={{
      headerShown: false,
      contentStyle: { backgroundColor: '#000000' },
    }} />
  )
}
```

- [ ] **Create login screen**

`apps/mobile/app/(auth)/login.tsx`:
```tsx
import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native'
import { Link } from 'expo-router'
import { supabase } from '../../lib/supabaseClient'

export default function LoginScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin() {
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) Alert.alert('Error', error.message)
    setLoading(false)
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <View style={styles.inner}>
        <Text style={styles.logo}>PARTY<Text style={styles.logoAccent}>TOWN</Text></Text>
        <Text style={styles.subtitle}>YOUR CAMPUS SOCIAL SCENE</Text>

        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="you@university.edu"
            placeholderTextColor="#9CA3AF"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor="#9CA3AF"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={loading}
          >
            <Text style={styles.buttonText}>{loading ? 'Signing in...' : 'Sign In'}</Text>
          </TouchableOpacity>
          <Link href="/(auth)/signup" asChild>
            <TouchableOpacity style={styles.linkButton}>
              <Text style={styles.linkText}>No account? <Text style={styles.linkAccent}>Sign up</Text></Text>
            </TouchableOpacity>
          </Link>
        </View>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  inner: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  logo: { fontSize: 56, fontWeight: '900', color: '#fff', textAlign: 'center', letterSpacing: -2, textShadowColor: '#000', textShadowOffset: { width: 1, height: 1 }, textShadowRadius: 2 },
  logoAccent: { color: '#DC2626' },
  subtitle: { color: '#9CA3AF', textAlign: 'center', fontSize: 11, letterSpacing: 3, marginTop: 4, marginBottom: 40 },
  form: { gap: 12 },
  input: { backgroundColor: '#111', borderWidth: 1, borderColor: '#2A2A2A', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, color: '#fff', fontSize: 16 },
  button: { backgroundColor: '#DC2626', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  linkButton: { alignItems: 'center', paddingVertical: 8 },
  linkText: { color: '#9CA3AF', fontSize: 14 },
  linkAccent: { color: '#DC2626' },
})
```

- [ ] **Create signup screen**

`apps/mobile/app/(auth)/signup.tsx`:
```tsx
import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native'
import { Link } from 'expo-router'
import { supabase } from '../../lib/supabaseClient'

export default function SignupScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSignup() {
    setLoading(true)
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) {
      Alert.alert('Error', error.message)
    } else if (data.user) {
      await supabase.from('users').insert({ id: data.user.id, email })
    }
    setLoading(false)
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <View style={styles.inner}>
        <Text style={styles.logo}>PARTY<Text style={styles.logoAccent}>TOWN</Text></Text>
        <Text style={styles.subtitle}>CREATE YOUR ACCOUNT</Text>

        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="you@university.edu"
            placeholderTextColor="#9CA3AF"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <TextInput
            style={styles.input}
            placeholder="Password (min 6 chars)"
            placeholderTextColor="#9CA3AF"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleSignup}
            disabled={loading}
          >
            <Text style={styles.buttonText}>{loading ? 'Creating account...' : 'Create Account'}</Text>
          </TouchableOpacity>
          <Link href="/(auth)/login" asChild>
            <TouchableOpacity style={styles.linkButton}>
              <Text style={styles.linkText}>Already have an account? <Text style={styles.linkAccent}>Sign in</Text></Text>
            </TouchableOpacity>
          </Link>
        </View>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  inner: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  logo: { fontSize: 56, fontWeight: '900', color: '#fff', textAlign: 'center', letterSpacing: -2, textShadowColor: '#000', textShadowOffset: { width: 1, height: 1 }, textShadowRadius: 2 },
  logoAccent: { color: '#DC2626' },
  subtitle: { color: '#9CA3AF', textAlign: 'center', fontSize: 11, letterSpacing: 3, marginTop: 4, marginBottom: 40 },
  form: { gap: 12 },
  input: { backgroundColor: '#111', borderWidth: 1, borderColor: '#2A2A2A', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, color: '#fff', fontSize: 16 },
  button: { backgroundColor: '#DC2626', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  linkButton: { alignItems: 'center', paddingVertical: 8 },
  linkText: { color: '#9CA3AF', fontSize: 14 },
  linkAccent: { color: '#DC2626' },
})
```

- [ ] **Commit**
```bash
git add apps/mobile/app/'(auth)'
git commit -m "feat: add mobile auth screens"
```

---

## Task 12: Mobile — Tab layout

**Files:**
- Create: `apps/mobile/app/(tabs)/_layout.tsx`

- [ ] **Create tab layout with role-aware visibility**

`apps/mobile/app/(tabs)/_layout.tsx`:
```tsx
import { Tabs } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useRole } from '../../lib/useRole'

export default function TabLayout() {
  const { role } = useRole()
  const isVerified = role === 'verified_bar' || role === 'verified_frat' || role === 'admin'

  return (
    <Tabs
      screenOptions={{
        tabBarStyle: { backgroundColor: '#000', borderTopColor: '#2A2A2A', borderTopWidth: 1 },
        tabBarActiveTintColor: '#DC2626',
        tabBarInactiveTintColor: '#9CA3AF',
        headerStyle: { backgroundColor: '#000' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '900', letterSpacing: -0.5 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Feed',
          tabBarIcon: ({ color, size }) => <Ionicons name="flame" size={size} color={color} />,
          headerTitle: 'PARTYTOWN',
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: 'Messages',
          href: isVerified ? '/(tabs)/messages' : null,
          tabBarIcon: ({ color, size }) => <Ionicons name="chatbubble" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: 'Create',
          href: isVerified ? '/(tabs)/create' : null,
          tabBarIcon: ({ color, size }) => <Ionicons name="add-circle" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} />,
        }}
      />
      <Tabs.Screen name="events/[id]" options={{ href: null }} />
    </Tabs>
  )
}
```

- [ ] **Commit**
```bash
git add apps/mobile/app/'(tabs)'/_layout.tsx
git commit -m "feat: add mobile tab layout with role-aware tabs"
```

---

## Task 13: Mobile — Feed + Event detail

**Files:**
- Create: `apps/mobile/app/(tabs)/index.tsx`
- Create: `apps/mobile/app/(tabs)/events/[id].tsx`

- [ ] **Create feed screen**

`apps/mobile/app/(tabs)/index.tsx`:
```tsx
import { useEffect, useState } from 'react'
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native'
import { useRouter } from 'expo-router'
import { supabase } from '../../lib/supabaseClient'
import type { Database } from '../../../../supabase/types'

type Event = Database['public']['Tables']['events']['Row']

const MemoizedEventCard = ({ item, onPress }: { item: Event; onPress: () => void }) => {
  const date = new Date(item.event_date)
  const formatted = date.toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  })
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.cardAccent} />
      <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
      {item.description && <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>}
      <Text style={styles.cardDate}>{formatted}</Text>
      {item.location && <Text style={styles.cardLocation}>📍 {item.location}</Text>}
    </TouchableOpacity>
  )
}

export default function FeedScreen() {
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    supabase
      .from('events')
      .select('*')
      .order('event_date', { ascending: true })
      .then(({ data }) => {
        setEvents(data ?? [])
        setLoading(false)
      })
  }, [])

  if (loading) {
    return <View style={styles.center}><ActivityIndicator color="#DC2626" /></View>
  }

  return (
    <FlatList
      data={events}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <MemoizedEventCard
          item={item}
          onPress={() => router.push(`/(tabs)/events/${item.id}`)}
        />
      )}
      contentContainerStyle={styles.list}
      ListEmptyComponent={<Text style={styles.empty}>No events yet.</Text>}
    />
  )
}

const styles = StyleSheet.create({
  center: { flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' },
  list: { padding: 16, gap: 12, backgroundColor: '#000' },
  card: { backgroundColor: '#111', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#2A2A2A' },
  cardAccent: { width: 32, height: 4, backgroundColor: '#DC2626', borderRadius: 99, marginBottom: 12 },
  cardTitle: { color: '#fff', fontSize: 18, fontWeight: '800', letterSpacing: -0.5, marginBottom: 6 },
  cardDesc: { color: '#9CA3AF', fontSize: 14, marginBottom: 10, lineHeight: 20 },
  cardDate: { color: '#DC2626', fontSize: 12, fontWeight: '600' },
  cardLocation: { color: '#9CA3AF', fontSize: 12, marginTop: 4 },
  empty: { color: '#9CA3AF', textAlign: 'center', marginTop: 48 },
})
```

- [ ] **Create event detail screen**

`apps/mobile/app/(tabs)/events/[id].tsx`:
```tsx
import { useEffect, useState } from 'react'
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { supabase } from '../../../lib/supabaseClient'
import type { Database } from '../../../../../supabase/types'

type Event = Database['public']['Tables']['events']['Row']

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [event, setEvent] = useState<Event | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    supabase
      .from('events')
      .select('*')
      .eq('id', id)
      .single()
      .then(({ data }) => {
        setEvent(data)
        setLoading(false)
      })
  }, [id])

  if (loading) return <View style={styles.center}><ActivityIndicator color="#DC2626" /></View>
  if (!event) return <View style={styles.center}><Text style={styles.error}>Event not found.</Text></View>

  const date = new Date(event.event_date)
  const formatted = date.toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: 'numeric', minute: '2-digit',
  })

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity onPress={() => router.back()} style={styles.back}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>
      <View style={styles.accent} />
      <Text style={styles.title}>{event.title}</Text>
      <View style={styles.pills}>
        <View style={styles.pill}><Text style={styles.pillDate}>{formatted}</Text></View>
        {event.location && <View style={styles.pillMuted}><Text style={styles.pillMutedText}>📍 {event.location}</Text></View>}
      </View>
      {event.description && (
        <View style={styles.descCard}>
          <Text style={styles.desc}>{event.description}</Text>
        </View>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  content: { padding: 24 },
  center: { flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' },
  error: { color: '#9CA3AF' },
  back: { marginBottom: 20 },
  backText: { color: '#9CA3AF', fontSize: 14 },
  accent: { width: 48, height: 6, backgroundColor: '#DC2626', borderRadius: 99, marginBottom: 16 },
  title: { color: '#fff', fontSize: 36, fontWeight: '900', letterSpacing: -1, marginBottom: 20, lineHeight: 40 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  pill: { backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: '#DC2626', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
  pillDate: { color: '#DC2626', fontSize: 12, fontWeight: '600' },
  pillMuted: { backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: '#2A2A2A', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
  pillMutedText: { color: '#9CA3AF', fontSize: 12 },
  descCard: { backgroundColor: '#111', borderRadius: 16, padding: 18, borderWidth: 1, borderColor: '#2A2A2A' },
  desc: { color: '#fff', fontSize: 15, lineHeight: 24 },
})
```

- [ ] **Commit**
```bash
git add apps/mobile/app/'(tabs)'/index.tsx apps/mobile/app/'(tabs)'/events
git commit -m "feat: add mobile feed and event detail screens"
```

---

## Task 14: Mobile — Create event + Messages

**Files:**
- Create: `apps/mobile/app/(tabs)/create.tsx`
- Create: `apps/mobile/app/(tabs)/messages.tsx`

- [ ] **Create the create event screen**

`apps/mobile/app/(tabs)/create.tsx`:
```tsx
import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView, Platform } from 'react-native'
import { useRouter } from 'expo-router'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../lib/AuthContext'

export default function CreateScreen() {
  const { session } = useAuth()
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [location, setLocation] = useState('')
  const [eventDate, setEventDate] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleCreate() {
    if (!title || !eventDate) return Alert.alert('Missing fields', 'Title and date are required.')
    if (!session?.user) return

    setLoading(true)
    const { data, error } = await supabase
      .from('events')
      .insert({ creator_id: session.user.id, title, description, location, event_date: new Date(eventDate).toISOString() })
      .select('id')
      .single()

    setLoading(false)
    if (error) return Alert.alert('Error', error.message)
    router.push(`/(tabs)/events/${data.id}`)
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.accent} />
      <Text style={styles.heading}>CREATE{'\n'}<Text style={styles.headingAccent}>EVENT</Text></Text>
      <View style={styles.form}>
        <TextInput style={styles.input} placeholder="Event Name *" placeholderTextColor="#9CA3AF" value={title} onChangeText={setTitle} />
        <TextInput
          style={styles.input}
          placeholder={`Date & Time * (e.g. ${new Date().toLocaleDateString()} 9:00 PM)`}
          placeholderTextColor="#9CA3AF"
          value={eventDate}
          onChangeText={setEventDate}
        />
        <TextInput style={styles.input} placeholder="Location" placeholderTextColor="#9CA3AF" value={location} onChangeText={setLocation} />
        <TextInput
          style={[styles.input, styles.textarea]}
          placeholder="Description"
          placeholderTextColor="#9CA3AF"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
        />
        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleCreate}
          disabled={loading}
        >
          <Text style={styles.buttonText}>{loading ? 'Posting...' : 'Post Event'}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  content: { padding: 24 },
  accent: { width: 48, height: 6, backgroundColor: '#DC2626', borderRadius: 99, marginBottom: 16 },
  heading: { color: '#fff', fontSize: 40, fontWeight: '900', letterSpacing: -1, marginBottom: 28, lineHeight: 44 },
  headingAccent: { color: '#DC2626' },
  form: { gap: 12 },
  input: { backgroundColor: '#111', borderWidth: 1, borderColor: '#2A2A2A', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, color: '#fff', fontSize: 15 },
  textarea: { height: 100, textAlignVertical: 'top' },
  button: { backgroundColor: '#DC2626', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
})
```

- [ ] **Create messages screen**

`apps/mobile/app/(tabs)/messages.tsx`:
```tsx
import { useEffect, useState, useRef } from 'react'
import { View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../lib/AuthContext'

type Message = {
  id: string
  content: string
  sender_id: string
  receiver_id: string
  created_at: string
  sender: { email: string } | null
  receiver: { email: string } | null
}

type VerifiedUser = { id: string; email: string }

export default function MessagesScreen() {
  const { session } = useAuth()
  const [messages, setMessages] = useState<Message[]>([])
  const [verifiedUsers, setVerifiedUsers] = useState<VerifiedUser[]>([])
  const [selectedUser, setSelectedUser] = useState<VerifiedUser | null>(null)
  const [content, setContent] = useState('')
  const flatListRef = useRef<FlatList>(null)

  useEffect(() => {
    if (!session?.user) return
    supabase.from('users').select('id, email').in('role', ['verified_bar', 'verified_frat', 'admin']).neq('id', session.user.id)
      .then(({ data }) => setVerifiedUsers(data ?? []))
    loadMessages()
  }, [session])

  async function loadMessages() {
    if (!session?.user) return
    const { data } = await supabase
      .from('messages')
      .select('*, sender:users!messages_sender_id_fkey(email), receiver:users!messages_receiver_id_fkey(email)')
      .or(`sender_id.eq.${session.user.id},receiver_id.eq.${session.user.id}`)
      .order('created_at', { ascending: true })
    setMessages((data as unknown as Message[]) ?? [])
  }

  async function handleSend() {
    if (!content.trim() || !selectedUser || !session?.user) return
    await supabase.from('messages').insert({ sender_id: session.user.id, receiver_id: selectedUser.id, content: content.trim() })
    setContent('')
    loadMessages()
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={styles.toRow}>
        <Text style={styles.toLabel}>To:</Text>
        <FlatList
          horizontal
          data={verifiedUsers}
          keyExtractor={(u) => u.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.userPill, selectedUser?.id === item.id && styles.userPillActive]}
              onPress={() => setSelectedUser(item)}
            >
              <Text style={[styles.userPillText, selectedUser?.id === item.id && styles.userPillTextActive]}>
                {item.email.split('@')[0]}
              </Text>
            </TouchableOpacity>
          )}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        />
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(m) => m.id}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
        renderItem={({ item }) => {
          const isMine = item.sender_id === session?.user.id
          return (
            <View style={[styles.bubble, isMine ? styles.bubbleMine : styles.bubbleTheirs]}>
              <Text style={styles.bubbleText}>{item.content}</Text>
            </View>
          )
        }}
        contentContainerStyle={styles.messageList}
        ListEmptyComponent={<Text style={styles.empty}>No messages yet.</Text>}
      />

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Message..."
          placeholderTextColor="#9CA3AF"
          value={content}
          onChangeText={setContent}
          returnKeyType="send"
          onSubmitEditing={handleSend}
        />
        <TouchableOpacity style={styles.sendBtn} onPress={handleSend}>
          <Text style={styles.sendBtnText}>↑</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  toRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#2A2A2A', gap: 8 },
  toLabel: { color: '#9CA3AF', fontWeight: '600', fontSize: 14 },
  userPill: { borderWidth: 1, borderColor: '#2A2A2A', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
  userPillActive: { backgroundColor: '#DC2626', borderColor: '#DC2626' },
  userPillText: { color: '#9CA3AF', fontSize: 13 },
  userPillTextActive: { color: '#fff', fontWeight: '700' },
  messageList: { padding: 16, gap: 8, flexGrow: 1 },
  bubble: { maxWidth: '75%', borderRadius: 16, padding: 12 },
  bubbleMine: { backgroundColor: '#DC2626', alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  bubbleTheirs: { backgroundColor: '#111', alignSelf: 'flex-start', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: '#2A2A2A' },
  bubbleText: { color: '#fff', fontSize: 15 },
  empty: { color: '#9CA3AF', textAlign: 'center', marginTop: 48 },
  inputRow: { flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: '#2A2A2A' },
  input: { flex: 1, backgroundColor: '#111', borderWidth: 1, borderColor: '#2A2A2A', borderRadius: 24, paddingHorizontal: 16, paddingVertical: 10, color: '#fff', fontSize: 15 },
  sendBtn: { width: 44, height: 44, backgroundColor: '#DC2626', borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  sendBtnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
})
```

- [ ] **Commit**
```bash
git add apps/mobile/app/'(tabs)'/create.tsx apps/mobile/app/'(tabs)'/messages.tsx
git commit -m "feat: add create event and messages screens"
```

---

## Task 15: Mobile — Profile screen

**Files:**
- Create: `apps/mobile/app/(tabs)/profile.tsx`

- [ ] **Create profile screen**

`apps/mobile/app/(tabs)/profile.tsx`:
```tsx
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { useAuth } from '../../lib/AuthContext'
import { useRole } from '../../lib/useRole'
import { supabase } from '../../lib/supabaseClient'

const ROLE_LABELS: Record<string, string> = {
  student: 'Student',
  verified_bar: 'Verified Bar',
  verified_frat: 'Verified Frat',
  admin: 'Admin',
}

export default function ProfileScreen() {
  const { session } = useAuth()
  const { role } = useRole()

  async function handleLogout() {
    await supabase.auth.signOut()
  }

  return (
    <View style={styles.container}>
      <View style={styles.accent} />
      <Text style={styles.heading}>PRO<Text style={styles.headingAccent}>FILE</Text></Text>

      <View style={styles.card}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>
            {session?.user.email?.charAt(0).toUpperCase() ?? '?'}
          </Text>
        </View>
        <Text style={styles.email}>{session?.user.email}</Text>
        {role && (
          <View style={styles.rolePill}>
            <Text style={styles.roleText}>{ROLE_LABELS[role] ?? role}</Text>
          </View>
        )}
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', padding: 24 },
  accent: { width: 48, height: 6, backgroundColor: '#DC2626', borderRadius: 99, marginBottom: 16 },
  heading: { color: '#fff', fontSize: 40, fontWeight: '900', letterSpacing: -1, marginBottom: 32 },
  headingAccent: { color: '#DC2626' },
  card: { backgroundColor: '#111', borderRadius: 20, padding: 24, borderWidth: 1, borderColor: '#2A2A2A', alignItems: 'center', gap: 12 },
  avatarCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#DC2626', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 30, fontWeight: '900' },
  email: { color: '#fff', fontSize: 16, fontWeight: '600' },
  rolePill: { backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: '#2A2A2A', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 6 },
  roleText: { color: '#9CA3AF', fontSize: 13, fontWeight: '600', letterSpacing: 1 },
  logoutBtn: { marginTop: 'auto', borderWidth: 1, borderColor: '#2A2A2A', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  logoutText: { color: '#9CA3AF', fontWeight: '600', fontSize: 16 },
})
```

- [ ] **Final TypeScript check — mobile**
```bash
cd apps/mobile && npx tsc --noEmit 2>&1 | head -30
```

- [ ] **Commit**
```bash
git add apps/mobile/app/'(tabs)'/profile.tsx
git commit -m "feat: add profile screen with role badge and logout"
```
