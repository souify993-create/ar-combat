# WAFAPASS

WAFAPASS is a Morocco-first, mobile-first loyalty PWA prototype.

## Current customer and partner preview
- Customer registration and personal QR loyalty pass
- Customer points balance, sample rewards and profile
- Partner sign-in preview and QR/manual customer lookup
- Partner stamp mode: per visit or per purchase
- Configurable partner stamp value from 100 to 1,000 points
- Admin preview for partner registration
- Installable PWA shell

## Backend source prepared
An isolated Supabase backend foundation is now included under `supabase/`:
- Relational profiles, partners, device registrations and point transactions
- Row Level Security policies
- Server-side partner-device activation and points-award functions
- Admin-only partner account provisioning Edge Function
- Setup and read-only verification instructions

**The backend has not yet been deployed or connected.** The connected Supabase account currently has only the Cairo Verre project, which must not be reused. A separate WAFAPASS Supabase project is required before applying `supabase/schema.sql` or deploying Edge Functions. See [supabase/README.md](supabase/README.md).

## Preview limitations
The current PWA still stores demo data in browser `localStorage`. It does not sync across devices and is not secure authentication. Do not enter real customer or business data until the backend integration and tests are complete.

The one-device-per-partner lock and server-side points ledger are designed in the backend source but are not active until deployment. $WAFA remains separate from loyalty points and is not implemented as a token, wallet, exchange, or investment product.

## Run locally
Serve this folder over HTTPS or localhost so camera and PWA features can work.
