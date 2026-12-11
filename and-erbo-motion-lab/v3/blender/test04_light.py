"""
V3 realism benchmark — Test 04: Lighting & Shadows.
Late-afternoon light moves through a real window (mullion geometry, outside the frame) across a still life on a
plaster ledge: a turned ceramic vessel, a travertine block, a leaning cotton card and a frosted-glass disc.
Nothing is painted: every shadow comes from the window and the objects; penumbrae widen with distance (a 0.35 m source
4.5 m away), contact shadows close under each object, glass throws a soft caustic-tinted shade, the light warms as it
sinks. Camera: 50 mm, f/5.6, almost locked off — the light is the motion.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy  # noqa: E402
import lib  # noqa: E402

A = lib.args()


def sim(s):
    # ledge + back wall in one continuous cove (no seam line)
    cove = lib.cyclorama(width=6, depth=4, height=3, radius=0.35)
    cove.name = "Cove"
    cove.location = (0, 0.55, 0)
    lib.lathe("Vessel", [(0.0, 0.0), (0.055, 0.0), (0.075, 0.02), (0.085, 0.09), (0.07, 0.2), (0.045, 0.27),
                         (0.04, 0.3), (0.047, 0.32)], wall=0.005, loc=(-0.12, 0.12, 0))
    blk = lib.rounded_box("Block", (0.16, 0.12, 0.11), loc=(0.16, 0.2, 0.055), rot=(0, 0, math.radians(-14)), bevel=0.006)
    blk.name = "Block"
    card = lib.rounded_box("Card", (0.15, 0.0012, 0.21), loc=(0.27, 0.3, 0.103), rot=(math.radians(-11), 0, math.radians(-8)), bevel=0.0005)
    card.name = "Card"
    bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=0.075, depth=0.012, location=(-0.035, -0.035, 0.073),
                                        rotation=(math.radians(76), 0, math.radians(24)))
    disc = bpy.context.object
    disc.name = "Disc"
    lib.smooth(disc, levels=2, bevel=0.003)
    # window: wall with an opening + mullions, off-camera; casts the light pattern
    win = []
    W, H, Z0, Y = 1.4, 1.1, 0.35, 0.0
    for nm, sz, loc in (("WinL", (0.6, 0.06, 2.2), (-W / 2 - 0.3, Y, 1.1)), ("WinR", (0.6, 0.06, 2.2), (W / 2 + 0.3, Y, 1.1)),
                        ("WinB", (W, 0.06, Z0), (0, Y, Z0 / 2)), ("WinT", (W, 0.06, 0.8), (0, Y, Z0 + H + 0.4)),
                        ("MulV", (0.035, 0.05, H), (0, Y, Z0 + H / 2)), ("MulH", (W, 0.05, 0.03), (0, Y, Z0 + H * 0.62))):
        o = lib.rounded_box(nm, sz, loc=loc, bevel=0.004)
        o.name = nm
        win.append(o)
    rig = lib.empty("WindowRig", (0, 0, 0))
    for o in win:
        o.parent = rig
    rig.location = (-1.9, -0.9, 0.0)
    rig.rotation_euler = (0, 0, math.radians(-58))
    for o in win:
        o.visible_camera = False
        o.visible_glossy = False


def look(s):
    F = s.frame_end
    O = bpy.data.objects
    lib.world("interior", strength=0.10, rotation=math.radians(200), tint="#F1EEE5", tint_mix=0.5)
    s.view_settings.exposure = -0.7
    O["Cove"].data.materials.append(lib.plaster("#E9E2D6", tone=0.22, name="ledge_plaster"))
    O["Vessel"].data.materials.append(lib.ceramic("#4A0D0F", name="glazed_burgundy"))
    O["Block"].data.materials.append(lib.stone("matte", "#D8CEBE", name="travertine"))
    O["Card"].data.materials.append(lib.paper("ivory", name="card_cotton"))
    O["Disc"].data.materials.append(lib.glass("frosted", rough=0.22))
    for nm in ("WinL", "WinR", "WinB", "WinT", "MulV", "MulH"):
        O[nm].data.materials.append(lib.matte("#2A2624", name="window_frame"))
    # the sun: a small, distant area light behind the window, sinking along an arc and warming
    sun = lib.area_light("Sun", (-5.2, -2.9, 2.6), (0.05, 0.15, 0.1), 2600, (0.35, 0.35), shape="DISK", color=(1.0, 0.9, 0.78))
    sun["v3_look"] = 1
    path = [(1, (-5.2, -3.4, 2.9), (1.0, 0.92, 0.82)), (F // 2, (-5.0, -2.6, 2.2), (1.0, 0.88, 0.74)),
            (F, (-4.7, -1.7, 1.6), (1.0, 0.83, 0.66))]
    for f, loc, c in path:
        sun.location = loc
        lib.look_at(sun, (0.05, 0.15, 0.1))
        sun.data.color = c
        sun.keyframe_insert("location", frame=f)
        sun.keyframe_insert("rotation_euler", frame=f)
        sun.data.keyframe_insert("color", frame=f)
    for ad in (sun.animation_data, sun.data.animation_data):
        for fc in lib.iter_fcurves(ad.action):
            for kp in fc.keyframe_points:
                kp.interpolation = "BEZIER"
                kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"
    # soft room bounce from camera side (cool, low) — keeps shadows open, not black
    lib.area_light("RoomFill", (1.6, -2.2, 1.0), (0, 0.1, 0.1), 28, (2.0, 1.5), color=(0.93, 0.95, 1.0))
    cam = lib.camera((0.32, -1.25, 0.42), focal=50, fstop=5.6)
    cam.data.dof.focus_object = lib.empty("Focus", (0.04, 0.08, 0.1))
    lib.follow_path(cam, [(0.36, -1.28, 0.43), (0.3, -1.22, 0.415), (0.24, -1.17, 0.4)], (1, F),
                    target=lib.empty("Aim", (0.06, 0.16, 0.12)))


lib.staged("test04_light", sim, look, A, fps=int(A["fps"] or 30), seconds=6, samples=192)
