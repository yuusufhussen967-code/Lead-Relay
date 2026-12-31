# LeadRelay — Findings Report

## Note on what the existing app is

The repository you shared (`github.com/yuusufhussen967-code/Lead-Relay`) is a Next.js web application, not an iOS or Android app. It uses Supabase for auth and the database, with Row-Level Security (RLS) on every table. I will base the official website and web app on this, so there is one coherent LeadRelay platform, not two.

If you also have an iOS/Android app on the same Supabase backend, tell me. If not, the web app in the repo is the actual LeadRelay application, and the website should link to it (same domain), not to app stores.

---

## 1. Existing architecture

- Framework: Next.js 15 (App Router), React 19, TypeScript 5.
- Styling: hand-written CSS from `design-tokens.json` (navy, blue, violet palette). No Tailwind.
- Build: `output: 'standalone'` in `next.config.ts`.
- Backend: Supabase (PostgreSQL + Auth + RLS + stored functions).
- State: client-side React state. Data is fetched from Supabase on the client after auth is ready.
- Auth: Supabase Auth (email + password). Session handled with `getSession()` and `onAuthStateChange`.
- Security model: every table has RLS enabled. Clients can only see and write rows in their own workspace.

## 2. Current features

The app is a lead and follow-up workspace for home service businesses. It includes:

- Auth: sign up, sign in, forgot password (password reset email).
- Workspace: each user owns one workspace (created automatically on first sign-in via `create_workspace` RPC). Workspaces have members, invitations, settings, and subscriptions.
- Leads: customer_name, phone, email, company, service, source, location, estimated_value, currency_code, notes, stage (New / Contacted / Qualified / Quote sent / Negotiation / Won / Lost), priority (Low / Normal / High / Urgent), archived, assigned_to, local_id, history.
- Follow-ups: lead_id, workspace_id, due_at, method, note, completed_at.
- Dashboard: welcome, metrics (active leads, today's follow-ups, overdue, won value, pipeline value), 7-day activity chart, pipeline stage view, recent leads, upcoming follow-ups, top opportunities, lead sources, lead list with filter/search, lead detail, follow-up list by day/today/overdue/completed, account panel with settings.
- Modals: create lead (with service picker, follow-up date/method/note), lead detail.
- Bottom navigation on mobile: Home, Leads, Follow-ups, account.
- RLS test file: `supabase/tests/rls_authorization.test.sql` verifies workspace isolation.

## 3. Authentication and backend setup

- Auth provider: Supabase Auth, email + password sign-up/sign-in, password reset by email.
- Environment variables (from `.env.example`):
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- The app stores these in `.env.local` at runtime (not committed). `.env*` is git-ignored, only `.env.example` is kept.
- Database: Supabase PostgreSQL. Migrations in `supabase/migrations/`. Two migrations so far.
- RLS: enabled on profiles, workspaces, workspace_members, workspace_invitations, leads, follow_ups, deals, workspace_settings, workspace_subscriptions. Each policy checks `is_workspace_member(workspace_id)` or `has_workspace_role(...)`.
- Stored function: `public.create_workspace(text)` returns a UUID. Grants execute to authenticated only.
- Write access: most inserts/updates are allowed to authenticated via RLS policies; membership/invitation/role changes are revoked from clients and must go through future invite workflows.
- Local dev: Supabase CLI config in `supabase/config.jsonc`. Uses local SMTP for email testing.

## 4. Best architecture for the marketing website and web application

Use the existing Next.js app as the base. Do not start a second codebase.

Recommended structure (one Next.js 15 App Router project):

- Route group `(marketing)`: public pages — home, features, pricing, FAQ, App Store / Google Play download section, sign-in and create-account pages that guide users to the app.
- Route group `(app)`: the authenticated workspace — identical to the existing `app/` pages, shared with the mobile app's backend.
- Keep the existing auth and Supabase code. Do not rebuild auth.
- The marketing pages and the app share one Next.js build, one Supabase project, one design system. The marketing pages are server/static; the app pages are client-side and auth-gated.

Why this is best:
- One codebase, one Supabase backend, one auth system.
- No duplicated backend.
- The existing app already has the full CRM, RLS, and auth. Reusing it avoids a fake or separate system.
- The website can later serve as the web app itself (same domain), so store links are only needed if there is a separate iOS/Android app.

## 5. Additional backend work required

- Supabase project with the two migrations applied (or more, if the mobile app needs them). Confirm the live project URL and publishable key.
- Environment variables set in the hosting platform (Vercel or similar) for `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. These must match the live Supabase project.
- If there is a separate iOS/Android app, confirm it uses the same Supabase project, same RLS policies, same tables. If not, align them so one backend serves web, iOS, and Android.
- Confirm the Supabase Auth email settings are production-ready (SMTP) so sign-up confirmation and password reset emails actually send.
- Do not invent new API endpoints or new tables. The existing schema is complete for leads, follow-ups, workspaces, memberships, settings, and subscriptions.
- If store links are required (because there is a separate published iOS/Android app), add the real App Store and Google Play URLs. Until then, use clearly labeled "Coming soon" buttons. Do not invent URLs.

---

## What I will build next (after you confirm)

1. Keep the existing Next.js + Supabase app as the core.
2. Add marketing pages (hero, problem, features, product preview, how it works, pricing, FAQ, download section, final CTA) using the app's real palette (navy/blue/violet) so the site matches the app.
3. Wire sign-in, create-account, and password-recovery to the real Supabase Auth (same as the app), once you provide the Supabase URL and publishable key — or you connect the hosting environment's env vars.
4. Add a route that matches the existing app for the authenticated workspace, protected by Supabase session; no fake login.
5. Replace sample copy with the real product text from the app.
6. Add "Coming soon" store buttons now; replace with real links when listings exist.

Tell me: do you also have an iOS/Android app on the same Supabase backend, or is this Next.js app the whole LeadRelay product?
