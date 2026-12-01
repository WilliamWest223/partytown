# Party Town

Party Town is a full-stack social app for college campuses. It puts students,
fraternities, and local venues in one place, with a live feed of what's going
on around campus.

## Architecture

It's a monorepo with a web app, a mobile app, and a Supabase backend.

- Web: Next.js 16 (React Server Components, App Router) and Tailwind CSS v4.
- Mobile: React Native with Expo Router, for iOS and Android.
- Auth and database: Supabase (PostgreSQL). Strict Row Level Security (RLS)
  policies keep student data separate from venue metrics.

## Roles and access

What you can do depends on your account type:

- Students see the campus event feeds in real time.
- Verified venues (bars and frats) can publish, edit, and delete their own
  events. They also get direct messaging.
- Admins can see the whole platform and moderate users.

## Getting started

### Prerequisites
- Node.js (v18+)
- Local Supabase CLI

### 1. Database and backend setup
```bash
# Start the local database and apply the initial schema migrations
npx supabase start

# Regenerate shared TypeScript definitions representing the database schema
npx supabase gen types typescript --local > supabase/types.ts
```

### 2. Web app
```bash
cd apps/web
npm install
npm run dev
# Running on http://localhost:3000
```

### 3. Mobile app
```bash
cd apps/mobile
npm install
npm start
# Generates a QR Code. Scan via the Expo Go app. 
```
