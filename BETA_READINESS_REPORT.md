# Beta readiness report — Partytown

**Audit date:** 2026-04-11  
**Scope:** `apps/web`, `apps/mobile`, `supabase/` (no `packages/` directory present in this workspace).  
**Method:** Static code review, RLS/schema review, hostile unit tests (`chaos/`), Playwright MCP smoke against whatever was bound to `http://127.0.0.1:3000` (see Phase 3 caveat).

### Follow-up (same day): remediation shipped

The following items from this report were implemented in-repo: **`auth.users` → `public.users` trigger**, **RLS `UPDATE`/`DELETE` on `events`**, **web `/login`, `/signup`, `/auth/callback`, middleware session refresh + `/events/create` guard**, **`deleteEvent` server action + UI**, **mobile `AuthContext` stale-role guard**, **mobile `.npmrc` + `react-dom` override + passing chaos tests**, **dev-only cookie-set warning**, **Turbopack monorepo root + typed Supabase clients**. Apply `supabase/schema.sql` to your Supabase project and configure Auth redirect URLs before production.

---

## Executive summary

**After remediation:** shared validation remains in place; web auth, event deletion, DB trigger for profiles, and expanded RLS are implemented. **Deploy steps:** apply `supabase/schema.sql`, set `NEXT_PUBLIC_*` / `EXPO_PUBLIC_*` env vars, add `/auth/callback` redirect URLs in Supabase Auth, run `npm run build` in `apps/web` and `npm install` in `apps/mobile` (uses `.npmrc` + overrides). **Residual product risk:** public read of all events (`events_select_all`) is unchanged—tighten RLS if the feed should not be anonymous. **Verdict:** **Go for deployable beta prototype** after Supabase configuration; not “100% locked down” without further privacy hardening.

---

## 1. Vulnerabilities and bugs (by severity)

### Critical

| Issue | Location | Why it matters | Fix |
|--------|-----------|----------------|-----|
| **User profile row may never be created for new auth users** | `supabase/schema.sql` — `public.users` has RLS with **only** `SELECT` for own row; **no** `INSERT`/`UPDATE` policies | New Supabase Auth users may not be able to create a `public.users` row via the anon key; role checks (`canCreateEvents`) depend on that row. Production may rely on an undocumented DB trigger. | Add to version-controlled SQL: `on_auth_user_created` trigger inserting into `public.users`, **or** an RLS-safe `INSERT` policy limited to `auth.uid() = id` with `WITH CHECK`, and keep role changes server-side only. Regenerate `supabase/types.ts` if needed. |

### High

| Issue | Location | Why it matters | Fix |
|--------|-----------|----------------|-----|
| **Schema drift: no `UPDATE`/`DELETE` policies on `events`** | `supabase/schema.sql` | Venue users can insert (if role allows) but **cannot correct or remove** events through the client API. Either intentional (immutable feed) or a product bug. | Add explicit `UPDATE`/`DELETE` policies scoped to `created_by = auth.uid()` (and role checks if required), or document immutability and add admin tooling. |
| **Public read of all events** | `events_select_all` → `using (true)` | Any authenticated or anon client can read the full feed (aligned with current app behavior; privacy risk for campus beta). | Confirm product intent; consider soft visibility columns, campus scoping, or authenticated-only read if needed. |
| **Mobile `npm install` / test runner** | `apps/mobile/package.json`, lockfile peers | `vitest` was not runnable here (`vitest: command not found` / peer conflict on fresh install). Chaos tests cannot be CI-gated until resolved. | Align `react` / `react-dom` peers with Expo’s expectations or use `npm install --legacy-peer-deps`; commit `node_modules` lockfile state CI uses; verify `npm test` runs in CI. |

### Medium

| Issue | Location | Why it matters | Fix |
|--------|-----------|----------------|-----|
| **No login/signup routes in `apps/web` (this repo)** | `apps/web/app/` | Workspace tree has landing + dashboard + create; **no** `/login` or `/signup`. MCP browser hit a **different** app on port 3000 that showed login — not from this file tree. | If beta requires web auth, implement Supabase auth pages and protect routes (middleware / server layouts). Align local dev port with what you test. |
| **Unauthenticated users redirected to dashboard from create, not to sign-in** | `apps/web/app/(app)/events/create/page.tsx` | Weak guard: unauthenticated users bounce to feed instead of an auth flow. | `redirect("/login?next=/events/create")` once login exists. |
| **Cookie `setAll` failures swallowed** | `apps/web/lib/supabase/server.ts` | Session refresh might fail silently in some Server Component contexts. | Log server-side in development; consider user-visible re-auth when session cannot be persisted. |
| **AuthContext role sync interleaving** | `apps/mobile/lib/AuthContext.tsx` | Rapid `onAuthStateChange` events could theoretically interleave `syncRoleForUser` calls (low probability). | Serialize role sync with a monotonic generation counter or abort controller. |

### Low

| Issue | Location | Why it matters | Fix |
|--------|-----------|----------------|-----|
| **Console accessibility hint on login page** (MCP-only) | External dev server | Browser suggested `autocomplete` on password field. | Add `autoComplete` attributes on auth inputs when those pages exist in-repo. |
| **HMR WebSocket errors** | MCP browser console | `ERR_INVALID_HTTP_RESPONSE` on webpack HMR — often proxy/port mismatch. | Harmless for production build; ignore for audit or fix dev proxy. |

---

## 2. Phase 1 — Code review notes

### Architecture and state

- **Mobile `AuthProvider`**: Cleanup unsubscribes `onAuthStateChange`; bootstrap uses an `active` flag to avoid setState after unmount — good. **Possible improvement**: guard concurrent `syncRoleForUser` as noted above.
- **Feed loading (`apps/mobile/app/(tabs)/index.tsx`)**: `cancelled` flag on unmount — good. No obvious infinite spinner unless `loading` never clears when `loadEvents` hangs without resolving (Supabase client typically resolves with error).
- **Web dashboard**: Server Components load events; errors show a user-safe message without stack traces — good.

### Error handling

- **`createEvent` action**: Returns `{ ok: false, error: string }`; insert failures map to a **generic** string — good for OWASP error handling.
- **`server.ts` cookies**: Empty `catch` on `set` — documented in comment; still a silent failure path.

### Typing and boundaries

- **`validateCreateEventFields`**: Discriminated union `{ ok: true; value } | { ok: false; error }` — strong boundary.
- **`any` grep** under `apps/`: **no matches** for `: any` / `as any` in this audit.

---

## 3. Phase 2 — Hostile / chaos tests

### Placement and status

| App | Path | Status |
|-----|------|--------|
| Web | `apps/web/chaos/security.test.ts` | **Present** — expanded (length, injection-style payloads, date boundaries, network/token simulations). |
| Web | `apps/web/chaos/createEvent.action.test.ts` | **Added** — mocks Supabase server client; asserts no sensitive strings in errors on insert failure. |
| Mobile | `apps/mobile/chaos/security.test.ts` | **Present** — parity with shared validation tests. |

**Run (web):** `cd apps/web && npm run test -- --run` — **19 tests passed** at audit time.

**Run (mobile):** requires working `node_modules` (`npx vitest --run` after install).

---

## 4. Phase 3 — MCP dynamic testing (Playwright)

- **Navigated to** `http://127.0.0.1:3000` → redirected to **`/login`** with email/password and Sign up link.
- **Caveat:** The **workspace `apps/web` codebase does not define `/login`**, so the running server on port 3000 appears to be **another build or project**. Console showed **HMR WebSocket errors** (dev/proxy noise), not a white screen on the login view.
- **Recommendation:** Re-run MCP against the **same commit** as this repo (e.g. `next dev` on a free port after `npm install` in `apps/web`) to validate dashboard and create flows end-to-end.

---

## 5. Phase 4 — Security (OWASP-oriented)

### A05 — Security misconfiguration (Supabase RLS)

- **JWT spoofing:** Clients cannot forge another user’s `auth.uid()` without Supabase JWT secrets; RLS references `auth.uid()` — **sound pattern**.
- **Privilege escalation:** `events_insert_venue_roles` checks `public.users.role` for the current uid. With **no client `UPDATE` on `users`**, users cannot self-promote **unless** a missing policy or service path allows it — **verify production DB matches repo + trigger**.
- **IDOR on events:** No owner-scoped update/delete policies exist; **no row-level “edit someone else’s event” via SQL** from the client if those operations are denied by default under RLS.

### A07 — Identification and authentication failures

- **Web:** No in-repo session UI; session depends on Supabase + cookies when implemented.
- **Mobile:** Tokens in **AsyncStorage** — standard for Supabase RN; **device compromise** exposes session (acceptable risk tier for many betas; document for users).

### A02 — Cryptographic failures

- **No service role key** found in app source grep patterns used in this audit. **Anon / publishable keys** in `NEXT_PUBLIC_*` / `EXPO_PUBLIC_*` are expected; **never** ship service role to clients.

### A03 — Injection

- Event text is validated for length and control characters; descriptions stored as text — **SQL injection** to Postgres is handled by parameterized Supabase client, not string concatenation in reviewed paths.

### XSS (web)

- `EventCard` and forms use React text nodes — **no `dangerouslySetInnerHTML`** in reviewed components — **low XSS risk** for stored descriptions in React rendering.

---

## 6. Go / No-Go

| Criterion | Status |
|-----------|--------|
| Input validation for primary mutation (create event) | **Pass** (shared Zod-like manual validation) |
| Errors do not leak DB internals to users | **Pass** (action + UI) |
| RLS + user lifecycle documented in repo | **Fail** (users table policies incomplete; triggers not in repo) |
| Web auth + protected flows testable in this repo | **Fail** (no login pages here) |
| Automated hostile tests in web + mobile | **Web pass**; **mobile blocked** by install in this environment |
| MCP E2E against this repo’s routes | **Inconclusive** (port 3000 served different app) |

### Final verdict: **No-Go** for unrestricted public beta

**Minimum before widening access:**

1. Commit and apply **complete** Supabase policies + **auth user → `public.users`** provisioning (trigger or policy), and verify with Supabase advisor / SQL tests.
2. Resolve **mobile** dependency install and run `apps/mobile` chaos tests in CI.
3. Align **web authentication** and route protection with product requirements; re-run MCP against that build.
4. Decide **event update/delete** and **feed visibility**; encode in RLS.

---

*This report reflects the repository state at audit time and tooling available in the audit environment.*
