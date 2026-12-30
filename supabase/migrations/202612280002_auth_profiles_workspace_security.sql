-- Auth bootstrap and least-privilege workspace writes.
-- Run after 202612280001_workspace_crm_core.sql.

alter table public.workspaces
  add column industry text not null default '',
  add column team_size text not null default '';
alter table public.profiles
  add column preferences jsonb not null default '{"appearance":"light","language":"English","timezone":"Device time","reminders":true}'::jsonb
    check (jsonb_typeof(preferences) = 'object');

alter table public.leads
  add column local_id text,
  add column history jsonb not null default '[]'::jsonb
    check (jsonb_typeof(history) = 'array');
create unique index leads_workspace_local_id_uidx
  on public.leads (workspace_id, local_id) where local_id is not null;

create table public.workspace_settings (
  workspace_id uuid primary key references public.workspaces (id) on delete cascade,
  settings jsonb not null default '{"appearance":"light","language":"English","timezone":"Device time","reminders":true}'::jsonb
    check (jsonb_typeof(settings) = 'object'),
  updated_at timestamptz not null default now()
);
alter table public.workspace_settings enable row level security;
create policy workspace_settings_read_members on public.workspace_settings
  for select to authenticated using (public.is_workspace_member(workspace_id));
create policy workspace_settings_update_managers on public.workspace_settings
  for update to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']::text[]))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin']::text[]));
grant select on public.workspace_settings to authenticated;
grant update (settings) on public.workspace_settings to authenticated;
revoke all on public.workspace_settings from anon;

create trigger workspace_settings_touch_updated_at before update on public.workspace_settings
  for each row execute function public.touch_updated_at();

create or replace function public.create_workspace(workspace_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_workspace_id uuid;
  current_user_id uuid := (select auth.uid());
begin
  if current_user_id is null then
    raise exception 'Authentication is required to create a workspace';
  end if;
  if workspace_name is null or length(trim(workspace_name)) not between 1 and 120 then
    raise exception 'Workspace name must be between 1 and 120 characters';
  end if;

  insert into public.workspaces (name, created_by)
  values (trim(workspace_name), current_user_id)
  returning id into new_workspace_id;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (new_workspace_id, current_user_id, 'owner');
  insert into public.workspace_subscriptions (workspace_id)
  values (new_workspace_id);
  insert into public.workspace_settings (workspace_id)
  values (new_workspace_id);

  return new_workspace_id;
end;
$$;
revoke all on function public.create_workspace(text) from public, anon;
grant execute on function public.create_workspace(text) to authenticated;

-- Membership and record ownership are immutable to ordinary clients. Role
-- changes and invitations must go through future trusted invite workflows.
revoke insert, update, delete on public.workspace_members from authenticated;
revoke insert, update, delete on public.workspace_invitations from authenticated;
revoke insert, update, delete on public.workspace_subscriptions from authenticated;
revoke insert, delete on public.workspaces from authenticated;
grant update (name, industry, team_size) on public.workspaces to authenticated;

revoke update on public.leads from authenticated;
grant update (
  customer_name, phone, email, company, service, source, location,
  estimated_value, currency_code, notes, stage, priority, archived,
  assigned_to, history
) on public.leads to authenticated;

revoke update on public.follow_ups from authenticated;
grant update (lead_id, due_at, method, note, assigned_to, completed_at)
  on public.follow_ups to authenticated;

-- A member may update business records inside a workspace but cannot move a
-- record to a different tenant or rewrite its original creator.
create or replace function public.prevent_lead_owner_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.workspace_id is distinct from old.workspace_id
     or new.created_by is distinct from old.created_by then
    raise exception 'Lead ownership fields are immutable';
  end if;
  return new;
end;
$$;
create trigger leads_prevent_owner_change before update on public.leads
  for each row execute function public.prevent_lead_owner_change();

create or replace function public.prevent_follow_up_owner_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.workspace_id is distinct from old.workspace_id
     or new.created_by is distinct from old.created_by then
    raise exception 'Follow-up ownership fields are immutable';
  end if;
  return new;
end;
$$;
create trigger follow_ups_prevent_owner_change before update on public.follow_ups
  for each row execute function public.prevent_follow_up_owner_change();

revoke all on function public.prevent_lead_owner_change() from public, anon, authenticated;
revoke all on function public.prevent_follow_up_owner_change() from public, anon, authenticated;

-- Require the recorded creator to be a workspace member on every insert.
drop policy leads_insert_members on public.leads;
create policy leads_insert_members on public.leads
  for insert to authenticated
  with check (
    public.is_workspace_member(workspace_id)
    and created_by = (select auth.uid())
    and (assigned_to is null or public.is_workspace_member(workspace_id))
  );
drop policy follow_ups_insert_members on public.follow_ups;
create policy follow_ups_insert_members on public.follow_ups
  for insert to authenticated
  with check (
    public.is_workspace_member(workspace_id)
    and created_by = (select auth.uid())
    and (assigned_to is null or public.is_workspace_member(workspace_id))
  );
drop policy follow_ups_delete_managers on public.follow_ups;
create policy follow_ups_delete_members on public.follow_ups
  for delete to authenticated using (public.is_workspace_member(workspace_id));

-- Auth signup creates a private profile from verified Supabase auth context.
create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function public.handle_new_user_profile() from public, anon, authenticated;
create trigger auth_user_profile_created
  after insert on auth.users
  for each row execute function public.handle_new_user_profile();

