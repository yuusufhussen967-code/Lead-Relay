# LeadRelay Web

Marketing site and browser app for LeadRelay. It uses the same Supabase project as LeadRelay Mobile for auth and workspace data.

## Pages

- `/` — marketing site: features, how it works, pricing, FAQ, mobile apps, sign-up and login.
- `/sign-in`, `/create-account`, `/forgot-password`, `/reset-password` — Supabase Auth flows.
- `/app` — signed-in workspace: leads, follow-ups, pipeline metrics, create lead, lead detail, sign out.
- `/privacy`, `/terms` — legal pages.

## Local setup

1. Run `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to the Supabase project URL and public anon/publishable key. These two values are public client config. Never put a service-role key or database password in this file.
4. Run `npm run dev`.

## Database

SQL migrations are in `supabase/migrations`. Apply them once in a fresh Supabase project (SQL Editor or Supabase CLI). Do not rerun them on a database where they are already applied.

## Deploy on Vercel

1. Import this repo in Vercel.
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Settings -> Environment Variables for Production, Preview and Development.
3. Redeploy.
4. In Supabase -> Authentication -> URL Configuration, set the production Site URL and add `<site>/reset-password` to Redirect URLs.
