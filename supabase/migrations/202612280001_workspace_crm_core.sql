-- LeadRelay workspace foundation.
-- Every customer-owned record carries workspace_id and is protected by RLS.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'member')),
  joined_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table public.workspace_invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  email text not null check (length(trim(email)) between 3 and 320),
  role text not null default 'member' check (role in ('admin', 'member')),
  invited_by uuid not null references auth.users (id),
  token_hash text not null unique,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create index workspace_invitations_workspace_idx
  on public.workspace_invitations (workspace_id, created_at desc);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  customer_name text not null check (length(trim(customer_name)) between 1 and 200),
  phone text not null default '',
  email text not null default '',
  company text not null default '',
  service text not null default '',
  source text not null default '',
  location text not null default '',
  estimated_value numeric(14, 2),
  currency_code text not null default 'USD' check (currency_code ~ '^[A-Z]{3}$'),
  notes text not null default '',
  stage text not null default 'New'
    check (stage in ('New', 'Contacted', 'Qualified', 'Quote sent', 'Negotiation', 'Won', 'Lost')),
  priority text not null default 'Normal'
    check (priority in ('Low', 'Normal', 'High', 'Urgent')),
  archived boolean not null default false,
  assigned_to uuid,
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id),
  foreign key (workspace_id, assigned_to)
    references public.workspace_members (workspace_id, user_id)
);

create index leads_workspace_stage_updated_idx
  on public.leads (workspace_id, stage, updated_at desc);
create index leads_workspace_assignee_idx
  on public.leads (workspace_id, assigned_to) where assigned_to is not null;

create table public.follow_ups (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  lead_id uuid not null,
  due_at timestamptz not null,
  method text not null default 'Call'
    check (method in ('Call', 'Message', 'Email', 'Site visit', 'Other')),
  note text not null default '',
  assigned_to uuid,
  completed_at timestamptz,
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (workspace_id, lead_id)
    references public.leads (workspace_id, id) on delete cascade,
  foreign key (workspace_id, assigned_to)
    references public.workspace_members (workspace_id, user_id)
);

create index follow_ups_workspace_due_idx
  on public.follow_ups (workspace_id, due_at) where completed_at is null;
create index follow_ups_lead_idx on public.follow_ups (lead_id, due_at desc);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  lead_id uuid not null,
  actor_id uuid references auth.users (id) on delete set null,
  kind text not null check (length(trim(kind)) between 1 and 80),
  description text not null check (length(trim(description)) between 1 and 1000),
  created_at timestamptz not null default now(),
  foreign key (workspace_id, lead_id)
    references public.leads (workspace_id, id) on delete cascade
);

create index activities_lead_created_idx on public.activities (lead_id, created_at desc);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  recipient_user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (length(trim(kind)) between 1 and 80),
  title text not null check (length(trim(title)) between 1 and 200),
  body text not null default '' check (length(body) <= 1000),
  lead_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (workspace_id, lead_id)
    references public.leads (workspace_id, id) on delete cascade
);

create index notifications_inbox_idx
  on public.notifications (recipient_user_id, created_at desc) where read_at is null;

-- Subscription state is written by trusted billing/webhook code only.
-- The client may read a summary as an owner; it cannot set its own plan.
create table public.workspace_subscriptions (
  workspace_id uuid primary key references public.workspaces (id) on delete cascade,
  plan_key text not null default 'solo' check (plan_key in ('solo', 'growth', 'team')),
  status text not null default 'inactive'
    check (status in ('trialing', 'active', 'past_due', 'canceled', 'inactive')),
  included_seats integer not null default 1 check (included_seats > 0),
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at before update on public.profiles
  for each row execute function public.touch_updated_at();
create trigger workspaces_touch_updated_at before update on public.workspaces
  for each row execute function public.touch_updated_at();
create trigger leads_touch_updated_at before update on public.leads
  for each row execute function public.touch_updated_at();
create trigger follow_ups_touch_updated_at before update on public.follow_ups
  for each row execute function public.touch_updated_at();
create trigger subscriptions_touch_updated_at before update on public.workspace_subscriptions
  for each row execute function public.touch_updated_at();

-- SECURITY DEFINER helpers avoid recursive workspace_members RLS checks.
create function public.is_workspace_member(target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = target_workspace and wm.user_id = (select auth.uid())
  );
$$;

create function public.has_workspace_role(target_workspace uuid, allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = target_workspace
      and wm.user_id = (select auth.uid())
      and wm.role = any (allowed_roles)
  );
$$;

create function public.shares_workspace_with(target_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members mine
    join public.workspace_members theirs using (workspace_id)
    where mine.user_id = (select auth.uid())
      and theirs.user_id = target_user
  );
$$;

-- A new workspace is created with its owner membership atomically.
create function public.create_workspace(workspace_name text)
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

  return new_workspace_id;
end;
$$;

revoke all on function public.touch_updated_at() from public, anon, authenticated;
revoke all on function public.is_workspace_member(uuid) from public, anon;
revoke all on function public.has_workspace_role(uuid, text[]) from public, anon;
revoke all on function public.shares_workspace_with(uuid) from public, anon;
revoke all on function public.create_workspace(text) from public, anon;
grant execute on function public.is_workspace_member(uuid) to authenticated;
grant execute on function public.has_workspace_role(uuid, text[]) to authenticated;
grant execute on function public.shares_workspace_with(uuid) to authenticated;
grant execute on function public.create_workspace(text) to authenticated;

alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.leads enable row level security;
alter table public.follow_ups enable row level security;
alter table public.activities enable row level security;
alter table public.workspace_invitations enable row level security;
alter table public.notifications enable row level security;
alter table public.workspace_subscriptions enable row level security;

create policy profiles_read_self_or_teammate on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or public.shares_workspace_with(id));
create policy profiles_insert_self on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));
create policy profiles_update_self on public.profiles
  for update to authenticated using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy workspaces_read_members on public.workspaces
  for select to authenticated using (public.is_workspace_member(id));
create policy workspaces_update_managers on public.workspaces
  for update to authenticated
  using (public.has_workspace_role(id, array['owner', 'admin']::text[]))
  with check (public.has_workspace_role(id, array['owner', 'admin']::text[]));

create policy workspace_members_read_related on public.workspace_members
  for select to authenticated
  using (public.is_workspace_member(workspace_id));

create policy invitations_read_managers on public.workspace_invitations
  for select to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']::text[]));

create policy leads_read_members on public.leads
  for select to authenticated using (public.is_workspace_member(workspace_id));
create policy leads_insert_members on public.leads
  for insert to authenticated
  with check (public.is_workspace_member(workspace_id) and created_by = (select auth.uid()));
create policy leads_update_members on public.leads
  for update to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));
create policy leads_delete_managers on public.leads
  for delete to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']::text[]));

create policy follow_ups_read_members on public.follow_ups
  for select to authenticated using (public.is_workspace_member(workspace_id));
create policy follow_ups_insert_members on public.follow_ups
  for insert to authenticated
  with check (public.is_workspace_member(workspace_id) and created_by = (select auth.uid()));
create policy follow_ups_update_members on public.follow_ups
  for update to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));
create policy follow_ups_delete_managers on public.follow_ups
  for delete to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']::text[]));

create policy activities_read_members on public.activities
  for select to authenticated using (public.is_workspace_member(workspace_id));
create policy activities_insert_members on public.activities
  for insert to authenticated
  with check (public.is_workspace_member(workspace_id) and actor_id = (select auth.uid()));
-- Activity rows are append-only for clients; correction/deletion can be handled by trusted code.

create policy notifications_read_recipient on public.notifications
  for select to authenticated
  using (
    recipient_user_id = (select auth.uid())
    and public.is_workspace_member(workspace_id)
  );
create policy notifications_update_recipient on public.notifications
  for update to authenticated
  using (
    recipient_user_id = (select auth.uid())
    and public.is_workspace_member(workspace_id)
  )
  with check (
    recipient_user_id = (select auth.uid())
    and public.is_workspace_member(workspace_id)
  );

create policy subscriptions_read_owners on public.workspace_subscriptions
  for select to authenticated
  using (public.has_workspace_role(workspace_id, array['owner']::text[]));

revoke all on public.profiles, public.workspaces, public.workspace_members,
  public.workspace_invitations, public.leads, public.follow_ups,
  public.activities, public.notifications, public.workspace_subscriptions
  from anon;
grant select, insert, update on public.profiles to authenticated;
grant select, update on public.workspaces to authenticated;
grant select on public.workspace_members to authenticated;
grant select (
  id, workspace_id, email, role, invited_by, expires_at, accepted_at, created_at
) on public.workspace_invitations to authenticated;
grant select, insert, update, delete on public.leads to authenticated;
grant select, insert, update, delete on public.follow_ups to authenticated;
grant select, insert on public.activities to authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant select on public.workspace_subscriptions to authenticated;
