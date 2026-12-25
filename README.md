# WAFAPASS

WAFAPASS is a Morocco-first, mobile-first loyalty PWA prototype.

## Current preview features
- Customer registration and a personal QR loyalty pass
- Customer points balance, sample rewards and profile
- Partner sign-in preview using the business email and a generated initial preview password
- One partner record per business email in the local preview
- Partner chooses whether points are earned per visit or per purchase
- Partner chooses one stamp value from 100 to 1,000 points
- Partner scans a customer's QR code where the browser supports `BarcodeDetector`, or enters the customer's code manually
- Admin preview to register partner records
- Installable PWA shell

## Important limitations
This is still a **front-end preview only**. Data is stored in the browser's `localStorage`; it does not sync across devices. The partner preview password is stored locally and is not secure. The one-device-per-partner rule is **not enforced**. Customer and partner identities are not authenticated by a server, and point changes are not an authoritative ledger. Do not enter real customer or business data.

Before public launch, connect a dedicated WAFAPASS backend with secure customer and partner authentication, server-side point transactions, and server-enforced single-device partner sessions. Do not reuse the Cairo Verre Supabase project. $WAFA remains a concept shown as locked until 2030; there is no token, wallet, conversion, or trading implementation.

## Run locally
Serve this folder over HTTPS or localhost so camera and PWA features can work.
