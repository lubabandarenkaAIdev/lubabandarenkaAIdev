"""
V3 realism benchmark — Test 03: Sculptural Lines.
One idea: a line becomes architecture. A Bordeaux satin ribbon falls across a tall arch and settles over its crown under its own
weight (cloth simulation; r1/r2 used a rigid lacquer band that hung unsupported in the air) — the arch whose silhouette is the same kind of line — a rounded-rectangle profile
swept along a G2 arch spine — in honed ivory stone. Contact with the floor, soft key light, slow controlled orbit.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy  # noqa: E402
import lib  # noqa: E402

A = lib.args()


def sim(s):
    cove = lib.cyclorama(radius=3.0, width=20, depth=14)
    cove.name = "Cove"
    # ── the arch: a single swept line (legs + semicircle in one smooth spine) ──
    H, R = 2.1, 0.62
    spine = [(-R, 0, 0.0), (-R, 0, H * 0.45), (-R, 0, H * 0.8)]
    for i in range(1, 8):
        a = math.pi - math.pi * i / 8
        spine.append((R * math.cos(a), 0, H * 0.8 + R * 0.95 * math.sin(a)))
    spine += [(R, 0, H * 0.8), (R, 0, H * 0.45), (R, 0, 0.0)]
    arch_prof = lib.profile_rounded_rect("ArchProfile", 0.16, 0.24, 0.035)
    arch = lib.nurbs("Arch", spine, order=4, profile=arch_prof, resolution=48)
    arch.location = (0.35, 0.9, 0.0)
    arch.rotation_euler = (0, 0, math.radians(-12))

    # ── the ribbon (r3 physics): a long satin ribbon is dropped across the arch's crown and settles over it under
    # its own weight — both tails fall along the legs and pool on the floor. r1/r2 used a rigid lacquer band drawn
    # along a curve; it hung in the air with no support, which no viewer believes.
    # collisions need a mesh: bake the swept curve into geometry (same shape, now a collider)
    bpy.ops.object.select_all(action="DESELECT")
    arch.select_set(True)
    bpy.context.view_layer.objects.active = arch
    bpy.ops.object.convert(target="MESH")
    arch = bpy.context.view_layer.objects.active
    for p in arch.data.polygons:
        p.use_smooth = True
    lib.collider(arch, friction=4)
    lib.collider(cove, friction=6)
    top = H * 0.8 + R * 0.95 + 0.12
    ang = math.radians(90 - 12)                       # across the arch plane (the arch is turned -12°)
    off = 0.18                                        # slightly off-centre: one tail longer, the drape is not symmetric
    ribbon = lib.cloth_sheet("Ribbon", size=(5.0, 0.12), cuts=(300, 6), kind="satin", frames=(1, s.frame_end),
                             loc=(0.35 + off * math.cos(ang), 0.9 + off * math.sin(ang), top + 0.55),
                             rot=(0, 0, ang), thickness=0.0015)
    ribbon.modifiers["Cloth"].settings.time_scale = 0.55   # slow motion: the fall is the shot

    # a low ceramic vessel echoes the arch curve: lathe of a Catmull-Rom profile (open rim, real wall thickness)
    vo = lib.lathe("Vessel", [(0.0, 0.0), (0.15, 0.0), (0.2, 0.035), (0.215, 0.15), (0.17, 0.3), (0.1, 0.4), (0.088, 0.445), (0.098, 0.47)],
                   wall=0.008)
    vo.location = (-0.75, 0.25, 0.0)


def look(s):
    O = bpy.data.objects
    lib.world("studio", strength=0.14, rotation=math.radians(120))
    s.view_settings.exposure = -1.8          # calibrated (see test01): burgundy stays burgundy, stone keeps texture
    O["Cove"].data.materials.append(lib.plaster("#E8E1D4", tone=0.28, name="cove"))
    O["Arch"].data.materials.append(lib.stone("matte", "#E4DCCD", name="arch_stone"))
    O["Ribbon"].data.materials.append(lib.silk("#4E0A0C", weave_scale=2200, name="ribbon_satin"))
    O["Vessel"].data.materials.append(lib.ceramic("ivory"))
    lib.studio(key=(-2.8, -2.4, 3.2), target=(0, 0.5, 0.9), key_power=520, fill_power=60, rim_power=380, rim=(2.6, 2.8, 2.6), key_size=(3.0, 2.0))

    cam = lib.camera((0, -6, 1.4), focal=50, fstop=4.0)
    cam.data.dof.focus_object = lib.empty("Focus", (0.2, 0.4, 0.9))
    lib.follow_path(cam, [(-3.4, -5.0, 1.0), (-1.9, -5.8, 1.25), (-0.2, -6.1, 1.45), (1.5, -5.7, 1.6), (2.6, -4.9, 1.7)], (1, s.frame_end),
                    target=lib.empty("Aim", (0.1, 0.4, 0.95)))


lib.staged("test03_lines", sim, look, A, fps=int(A["fps"] or 30), seconds=6, samples=128)
