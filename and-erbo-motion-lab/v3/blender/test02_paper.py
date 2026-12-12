"""
V3 realism benchmark — Test 02: Physical Typography.
A heavy cotton card (real 0.6 mm thickness, softened cut edges) blind-debossed with the "a.e" monogram — the deboss is
geometry (a displaced 450k-vertex sheet with a rounded press shoulder), not a painted shadow — plus a burgundy
letterpress line that sits *in* the impression. Two more sheets underneath give real contact shadows.
Raking softbox light from the left; 100 mm macro, f/4, slow lateral track with a rack from the card edge to the mark.

Typography follows the approved identity: Bodoni Moda (display) and Manrope (text); colours from lib.PALETTE.
NOTE: the monogram here is still typeset in Bodoni Moda (provisional). The studio's own a.e mark exists as a raster
file; when it is supplied, its mask replaces the typeset one below — the deboss pipeline takes any white-on-black mask.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy  # noqa: E402
import numpy as np  # noqa: E402
from PIL import Image, ImageDraw, ImageFilter, ImageFont  # noqa: E402
import lib  # noqa: E402

A = lib.args()
CARD = (0.30, 0.20)          # metres (a large invitation card)
TEX = lib.ROOT / "v3" / "cache"
TEX.mkdir(parents=True, exist_ok=True)


def masks(w=4096):
    h = int(w * CARD[1] / CARD[0])
    serif = str(lib.FONTS / "bodoni-moda-display-500.ttf")
    sans = str(lib.FONTS / "manrope-500.ttf")
    # deboss height map: monogram
    m = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(m)
    f = ImageFont.truetype(serif, int(h * 0.36))
    d.text((w / 2, h * 0.47), "a.e", font=f, fill=255, anchor="ms")
    # the press shoulder: a rounded falloff ~0.35 mm wide (paper fibres crush, they do not cut)
    hm = m.filter(ImageFilter.GaussianBlur(w * 0.0012))
    arr = np.asarray(hm).astype(np.float32) / 255.0
    arr = arr * arr * (3 - 2 * arr)                        # smoothstep shoulder
    Image.fromarray((arr * 65535).astype(np.uint16)).save(TEX / "t02_height.png")
    # letterpress ink line (also slightly impressed)
    ink = Image.new("L", (w, h), 0)
    d2 = ImageDraw.Draw(ink)
    f2 = ImageFont.truetype(sans, int(h * 0.034))
    txt = "INDEPENDENT CREATIVE & DIGITAL STUDIO"
    # tracking 0.3 em
    x = w / 2 - sum(d2.textlength(c, font=f2) + h * 0.034 * 0.3 for c in txt) / 2
    for c in txt:
        d2.text((x, h * 0.70), c, font=f2, fill=255, anchor="ls")
        x += d2.textlength(c, font=f2) + h * 0.034 * 0.3
    ink.filter(ImageFilter.GaussianBlur(0.8)).save(TEX / "t02_ink.png")
    return w, h


def sheet(name, size, loc, rot_z, height=None, cuts=(900, 600), thick=0.0006, bend=0.0):
    """paper sheet with real thickness; with height: a real 0.75 mm deboss in the geometry. Modifiers are applied in
    the sim stage, so renders read a static mesh (fast scene sync, no 540k-vertex bevel evaluation per frame)."""
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=cuts[0], y_subdivisions=cuts[1], size=1)
    o = bpy.context.object
    o.name = name
    o.scale = (size[0], size[1], 1)
    bpy.ops.object.transform_apply(scale=True)
    for p in o.data.polygons:
        p.use_smooth = True
    if height:
        tex = bpy.data.textures.new(name + "_h", "IMAGE")
        tex.image = bpy.data.images.load(str(height))
        tex.image.colorspace_settings.name = "Non-Color"
        tex.extension = "CLIP"
        dm = o.modifiers.new("Deboss", "DISPLACE")
        dm.texture = tex
        dm.texture_coords = "UV"
        dm.strength = -0.00075                 # 0.75 mm impression
        dm.mid_level = 0.0
    if bend:
        bd = o.modifiers.new("Curl", "SIMPLE_DEFORM")
        bd.deform_method = "BEND"
        bd.angle = bend
        bd.deform_axis = "Y"
    so = o.modifiers.new("Thickness", "SOLIDIFY")
    so.thickness = thick
    so.offset = -1
    so.use_even_offset = True
    bpy.context.view_layer.objects.active = o
    for md in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=md.name)
    o.location = loc
    o.rotation_euler = (0, 0, rot_z)
    return o


def sim(s):
    masks()
    bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, 0))
    bpy.context.object.name = "Table"
    sheet("Under2", (0.30, 0.20), (0.035, 0.05, 0.0006), math.radians(-9), cuts=(60, 40))
    sheet("Under1", (0.30, 0.20), (-0.025, 0.02, 0.0012), math.radians(5), cuts=(60, 40))
    sheet("Card", CARD, (0.0, 0.0, 0.0018), math.radians(-1.5), height=TEX / "t02_height.png")


def look(s):
    F = s.frame_end
    O = bpy.data.objects
    lib.world("studio", strength=0.18, rotation=math.radians(-60))
    s.view_settings.exposure = -1.9          # calibrated: cotton ivory ≈ 225/255, texture kept
    O["Table"].data.materials.append(lib.velvet("#240306", name="table_felt"))
    O["Under2"].data.materials.append(lib.paper("#E9E3D6", name="cotton_warm"))
    O["Under1"].data.materials.append(lib.paper("ivory", name="cotton_ivory"))
    # card: cotton + burgundy letterpress ink through the ink mask + the fine press-edge bruising as bump
    card_mat = lib.paper("ivory", name="cotton_card")
    g = lib.N(card_mat)
    p = g.n["Principled BSDF"]
    uv = lib._coord(g, "UV")
    inkimg = g.add("ShaderNodeTexImage")
    inkimg.image = bpy.data.images.load(str(TEX / "t02_ink.png"))
    inkimg.image.colorspace_settings.name = "Non-Color"
    g.link(uv, inkimg.inputs["Vector"])
    base_link = p.inputs["Base Color"].links[0].from_socket
    mx = g.add("ShaderNodeMix", _data_type="RGBA", _blend_type="MIX")
    dense = g.add("ShaderNodeMath", _operation="MULTIPLY", _use_clamp=True)   # full ink density in the stroke core
    dense.inputs[1].default_value = 2.6
    g.link(inkimg.outputs["Color"], dense.inputs[0])
    g.link(dense.outputs[0], mx.inputs["Factor"])
    g.link(base_link, mx.inputs["A"])
    mx.inputs["B"].default_value = lib.mix("burgundy", "wine", 0.45)   # letterpress ink sits darker than the swatch
    g.link(mx.outputs["Result"], p.inputs["Base Color"])
    O["Card"].data.materials.append(card_mat)

    # raking key (low, from the left) + soft fill; the low angle is what makes the impression legible
    lib.area_light("Key_Raking", (-0.9, 0.15, 0.22), (0, 0, 0), 55, (0.9, 0.5), color=(1.0, 0.95, 0.9), spread=55)
    lib.area_light("Fill", (0.6, -0.9, 0.9), (0, 0, 0), 14, (1.2, 1.2), color=(0.95, 0.97, 1.0), spread=120)
    lib.area_light("Rim", (0.5, 0.9, 0.35), (0, 0, 0), 18, (0.2, 1.0), color=(1.0, 0.95, 0.9), spread=60)

    tgt = lib.empty("Focus", (0.0, 0.0, 0.002))
    cam = lib.camera((0, -0.5, 0.3), focal=85, fstop=4.5)
    cam.data.dof.focus_object = tgt
    lib.follow_path(cam, [(-0.42, -0.62, 0.36), (-0.24, -0.68, 0.40), (-0.04, -0.69, 0.43), (0.08, -0.64, 0.45)], (1, F),
                    target=lib.empty("Aim", (0.0, -0.005, 0.0)))
    tgt.location = (-0.13, -0.09, 0.002)        # card corner
    tgt.keyframe_insert("location", frame=1)
    tgt.location = (0.0, 0.01, 0.002)           # the monogram
    tgt.keyframe_insert("location", frame=int(F * 0.6))


lib.staged("test02_paper", sim, look, A, fps=int(A["fps"] or 30), seconds=6, samples=128)
