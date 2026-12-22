# AR Combat

A mobile-first browser game prototype for Android, built around a hybrid augmented-reality first-person experience.

## Current milestone: 0.1.0

- Responsive mobile-first game shell.
- Rear-camera permission and live camera preview (HTTPS required).
- Device WebXR immersive-AR support detection.
- Three selectable visual weapon identities: M416, AKM and AWM.
- Three.js rendering pipeline smoke test.
- Safe-space virtual target UI demonstration.

**Important:** this milestone is not yet a spatially anchored AR shooter. The target button currently displays a temporary screen-space test marker. WebXR session setup, hit testing, authored 3D weapon assets, enemy behaviour, and real game interactions are future milestones.

## Stack

- Vite + TypeScript
- Three.js
- WebXR feature detection (browser/device dependent)
- Cloudflare Pages planned for HTTPS hosting

## Local development

```bash
npm install
npm run dev
```

For camera access on a phone, use a secure HTTPS deployment or a trusted local development tunnel. Camera permission is not available on ordinary insecure HTTP origins.

## Safety

Use the prototype only in a clear, stationary, safe space. All targets and weapons are virtual game visuals. Never aim a device at people, animals, or traffic.