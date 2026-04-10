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

Supabase is the backend. The database schema lives in `supabase/schema.sql` and generated TypeScript types in `supabase/types.ts`. Keep these in sync when modifying the database.
