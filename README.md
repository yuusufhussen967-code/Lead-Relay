# LeadRelay Web

Marketing site and browser app for LeadRelay. It uses the same Supabase project as LeadRelay Mobile for auth and workspace data.

## Pages

- `/` — marketing site: features, how it works, pricing, FAQ, mobile apps, sign-up and login.
- `/sign-in`, `/create-account`, `/forgot-password`, `/reset-password` — Supabase Auth flows.
- `/app` — signed-in workspace: leads, follow-ups, pipeline board, analytics, inbox and calendar, settings, sign out.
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

## Google inbox and calendar (optional)

The Inbox & Calendar view in `/app` uses Google sign-in through Supabase identity linking. No Google client secret is stored in this app.

1. In Google Cloud Console, create (or select) a project.
2. Enable the **Gmail API** and the **Google Calendar API**.
3. Configure the OAuth consent screen. Add the scopes `gmail.readonly` and `calendar.events`. While the app is in testing mode, add your test users.
4. Create an OAuth 2.0 Client ID of type **Web application**. Add the Supabase callback URL shown in Supabase (Authentication -> Providers -> Google) as an authorized redirect URI.
5. In Supabase -> Authentication -> Providers -> Google, enable Google and paste the Client ID and Client Secret.
6. In Supabase -> Authentication -> Settings, enable **Allow manual linking**.
7. In Supabase -> Authentication -> URL Configuration, add `<site>/**` to Redirect URLs.

After this, sign in to `/app`, open **Inbox & Calendar**, and click **Connect Google**. Google shows a consent page. When you return, the view reads your last 10 Gmail inbox messages and your Google Calendar events for the next 3 weeks. It matches senders and attendees to leads by email, lets you add an email sender as a lead, set a follow-up from a calendar event, and add open follow-ups to Google Calendar.

Notes: Gmail read access is a restricted Google scope. For public use, Google may ask for app verification. Until then, keep the OAuth app in testing mode with a list of test users.
