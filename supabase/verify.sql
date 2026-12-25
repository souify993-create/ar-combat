-- Run after schema.sql in a dedicated WAFAPASS project.
-- Read-only verification: this script does not modify data.

select
  c.relname as table_name,
  c.relrowsecurity as row_security
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
  and c.relname in ('profiles', 'partners', 'partner_devices', 'point_transactions')
order by c.relname;

select
  routine_name,
  routine_type
from information_schema.routines
where routine_schema = 'public'
  and routine_name in (
    'wafapass_activate_partner_device',
    'wafapass_award_points',
    'wafapass_handle_new_user'
  )
order by routine_name;

select
  tablename,
  policyname,
  roles,
  cmd
from pg_policies
where schemaname = 'public'
  and tablename in ('profiles', 'partners', 'partner_devices', 'point_transactions')
order by tablename, policyname;

select
  grantee,
  table_name,
  privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('profiles', 'partners', 'partner_devices', 'point_transactions')
  and grantee in ('anon', 'authenticated')
order by table_name, grantee, privilege_type;
