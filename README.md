# 🪩 Party Town

**Party Town** is a full-stack social connectivity platform engineered specifically to unify college campuses across America. By bridging the gap between students, fraternities, and local venues, Party Town eliminates social friction and creates a centralized, real-time hub for campus life.

## 🚀 Architecture

Party Town is built on a high-performance monorepo architecture, ensuring rapid prototyping without compromising cross-platform stability.

- **Frontend (Web):** Next.js 16 (React Server Components, App Router) & Tailwind CSS v4.
- **Frontend (Mobile):** React Native (Expo Router) for seamless iOS and Android native applications.
- **Backend Auth & Database:** Supabase (PostgreSQL). We utilize strict Row Level Security (RLS) policies to reliably isolate student datasets from official venue metrics.

## 🛡️ Security & Role Segregation
Party Town implements out-of-the-box granular access control:
- **Students:** Real-time visibility of global campus event feeds.
- **Verified Venues (Bars/Frats):** Full authority to publish, modify, and delete their own events. Direct messaging pipelines enable secure communication.
- **Admins:** Absolute platform oversight and user moderation.

## 📦 Getting Started

### Prerequisites
- Node.js (v18+)
- Local Supabase CLI

### 1. Database & Backend Setup
```bash
# Start the local database and apply the initial schema migrations
npx supabase start

# Regenerate shared TypeScript definitions representing the database schema
npx supabase gen types typescript --local > supabase/types.ts
```

### 2. Web Application
```bash
cd apps/web
npm install
npm run dev
# Running on http://localhost:3000
```

### 3. Mobile Application
```bash
cd apps/mobile
npm install
npm start
# Generates a QR Code. Scan via the Expo Go app. 
```
