# AR Combat

A mobile-first browser game prototype for Android, built around a hybrid augmented-reality first-person experience.

## Current milestone: 0.1.0

- Responsive mobile-first game shell.
- Rear-camera permission and live camera preview (HTTPS required).
- Device WebXR immersive-AR support detection.
- Three selectable visual weapon identities: M416, AKM and AWM.
- Three.js first-person viewmodel rendering.
- Integrated rifle + two-arm tactical viewmodels for M416, AKM and AWM.
- Safe-space virtual target UI demonstration.

**Important:** this milestone is not yet a spatially anchored AR shooter. The target button currently displays a temporary screen-space test marker. WebXR session setup, spatial hit testing, enemy behaviour, and full weapon-specific fire/reload animation integration remain future milestones.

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
## Third-party 3D asset attribution

The integrated first-person viewmodels are adapted from the `cktang88/3d-fps` project (MIT-licensed project code; individual models retain their own asset licences):

- First-person gloved arms: **“Fps arms” by DJMaesen (bumstrum)**, CC BY 4.0: https://sketchfab.com/3d-models/fps-arms-9452ce4cddde4110a4fd73e555a8e412
- AWM rifle: **“AWM” by erhanmatur**, CC BY 4.0: https://sketchfab.com/3d-models/awm-bacc05ad5c074c9daa3aa7ca02766a6c
- M4A1 base rifle (used for the M416 visual slot): **“M4A1” by Firewarden**, CC BY 4.0: https://sketchfab.com/3d-models/m4a1-40d8ef818c7549a896371cbb1f64fec6
- AK-47 base rifle (used for the AKM visual slot): adapted from Operation Steel Tide; underlying gun meshes CC0. The arm assets remain CC BY 4.0.

Models are redistributed in modified, integrated first-person form. Original authors retain their rights; attribution is provided under the applicable Creative Commons terms.
