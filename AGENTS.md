<!-- project-scaffold:begin -->
# partytown
Party Town: college campus social connectivity platform (Next.js web app, Expo mobile app, Supabase backend). Details and local-dev walkthrough: `CLAUDE.md`.

## Commands (run inside the app folder)
- Install: `npm install --ignore-scripts` (the committed lockfiles are out of sync with package.json, so `npm ci` fails)
- Web (`apps/web`): `npm run dev`, `npm run build` (passes), `npm run lint` (currently 1 error), `npx vitest run` (currently fails: `@pt/supabase/*` imports do not resolve)
- Mobile (`apps/mobile`): `npm start`, `npx vitest run`; `npx tsc --noEmit` currently reports type errors (`event_date`, `role`)
- Known-red checks above are pre-existing; do not treat them as caused by your change.

## Conventions
- No root package.json: `apps/web` and `apps/mobile` are independent npm projects.
- `apps/web` is Next.js 16: read `node_modules/next/dist/docs/` before using an API (see `apps/web/AGENTS.md`).
- Follow the patterns already in the code. Don't reorganize folders unless asked.
- Keep `supabase/types.ts` in sync with migrations.
- Never commit `.env*` values; names go in `.env.example`.
<!-- project-scaffold:end -->
