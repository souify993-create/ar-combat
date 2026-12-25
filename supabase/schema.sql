-- WAFAPASS isolated backend bootstrap
-- Apply ONLY to a brand-new WAFAPASS Supabase project.
-- Never run this against Cairo Verre or any existing business database.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  city text not null default '',
  account_role text not null default 'customer'
    check (account_role in ('customer', 'partner', 'admin')),
  customer_qr uuid unique not null default gen_random_uuid(),
  points_balance bigint not null default 0 check (points_balance >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null unique references auth.users(id) on delete cascade,
  business_name text not null,
  owner_email text not null unique,
  stamp_mode text not null check (stamp_mode in ('visit', 'purchase')),
  stamp_points integer not null
    check (stamp_points between 100 and 1000 and stamp_points % 100 = 0),
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- One row per partner means one registered device per partner account.
-- The raw device token is never stored in the database.
create table if not exists public.partner_devices (
  partner_id uuid primary key references public.partners(id) on delete cascade,
  device_token_hash bytea not null,
  activated_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create table if not exists public.point_transactions (
  id uuid primary key default gen_random_uuid(),
  customer_user_id uuid not null references public.profiles(id),
  partner_id uuid not null references public.partners(id),
  points integer not null check (points > 0),
  transaction_type text not null default 'stamp' check (transaction_type = 'stamp'),
  created_at timestamptz not null default now()
);

create index if not exists point_transactions_customer_created_idx
  on public.point_transactions(customer_user_id, created_at desc);
create index if not exists point_transactions_partner_created_idx
  on public.point_transactions(partner_id, created_at desc);

-- Create a minimal profile whenever Supabase Auth creates an account.
-- account_role comes from trusted app_metadata, never user-editable user_metadata.
create or replace function public.wafapass_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
begin
  v_role := coalesce(new.raw_app_meta_data ->> 'role', 'customer');
  if v_role not in ('customer', 'partner', 'admin') then
    v_role := 'customer';
  end if;

  insert into public.profiles (id, full_name, city, account_role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'city', ''),
    v_role
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists wafapass_auth_user_created on auth.users;
create trigger wafapass_auth_user_created
  after insert on auth.users
  for each row execute procedure public.wafapass_handle_new_user();

alter table public.profiles enable row level security;
alter table public.partners enable row level security;
alter table public.partner_devices enable row level security;
alter table public.point_transactions enable row level security;

revoke all on public.profiles from anon, authenticated;
revoke all on public.partners from anon, authenticated;
revoke all on public.partner_devices from anon, authenticated;
revoke all on public.point_transactions from anon, authenticated;

grant select on public.profiles to authenticated;
grant select on public.partners to authenticated;
grant select on public.point_transactions to authenticated;

drop policy if exists "Users read own WAFAPASS profile" on public.profiles;
create policy "Users read own WAFAPASS profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Partner reads own business record" on public.partners;
create policy "Partner reads own business record"
  on public.partners for select to authenticated
  using (owner_user_id = (select auth.uid()));

drop policy if exists "Admins read all WAFAPASS partners" on public.partners;
create policy "Admins read all WAFAPASS partners"
  on public.partners for select to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Users read related point transactions" on public.point_transactions;
create policy "Users read related point transactions"
  on public.point_transactions for select to authenticated
  using (
    customer_user_id = (select auth.uid())
    or exists (
      select 1
      from public.partners p
      where p.id = point_transactions.partner_id
        and p.owner_user_id = (select auth.uid())
    )
  );

-- A partner activates its single registered device. A second, different device
-- is rejected until an administrator resets the partner_devices row.
create or replace function public.wafapass_activate_partner_device(p_device_token text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_partner_id uuid;
  v_hash bytea;
  v_existing_hash bytea;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if p_device_token is null or length(p_device_token) < 32 or length(p_device_token) > 200 then
    raise exception 'Invalid device token';
  end if;

  select p.id into v_partner_id
  from public.partners p
  where p.owner_user_id = auth.uid() and p.is_active = true;

  if v_partner_id is null then
    raise exception 'Active partner account not found';
  end if;

  v_hash := extensions.digest(convert_to(p_device_token, 'UTF8'), 'sha256');

  insert into public.partner_devices(partner_id, device_token_hash)
  values (v_partner_id, v_hash)
  on conflict (partner_id) do nothing;

  select d.device_token_hash into v_existing_hash
  from public.partner_devices d
  where d.partner_id = v_partner_id
  for update;

  if v_existing_hash is distinct from v_hash then
    raise exception 'This partner account is already linked to another device';
  end if;

  update public.partner_devices
  set last_seen_at = now()
  where partner_id = v_partner_id;

  return true;
end;
$$;

-- The only operation that can award points. It checks the signed-in partner,
-- the registered device token, the customer's unguessable QR UUID and the
-- partner's server-side stamp settings. The client cannot choose point value.
create or replace function public.wafapass_award_points(
  p_customer_qr uuid,
  p_device_token text
)
returns table(customer_name text, points_awarded integer, new_balance bigint)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_partner public.partners%rowtype;
  v_device_hash bytea;
  v_stored_hash bytea;
  v_customer public.profiles%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if p_device_token is null or length(p_device_token) < 32 or length(p_device_token) > 200 then
    raise exception 'Invalid device token';
  end if;

  select * into v_partner
  from public.partners p
  where p.owner_user_id = auth.uid() and p.is_active = true;

  if v_partner.id is null then
    raise exception 'Active partner account not found';
  end if;

  v_device_hash := extensions.digest(convert_to(p_device_token, 'UTF8'), 'sha256');
  select d.device_token_hash into v_stored_hash
  from public.partner_devices d
  where d.partner_id = v_partner.id
  for update;

  if v_stored_hash is null or v_stored_hash is distinct from v_device_hash then
    raise exception 'Unregistered device. Activate this partner device first.';
  end if;

  select * into v_customer
  from public.profiles pr
  where pr.customer_qr = p_customer_qr
    and pr.account_role = 'customer'
  for update;

  if v_customer.id is null then
    raise exception 'Customer QR code not found';
  end if;

  update public.profiles
  set points_balance = points_balance + v_partner.stamp_points
  where id = v_customer.id
  returning * into v_customer;

  insert into public.point_transactions(customer_user_id, partner_id, points)
  values (v_customer.id, v_partner.id, v_partner.stamp_points);

  update public.partner_devices
  set last_seen_at = now()
  where partner_id = v_partner.id;

  return query
  select v_customer.full_name, v_partner.stamp_points, v_customer.points_balance;
end;
$$;

revoke all on function public.wafapass_activate_partner_device(text) from public, anon;
revoke all on function public.wafapass_award_points(uuid, text) from public, anon;
grant execute on function public.wafapass_activate_partner_device(text) to authenticated;
grant execute on function public.wafapass_award_points(uuid, text) to authenticated;


-- Limited customer QR lookup: partner-owned device only.
create or replace function public.wafapass_lookup_customer(
  p_customer_qr uuid,
  p_device_token text
)
returns table(customer_name text, customer_city text, customer_qr uuid, points_balance bigint)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_partner_id uuid;
  v_expected_hash bytea;
  v_presented_hash bytea;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if p_device_token is null or length(p_device_token) < 32 or length(p_device_token) > 200 then
    raise exception 'Invalid device token';
  end if;
  select p.id into v_partner_id from public.partners p
    where p.owner_user_id = auth.uid() and p.is_active = true;
  if v_partner_id is null then raise exception 'Active partner account not found'; end if;
  v_presented_hash := extensions.digest(convert_to(p_device_token, 'UTF8'), 'sha256');
  select d.device_token_hash into v_expected_hash from public.partner_devices d where d.partner_id = v_partner_id;
  if v_expected_hash is null or v_expected_hash is distinct from v_presented_hash then
    raise exception 'Unregistered partner device';
  end if;
  return query select pr.full_name, pr.city, pr.customer_qr, pr.points_balance
    from public.profiles pr where pr.customer_qr = p_customer_qr and pr.account_role = 'customer';
end;
$$;
revoke all on function public.wafapass_lookup_customer(uuid, text) from public, anon;
grant execute on function public.wafapass_lookup_customer(uuid, text) to authenticated;


-- Public partner photos: public downloads, administrator-only uploads.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('partner-photos', 'partner-photos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true, file_size_limit=5242880, allowed_mime_types=array['image/jpeg','image/png','image/webp'];

drop policy if exists "WAFAPASS admins upload partner photos" on storage.objects;
create policy "WAFAPASS admins upload partner photos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'partner-photos'
    and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

create or replace function public.wafapass_public_partners()
returns table(business_name text, image_url text, stamp_mode text, stamp_points integer)
language sql stable security definer set search_path = ''
as $$
  select p.business_name, p.image_url, p.stamp_mode, p.stamp_points
  from public.partners p
  where p.is_active = true
  order by p.created_at desc;
$$;
revoke all on function public.wafapass_public_partners() from public;
grant execute on function public.wafapass_public_partners() to anon, authenticated;
