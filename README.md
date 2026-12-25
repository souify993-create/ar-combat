# WAFAPASS

WAFAPASS is a mobile-first loyalty PWA prototype based on the supplied Gemini HTML reference.

## Current preview
- Customer registration and personal QR pass
- Points balance and sample rewards
- Partner stamping screen with 100–1,000 point choices
- QR camera scanning where the browser supports BarcodeDetector
- Simple partner registration preview
- Installable PWA shell

## Important
This repository currently contains a **front-end preview only**. Data is stored in the browser's localStorage and is not shared between devices. The current customer and partner flows are not secure authentication, partner accounts are not provisioned, and point changes are not authoritative. Do not enter real customer or business data. Before public launch, connect a real database/authentication service and enforce the single-device partner session on the server. $WAFA is shown as locked until 2030; no token, wallet connection, conversion, or trading is implemented.

## Run locally
Serve this folder over HTTPS or localhost so camera and PWA features can work.