"""
V3 realism benchmark — Test 03: Sculptural Lines.
One idea: a line becomes architecture. A burgundy lacquer ribbon draws itself through space on a curvature-continuous
NURBS path (order 5), sweeps past a tall arch whose silhouette is the same kind of line — a rounded-rectangle profile
swept along a G2 arch spine — in honed ivory stone. Contact with the floor, soft key light, slow controlled orbit.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy  # noqa: E402
import lib  # noqa: E402

A = lib.args()
FPS = int(A["fps"] or 30)
F = 6 * FPS
res = tuple(int(x) for x in A["res"].split("x")) if A["res"] else (1920, 1080)
s = lib.reset(fps=FPS, frames=F, res=res)
lib.render_setup(samples=int(A["samples"] or 128), preview=A["preview"], gpu=A["gpu"])
lib.world("studio", strength=0.22, rotation=math.radians(120))

lib.cyclorama(material=lib.plaster("#E8E1D4", tone=0.18, name="cove"), radius=3.0, width=20, depth=14)


def nurbs(name, pts, order=5, profile=None, bevel=None, mat=None, resolution=64, closed=False):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.resolution_u = resolution
    cu.render_resolution_u = resolution
    sp = cu.splines.new("NURBS")
    sp.points.add(len(pts) - 1)
    for p, xyz in zip(sp.points, pts):
        p.co = (*xyz, 1.0)
    sp.order_u = min(order, len(pts))
    sp.use_endpoint_u = not closed
    sp.use_cyclic_u = closed
    sp.use_smooth = True
    if profile is not None:
        cu.bevel_mode = "OBJECT"
        cu.bevel_object = profile
        cu.use_fill_caps = True
    elif bevel:
        cu.bevel_depth = bevel
        cu.bevel_resolution = 8
        cu.use_fill_caps = True
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    if mat:
        cu.materials.append(mat)
    return o


def profile_rounded_rect(name, w, h, r):
    """closed 2D profile: rounded rectangle (superellipse corners) — gives swept forms a crafted, bevelled edge"""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "2D"
    sp = cu.splines.new("POLY")
    pts = []
    n = 12
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a), 0))
    sp.points.add(len(pts) - 1)
    for p, xyz in zip(sp.points, pts):
        p.co = (*xyz, 1)
    sp.use_cyclic_u = True
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    o.hide_render = True
    o.hide_viewport = True
    return o


# ── the arch: a single swept line (legs + semicircle in one smooth spine) ──
H, R = 2.1, 0.62
spine = [(-R, 0, 0.0), (-R, 0, H * 0.45), (-R, 0, H * 0.8)]
for i in range(1, 8):
    a = math.pi - math.pi * i / 8
    spine.append((R * math.cos(a), 0, H * 0.8 + R * 0.95 * math.sin(a)))
spine += [(R, 0, H * 0.8), (R, 0, H * 0.45), (R, 0, 0.0)]
arch_prof = profile_rounded_rect("ArchProfile", 0.16, 0.24, 0.035)
arch = nurbs("Arch", spine, order=4, profile=arch_prof, mat=lib.stone("polished", "ivory", name="arch_stone"), resolution=48)
arch.location = (0.35, 0.9, 0.0)
arch.rotation_euler = (0, 0, math.radians(-12))

# ── the ribbon: a flat lacquer band drawing itself ──
rib_prof = profile_rounded_rect("RibbonProfile", 0.11, 0.009, 0.004)
rpts = [(-2.6, -1.2, 0.02), (-1.7, -0.9, 0.05), (-0.9, -0.2, 0.45), (-0.3, 0.6, 1.25), (0.35, 1.05, 1.9),
        (1.1, 0.85, 1.6), (1.35, 0.1, 0.9), (0.9, -0.5, 0.35), (0.2, -0.75, 0.04), (-0.6, -0.65, 0.02)]
ribbon = nurbs("Ribbon", rpts, order=5, profile=rib_prof, mat=lib.lacquer("burgundy", name="ribbon_lacquer"), resolution=96)
ribbon.data.twist_mode = "MINIMUM"
ribbon.data.twist_smooth = 4.0
cu = ribbon.data
cu.bevel_factor_mapping_end = "SPLINE"
cu.bevel_factor_end = 0.0
cu.keyframe_insert("bevel_factor_end", frame=1)
cu.bevel_factor_end = 1.0
cu.keyframe_insert("bevel_factor_end", frame=int(F * 0.78))
for fc in lib.iter_fcurves(cu.animation_data.action):
    for kp in fc.keyframe_points:
        kp.interpolation = "BEZIER"
        kp.easing = "EASE_IN_OUT"
        kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"

# a low ceramic vessel echoes the arch curve: lathe of a Catmull-Rom-smoothed profile (open rim, real wall thickness)
import bmesh  # noqa: E402
prof = [(0.0, 0.0), (0.15, 0.0), (0.2, 0.035), (0.215, 0.15), (0.17, 0.3), (0.1, 0.4), (0.088, 0.445), (0.098, 0.47)]


def catmull(pts, n=10):
    out = []
    P = [pts[0]] + pts + [pts[-1]]
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(n):
            t = k / n
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t
                                    + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t ** 3) for j in range(2)))
    out.append(pts[-1])
    return out


me = bpy.data.meshes.new("Vessel")
bm = bmesh.new()
vs = [bm.verts.new((r, 0, z)) for r, z in catmull(prof)]
for i in range(len(vs) - 1):
    bm.edges.new((vs[i], vs[i + 1]))
bm.to_mesh(me)
bm.free()
vo = bpy.data.objects.new("Vessel", me)
bpy.context.collection.objects.link(vo)
scr = vo.modifiers.new("Lathe", "SCREW")
scr.axis = "Z"
scr.steps = scr.render_steps = 128
scr.use_merge_vertices = True
scr.use_smooth_shade = True
so = vo.modifiers.new("Wall", "SOLIDIFY")
so.thickness = 0.008
so.offset = 1.0
sub = vo.modifiers.new("sub", "SUBSURF")
sub.levels = sub.render_levels = 1
vo.data.materials.append(lib.ceramic("ivory"))
vo.location = (-0.75, 0.25, 0.0)

lib.studio(key=(-2.8, -2.4, 3.2), target=(0, 0.5, 0.9), key_power=900, fill_power=160, rim_power=500, rim=(2.6, 2.8, 2.6), key_size=(3.0, 2.0))

cam = lib.camera((0, -6, 1.4), focal=50, fstop=4.0)
cam.data.dof.focus_object = lib.empty("Focus", (0.2, 0.4, 0.9))
lib.follow_path(cam, [(-3.4, -5.0, 1.0), (-1.9, -5.8, 1.25), (-0.2, -6.1, 1.45), (1.5, -5.7, 1.6), (2.6, -4.9, 1.7)], (1, F),
                target=lib.empty("Aim", (0.1, 0.4, 0.95)))

out = A["out"] or str(lib.ROOT / "renders" / "v3" / "tests" / "test03_lines" / "f_")
lib.output(out)
if A["still"]:
    lib.render(int(A["still"]))
elif A["frames"]:
    a, b = (int(x) for x in A["frames"].split("-"))
    s.frame_start, s.frame_end = a, b
    lib.render()
else:
    lib.render()
