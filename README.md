# Lead Relay

## Database authorization tests

The pgTAP suite is in `supabase/tests/rls_authorization.test.sql`. Run it with the Supabase CLI against a disposable local database after migrations are applied, for example `supabase test db`. Never point fixtures at production data.
