"""
Cairo Combat — AWM first-person animation authoring helper
Run with Blender 4.x:
  blender --background --python tools/blender/prepare_awm.py

This is a first animation pass for the existing AWM first-person GLB.
It preserves the imported mesh/materials, authors armature poses, and adds
separate magazine and charging-handle actions. Their travel still needs
runtime visual validation before the reload can be called final.
"""
import bpy
import os
import math

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
ASSET_DIR = os.path.join(ROOT, "public", "assets", "weapons")
SOURCE = os.environ.get("AWM_SOURCE", os.path.join(ASSET_DIR, "awm_first_person.glb"))
OUTPUT = os.path.join(ASSET_DIR, "awm_first_person_animated.glb")
FPS = 30  # Keep all first-person clips on a 30 fps timeline

def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablocks in (bpy.data.actions,):
        for block in list(datablocks):
            if block.users == 0:
                datablocks.remove(block)

def find_armature():
    candidates = [o for o in bpy.context.scene.objects if o.type == "ARMATURE"]
    if not candidates:
        raise RuntimeError("No armature found in AWM GLB")
    # Prefer the first-person rig by name, otherwise the largest skeleton.
    return next((o for o in candidates if "FPRig" in o.name), candidates[0])

def style_awm_materials():
    """Restore readable military material tones when external source maps are unavailable."""
    looks = {
        "arms": ((0.075, 0.088, 0.078, 1.0), 0.04, 0.86),
        "lambert3": ((0.145, 0.185, 0.145, 1.0), 0.28, 0.68),
        "lambert2": ((0.032, 0.040, 0.045, 1.0), 0.76, 0.38),
        "glass_lambert1": ((0.055, 0.13, 0.18, 1.0), 0.12, 0.16),
    }
    for material in bpy.data.materials:
        look = looks.get(material.name)
        if look is None:
            continue
        color, metallic, roughness = look
        material.diffuse_color = color
        material.use_nodes = True
        shader = material.node_tree.nodes.get("Principled BSDF")
        if shader is None:
            continue
        base = shader.inputs.get("Base Color")
        if base is not None and not base.is_linked:
            base.default_value = color
        metal = shader.inputs.get("Metallic")
        if metal is not None:
            metal.default_value = metallic
        rough = shader.inputs.get("Roughness")
        if rough is not None:
            rough.default_value = roughness

def set_pose(arm, values):
    bpy.context.view_layer.objects.active = arm
    arm.select_set(True)
    bpy.ops.object.mode_set(mode="POSE")
    for bone in arm.pose.bones:
        bone.rotation_mode = "XYZ"
        bone.location = (0.0, 0.0, 0.0)
        bone.rotation_euler = (0.0, 0.0, 0.0)
    for name, loc, rot in values:
        bone = arm.pose.bones.get(name)
        if bone is None:
            print("Skipping missing bone:", name)
            continue
        bone.location = loc
        bone.rotation_euler = tuple(math.radians(v) for v in rot)
    bpy.ops.object.mode_set(mode="OBJECT")

def key_pose(arm, frame, values):
    set_pose(arm, values)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="POSE")
    # Key every bone at every authored pose. This records explicit neutral
    # keys too, so a bone animated earlier in a clip returns to rest instead
    # of holding its previous pose at the final frame.
    for bone in arm.pose.bones:
        bone.keyframe_insert(data_path="location", frame=frame, group=bone.name)
        bone.keyframe_insert(data_path="rotation_euler", frame=frame, group=bone.name)
    bpy.ops.object.mode_set(mode="OBJECT")

def make_action(arm, name, keys, end_frame):
    action = bpy.data.actions.new(name)
    arm.animation_data_create()
    arm.animation_data.action = action
    for frame, pose in keys:
        key_pose(arm, frame, pose)
    # Blender 4.x exposed Action.fcurves directly. Blender 5.x uses
    # layered Actions and no longer exposes that property. Keyframes are
    # Bezier by default, so keep Blender's native interpolation here to
    # remain compatible with both versions.
    action["fps"] = FPS
    action["clip_length_frames"] = end_frame
    return action

def make_object_action(obj, name, keyed_locations, end_frame):
    """Animate a separate GLB part while preserving its authored rest transform."""
    if obj is None:
        raise RuntimeError("Missing AWM part required for animation: " + name)
    action = bpy.data.actions.new(name)
    obj.animation_data_create()
    obj.animation_data.action = action
    rest = obj.location.copy()
    for frame, offset in keyed_locations:
        obj.location = (rest.x + offset[0], rest.y + offset[1], rest.z + offset[2])
        obj.keyframe_insert(data_path="location", frame=frame, group=obj.name)
    obj.location = rest
    action["fps"] = FPS
    action["clip_length_frames"] = end_frame
    return action

def main():
    if not os.path.exists(SOURCE):
        raise FileNotFoundError("Missing source asset: " + SOURCE)

    clear_scene()
    bpy.ops.import_scene.gltf(filepath=SOURCE)
    style_awm_materials()
    arm = find_armature()
    print("Using armature:", arm.name)
    print("Available bones:", ", ".join(b.name for b in arm.data.bones))
    # These are independent authored GLB nodes, not guessed mesh bounds.
    magazine = bpy.data.objects.get("Magazine")
    charging_handle = bpy.data.objects.get("ChargingHandle")
    if magazine is None or charging_handle is None:
        raise RuntimeError("AWM GLB is missing the Magazine or ChargingHandle node")
    print("Reload parts:", magazine.name, charging_handle.name)

    # Bone names verified in the supplied AWM rig. Small, additive first-person
    # poses are deliberately conservative so the original weapon grip remains.
    idle = [
        (1, []),
        (16, [("Forearm_L", (0, 0, 0.002), (0.25, 0, -0.35)),
              ("Forearm_R", (0, 0, -0.002), (-0.2, 0, 0.3))]),
        (31, []),
    ]
    aim = [
        (1, []),
        (8, [("UpArm_L", (0, 0, 0), (-1.0, 0, 0.4)),
             ("Forearm_L", (0, 0, 0), (-1.4, 0, 0.2)),
             ("UpArm_R", (0, 0, 0), (0.8, 0, -0.3)),
             ("Forearm_R", (0, 0, 0), (1.1, 0, -0.2))]),
        (16, [("UpArm_L", (0, 0, 0), (-1.0, 0, 0.4)),
              ("Forearm_L", (0, 0, 0), (-1.4, 0, 0.2)),
              ("UpArm_R", (0, 0, 0), (0.8, 0, -0.3)),
              ("Forearm_R", (0, 0, 0), (1.1, 0, -0.2))]),
    ]
    fire = [
        (1, []),
        (2, [("Forearm_L", (0, 0, -0.012), (-2.2, 0, 0)),
             ("Forearm_R", (0, 0, -0.018), (-2.8, 0, 0)),
             ("Hand_R", (0, 0, -0.006), (-1.0, 0, 0))]),
        (4, [("Forearm_L", (0, 0, 0.004), (0.5, 0, 0)),
             ("Forearm_R", (0, 0, 0.006), (0.7, 0, 0))]),
        (9, []),
    ]
    # AWM_Aim is a one-shot transition. A separate static loop keeps the
    # aimed pose held without snapping back to neutral on every loop.
    aimed_pose = [
        ("UpArm_L", (0, 0, 0), (-1.0, 0, 0.4)),
        ("Forearm_L", (0, 0, 0), (-1.4, 0, 0.2)),
        ("UpArm_R", (0, 0, 0), (0.8, 0, -0.3)),
        ("Forearm_R", (0, 0, 0), (1.1, 0, -0.2)),
    ]
    aim_hold = [(1, aimed_pose), (16, aimed_pose)]
    aim_release = [(1, aimed_pose), (8, []), (16, [])]
    # A longer reload beat: support hand reaches the magazine, pulls it free,
    # seats the replacement, then returns to the foregrip.
    reload = [
        (1, []),
        (9, [("UpArm_L", (0, 0, 0), (7, 0, 4)),
             ("Forearm_L", (0, 0, 0), (18, 0, 8)),
             ("Hand_L", (0, 0, 0), (12, 0, 5)),
             ("UpArm_R", (0, 0, 0), (-2, 0, -2)),
             ("Forearm_R", (0, 0, 0), (4, 0, -2))]),
        (22, [("UpArm_L", (0, 0, 0), (13, 0, 8)),
              ("Forearm_L", (0, 0, 0), (28, 0, 14)),
              ("Hand_L", (0, 0, 0), (20, 0, 8)),
              ("UpArm_R", (0, 0, 0), (-4, 0, -2)),
              ("Forearm_R", (0, 0, 0), (8, 0, -3))]),
        (34, [("UpArm_L", (0, 0, 0), (13, 0, 8)),
              ("Forearm_L", (0, 0, 0), (28, 0, 14)),
              ("Hand_L", (0, 0, 0), (20, 0, 8))]),
        (47, [("UpArm_L", (0, 0, 0), (5, 0, 3)),
              ("Forearm_L", (0, 0, 0), (12, 0, 5)),
              ("Hand_L", (0, 0, 0), (8, 0, 3))]),
        (63, []),
    ]

    actions = [
        make_action(arm, "AWM_Idle", idle, 31),
        make_action(arm, "AWM_Aim", aim, 16),
        make_action(arm, "AWM_Aim_Hold", aim_hold, 16),
        make_action(arm, "AWM_Aim_Release", aim_release, 16),
        make_action(arm, "AWM_Fire", fire, 9),
        make_action(arm, "AWM_Reload_Blockout", reload, 63),
        # Animate the actual separate GLB parts in the same reload window.
        # The magazine travels down to clear the receiver, then returns to seat.
        make_object_action(magazine, "AWM_Magazine_Reload", [
            (1, (0.0, 0.0, 0.0)),
            (15, (0.0, -0.20, 0.0)),
            (27, (0.0, -0.20, 0.0)),
            (43, (0.0, 0.0, 0.0)),
            (63, (0.0, 0.0, 0.0)),
        ], 63),
        # AWM bolt handle cycles rearward and returns after the magazine seats.
        make_object_action(charging_handle, "AWM_Bolt_Cycle", [
            (1, (0.0, 0.0, 0.0)),
            (43, (0.0, 0.0, 0.0)),
            (48, (0.0, 0.0, 0.075)),
            (53, (0.0, 0.0, 0.075)),
            (58, (0.0, 0.0, 0.0)),
            (63, (0.0, 0.0, 0.0)),
        ], 63),
    ]

    # Export all authored actions as independent glTF animations.
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.scene.render.fps = FPS
    bpy.ops.export_scene.gltf(
        filepath=OUTPUT,
        export_format="GLB",
        use_selection=False,
        export_animations=True,
        export_animation_mode="ACTIONS",
        export_skins=True,
        export_morph=True,
        export_apply=False,
    )
    print("Exported:", OUTPUT)
    print("Actions:", ", ".join(a.name for a in actions))
    print("NOTE: Reload now includes separately animated magazine and charging-handle nodes; verify their travel and hand contact in runtime before calling it final.")

if __name__ == "__main__":
    main()
