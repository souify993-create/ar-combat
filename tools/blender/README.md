# Blender weapon pipeline

## AWM first-person pass

The AWM source asset is `public/assets/weapons/awm_first_person.glb`.
The Blender authoring script imports that file, preserves its imported geometry,
materials and first-person armature, and authors four named animation actions:

- `AWM_Idle`
- `AWM_Aim`
- `AWM_Fire`
- `AWM_Reload_Blockout`

The in-game controls now select Idle as the base loop, play Fire and Reload as
one-shot actions, and expose a hold-to-aim button for the AWM's Aim loop.

The reload clip is explicitly a pose blockout. The magazine and charging handle
are separate nodes in the source asset, but their pivots and hand contacts still
need visual inspection and adjustment in Blender before a convincing mechanical
reload can be claimed.

## Build without installing Blender on your phone

Push a change to this branch touching `tools/blender/` or the AWM source GLB.
The GitHub Actions workflow `.github/workflows/awm-blender-build.yml` installs
Blender and the system NumPy package required by Blender's glTF importer on a
hosted runner, then exports:

`public/assets/weapons/awm_first_person_animated.glb`

Download it from the workflow run's **Artifacts** section. The generated GLB is
an artifact, not automatically committed over the source asset.

## Local build

From the repository root with Blender 4.x installed:

`blender --background --python tools/blender/prepare_awm.py`

The script writes the animated GLB beside the original AWM asset. On Debian or
Ubuntu, install Blender together with `python3-numpy` so the bundled glTF
importer can load NumPy.
