# Partytown UI Design Spec
**Date:** 2026-04-09  
**Status:** Approved

## Overview
College campus social connectivity app. Polished consumer aesthetic: black backgrounds, red (#DC2626) primary accent, white text with black stroke on headings. Party flyer energy.

## Design System
| Token | Value |
|-------|-------|
| `--bg` | `#000000` |
| `--surface` | `#111111` |
| `--surface-2` | `#1A1A1A` |
| `--accent` | `#DC2626` |
| `--accent-hover` | `#B91C1C` |
| `--text` | `#FFFFFF` |
| `--text-muted` | `#9CA3AF` |
| `--border` | `#2A2A2A` |
| Heading style | White fill, 1-2px black stroke |
| Border radius | `12px` cards, `8px` inputs, `999px` pills |

## Web — Next.js App Router
### Route Groups
- `(auth)` — centered card layout, no nav bar. Login + signup pages.
- `(app)` — full layout with top nav. Protected by existing middleware.

### Screens
| Route | Component type | Access |
|-------|---------------|--------|
| `/login` | Client | Public |
| `/signup` | Client | Public |
| `/dashboard` | Server | All roles |
| `/events/[id]` | Server | All roles |
| `/events/create` | Client | verified_bar, verified_frat, admin |
| `/messages` | Client | verified_bar, verified_frat, admin |

### Nav Bar
Logo left, links right: Dashboard, Messages (hidden for students), Create Event (hidden for students). Avatar/logout far right.

## Mobile — Expo Router
### Migration
- `main` → `expo-router/entry`
- Add `expo-router` plugin + `scheme: "partytown"` to app.json
- Install: `expo-router`, `react-native-safe-area-context`, `react-native-screens`, `expo-constants`, `expo-linking`, `expo-splash-screen`

### Route Structure
- `app/_layout.tsx` — AuthProvider + root slot, redirects (auth)↔(tabs) on session change
- `app/(auth)/` — Stack: login.tsx, signup.tsx
- `app/(tabs)/` — Tab bar: Feed, Messages, Create, Profile. Messages + Create tabs hidden for students.

### Screens
| Screen | Access |
|--------|--------|
| login | Public |
| signup | Public |
| Feed (index) | All roles |
| events/[id] | All roles |
| create | verified + admin |
| messages | verified + admin |
| profile | All roles |

## Data Layer
- Web: Supabase queries in Server Components using `await createClient()`
- Mobile: Supabase queries in hooks using `supabase` singleton from `lib/supabaseClient.ts`
- Role checks: `supabase.rpc('get_my_role')` for conditional UI rendering
- All types from `supabase/types.ts`

## Role-Aware UI Rules
| Role | Can see |
|------|---------|
| student | Feed, Event detail, Profile |
| verified_bar / verified_frat | + Messages, Create Event |
| admin | All of the above |
