# SkillSwap Campus
A peer-to-peer student skills exchange platform. React + TypeScript + Tailwind + Supabase (Auth + Postgres with RLS).

## Setup
1. `npm install`
2. Create a Supabase project. In the SQL editor, run `supabase/migrations/001_schema.sql`.
3. `cp .env.example .env` and fill `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Project Settings > API). Never use the service-role key in the frontend.
4. `npm run dev` (http://localhost:5173)

## Deploy
`npm run build`, then host `dist/` on Vercel, Netlify or similar. Set the two env vars there. Add the site URL under Supabase Auth > URL Configuration.

## Matching rules
Exact skill-name match (trimmed, case-insensitive). Mutual = both directions match (score 100); one-way = "Potential match" (score 50).

## Admin
No public admin signup. Promote a user manually: `update profiles set is_admin=true where id='<uuid>';`

## Notifications
Created by a database trigger on requests. The Requests page auto-refreshes every 30 seconds.

## Status
Implemented: landing, auth (sign up/in/reset), protected routes, profile + skills CRUD, dashboard, discover/filter/sort, matching, send/accept/decline/cancel requests, full schema + RLS + server-side rule triggers.
Schema ready but no UI yet: session scheduling and completion, feedback, notifications page, reports/admin list, settings, public profile detail page. There is no demo mode; the app needs Supabase to store data.
