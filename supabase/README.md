# WAFAPASS backend setup

This backend is intentionally separate from Cairo Verre.

## Files
- `schema.sql`: tables, row-level security, customer QR identifiers, partner-device lock, and server-side points award functions.
- `functions/admin-create-partner/index.ts`: administrator-only partner account provisioning.
- `config.toml`: local Supabase CLI project configuration.

## Current status
The backend source is committed, but it has **not** been applied to a live Supabase project. The connected Supabase account currently exposes only the Cairo Verre organization/project. Do not use that project for WAFAPASS. Create a separate WAFAPASS Supabase organization/project first, then apply these files there.

## Setup after a dedicated project exists
1. In the new WAFAPASS project, enable email/password authentication. Keep public partner signup disabled; customers may sign up normally.
2. Run `schema.sql` in the new project's SQL Editor.
3. Create the first administrator account through Supabase Auth, then assign the trusted app metadata role from the SQL Editor:
   ```sql
   update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
     || jsonb_build_object('role', 'admin')
   where email = 'YOUR_ADMIN_EMAIL';

   update public.profiles
   set account_role = 'admin'
   where id = (select id from auth.users where email = 'YOUR_ADMIN_EMAIL');
   ```
   Replace the placeholder with the administrator email used for WAFAPASS.
4. Deploy `admin-create-partner` with JWT verification enabled. Configure the function's server-side Supabase URL and service-role secret using the project's Edge Function secrets. Never put the service-role secret in browser code.
5. The administrator provisions each shop using its name, owner's email, stamp mode (`visit` or `purchase`) and point value (100–1,000, increments of 100). The function creates exactly one Auth user for that shop and returns a one-time temporary password for secure handoff.
6. The owner signs in on the shop's dedicated device. The app generates a high-entropy device token once and calls `wafapass_activate_partner_device`. The database stores only its SHA-256 hash. A different device is rejected until an administrator clears that partner's device registration.
7. Customer stamping calls `wafapass_award_points`. The database reads the configured stamp value from the partner record; the browser cannot submit or alter the point amount.

## Security model
- Customer profiles and point balances are readable only by their owner.
- Partners can read only their own partner record.
- Point transactions are readable by the customer concerned and the partner that issued them.
- Browser clients have no direct insert/update/delete privileges on balances, partners, device records, or point transactions.
- Points are separate from any future $WAFA token. No token, wallet, exchange, or investment feature is implemented.
- The device lock is an application-level single registered device, not proof of a physical hardware identity. If browser storage is cleared, an administrator must reset the device registration before the owner can activate again.

## Not yet implemented
The current static PWA still runs its local preview. It is not connected to this backend. The next integration step is to replace localStorage customer/partner flows with Supabase Auth and the RPC functions, then test signup, login, one-device enforcement, QR stamping, balance updates, and RLS with separate customer and partner accounts.
