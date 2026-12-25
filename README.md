# WAFAPASS

WAFAPASS is a Morocco-first, mobile-first loyalty PWA.

## Live backend connected
The PWA is now wired to the dedicated Supabase project in the CH7AL organization.

- Customer email/password registration and sign-in
- Personal customer QR generated from a unique database UUID
- Live points balance and transaction-backed stamp count
- Partner email/password sign-in
- One registered device per partner account
- QR lookup restricted to the authenticated partner's registered device
- Server-side points awarding using the partner's configured stamp value
- Partner activity history
- Admin-only partner enrollment Edge Function; temporary password is shown once

## Supabase source
The `supabase/` directory contains the SQL schema, Edge Function source, project configuration and verification instructions. The database currently contains four application tables with RLS enabled:
- `profiles`
- `partners`
- `partner_devices`
- `point_transactions`

The deployed Edge Function is `admin-create-partner` with JWT verification enabled.

## Remaining launch setup
- Create the first WAFAPASS administrator account and promote its trusted `app_metadata.role` to `admin`.
- Test customer registration/email confirmation, partner enrollment, first-device lock, QR scanning and points-award flow with test accounts.
- Configure production auth email settings.
- Partner reward redemption is not yet enabled; current reward cards are informational placeholders.

## Security notes
The three authenticated WAFAPASS RPCs use narrowly scoped `SECURITY DEFINER` functions because they must perform controlled operations across RLS-protected rows. Each verifies the signed-in user and, for partner operations, the registered device token. Anonymous execution is revoked. Supabase's security advisor flags these intentional authenticated RPCs for review; do not remove their checks or grant them to `anon`.

$WAFA is not implemented as a tradable token, wallet, exchange or investment product. Loyalty points remain separate.

## Run locally
Serve this folder over HTTPS or localhost. The browser module uses the public Supabase publishable key; no service-role key is present in the client.

## Hosting
Cloudflare Pages serves the static app directly from the repository root; no build command is required.
