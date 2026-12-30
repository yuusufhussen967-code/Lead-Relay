# LeadRelay Web

Responsive Next.js application using the same Supabase Auth account and workspace data as LeadRelay Mobile.

## Local setup

1. Install Node.js supported by the project and run `npm install` in this folder.
2. Copy `.env.example` to `.env.local`.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the Supabase project URL and public publishable key. These are public client configuration values; never put a service-role key or database password in this file.
4. Apply the SQL migrations in `supabase/migrations` to a local or dedicated development Supabase project before signing in.
5. Run `npm run dev`.

Authentication, lead reads/writes and follow-up reads/completion use the signed-in Supabase client. Access isolation depends on the database migrations and RLS being applied. The web client does not establish that deployment has happened. Team invitations, workspace switching, edit/delete controls, notifications and billing are not implemented here yet. No files are uploaded, so Storage is not configured.

## Database authorization tests

The pgTAP suite is in `supabase/tests/rls_authorization.test.sql`. Run it with the Supabase CLI against a disposable local database after migrations are applied, for example `supabase test db`. Never point fixtures at production data.
