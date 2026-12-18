"""
V3 realism benchmark — Test 03: Sculptural Lines.
One idea: a line becomes architecture. A roll of Bordeaux satin ribbon rolls across the floor and through a tall arch, unwinding as
it goes and laying the ribbon flat behind it (rolling without slip; r1/r2 used a rigid band hanging unsupported in the
air) — the arch is the same kind of line — a rounded-rectangle profile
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
    arch.rotation_euler = (0, 0, math.radians(-25))    # opening turned toward the camera's start, so the pass reads

    # ── the ribbon (r4, client direction): a roll of satin ribbon rolls across the floor, through the arch, and
    # unwinds as it goes — the ribbon is laid flat on the floor behind it. Rolling without slip: the roll turns by
    # exactly ds / r for every ds it travels, and its radius shrinks as ribbon leaves it (r² = r0² − t·s/π).
    # r1/r2 used a rigid lacquer band in the air that passed through the arch; r3 a dropped cloth that bounced.
    # r5 (client notes): the ribbon is already wound on a round spool at frame 1 — a narrow ribbon on a large,
    # clearly round roll (r4's wide band on a small radius read as a square block); the path runs diagonally across
    # the frame from front-left, through the arch, away from camera (r4 ran straight at camera and read as falling)
    W_R, RC, r0 = 0.075, 0.045, 0.13                  # ribbon width, card core radius, full roll radius
    T_V = 0.003                                       # thickness of the ribbon as laid on the floor
    C = (0.35, 0.9)
    # r6 fix: the arch (yaw a about Z) has its legs along (cos a, sin a); its opening faces its normal
    # (−sin a, cos a). r5 sent the roll along the legs' line — straight through both legs. Now the roll travels
    # along the normal, through the middle of the opening (−d = the normal); checked numerically below.
    ARCH_YAW = math.radians(-25)
    d = (math.sin(ARCH_YAW), -math.cos(ARCH_YAW))      # the roll travels along −d = the arch's normal
    S = (C[0] + 1.6 * d[0], C[1] + 1.6 * d[1])
    L = 2.7                                           # metres laid: the roll comes to rest a metre behind the arch
    E = (S[0] - L * d[0], S[1] - L * d[1])
    # physics check: the roll and the laid ribbon must clear both arch legs (leg half-depth 0.12 + roll half-width)
    ax = (math.cos(ARCH_YAW), math.sin(ARCH_YAW))
    for sgn in (-1, 1):
        leg = (C[0] + sgn * R * ax[0], C[1] + sgn * R * ax[1])
        # distance from the leg centre to the path line S→E
        vx, vy = leg[0] - S[0], leg[1] - S[1]
        dist = abs(vx * d[1] - vy * d[0])
        assert dist > 0.12 + r0 + 0.1, f"ribbon path hits an arch leg (clearance {dist:.2f} m)"
    for vx_, vy_ in ((-1.05, 0.95),):                 # the vessel (radius ≈ 0.22)
        dist = abs((vx_ - S[0]) * d[1] - (vy_ - S[1]) * d[0])
        assert dist > 0.22 + W_R, f"ribbon path hits the vessel (clearance {dist:.2f} m)"
    T_R = math.pi * (r0 * r0 - 0.075 ** 2) / L         # winding pitch: a few turns are still on the roll when it stops
    F = s.frame_end
    # travel: a push, then friction slows it — ease-out over the shot, at rest for the last 20 frames
    def travel(f):
        u = min(max((f - 1) / (F - 20 - 1), 0.0), 1.0)
        return L * (1 - (1 - u) ** 2.2)
    # laid ribbon: a flat curve S→E revealed up to the contact point
    prof = lib.profile_rounded_rect("RibbonProfile", W_R, T_V, 0.0008)
    laid = lib.nurbs("Ribbon", [(S[0], S[1], T_V * 0.5), (E[0], E[1], T_V * 0.5)], order=2, profile=prof, resolution=2)
    laid.data.twist_mode = "Z_UP"
    laid.data.splines[0].points[0].tilt = laid.data.splines[0].points[1].tilt = math.pi / 2
    cu = laid.data
    cu.bevel_factor_mapping_end = "SPLINE"
    # the roll: wound ribbon (cylinder whose radius shrinks) on a card core, axis horizontal, across the path
    bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=1.0, depth=W_R)
    roll = bpy.context.object
    roll.name = "Roll"
    bv = roll.modifiers.new("Edge", "BEVEL")
    bv.width, bv.segments, bv.limit_method = 0.004, 4, "ANGLE"
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=RC, depth=W_R * 1.04)
    core = bpy.context.object
    core.name = "Core"
    for o in (roll, core):
        for p in o.data.polygons:
            p.use_smooth = True
    heading = math.atan2(-d[1], -d[0])
    theta = 0.0
    prev = 0.0
    for f in range(1, F + 1):
        sx = travel(f)
        r = math.sqrt(max(r0 * r0 - T_R * sx / math.pi, RC * RC))
        theta += (sx - prev) / ((r + math.sqrt(max(r0 * r0 - T_R * prev / math.pi, RC * RC))) / 2)
        prev = sx
        x, y = S[0] - sx * d[0], S[1] - sx * d[1]
        for o, rad in ((roll, r), (core, None)):
            o.location = (x, y, r)
            # cylinder axis is local Z: lay it horizontal, across the direction of travel, then spin about it
            o.rotation_euler = (math.pi / 2, theta, heading)    # Rx lays the axis along −Y; Rz(heading) turns it across the path
            o.keyframe_insert("location", frame=f)
            o.keyframe_insert("rotation_euler", frame=f)
            if rad is not None:
                o.scale = (rad, rad, 1.0)
                o.keyframe_insert("scale", frame=f)
        cu.bevel_factor_end = max(sx / L, 0.0005)
        cu.keyframe_insert("bevel_factor_end", frame=f)
    for o in (roll, core, cu):
        for fc in lib.iter_fcurves(o.animation_data.action):
            for kp in fc.keyframe_points:
                kp.interpolation = "LINEAR"

    # a low ceramic vessel echoes the arch curve: lathe of a Catmull-Rom profile (open rim, real wall thickness)
    vo = lib.lathe("Vessel", [(0.0, 0.0), (0.15, 0.0), (0.2, 0.035), (0.215, 0.15), (0.17, 0.3), (0.1, 0.4), (0.088, 0.445), (0.098, 0.47)],
                   wall=0.008)
    vo.location = (-1.05, 0.95, 0.0)


def look(s):
    O = bpy.data.objects
    lib.world("studio", strength=0.14, rotation=math.radians(120))
    s.view_settings.exposure = -1.8          # calibrated (see test01): burgundy stays burgundy, stone keeps texture
    O["Cove"].data.materials.append(lib.plaster("#E8E1D4", tone=0.28, name="cove"))
    O["Arch"].data.materials.append(lib.stone("matte", "#E4DCCD", name="arch_stone"))
    satin = lib.silk("#4E0A0C", weave_scale=2200, name="ribbon_satin")
    O["Ribbon"].data.materials.append(satin)
    O["Roll"].data.materials.append(satin)
    O["Core"].data.materials.append(lib.paper("ivory", name="card_core"))
    O["Vessel"].data.materials.append(lib.ceramic("ivory"))
    lib.studio(key=(-2.8, -2.4, 3.2), target=(0, 0.5, 0.9), key_power=520, fill_power=60, rim_power=380, rim=(2.6, 2.8, 2.6), key_size=(3.0, 2.0))

    cam = lib.camera((0, -6, 1.4), focal=50, fstop=4.0)
    cam.data.dof.focus_object = O["Roll"]          # focus rides with the rolling ribbon
    lib.follow_path(cam, [(-3.6, -5.0, 1.05), (-2.7, -5.6, 1.2), (-1.7, -6.0, 1.35), (-0.8, -6.2, 1.5)], (1, s.frame_end),
                    target=lib.empty("Aim", (-0.05, 0.25, 0.85)))
    # r6: the orbit stays on the side the roll is seen through the opening from (a camera past x≈0 puts the right
    # leg in front of the laid ribbon and it reads as passing through the leg)
    # the aim drifts down from the arch to where the roll comes to rest, so the roll stays in frame
    aim = bpy.data.objects["Aim"]
    aim.keyframe_insert("location", frame=1)
    aim.location = (0.6, 1.35, 0.7)
    aim.keyframe_insert("location", frame=s.frame_end)


lib.staged("test03_lines", sim, look, A, fps=int(A["fps"] or 30), seconds=6, samples=128)
