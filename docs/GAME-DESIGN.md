# AR Combat — initial game architecture

## Product direction

- Working title: AR Combat
- First platform: Android phones
- Gameplay direction: hybrid — realistic-looking virtual game equipment and futuristic virtual opponents/effects
- First delivery: browser-based website prototype
- Repository: independent GitHub repository; do not couple to Cairo Verre or other projects

## Core experience

1. Player opens the HTTPS website.
2. Player grants camera permission and sees a live rear-camera preview.
3. The app checks whether the browser supports WebXR immersive AR.
4. Player selects one of three visual loadout identities: M416 Tactical, AKM Battle-Worn, or AWM Sniper.
5. In a later AR milestone, the player scans a safe play area and places virtual game content on detected surfaces.
6. A later gameplay milestone introduces virtual targets/opponents, score and mission progression.

## Technical layers

- Presentation: Vite, TypeScript, responsive HTML/CSS.
- 3D: Three.js; GLB assets loaded through GLTFLoader in the asset milestone.
- AR: WebXR immersive-ar where supported, with hit-test and local-floor/reference-space support after runtime capability checks.
- Camera fallback: getUserMedia preview, explicitly distinguished from spatial AR.
- Hosting: Cloudflare Pages with HTTPS.
- Future persistence: optional Supabase for accounts, progression and leaderboards; not required for the first playable prototype.

## Milestone plan

- M0: repository scaffold, responsive UI, camera preview, WebXR capability detection, Three.js smoke test.
- M1: asset pipeline and three original 3D weapon models matching the supplied visual references.
- M2: WebXR session lifecycle, hit-test surface placement and safe-space onboarding.
- M3: virtual target presentation, touch interaction, scoring and session reset.
- M4: enemy behaviours, missions, audio/visual feedback and performance tuning.
- M5: optional accounts, saved progression and leaderboards.

## Non-goals for M0

- No multiplayer.
- No user accounts or database.
- No claims of spatial AR when only a camera preview is active.
- No real-world weapon control or physical combat. All action is virtual game simulation.

## Device testing

Test on the actual target Android device over HTTPS. Record browser name/version, ARCore availability, WebXR immersive-ar support, camera permission result, frame rate and thermal behaviour. Provide a camera-only fallback when immersive AR is unavailable.