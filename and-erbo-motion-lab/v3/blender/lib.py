"""
and.erbo Motion Lab V3 — Blender / Cycles production library.

Physically based scene building blocks shared by every V3 scene script:
  render setup (Cycles path tracing, OIDN denoise, AgX colour management, motion blur),
  studio lighting (softbox key, fill, rim strip, white bounce card, studio HDRI for reflections),
  a curved cyclorama (continuous-curvature cove, no visible seam),
  a real camera (focal length, sensor, aperture, focus distance, shutter angle, spline paths),
  and the PBR material library (silk, velvet, paper, lacquer, glass, frosted glass, polished/matte stone,
  ceramic, pigmented plaster, satin metal) in the approved and.erbo palette.

Run scene scripts with the Blender Python module (bpy, Blender 5.3):
  /home/user/blender-env/bin/python v3/blender/<scene>.py --out renders/v3/<name> [--preview]
On a workstation, `blender -b -P v3/blender/<scene>.py -- --out ...` works the same and can use the GPU (--gpu).
"""
import math
import os
import sys
from pathlib import Path

import time
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
FONTS = ROOT / "v3" / "fonts"
HDRI = Path(bpy.utils.resource_path("LOCAL")) / "datafiles" / "studiolights" / "world"

# approved palette (sRGB hex) — converted to linear for shading
# Approved and.erbo palette (as used on the studio site): Bordeaux, Creme ivory, Midnight black (ink), Charcoal grey,
# Flint grey (stone). Old V1/V2 key names stay as aliases so every scene picks up the approved values.
PALETTE = {
    "bordeaux": "#390B0E", "ivory": "#F2EEE5", "ink": "#141414", "charcoal": "#55534F", "stone": "#A49F97",
    "burgundy": "#390B0E", "black": "#141414", "taupe": "#A49F97",
    # not a brand colour: the shadow tone of Bordeaux, used only inside materials (velvet pile, ink density)
    "wine": "#24070A",
}


def srgb_to_lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def col(hexstr, a=1.0):
    h = PALETTE.get(hexstr, hexstr).lstrip("#")
    return tuple(srgb_to_lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (a,)


def mix(c1, c2, t):
    a, b = col(c1), col(c2)
    return tuple(a[i] * (1 - t) + b[i] * t for i in range(3)) + (1.0,)


# ───────────────────────────────────────────────────────────── arguments ──
def args():
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    o = {"out": None, "preview": False, "gpu": False, "frames": None, "still": None, "samples": None, "res": None, "fps": None,
         "rebuild": False, "save": False, "standard": False, "exposure": None}
    i = 0
    while i < len(a):
        k = a[i]
        if k in ("--preview", "--gpu", "--rebuild", "--save", "--standard"):
            o[k[2:]] = True
        elif k in ("--out", "--frames", "--still", "--samples", "--res", "--fps", "--exposure"):
            o[k[2:]] = a[i + 1]
            i += 1
        i += 1
    return o


# ──────────────────────────────────────────────────────────────── scene ──
def reset(fps=30, frames=150, res=(1920, 1080)):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.fps = fps
    s.frame_start, s.frame_end = 1, frames
    s.render.resolution_x, s.render.resolution_y = res
    s.render.resolution_percentage = 100
    return s


def render_setup(samples=128, noise=0.015, preview=False, gpu=False, motion_blur=True, shutter=0.5, caustics=False):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    c = s.cycles
    if gpu:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        for t in ("OPTIX", "CUDA", "HIP", "METAL", "ONEAPI"):
            try:
                prefs.compute_device_type = t
                prefs.get_devices()
                if any(d.type == t for d in prefs.devices):
                    for d in prefs.devices:
                        d.use = True
                    c.device = "GPU"
                    break
            except TypeError:
                continue
    c.samples = max(16, samples // 4) if preview else samples
    c.use_adaptive_sampling = True
    c.adaptive_threshold = noise * (2 if preview else 1)
    c.use_denoising = True
    c.denoiser = "OPENIMAGEDENOISE"
    c.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    c.denoising_prefilter = "ACCURATE"
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces = 12, 4, 6
    c.transmission_bounces, c.volume_bounces, c.transparent_max_bounces = 12, 0, 8
    c.caustics_reflective = caustics
    c.caustics_refractive = caustics
    c.blur_glossy = 0.5
    c.sample_clamp_indirect = 6.0
    s.render.use_persistent_data = True
    s.render.use_motion_blur = motion_blur
    s.render.motion_blur_shutter = shutter          # 0.5 = 180° shutter
    # shutter opens on the frame (not centred on it): centred blur on frame 1 sampled the un-simulated cloth before
    # the cache start and left a ghost on the first frame of the cloth tests (benchmark motion r1)
    s.render.motion_blur_position = "START"
    # resumable sequences: frames already on disk are skipped, so a restarted render continues where it stopped
    s.render.use_overwrite = False
    s.render.use_placeholder = False
    s.render.film_transparent = False
    s.render.threads_mode = "AUTO"
    # colour: AgX with a medium-high contrast look keeps the burgundy rich without clipping the ivory highlights
    vs = s.view_settings
    s.display_settings.display_device = "sRGB"
    vs.view_transform = "AgX"
    looks = [e.identifier for e in vs.bl_rna.properties["look"].enum_items_static] if hasattr(vs.bl_rna.properties["look"], "enum_items_static") else []
    for lk in ("AgX - Medium High Contrast", "Medium High Contrast"):
        try:
            vs.look = lk
            break
        except TypeError:
            continue
    vs.exposure, vs.gamma = 0.0, 1.0
    s.sequencer_colorspace_settings.name = "sRGB"
    return s


def output(path, still=False):
    s = bpy.context.scene
    os.makedirs(os.path.dirname(path) if not path.endswith("/") else path, exist_ok=True)
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGB"
    s.render.image_settings.color_depth = "16"
    s.render.filepath = path


def world(hdri="studio", strength=0.35, rotation=0.0, tint="ivory", tint_mix=0.4):
    """studio HDRI (CC0, bundled with Blender) for natural reflections, toned toward the palette and kept low:
    the area lights do the modelling, the HDRI only gives reflections and ambient fill."""
    w = bpy.data.worlds.new("World")
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Rotation"].default_value[2] = rotation
    env = nt.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(str(HDRI / f"{hdri}.exr"))
    sat = nt.nodes.new("ShaderNodeHueSaturation")
    sat.inputs["Saturation"].default_value = 0.0
    mixn = nt.nodes.new("ShaderNodeMix")
    mixn.data_type = "RGBA"
    mixn.blend_type = "MULTIPLY"
    mixn.inputs["Factor"].default_value = tint_mix
    mixn.inputs["B"].default_value = col(tint)
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = strength
    out = nt.nodes.new("ShaderNodeOutputWorld")
    L = nt.links.new
    L(tc.outputs["Generated"], mp.inputs["Vector"])
    L(mp.outputs["Vector"], env.inputs["Vector"])
    L(env.outputs["Color"], sat.inputs["Color"])
    L(sat.outputs["Color"], mixn.inputs["A"])
    L(mixn.outputs["Result"], bg.inputs["Color"])
    L(bg.outputs["Background"], out.inputs["Surface"])
    return w


# ───────────────────────────────────────────────────────────── lighting ──
def look_at(obj, target):
    d = Vector(target) - obj.location
    obj.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def area_light(name, loc, target, power, size=(2.0, 1.2), shape="RECTANGLE", color=(1.0, 0.97, 0.93), spread=None, shadow_soft=True):
    d = bpy.data.lights.new(name, "AREA")
    d.shape = shape
    d.size, d.size_y = size
    d.energy = power
    d.color = color
    if spread is not None:
        d.spread = math.radians(spread)  # softbox grid: narrower spread = more directional
    o = bpy.data.objects.new(name, d)
    bpy.context.collection.objects.link(o)
    o.location = loc
    look_at(o, target)
    return o


def studio(key=(-2.6, -2.2, 3.0), target=(0, 0, 0.4), key_power=600, fill_power=120, rim_power=350, warm=True, bounce=True,
           rim=(2.4, 2.2, 2.2), key_size=(2.4, 1.6), key_spread=70):
    """Classic product/fashion set: large softbox key, broad fill from the camera side, strip rim from behind,
    and a real white bounce card (geometry, so its bounce shows up in GI and in reflections)."""
    kc = (1.0, 0.955, 0.91) if warm else (1, 1, 1)
    k = area_light("Key_Softbox", key, target, key_power, key_size, color=kc, spread=key_spread)
    f = area_light("Fill", (2.8, -3.6, 1.6), target, fill_power, (3.0, 2.0), color=(0.96, 0.97, 1.0), spread=120)
    r = area_light("Rim_Strip", rim, target, rim_power, (0.35, 2.4), color=kc, spread=60)
    out = [k, f, r]
    if bounce:
        bpy.ops.mesh.primitive_plane_add(size=1)
        b = bpy.context.object
        b.name = "Bounce_Card"
        b.scale = (1.8, 2.4, 1)
        b.location = (3.0, -0.8, 1.2)
        look_at(b, target)
        b.rotation_euler.rotate_axis("X", math.radians(180))
        m = bpy.data.materials.new("bounce_white")
        m.use_nodes = True
        p = m.node_tree.nodes["Principled BSDF"]
        p.inputs["Base Color"].default_value = col("#F4F2EC")
        p.inputs["Roughness"].default_value = 0.95
        b.data.materials.append(m)
        b.visible_camera = False
        out.append(b)
    return out


# ──────────────────────────────────────────────────────────── geometry ──
def cyclorama(width=14, depth=10, height=6, radius=2.2, material=None, name="Cyclorama"):
    """Infinite photo cove: floor that curves into the wall with a continuous (G2-like) fillet — no visible horizon."""
    import bmesh
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    prof = []
    n = 48
    prof.append((-depth, 0.0))
    for i in range(n + 1):
        a = (i / n) * (math.pi / 2)
        # smootherstep-weighted arc → curvature eases in and out (no hard tangent break at either end)
        t = i / n
        e = t * t * t * (t * (6 * t - 15) + 10)
        a = e * (math.pi / 2)
        prof.append((radius * math.sin(a) - 0.0001 * i, radius - radius * math.cos(a)))
    prof.append((radius, height))
    cols = []
    for x in (-width / 2, width / 2):
        cols.append([bm.verts.new((x, y + 0.0, z)) for y, z in prof])
    for i in range(len(prof) - 1):
        bm.faces.new((cols[0][i], cols[1][i], cols[1][i + 1], cols[0][i + 1]))
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    for p in me.polygons:
        p.use_smooth = True
    sub = o.modifiers.new("sub", "SUBSURF")
    sub.levels = sub.render_levels = 2
    o.location = (0, 2.0, 0)
    if material:
        o.data.materials.append(material)
    return o


def smooth(o, levels=2, bevel=None):
    if bevel:
        b = o.modifiers.new("bevel", "BEVEL")
        b.width, b.segments, b.limit_method = bevel, 4, "ANGLE"
        b.harden_normals = False
    s = o.modifiers.new("sub", "SUBSURF")
    s.levels, s.render_levels = min(levels, 2), levels
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def superellipse_plinth(name, rx, ry, h, n=4.0, bevel=0.035, material=None, loc=(0, 0, 0)):
    """Soft-cornered sculptural plinth: superellipse footprint (designed, not a primitive box), bevelled edges."""
    import bmesh
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    seg = 96
    ring = []
    for i in range(seg):
        t = 2 * math.pi * i / seg
        c, s_ = math.cos(t), math.sin(t)
        x = rx * math.copysign(abs(c) ** (2 / n), c)
        y = ry * math.copysign(abs(s_) ** (2 / n), s_)
        ring.append((x, y))
    bot = [bm.verts.new((x, y, 0)) for x, y in ring]
    top = [bm.verts.new((x, y, h)) for x, y in ring]
    for i in range(seg):
        j = (i + 1) % seg
        bm.faces.new((bot[i], bot[j], top[j], top[i]))
    bm.faces.new(top)
    bm.faces.new(list(reversed(bot)))
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.location = loc
    b = o.modifiers.new("bevel", "BEVEL")
    b.width, b.segments, b.limit_method = bevel, 6, "ANGLE"
    for p in me.polygons:
        p.use_smooth = True
    o.modifiers.new("wn", "WEIGHTED_NORMAL").keep_sharp = False
    if material:
        me.materials.append(material)
    return o


def text_object(body, font="bodoni-moda-display-italic-400", size=1.0, extrude=0.08, bevel=0.012, material=None,
                loc=(0, 0, 0), rot=(math.radians(90), 0, 0), align="CENTER", spacing=1.0, resolution=24):
    fnt = bpy.data.fonts.load(str(FONTS / f"{font}.ttf"))
    cu = bpy.data.curves.new(f"txt_{body}", "FONT")
    cu.body = body
    cu.font = fnt
    cu.size = size
    cu.extrude = extrude
    cu.bevel_depth = bevel
    cu.bevel_resolution = 4
    cu.resolution_u = resolution
    cu.align_x = align
    cu.align_y = "BOTTOM_BASELINE"
    cu.space_character = spacing
    o = bpy.data.objects.new(f"T_{body}", cu)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = loc, rot
    if material:
        cu.materials.append(material)
    return o


# ─────────────────────────────────────────────────────────────── camera ──
def camera(loc, target=None, focal=85, sensor=36, fstop=2.8, focus=None, name="Cam"):
    d = bpy.data.cameras.new(name)
    d.lens, d.sensor_width, d.sensor_fit = focal, sensor, "HORIZONTAL"
    d.dof.use_dof = True
    d.dof.aperture_fstop = fstop
    d.dof.aperture_blades = 9
    d.dof.aperture_ratio = 1.0
    d.clip_start, d.clip_end = 0.02, 200
    o = bpy.data.objects.new(name, d)
    bpy.context.collection.objects.link(o)
    o.location = loc
    if target is not None:
        look_at(o, target)
    if focus is not None:
        d.dof.focus_distance = focus
    bpy.context.scene.camera = o
    return o


def ease_keys(obj, path, keys, interp="BEZIER", handle="AUTO_CLAMPED"):
    """keyframe a property with Bézier interpolation and clamped auto handles (continuous velocity, no overshoot)"""
    for f, v in keys:
        setattr_path(obj, path, v)
        obj.keyframe_insert(data_path=path, frame=f)
    ad = obj.animation_data
    if ad and ad.action:
        for fc in iter_fcurves(ad.action):
            for kp in fc.keyframe_points:
                kp.interpolation = interp
                kp.handle_left_type = kp.handle_right_type = handle


def setattr_path(obj, path, v):
    parts = path.split(".")
    tgt = obj
    for p in parts[:-1]:
        tgt = getattr(tgt, p)
    setattr(tgt, parts[-1], v)


def iter_fcurves(action):
    """Blender 5 stores F-curves in layered action channelbags; older versions in action.fcurves"""
    if hasattr(action, "fcurves") and len(getattr(action, "fcurves", [])):
        yield from action.fcurves
        return
    for layer in getattr(action, "layers", []):
        for strip in layer.strips:
            for cb in getattr(strip, "channelbags", []):
                yield from cb.fcurves


def follow_path(cam, points, frames, target=None, name="CamPath"):
    """camera on a smooth NURBS spline (order 4) with eased evaluation time — a dolly/crane move without kinks"""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    sp = cu.splines.new("NURBS")
    sp.points.add(len(points) - 1)
    for p, xyz in zip(sp.points, points):
        p.co = (*xyz, 1.0)
    sp.order_u = min(4, len(points))
    sp.use_endpoint_u = True
    cu.path_duration = 1000
    cu.use_path = True
    po = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(po)
    cam.location = (0, 0, 0)
    c = cam.constraints.new("FOLLOW_PATH")
    c.target = po
    c.use_fixed_location = True
    c.offset_factor = 0.0
    cam.constraints["Follow Path"].keyframe_insert("offset_factor", frame=frames[0])
    c.offset_factor = 1.0
    cam.constraints["Follow Path"].keyframe_insert("offset_factor", frame=frames[1])
    for fc in iter_fcurves(cam.animation_data.action):
        for kp in fc.keyframe_points:
            kp.interpolation = "BEZIER"
            kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"
    if target is not None:
        t = cam.constraints.new("TRACK_TO")
        t.target = target
        t.track_axis, t.up_axis = "TRACK_NEGATIVE_Z", "UP_Y"
    return po


def empty(name, loc):
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    e.location = loc
    return e


# ──────────────────────────────────────────────────────────── materials ──
class N:
    """tiny node-graph helper"""

    def __init__(self, mat):
        self.m = mat
        self.t = mat.node_tree
        self.n = self.t.nodes

    def add(self, kind, **inputs):
        nd = self.n.new(kind)
        for k, v in inputs.items():
            if k.startswith("_"):
                setattr(nd, k[1:], v)
            else:
                nd.inputs[k].default_value = v
        return nd

    def link(self, a, b):
        self.t.links.new(a, b)


_INTO = []      # when set, material builders add their BSDF into this material instead of creating a new one


def _mat(name):
    if _INTO:
        m = _INTO[0]
        g = N(m)
        p = g.add("ShaderNodeBsdfPrincipled")
        _INTO.append(p)
        return m, g, p
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    g = N(m)
    p = g.n["Principled BSDF"]
    return m, g, p


def blend_materials(name, build_a, build_b):
    """two physically different BSDFs in one material (e.g. silk → lacquer); returns (material, node-helper,
    mix node) — the caller wires the mix factor (a moving front, a mask, a texture)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    g = N(m)
    g.n.remove(g.n["Principled BSDF"])
    _INTO[:] = [m]
    build_a()
    build_b()
    pa, pb = _INTO[1], _INTO[2]
    _INTO.clear()
    mx = g.add("ShaderNodeMixShader")
    g.link(pa.outputs[0], mx.inputs[1])
    g.link(pb.outputs[0], mx.inputs[2])
    g.link(mx.outputs[0], g.n["Material Output"].inputs["Surface"])
    return m, g, mx


def _coord(g, kind="Object"):
    tc = g.add("ShaderNodeTexCoord")
    return tc.outputs[kind]


def _bump(g, height_socket, strength, distance=0.001, normal=None):
    b = g.add("ShaderNodeBump", Strength=strength, Distance=distance)
    g.link(height_socket, b.inputs["Height"])
    if normal is not None:
        g.link(normal, b.inputs["Normal"])
    return b.outputs["Normal"]


def _rough_var(g, p, base, amount, scale=8.0, coord="Object"):
    """roughness never perfectly uniform: low-frequency noise drift (handling marks, uneven finish)"""
    nz = g.add("ShaderNodeTexNoise", Scale=scale, Detail=4.0, Roughness=0.55)
    g.link(_coord(g, coord), nz.inputs["Vector"])
    mr = g.add("ShaderNodeMapRange")
    mr.inputs["To Min"].default_value = base - amount
    mr.inputs["To Max"].default_value = base + amount
    g.link(nz.outputs["Fac"], mr.inputs["Value"])
    g.link(mr.outputs["Result"], p.inputs["Roughness"])


def silk(color="burgundy", weave_scale=900.0, name="silk"):
    """Silk charmeuse: tinted sheen, anisotropic highlight along the warp, fine woven micro-normal, slubs, thickness via solidify."""
    m, g, p = _mat(name)
    p.inputs["Base Color"].default_value = col(color)
    # deep body colour + a bright, narrow anisotropic highlight is what reads as silk; a strong pale sheen
    # washes burgundy out to salmon (seen in benchmark 1a), so sheen stays low and tinted toward the dye itself
    p.inputs["Roughness"].default_value = 0.52
    p.inputs["Specular IOR Level"].default_value = 0.4
    p.inputs["Anisotropic"].default_value = 0.6
    # r3 ("red jelly" in the r2 reel): subsurface made the folds glow from inside like gel — a 0.1 mm silk sheet
    # does not scatter light in its body, so it is off; the fibre sheen carries the fabric read instead
    p.inputs["Sheen Weight"].default_value = 0.55
    p.inputs["Sheen Roughness"].default_value = 0.5
    p.inputs["Sheen Tint"].default_value = mix(color, "#8A3A3C", 0.45)
    p.inputs["Subsurface Weight"].default_value = 0.0
    uv = _coord(g, "UV")
    # tangent along U for anisotropy
    tg = g.add("ShaderNodeTangent", _direction_type="UV_MAP")
    g.link(tg.outputs["Tangent"], p.inputs["Tangent"])
    # weave: two perpendicular fine wave bands + slub noise
    w1 = g.add("ShaderNodeTexWave", _wave_type="BANDS", _bands_direction="X", Scale=weave_scale, Distortion=0.6, Detail=0.0)
    w2 = g.add("ShaderNodeTexWave", _wave_type="BANDS", _bands_direction="Y", Scale=weave_scale * 0.7, Distortion=0.4, Detail=0.0)
    g.link(uv, w1.inputs["Vector"])
    g.link(uv, w2.inputs["Vector"])
    slub = g.add("ShaderNodeTexNoise", Scale=60.0, Detail=2.0)
    g.link(uv, slub.inputs["Vector"])
    a = g.add("ShaderNodeMath", _operation="MULTIPLY")
    g.link(w1.outputs["Fac"], a.inputs[0])
    g.link(w2.outputs["Fac"], a.inputs[1])
    b = g.add("ShaderNodeMath", _operation="MULTIPLY_ADD", **{})
    b.inputs[1].default_value = 0.25
    g.link(a.outputs[0], b.inputs[0])
    g.link(slub.outputs["Fac"], b.inputs[2])
    g.link(_bump(g, b.outputs[0], 0.18, 0.0004), p.inputs["Normal"])
    _rough_var(g, p, 0.52, 0.05, 4.0, "UV")       # r3: broader, softer sheen — 0.31/0.37 read as latex
    return m


def velvet(color="wine", name="velvet"):
    m, g, p = _mat(name)
    p.inputs["Base Color"].default_value = col(color)
    p.inputs["Roughness"].default_value = 0.92
    p.inputs["Specular IOR Level"].default_value = 0.2
    # pile sheen stays in the dye's own hue: a pale tint turned wine velvet dusty pink at grazing angles
    p.inputs["Sheen Weight"].default_value = 0.75
    p.inputs["Sheen Roughness"].default_value = 0.55
    p.inputs["Sheen Tint"].default_value = mix(color, "#8A3A3C", 0.35)
    nz = g.add("ShaderNodeTexNoise", Scale=900.0, Detail=1.0)
    g.link(_coord(g, "UV"), nz.inputs["Vector"])
    g.link(_bump(g, nz.outputs["Fac"], 0.25, 0.0003), p.inputs["Normal"])
    return m


def paper(color="ivory", relief_image=None, name="paper", fibre=1.0):
    """Cotton paper: warm off-white, slight subsurface (light glows through the sheet edges), fibre + felt micro-relief.
    Debossing is real geometry (see deboss_sheet); relief_image only adds the fine bruising of the press edge."""
    m, g, p = _mat(name)
    p.inputs["Base Color"].default_value = col(color)
    p.inputs["Roughness"].default_value = 0.82
    p.inputs["Specular IOR Level"].default_value = 0.35
    p.inputs["Subsurface Weight"].default_value = 0.25
    p.inputs["Subsurface Radius"].default_value = (1.0, 0.85, 0.7)
    p.inputs["Subsurface Scale"].default_value = 0.0015
    p.inputs["Sheen Weight"].default_value = 0.15
    co = _coord(g, "Object")
    felt = g.add("ShaderNodeTexNoise", Scale=220.0, Detail=8.0, Roughness=0.65)
    g.link(co, felt.inputs["Vector"])
    fib = g.add("ShaderNodeTexWave", _wave_type="RINGS", Scale=55.0, Distortion=22.0, Detail=6.0, **{"Detail Scale": 3.0})
    g.link(co, fib.inputs["Vector"])
    ad = g.add("ShaderNodeMath", _operation="MULTIPLY_ADD")
    ad.inputs[1].default_value = 0.18
    g.link(fib.outputs["Fac"], ad.inputs[0])
    g.link(felt.outputs["Fac"], ad.inputs[2])
    g.link(_bump(g, ad.outputs[0], 0.22 * fibre, 0.0006), p.inputs["Normal"])
    # faint tonal mottling of cotton pulp
    mott = g.add("ShaderNodeTexNoise", Scale=14.0, Detail=3.0)
    g.link(co, mott.inputs["Vector"])
    mc = g.add("ShaderNodeMix", _data_type="RGBA", _blend_type="MULTIPLY", Factor=0.06)
    mc.inputs["A"].default_value = col(color)
    g.link(mott.outputs["Color"], mc.inputs["B"])
    g.link(mc.outputs["Result"], p.inputs["Base Color"])
    _rough_var(g, p, 0.82, 0.05, 6.0)
    return m


def lacquer(color="burgundy", name="lacquer"):
    """Deep lacquer: pigmented base under a clear coat; base slightly rough, coat glossy with a faint orange-peel
    and roughness drift so reflections break up like a real hand-finished object (no plastic look)."""
    m, g, p = _mat(name)
    p.inputs["Base Color"].default_value = col(color)
    p.inputs["Roughness"].default_value = 0.35
    p.inputs["Specular IOR Level"].default_value = 0.4
    p.inputs["Coat Weight"].default_value = 1.0
    p.inputs["Coat Roughness"].default_value = 0.035
    p.inputs["Coat IOR"].default_value = 1.52
    p.inputs["Coat Tint"].default_value = mix(color, "#FFFFFF", 0.82)
    co = _coord(g, "Object")
    peel = g.add("ShaderNodeTexNoise", Scale=140.0, Detail=2.0)
    g.link(co, peel.inputs["Vector"])
    g.link(_bump(g, peel.outputs["Fac"], 0.035, 0.0003), p.inputs["Coat Normal"])
    nz = g.add("ShaderNodeTexNoise", Scale=5.0, Detail=3.0)
    g.link(co, nz.inputs["Vector"])
    mr = g.add("ShaderNodeMapRange")
    mr.inputs["To Min"].default_value = 0.02
    mr.inputs["To Max"].default_value = 0.075
    g.link(nz.outputs["Fac"], mr.inputs["Value"])
    g.link(mr.outputs["Result"], p.inputs["Coat Roughness"])
    return m


def glass(name="glass", rough=0.0, tint="ivory", tint_amount=0.08):
    m, g, p = _mat(name)
    p.inputs["Base Color"].default_value = mix("#FFFFFF", tint, tint_amount)
    p.inputs["Transmission Weight"].default_value = 1.0
    p.inputs["IOR"].default_value = 1.5
    p.inputs["Roughness"].default_value = rough
    if rough > 0:
        nz = g.add("ShaderNodeTexNoise", Scale=30.0, Detail=4.0)
        g.link(_coord(g), nz.inputs["Vector"])
        mr = g.add("ShaderNodeMapRange")
        mr.inputs["To Min"].default_value = rough * 0.8
        mr.inputs["To Max"].default_value = rough * 1.2
        g.link(nz.outputs["Fac"], mr.inputs["Value"])
        g.link(mr.outputs["Result"], p.inputs["Roughness"])
    else:
        # finger-free but not mathematically perfect: tiny surface waviness
        nz = g.add("ShaderNodeTexNoise", Scale=6.0, Detail=1.0)
        g.link(_coord(g), nz.inputs["Vector"])
        g.link(_bump(g, nz.outputs["Fac"], 0.02, 0.002), p.inputs["Normal"])
    return m


def stone(kind="polished", color="ivory", name=None):
    """polished: honed marble with soft veins and a glossy finish; matte: travertine-like with pores"""
    m, g, p = _mat(name or f"stone_{kind}")
    co = _coord(g)
    base = col(color)
    vein = g.add("ShaderNodeTexWave", _wave_type="BANDS", Scale=1.6, Distortion=9.0, Detail=8.0, **{"Detail Scale": 2.2, "Detail Roughness": 0.6})
    g.link(co, vein.inputs["Vector"])
    ramp = g.add("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0
    # soft clouded veins, never crack-like lines; matte stone (travertine/limestone) is nearly vein-free
    ramp.color_ramp.elements[0].color = mix(color, "taupe", 0.16 if kind == "polished" else 0.06)
    ramp.color_ramp.elements[1].position = 0.22
    ramp.color_ramp.elements[1].color = base
    g.link(vein.outputs["Fac"], ramp.inputs["Fac"])
    g.link(ramp.outputs["Color"], p.inputs["Base Color"])
    if kind == "polished":
        p.inputs["Roughness"].default_value = 0.08
        p.inputs["Subsurface Weight"].default_value = 0.2
        p.inputs["Subsurface Scale"].default_value = 0.01
        _rough_var(g, p, 0.09, 0.04, 3.0)
    else:
        p.inputs["Roughness"].default_value = 0.78
        pores = g.add("ShaderNodeTexVoronoi", Scale=90.0)
        g.link(co, pores.inputs["Vector"])
        g.link(_bump(g, pores.outputs["Distance"], 0.25, 0.002), p.inputs["Normal"])
    return m


def ceramic(color="ivory", name="ceramic"):
    m, g, p = _mat(name)
    p.inputs["Base Color"].default_value = col(color)
    p.inputs["Roughness"].default_value = 0.4
    p.inputs["Subsurface Weight"].default_value = 0.1
    p.inputs["Subsurface Scale"].default_value = 0.005
    p.inputs["Coat Weight"].default_value = 0.8
    p.inputs["Coat Roughness"].default_value = 0.06
    nz = g.add("ShaderNodeTexNoise", Scale=40.0, Detail=2.0)
    g.link(_coord(g), nz.inputs["Vector"])
    g.link(_bump(g, nz.outputs["Fac"], 0.03, 0.0005), p.inputs["Coat Normal"])
    return m


def plaster(color="ivory", tone=0.0, name="plaster"):
    """pigmented lime plaster: trowel marks (stretched noise), pigment clouding, very matte"""
    m, g, p = _mat(name)
    co = _coord(g)
    cl = g.add("ShaderNodeTexNoise", Scale=2.5, Detail=6.0, Roughness=0.6)
    g.link(co, cl.inputs["Vector"])
    ramp = g.add("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = mix(color, "taupe", 0.10 + tone)
    ramp.color_ramp.elements[1].color = mix(color, "#FFFFFF", 0.05)
    g.link(cl.outputs["Fac"], ramp.inputs["Fac"])
    g.link(ramp.outputs["Color"], p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = 0.9
    p.inputs["Specular IOR Level"].default_value = 0.25
    mp = g.add("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1.0, 6.0, 1.0)
    g.link(co, mp.inputs["Vector"])
    tr = g.add("ShaderNodeTexNoise", Scale=6.0, Detail=10.0, Roughness=0.7)
    g.link(mp.outputs["Vector"], tr.inputs["Vector"])
    g.link(_bump(g, tr.outputs["Fac"], 0.12, 0.004), p.inputs["Normal"])
    return m


def satin_metal(color="#B9A89A", name="satin_metal"):
    m, g, p = _mat(name)
    p.inputs["Base Color"].default_value = col(color)
    p.inputs["Metallic"].default_value = 1.0
    p.inputs["Roughness"].default_value = 0.28
    p.inputs["Anisotropic"].default_value = 0.6
    br = g.add("ShaderNodeTexNoise", Scale=600.0, Detail=1.0)
    mp = g.add("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1.0, 60.0, 1.0)
    g.link(_coord(g), mp.inputs["Vector"])
    g.link(mp.outputs["Vector"], br.inputs["Vector"])
    g.link(_bump(g, br.outputs["Fac"], 0.05, 0.0003), p.inputs["Normal"])
    return m


def matte(color, rough=0.85, name=None):
    m, g, p = _mat(name or f"matte_{color}")
    p.inputs["Base Color"].default_value = col(color)
    p.inputs["Roughness"].default_value = rough
    nz = g.add("ShaderNodeTexNoise", Scale=300.0, Detail=4.0)
    g.link(_coord(g), nz.inputs["Vector"])
    g.link(_bump(g, nz.outputs["Fac"], 0.06, 0.0008), p.inputs["Normal"])
    return m


# ───────────────────────────────────────────────────────────── cloth ──
def cloth_sheet(name, size=(1.6, 1.6), cuts=90, loc=(0, 0, 1.2), rot=(0, 0, 0), material=None, kind="silk",
                frames=(1, 150), thickness=0.0012, pin_group=None):
    """A real cloth simulation (mass, tension, bending, air drag, self-collision) — silk is light and falls slowly,
    folds into fine soft ridges; heavier fabrics get more mass and bending stiffness."""
    cx, cy = cuts if isinstance(cuts, tuple) else (cuts, cuts)     # a tuple for long strips (ribbons)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=cx, y_subdivisions=cy, size=1)
    o = bpy.context.object
    o.name = name
    o.scale = (size[0], size[1], 1)
    bpy.ops.object.transform_apply(scale=True)
    o.location, o.rotation_euler = loc, rot
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    for p in o.data.polygons:
        p.use_smooth = True
    cl = o.modifiers.new("Cloth", "CLOTH")
    st = cl.settings
    presets = {
        # silk r3: compression 5 let the sheet crumple into foil-like crinkles on contact; real charmeuse resists
        # compression and folds in soft rolls (higher compression + a little more bending)
        "silk": dict(mass=0.18, air=1.2, tension=15, compression=15, shear=5, bending=0.12, qual=12),
        "satin": dict(mass=0.25, air=1.0, tension=10, compression=10, shear=8, bending=0.15, qual=10),
        "velvet": dict(mass=0.45, air=0.8, tension=15, compression=15, shear=12, bending=1.0, qual=8),
    }[kind]
    st.mass = presets["mass"]
    st.air_damping = presets["air"]
    st.tension_stiffness = presets["tension"]
    st.compression_stiffness = presets["compression"]
    st.shear_stiffness = presets["shear"]
    st.bending_stiffness = presets["bending"]
    st.quality = presets["qual"]
    st.tension_damping = st.compression_damping = st.shear_damping = 5
    st.bending_damping = 0.5
    if pin_group:
        st.vertex_group_mass = pin_group
    cs = cl.collision_settings
    cs.use_self_collision = True
    cs.self_distance_min = 0.003
    cs.distance_min = 0.004
    cs.collision_quality = 4
    cl.point_cache.frame_start, cl.point_cache.frame_end = frames
    sol = o.modifiers.new("Solidify", "SOLIDIFY")
    sol.thickness = thickness
    sol.offset = 0
    sub = o.modifiers.new("Subsurf", "SUBSURF")
    sub.levels, sub.render_levels = 1, 2
    if material:
        o.data.materials.append(material)
    return o


def cloth_prehang(o, pins, frames=70, gather=0.0):
    """Give a cloth sheet a natural starting shape: hang it from the given pinned vertices for `frames` frames, then
    store the hung shape as a shape key the simulation starts from (the flat grid stays the rest shape). A flat
    sheet falling through the air reads as CG; a sheet let go from a hand already has gravity folds."""
    s = bpy.context.scene
    cl = next(m for m in o.modifiers if m.type == "CLOTH")
    others = [m for m in o.modifiers if m.name != cl.name and m.show_viewport]
    for m in others:
        m.show_viewport = False
    vg = o.vertex_groups.new(name="Hold")
    vg.add(list(pins), 1.0, "REPLACE")
    st = cl.settings
    keep_vg, keep_ts = st.vertex_group_mass, st.time_scale
    keep_fr = (cl.point_cache.frame_start, cl.point_cache.frame_end)
    st.vertex_group_mass, st.time_scale = "Hold", 1.0
    cl.point_cache.frame_start, cl.point_cache.frame_end = 1, frames + 1
    basis = o.shape_key_add(name="Basis", from_mix=False)
    if gather and len(pins) == 2:
        # the hand brings the held corners together: pinned vertices follow this key, the rest falls into folds
        gk = o.shape_key_add(name="Gather", from_mix=False)
        a_, b_ = (o.data.vertices[i].co.copy() for i in pins)
        gk.data[pins[0]].co = a_.lerp(b_, gather)
        gk.data[pins[1]].co = b_.lerp(a_, gather)
        gk.value = 0.0
        gk.keyframe_insert("value", frame=1)
        gk.value = 1.0
        gk.keyframe_insert("value", frame=max(2, frames * 2 // 3))
    for f in range(1, frames + 1):
        s.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    co = [v.co.copy() for v in o.evaluated_get(dg).data.vertices]
    st.vertex_group_mass, st.time_scale = keep_vg, keep_ts
    cl.point_cache.frame_start, cl.point_cache.frame_end = keep_fr
    o.vertex_groups.remove(vg)
    for m in others:
        m.show_viewport = True
    if gather and len(pins) == 2:
        o.data.shape_keys.animation_data_clear()
        o.shape_key_remove(o.data.shape_keys.key_blocks["Gather"])
    hung = o.shape_key_add(name="Hung", from_mix=False)
    for i, c in enumerate(co):
        hung.data[i].co = c
    hung.value = 1.0
    st.rest_shape_key = basis
    s.frame_set(s.frame_start)
    return o


def collider(o, friction=6.0, thickness=0.004):
    c = o.modifiers.new("Collision", "COLLISION")
    c.settings.cloth_friction = friction
    c.settings.thickness_outer = thickness
    return o


def bake_cloth():
    s = bpy.context.scene
    for o in s.objects:
        for md in o.modifiers:
            if md.type == "CLOTH":
                with bpy.context.temp_override(scene=s, active_object=o, point_cache=md.point_cache):
                    bpy.ops.ptcache.bake(bake=True)


def render(still_frame=None):
    s = bpy.context.scene
    if still_frame is not None:
        s.frame_set(int(still_frame))
        bpy.ops.render.render(write_still=True)
    else:
        bpy.ops.render.render(animation=True)


# ──────────────────────────────────────────────── two-stage production ──
def _tag_new(before):
    for o in bpy.data.objects:
        if o.name not in before:
            o["v3_look"] = 1


def clear_look():
    """remove everything a look() pass created (lights, cameras, cards, empties, paths) and all material slots"""
    for o in list(bpy.data.objects):
        if o.get("v3_look"):
            bpy.data.objects.remove(o, do_unlink=True)
    for o in bpy.data.objects:
        if o.type in ("MESH", "CURVE", "FONT"):
            o.data.materials.clear()


def staged(name, sim, look, A, fps=30, seconds=6, res=(1920, 1080), samples=128, still_default=None):
    """Stage 1 (sim): geometry + simulation, baked to a disk cache next to v3/scenes/<name>.blend — done once.
    Stage 2 (look): materials, world, lights, camera — rebuilt on every run, so the look can be iterated without
    re-baking. --rebuild forces stage 1. The saved .blend contains both stages, ready for a local GPU render."""
    blend = ROOT / "v3" / "scenes" / f"{name}.blend"
    blend.parent.mkdir(parents=True, exist_ok=True)
    if blend.exists() and not A["rebuild"]:
        bpy.ops.wm.open_mainfile(filepath=str(blend))
        clear_look()
        s = bpy.context.scene
        print(f"[staged] reopened {blend.name} (bake reused)", flush=True)
    else:
        s = reset(fps=fps, frames=seconds * fps, res=res)
        sim(s)
        has_cloth = any(md.type == "CLOTH" for o in s.objects for md in o.modifiers)
        for o in s.objects:
            for md in o.modifiers:
                if md.type == "CLOTH":
                    md.point_cache.use_disk_cache = True
                    md.point_cache.name = f"{name}_{o.name}"
        bpy.ops.wm.save_as_mainfile(filepath=str(blend))
        if has_cloth:
            t = time.time()
            bake_cloth()
            print(f"[staged] bake {time.time() - t:.0f}s", flush=True)
        bpy.ops.wm.save_mainfile()
    if A["res"]:
        s.render.resolution_x, s.render.resolution_y = (int(x) for x in A["res"].split("x"))
    render_setup(samples=int(A["samples"] or samples), preview=A["preview"], gpu=A["gpu"])
    before = {o.name for o in bpy.data.objects}
    look(s)
    _tag_new(before)
    if A["standard"]:                                   # comparison renders only; AgX is the production transform
        s.view_settings.view_transform = "Standard"
        s.view_settings.look = "None"
    if A["exposure"]:
        s.view_settings.exposure = float(A["exposure"])
    bpy.ops.wm.save_mainfile()
    out = A["out"] or str(ROOT / "renders" / "v3" / "tests" / name / "f_")
    output(out)
    t = time.time()
    if A["still"] or still_default:
        render(int(A["still"] or still_default))
    else:
        if A["frames"]:
            a, b = (int(x) for x in A["frames"].split("-"))
            s.frame_start, s.frame_end = a, b
        render()
    print(f"[staged] render {time.time() - t:.0f}s", flush=True)
    return s


# ─────────────────────────────────────────────────── sculptural helpers ──
def catmull(pts, n=10):
    """Catmull-Rom through 2D control points → a smooth profile with continuous tangents"""
    out = []
    P = [pts[0]] + list(pts) + [pts[-1]]
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(n):
            t = k / n
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t
                                    + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t ** 3) for j in range(2)))
    out.append(tuple(pts[-1]))
    return out


def lathe(name, profile, wall=0.006, loc=(0, 0, 0), material=None, steps=128):
    """turned object (vessel, bowl, column) from an (r, z) profile: smooth spline, real wall thickness, open rim"""
    import bmesh
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    vs = [bm.verts.new((r, 0, z)) for r, z in catmull(profile)]
    for i in range(len(vs) - 1):
        bm.edges.new((vs[i], vs[i + 1]))
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    sc = o.modifiers.new("Lathe", "SCREW")
    sc.axis, sc.steps, sc.render_steps = "Z", steps, steps
    sc.use_merge_vertices = True
    sc.use_smooth_shade = True
    if wall:
        so = o.modifiers.new("Wall", "SOLIDIFY")
        so.thickness, so.offset = wall, 1.0
    sub = o.modifiers.new("sub", "SUBSURF")
    sub.levels = sub.render_levels = 1
    o.location = loc
    if material:
        me.materials.append(material)
    return o


def rounded_box(name, size, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.004, material=None):
    """a box with real bevelled edges (cards, books, slabs) — no knife-sharp CG corners"""
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    b = o.modifiers.new("bevel", "BEVEL")
    b.width, b.segments = bevel, 4
    b.limit_method = "NONE"
    o.modifiers.new("wn", "WEIGHTED_NORMAL")
    if material:
        o.data.materials.append(material)
    return o


# ───────────────────────────────────────────────────────── curves ──
def nurbs(name, pts, order=5, profile=None, bevel=None, mat=None, resolution=64, closed=False, tilts=None):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.resolution_u = resolution
    cu.render_resolution_u = resolution
    sp = cu.splines.new("NURBS")
    sp.points.add(len(pts) - 1)
    for i, (p, xyz) in enumerate(zip(sp.points, pts)):
        p.co = (*xyz, 1.0)
        if tilts:
            p.tilt = tilts[i]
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
