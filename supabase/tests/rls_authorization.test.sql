begin;
select plan(19);

-- Isolated fixtures. The whole test transaction rolls back.
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
values
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner-a@test.invalid', '', now(), now(), now()),
  ('10000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'member-a@test.invalid', '', now(), now(), now()),
  ('20000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner-b@test.invalid', '', now(), now(), now());

insert into public.profiles (id, display_name) values
  ('10000000-0000-4000-8000-000000000001', 'Owner A'),
  ('10000000-0000-4000-8000-000000000002', 'Member A'),
  ('20000000-0000-4000-8000-000000000001', 'Owner B')
on conflict (id) do update set display_name = excluded.display_name;

insert into public.workspaces (id, name, created_by) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Workspace A', '10000000-0000-4000-8000-000000000001'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Workspace B', '20000000-0000-4000-8000-000000000001');
insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '10000000-0000-4000-8000-000000000001', 'owner'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '10000000-0000-4000-8000-000000000002', 'member'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '20000000-0000-4000-8000-000000000001', 'owner');
insert into public.workspace_subscriptions (workspace_id, plan_key, status) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'solo', 'active'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'team', 'active');
insert into public.workspace_settings (workspace_id) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
insert into public.leads (id, workspace_id, customer_name, created_by) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Customer A', '10000000-0000-4000-8000-000000000001'),
  ('bbbbbbbb-0000-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Customer B', '20000000-0000-4000-8000-000000000001');
insert into public.follow_ups (id, workspace_id, lead_id, due_at, created_by) values
  ('aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aaaaaaaa-0000-4000-8000-000000000001', now(), '10000000-0000-4000-8000-000000000001'),
  ('bbbbbbbb-1111-4111-8111-bbbbbbbbbbbb', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'bbbbbbbb-0000-4000-8000-000000000001', now(), '20000000-0000-4000-8000-000000000001');

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select is((select count(*)::int from public.leads where id = 'bbbbbbbb-0000-4000-8000-000000000001'), 0, 'User A cannot read User B lead');
select is((with changed as (update public.leads set notes = 'intrusion' where id = 'bbbbbbbb-0000-4000-8000-000000000001' returning 1) select count(*)::int from changed), 0, 'User A cannot edit User B lead');
select is((with removed as (delete from public.leads where id = 'bbbbbbbb-0000-4000-8000-000000000001' returning 1) select count(*)::int from removed), 0, 'User A cannot delete User B lead');
select throws_ok($$insert into public.leads (workspace_id, customer_name, created_by) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Impersonated', '20000000-0000-4000-8000-000000000001')$$, '42501', null, 'User A cannot create a lead as User B');
select is((select count(*)::int from public.workspace_members where workspace_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'), 0, 'User A cannot read a workspace they do not belong to');
select is((select count(*)::int from public.follow_ups where id = 'bbbbbbbb-1111-4111-8111-bbbbbbbbbbbb'), 0, 'User A cannot read User B follow-up');
select throws_ok($$insert into public.leads (workspace_id, customer_name, created_by) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Foreign workspace', '10000000-0000-4000-8000-000000000001')$$, '42501', null, 'User A cannot create records in User B workspace');
select throws_ok($$insert into public.follow_ups (workspace_id, lead_id, due_at, created_by) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'bbbbbbbb-0000-4000-8000-000000000001', now(), '10000000-0000-4000-8000-000000000001')$$, '42501', null, 'User A cannot create a follow-up in User B workspace');
select throws_ok($$insert into public.workspace_members (workspace_id, user_id, role) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '10000000-0000-4000-8000-000000000001', 'owner')$$, '42501', null, 'A member cannot grant or change workspace roles');
select is((select count(*)::int from public.workspace_subscriptions where workspace_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), 1, 'Workspace owner can read subscription summary');

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
select is((select count(*)::int from public.workspace_subscriptions where workspace_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), 0, 'Employee cannot access owner-only subscription data');
select is((with changed as (update public.workspace_settings set settings = '{"appearance":"dark"}' where workspace_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' returning 1) select count(*)::int from changed), 0, 'Employee cannot change workspace owner settings');
select is((select count(*)::int from public.leads where workspace_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), 1, 'Authorized workspace member can read workspace lead');
select lives_ok($$insert into public.leads (workspace_id, customer_name, created_by) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Authorized', '10000000-0000-4000-8000-000000000002')$$, 'Authorized member can create a lead as self');
select throws_ok($$update public.leads set created_by = '20000000-0000-4000-8000-000000000001' where id = 'aaaaaaaa-0000-4000-8000-000000000001'$$, '42501', null, 'Client cannot update lead creator ownership');
select throws_ok($$update public.leads set workspace_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' where id = 'aaaaaaaa-0000-4000-8000-000000000001'$$, '42501', null, 'Client cannot move a lead between workspaces');
select lives_ok($$update public.leads set notes = 'authorized edit' where id = 'aaaaaaaa-0000-4000-8000-000000000001'$$, 'Authorized member can update a workspace lead');
select lives_ok($$update public.follow_ups set note = 'authorized update' where id = 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa'$$, 'Authorized member can update a workspace follow-up');

reset role;
set local role anon;
select throws_ok($$select * from public.leads$$, '42501', null, 'Unauthenticated client cannot query private leads');
reset role;

select * from finish();
rollback;
