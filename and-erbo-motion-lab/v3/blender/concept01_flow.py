"""
V3 concept 01 — "The Art of Becoming", continuous abstract film (styleframes).
Direction from the client's references: liquid metal behind fluted glass; nested metal rings. In the studio palette:
Bordeaux liquid metal, ivory porcelain, ivory set, ink only in reflections.
One form travels through connected states, each scene ending on the shape the next one starts from:
  line → rings (armillary: three nested rings, each turning on its own axis — concentric radii with clearance,
  so they never intersect) → the rings melt into liquid drops → the drops seen through fluted glass → the form
  settles into the a.e monogram.
This file renders styleframes of two states (SF=knot | glass) to agree on the look before animating.
"""
import math
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy  # noqa: E402
import lib  # noqa: E402

A = lib.args()
A["rebuild"] = True
SF = os.environ.get("SF", "knot")


def liquid_metal(color="#4A0E12", rough=0.22, name="liquid_metal"):
    """Bordeaux "candy" metal: a deep wine metallic base under a clear glossy coat. The coat gives white, sharp
    chrome-like highlights; the body stays Bordeaux instead of turning scarlet (a bare red metal saturates every
    reflection)."""
    m, g, p = lib._mat(name)
    p.inputs["Base Color"].default_value = lib.col(color)
    p.inputs["Metallic"].default_value = 1.0
    p.inputs["Roughness"].default_value = rough
    p.inputs["Coat Weight"].default_value = 1.0
    p.inputs["Coat Roughness"].default_value = 0.015
    p.inputs["Coat IOR"].default_value = 1.6
    return m


def fluted_glass(name, w=0.78, h=1.0, flute=0.065, depth=0.022, thick=0.03, loc=(0, 0, 0), rot=(0, 0, 0)):
    """A pane of reeded glass: the front face is a row of half-round flutes (true geometry, refracts properly)."""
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


def torus(name, R, r, rot):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=192, minor_segments=48)
    o = bpy.context.object
    o.name = name
    o.rotation_euler = [math.radians(a) for a in rot]
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def sim(s):
    cove = lib.cyclorama(width=12, depth=8, height=5, radius=1.8)
    cove.name = "Cove"
    if SF == "knot":
        # armillary: radii 0.56 / 0.41 / 0.27 with tube 0.05 → 0.05–0.09 m clearance between rings in any orientation
        torus("RingA", 0.56, 0.05, (68, 0, 24)).location = (0, 0, 1.0)
        torus("RingB", 0.41, 0.05, (18, 62, -32)).location = (0, 0, 1.0)
        torus("RingC", 0.27, 0.05, (-42, -18, 76)).location = (0, 0, 1.0)
    else:
        bpy.ops.object.metaball_add(type="BALL", radius=0.34, location=(0.12, 0.25, 1.12))
        mb = bpy.context.object
        mb.name = "Drops"
        mb.data.resolution, mb.data.render_resolution = 0.03, 0.012
        el = mb.data.elements
        # drops larger than the pane, so the form continues outside the glass (sharp) and inside it (broken by reeds)
        for loc, r in (((-0.55, 0.05, 0.3), 0.36), ((-0.2, -0.02, 0.08), 0.3), ((0.3, 0.1, -0.3), 0.4),
                       ((0.0, -0.1, -0.45), 0.18), ((0.5, 0.05, 0.38), 0.26)):
            e = el.new()
            e.co, e.radius = loc, r
        fluted_glass("Reeds", loc=(-0.05, -0.3, 1.05), rot=(math.radians(90), 0, 0))
        bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=0.3, location=(0.5, 0.45, 0.62))
        sp = bpy.context.object
        sp.name = "Pearl"
        for p in sp.data.polygons:
            p.use_smooth = True


def look(s):
    O = bpy.data.objects
    lib.world("studio", strength=0.5, rotation=math.radians(30))
    s.view_settings.exposure = -0.7
    O["Cove"].data.materials.append(lib.plaster("#F2EEE5", tone=0.1, name="cove"))
    metal = liquid_metal()
    for n in ("RingA", "RingC", "Drops"):
        if n in O:
            O[n].data.materials.append(metal)
    if "RingB" in O:
        O["RingB"].data.materials.append(lib.ceramic("ivory"))
    if "Reeds" in O:
        O["Reeds"].data.materials.append(lib.glass("reeded_glass", tint="ivory", tint_amount=0.04))
    if "Pearl" in O:
        O["Pearl"].data.materials.append(lib.ceramic("ivory"))
    # chrome needs something to reflect: two tall strip softboxes and a top sheet; ink flags make the dark bands
    lib.area_light("StripL", (-2.2, -0.6, 1.3), (0, 0, 1.0), 260, (0.3, 2.6), spread=40)
    lib.area_light("StripR", (2.0, 0.4, 1.4), (0, 0, 1.0), 200, (0.3, 2.6), spread=40)
    lib.area_light("Top", (0.0, -0.4, 3.4), (0, 0, 1.0), 380, (2.6, 1.6), spread=90)
    flag = lib.matte("#141414", rough=0.9, name="ink_flag")
    for nm, loc in (("FlagL", (-1.6, -1.6, 1.2)), ("FlagR", (1.7, -1.4, 1.0))):
        bpy.ops.mesh.primitive_plane_add(size=1, location=loc)
        f = bpy.context.object
        f.name = nm
        f.scale = (0.9, 2.2, 1)
        lib.look_at(f, (0, 0, 1.0))
        f.data.materials.append(flag)
        f.visible_camera = False
    lib.camera((0.0, -4.6, 1.15), target=(0, 0, 1.0), focal=70, fstop=5.6)


lib.staged(f"concept01_{SF}", sim, look, A, fps=30, seconds=1, samples=96, still_default=1)
