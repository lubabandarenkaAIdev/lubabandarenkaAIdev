"""
and.erbo — "The Art of Becoming". One continuous 20 s film (30 fps, 600 frames), one set, one light, one camera move.
Each state ends on the shape the next begins with:
  1  line   (f1–100)   a Bordeaux metal line draws itself in the air and closes into a ring
  2  rings  (f80–300)  two more rings draw inside it (ivory porcelain, Bordeaux metal) and turn like an armillary
                        sphere — concentric radii 0.56 / 0.41 / 0.27 m, tube 0.045 m: they can never touch
  3  melt   (f300–380) the rings become liquid (metaballs placed on the rings' exact circles) and flow into drops
  4  glass  (f350–470) a pane of reeded glass slides in front; the drops drift behind it, broken by the reeds
  5  silk   (f430–500) Bordeaux silk, let go from above, falls through the frame in front of everything (cloth sim,
                        pre-hung so it falls with gravity folds) and wipes the frame
  6  name   (f468–600) behind the silk: "and.erbo" in Bordeaux metal, "THE ART OF BECOMING" below
Palette: Bordeaux metal under a clear coat, ivory porcelain, ivory set, ink only in reflections and the subtitle.
"""
import math
import os
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402
import lib  # noqa: E402

A = lib.args()
# ASPECT=9x16: the vertical cut (Reels / TikTok) of the same film — same set, light and camera path; the silk is
# taller so it still covers the whole (taller) frame at the change. Built into its own scene file.
VERT = os.environ.get("ASPECT") == "9x16"
CEN = Vector((0.0, 0.0, 1.0))
RINGS = (("RingA", 0.56, (90, 0, 0), "X", 1.0), ("RingB", 0.41, (90, 0, 60), "Y", -1.35), ("RingC", 0.27, (90, 50, -30), "X", 1.8))
TUBE = 0.045
SW = 300            # rings → liquid
TITLE = 486 if VERT else 468   # name appears behind the silk (frame where the silk covers everything that changes)


def hide_keys(o, shown_from=None, hidden_from=None):
    """visibility switches on exact frames (constant interpolation)"""
    def key(f, hidden):
        o.hide_render = o.hide_viewport = hidden
        o.keyframe_insert("hide_render", frame=f)
        o.keyframe_insert("hide_viewport", frame=f)
    if shown_from is not None:
        key(1, True)
        key(shown_from, False)
    if hidden_from is not None:
        if shown_from is None:
            key(1, False)
        key(hidden_from, True)


def ring_curve(name, R, lead_in=False, closed=False):
    """a circle of radius R in local XY as a round-profile curve; ring A also gets a lead-in line flowing into it.
    closed=True: a seamless cyclic ring (shown once the drawing is complete — the open one leaves a cap seam)"""
    pts = []
    if lead_in and not closed:
        # the line arrives from the left, below, and joins the circle tangentially at angle π (point (−R, 0))
        for i in range(10):
            u = i / 10
            # arrives moving +y at (−R, 0), the circle's own tangent there: no kink where line becomes ring
            pts.append((-R - 0.75 * (1 - u) ** 2, -0.95 * (1 - u), 0.18 * math.sin(math.pi * (1 - u))))
    n = 128
    for i in range(n if closed else n + 1):
        a = math.pi + 2 * math.pi * i / n * (-1)   # from (−R, 0) going round, back to the start
        pts.append((R * math.cos(a), R * math.sin(a), 0.0))
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    sp = cu.splines.new("NURBS")
    sp.points.add(len(pts) - 1)
    for p, xyz in zip(sp.points, pts):
        p.co = (*xyz, 1.0)
    sp.order_u = 3
    sp.resolution_u = 6
    if closed:
        sp.use_cyclic_u = True
    else:
        sp.use_endpoint_u = True
    cu.bevel_depth = TUBE
    cu.bevel_resolution = 10
    cu.use_fill_caps = not closed
    cu.bevel_factor_mapping_start = cu.bevel_factor_mapping_end = "SPLINE"
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    o.data.splines[0].use_smooth = True
    # length share of the lead-in (for the tail retract)
    L = [0.0]
    for a, b in zip(pts, pts[1:]):
        L.append(L[-1] + (Vector(b) - Vector(a)).length)
    lead = L[10] / L[-1] if (lead_in and not closed) else 0.0
    return o, lead


def chain_matrix(o, f):
    """world matrix of o at frame f, evaluated from the F-curves of o and its parents (no depsgraph needed)"""
    from mathutils import Euler
    m = Matrix.Identity(4)
    while o is not None:
        loc, rot = Vector(o.location), Euler(o.rotation_euler)
        if o.animation_data and o.animation_data.action:
            for fc in lib.iter_fcurves(o.animation_data.action):
                if fc.data_path == "rotation_euler":
                    rot[fc.array_index] = fc.evaluate(f)
                elif fc.data_path == "location":
                    loc[fc.array_index] = fc.evaluate(f)
        m = Matrix.Translation(loc) @ rot.to_matrix().to_4x4() @ m
        o = o.parent
    return m


def key_factor(cu, attr, frames_vals):
    for f, v in frames_vals:
        setattr(cu, attr, v)
        cu.keyframe_insert(attr, frame=f)


def sim(s):
    rnd = random.Random(7)
    cove = lib.cyclorama(width=14, depth=10, height=6, radius=2.0)
    cove.name = "Cove"
    lib.collider(cove, friction=4)

    # ── 1–2: line → rings (each ring on a gimbal empty: a fixed tilt, then a spin about a diameter) ──
    gyro = lib.empty("Gyro", tuple(CEN))
    for kf, z in ((100, 0.0), (SW, math.radians(38))):
        gyro.rotation_euler = (0, 0, z)
        gyro.keyframe_insert("rotation_euler", frame=kf)
    rings = {}
    for name, R, tilt, axis, speed in RINGS:
        tilt_e = lib.empty(f"{name}_Tilt", (0, 0, 0))
        tilt_e.parent = gyro
        tilt_e.rotation_euler = [math.radians(a) for a in tilt]
        spin = lib.empty(f"{name}_Spin", (0, 0, 0))
        spin.parent = tilt_e
        o, lead = ring_curve(f"{name}_Draw", R, lead_in=(name == "RingA"))
        o.parent = spin
        ring, _ = ring_curve(name, R, closed=True)
        ring.parent = spin
        cu = o.data
        if name == "RingA":
            key_factor(cu, "bevel_factor_end", ((1, 0.12), (85, 1.0)))
            key_factor(cu, "bevel_factor_start", ((40, 0.0), (100, lead)))
            done = 100
            hide_keys(o, hidden_from=done)
        else:
            f0 = 80 if name == "RingB" else 110
            key_factor(cu, "bevel_factor_end", ((f0, 0.0), (f0 + 60, 1.0)))
            done = f0 + 60
            hide_keys(o, shown_from=f0 + 1, hidden_from=done)
        hide_keys(ring, shown_from=done, hidden_from=SW)
        # spin about a diameter, after the ring is closed
        idx = 0 if axis == "X" else 1
        rot = [0.0, 0.0, 0.0]
        spin.rotation_euler = rot
        spin.keyframe_insert("rotation_euler", frame=done)
        rot[idx] = speed * math.radians(170) * (SW - done) / 200
        spin.rotation_euler = rot
        spin.keyframe_insert("rotation_euler", frame=SW)
        rings[name] = (ring, R)

    # ── 3: rings → liquid: metaball elements on each ring's exact circle at frame SW, then flowing into drops ──
    # (positions computed from the animation itself: matrix_world is not re-evaluated reliably inside the build)
    targets_metal = [Vector(v) for v in ((-0.55, 0.25, 1.36), (-0.22, 0.2, 1.12), (0.28, 0.3, 0.8), (0.02, 0.15, 0.62), (0.5, 0.3, 1.42))]
    target_ivory = Vector((0.5, 0.55, 0.66))
    for mb_name, members, targets in (("Liquid", ("RingA", "RingC"), targets_metal), ("Pearl", ("RingB",), [target_ivory])):
        mbd = bpy.data.metaballs.new(mb_name)
        mbd.resolution, mbd.render_resolution, mbd.threshold = 0.03, 0.012, 0.6
        mbo = bpy.data.objects.new(mb_name, mbd)
        bpy.context.collection.objects.link(mbo)
        k = 0
        for rn in members:
            o, R = rings[rn]
            mw = chain_matrix(o, SW)
            assert (mw.translation - CEN).length < 1e-3, f"ring world matrix not evaluated {mw.translation}"
            n = int(2 * math.pi * R / 0.022)
            for i in range(n):
                a = 2 * math.pi * i / n
                p = mw @ Vector((R * math.cos(a), R * math.sin(a), 0.0))
                e = mbd.elements.new()
                e.radius = 0.07
                e.co = p
                tgt = min(targets, key=lambda t: (t - p).length) if len(targets) > 1 else targets[0]
                jitter = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))) * 0.012
                d0 = SW + int(20 * i / n)            # the ring lets go progressively, neighbours flow together
                path = f"elements[{k}].co"
                mbd.keyframe_insert(path, frame=SW)
                mbd.keyframe_insert(path, frame=d0)
                e.co = (p + tgt) / 2 + Vector((0, 0, -0.08))          # a sag on the way: liquid, not a magnet
                mbd.keyframe_insert(path, frame=d0 + 26)
                e.co = tgt + jitter
                mbd.keyframe_insert(path, frame=d0 + 58)
                drift = Vector((0.06 * math.sin(k), 0.0, 0.05 * math.cos(k * 0.7)))
                e.co = tgt + jitter + drift
                mbd.keyframe_insert(path, frame=TITLE)
                k += 1
        hide_keys(mbo, shown_from=SW, hidden_from=TITLE)
    s.frame_set(1)

    # ── 4: reeded glass slides in ──
    glass = lib_fluted_glass("Reeds", loc=(2.6, -0.3, 1.02), rot=(math.radians(90), 0, 0))
    for f, x in ((350, 2.6), (420, -0.04)):
        glass.location.x = x
        glass.keyframe_insert("location", frame=f)
    hide_keys(glass, hidden_from=TITLE)

    # ── 5: silk falls through the frame in front of everything (wipe) ──
    silk = lib.cloth_sheet("Silk", size=(2.3, 3.4) if VERT else (2.7, 2.0), cuts=(100, 150) if VERT else (120, 90),
                           loc=(0.0, -1.55, 4.45 if VERT else 2.85),
                           rot=(math.radians(90), 0, math.radians(4)), kind="silk", frames=(430, 600))
    vs = silk.data.vertices
    wz = lambda v: (silk.matrix_world @ v.co).z  # noqa: E731
    top = max(wz(v) for v in vs)
    edge = [v for v in vs if wz(v) > top - 1e-4]
    corners = [min(edge, key=lambda v: v.co.x).index, max(edge, key=lambda v: v.co.x).index]
    for v in vs:
        v.co.z += 0.015 * math.sin(v.co.x * 9.0) * math.cos(v.co.y * 4.0)
    silk.modifiers["Cloth"].settings.bending_stiffness = 0.8
    silk.modifiers["Cloth"].settings.air_damping = 2.0
    sm = silk.modifiers.new("SoftFolds", "CORRECTIVE_SMOOTH")
    sm.factor, sm.iterations, sm.smooth_type = 0.6, 6, "LENGTH_WEIGHTED"
    silk.modifiers.move(silk.modifiers.find("SoftFolds"), 1)
    cur = s.frame_current
    s.frame_set(430)
    lib.cloth_prehang(silk, corners, frames=70, gather=0.12)
    s.frame_set(cur)
    silk.modifiers["Cloth"].settings.time_scale = 0.6

    # ── 6: the name ──
    lib.text_object("and.erbo", font="bodoni-moda-display-italic-400", size=0.46, extrude=0.035, bevel=0.006,
                    loc=(0.0, 0.0, 0.98)).name = "Title"
    lib.text_object("THE ART OF BECOMING", font="manrope-500", size=0.085, extrude=0.0, bevel=0.0,
                    loc=(0.0, 0.0, 0.76), spacing=1.5).name = "Subtitle"
    for n in ("Title", "Subtitle"):
        hide_keys(bpy.data.objects[n], shown_from=TITLE)

    for o in s.objects:
        if o.animation_data and o.animation_data.action:
            for fc in lib.iter_fcurves(o.animation_data.action):
                if "hide" in fc.data_path:
                    for kp in fc.keyframe_points:
                        kp.interpolation = "CONSTANT"


def lib_fluted_glass(name, w=0.86, h=1.08, flute=0.065, depth=0.022, thick=0.03, loc=(0, 0, 0), rot=(0, 0, 0)):
    """reeded glass: the front face is a row of half-round flutes (true geometry, refracts properly)"""
    nx = int(w / flute) * 16
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=nx, y_subdivisions=2, size=1)
    o = bpy.context.object
    o.name = name
    for v in o.data.vertices:
        x = v.co.x * w
        ph = (x / flute) % 1.0
        v.co = (x, v.co.y * h, depth * math.sqrt(max(0.0, 1 - (2 * ph - 1) ** 2)))
    sol = o.modifiers.new("Thick", "SOLIDIFY")
    sol.thickness, sol.offset = thick, -1
    bv = o.modifiers.new("Edge", "BEVEL")
    bv.width, bv.segments, bv.limit_method = 0.003, 2, "ANGLE"
    for p in o.data.polygons:
        p.use_smooth = True
    o.location, o.rotation_euler = loc, rot
    return o


def liquid_metal(color="#4A0E12", rough=0.22, name="liquid_metal"):
    """Bordeaux candy metal: deep wine metallic base under a clear glossy coat — white chrome-like highlights,
    Bordeaux body (bare red metal saturates every reflection to scarlet)."""
    m, g, p = lib._mat(name)
    p.inputs["Base Color"].default_value = lib.col(color)
    p.inputs["Metallic"].default_value = 1.0
    p.inputs["Roughness"].default_value = rough
    p.inputs["Coat Weight"].default_value = 1.0
    p.inputs["Coat Roughness"].default_value = 0.015
    p.inputs["Coat IOR"].default_value = 1.6
    return m


def look(s):
    O = bpy.data.objects
    lib.world("studio", strength=0.5, rotation=math.radians(30))
    s.view_settings.exposure = -0.7
    O["Cove"].data.materials.append(lib.plaster("#F2EEE5", tone=0.1, name="cove"))
    metal = liquid_metal()
    ivory = lib.ceramic("ivory")
    for n in ("RingA", "RingC", "RingA_Draw", "RingC_Draw", "Liquid", "Title"):
        O[n].data.materials.append(metal)
    # metaballs re-polygonise every frame: Cycles can pair unrelated vertices between shutter samples when the
    # vertex count happens to match, smearing a translucent membrane (seen at f301) — no motion blur on the liquid
    for n in ("Liquid", "Pearl"):
        O[n].cycles.use_motion_blur = False
    for n in ("RingB", "RingB_Draw", "Pearl"):
        O[n].data.materials.append(ivory)
    O["Reeds"].data.materials.append(lib.glass("reeded_glass", tint="ivory", tint_amount=0.04))
    O["Silk"].data.materials.append(lib.silk("#3E080B", weave_scale=1400))
    O["Subtitle"].data.materials.append(lib.matte("#141414", rough=0.6, name="ink_type"))
    lib.area_light("StripL", (-2.2, -0.6, 1.3), tuple(CEN), 260, (0.3, 2.6), spread=40)
    lib.area_light("StripR", (2.0, 0.4, 1.4), tuple(CEN), 200, (0.3, 2.6), spread=40)
    lib.area_light("Top", (0.0, -0.4, 3.4), tuple(CEN), 380, (2.6, 1.6), spread=90)
    flag = lib.matte("#141414", rough=0.9, name="ink_flag")
    for nm, loc in (("FlagL", (-1.6, -1.6, 1.2)), ("FlagR", (1.7, -1.4, 1.0))):
        bpy.ops.mesh.primitive_plane_add(size=1, location=loc)
        f = bpy.context.object
        f.name = nm
        f.scale = (0.9, 2.2, 1)
        lib.look_at(f, tuple(CEN))
        f.data.materials.append(flag)
        f.visible_camera = False
    cam = lib.camera((0.0, -4.6, 1.15), focal=85 if VERT else 70, fstop=5.6)
    # one slow move for the whole film: a drift from left to right with a gentle push-in
    lib.follow_path(cam, [(-0.9, -4.8, 1.25), (-0.3, -4.6, 1.15), (0.3, -4.4, 1.1), (0.15, -4.0, 1.05)], (1, s.frame_end),
                    target=lib.empty("Aim", tuple(CEN)))
    cam.data.dof.focus_object = O["Aim"]


lib.staged("film01_becoming_vertical" if VERT else "film01_becoming", sim, look, A, fps=30, seconds=20, samples=96,
           res=(1080, 1920) if VERT else (1920, 1080))
