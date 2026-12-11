"""
V3 realism benchmark — Test 02: Physical Typography.
A heavy cotton card (real 0.6 mm thickness, softened cut edges) blind-debossed with the "a.e" monogram — the deboss is
geometry (a displaced 450k-vertex sheet with a rounded press shoulder), not a painted shadow — plus a burgundy
letterpress line that sits *in* the impression. Two more sheets underneath give real contact shadows.
Raking softbox light from the left; 100 mm macro, f/4, slow lateral track with a rack from the card edge to the mark.

NOTE: the monogram is typeset in Cormorant Garamond (provisional, as in V1/V2) — the original a.e vector file has not
been supplied. Replace MONOGRAM_SVG/PNG below when it is available; the deboss pipeline takes any black-on-white mask.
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
FPS = int(A["fps"] or 30)
F = 6 * FPS
res = tuple(int(x) for x in A["res"].split("x")) if A["res"] else (1920, 1080)
s = lib.reset(fps=FPS, frames=F, res=res)
lib.render_setup(samples=int(A["samples"] or 128), preview=A["preview"], gpu=A["gpu"])
lib.world("studio", strength=0.18, rotation=math.radians(-60))

CARD = (0.30, 0.20)          # metres (a large invitation card)
TEX = lib.ROOT / "v3" / "cache"
TEX.mkdir(parents=True, exist_ok=True)


def masks(w=4096):
    h = int(w * CARD[1] / CARD[0])
    serif = str(lib.FONTS / "cormorant-garamond-latin-500-normal.ttf")
    sans = str(lib.FONTS / "inter-latin-500-normal.ttf")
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
    f2 = ImageFont.truetype(sans, int(h * 0.026))
    txt = "INDEPENDENT CREATIVE & DIGITAL STUDIO"
    # tracking 0.3 em
    x = w / 2 - sum(d2.textlength(c, font=f2) + h * 0.026 * 0.3 for c in txt) / 2
    for c in txt:
        d2.text((x, h * 0.70), c, font=f2, fill=255, anchor="ls")
        x += d2.textlength(c, font=f2) + h * 0.026 * 0.3
    ink.filter(ImageFilter.GaussianBlur(1.2)).save(TEX / "t02_ink.png")
    return w, h


masks()

table = lib.velvet("wine", name="table_felt")
bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, 0))
tbl = bpy.context.object
tbl.data.materials.append(table)


def sheet(name, size, loc, rot_z, mat, height=None, cuts=(900, 600), thick=0.0006, bend=0.0):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=cuts[0], y_subdivisions=cuts[1], size=1)
    o = bpy.context.object
    o.name = name
    o.scale = (size[0], size[1], 1)
    bpy.ops.object.transform_apply(scale=True)
    o.location = loc
    o.rotation_euler = (0, 0, rot_z)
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
    bv = o.modifiers.new("EdgeSoft", "BEVEL")
    bv.width = thick * 0.35
    bv.segments = 2
    o.data.materials.append(mat)
    return o


ivory = lib.paper("ivory", name="cotton_ivory")
# ink: letterpress burgundy mixed into the top card's base colour through the ink mask
card_mat = lib.paper("ivory", name="cotton_card")
g = lib.N(card_mat)
p = g.n["Principled BSDF"]
inkimg = g.add("ShaderNodeTexImage")
inkimg.image = bpy.data.images.load(str(TEX / "t02_ink.png"))
inkimg.image.colorspace_settings.name = "Non-Color"
g.link(lib._coord(g, "UV"), inkimg.inputs["Vector"])
base_link = p.inputs["Base Color"].links[0].from_socket
mx = g.add("ShaderNodeMix", _data_type="RGBA", _blend_type="MIX")
g.link(inkimg.outputs["Color"], mx.inputs["Factor"])
g.link(base_link, mx.inputs["A"])
mx.inputs["B"].default_value = lib.col("burgundy")
g.link(mx.outputs["Result"], p.inputs["Base Color"])

sheet("Under2", (0.30, 0.20), (0.035, 0.05, 0.0), math.radians(-9), lib.paper("#E9E3D6", name="cotton_warm"), cuts=(60, 40), bend=math.radians(2))
sheet("Under1", (0.30, 0.20), (-0.025, 0.02, 0.0008), math.radians(5), ivory, cuts=(60, 40))
card = sheet("Card", CARD, (0.0, 0.0, 0.0016), math.radians(-1.5), card_mat, height=TEX / "t02_height.png")
card.data.uv_layers.active.name = "UVMap"

# raking key (low, from the left) + soft fill; the low angle is what makes the impression legible
lib.area_light("Key_Raking", (-0.9, 0.15, 0.22), (0, 0, 0), 55, (0.9, 0.5), color=(1.0, 0.95, 0.9), spread=55)
lib.area_light("Fill", (0.6, -0.9, 0.9), (0, 0, 0), 14, (1.2, 1.2), color=(0.95, 0.97, 1.0), spread=120)
lib.area_light("Rim", (0.5, 0.9, 0.35), (0, 0, 0), 18, (0.2, 1.0), color=(1.0, 0.95, 0.9), spread=60)

tgt = lib.empty("Focus", (0.0, 0.0, 0.002))
cam = lib.camera((0, -0.5, 0.3), focal=100, fstop=4.0)
cam.data.dof.focus_object = tgt
lib.follow_path(cam, [(-0.22, -0.40, 0.17), (-0.10, -0.43, 0.19), (0.04, -0.42, 0.21), (0.10, -0.38, 0.22)], (1, F),
                target=lib.empty("Aim", (0.0, 0.01, 0.0)))
tgt.location = (-0.13, -0.09, 0.002)        # card corner
tgt.keyframe_insert("location", frame=1)
tgt.location = (0.0, 0.01, 0.002)           # the monogram
tgt.keyframe_insert("location", frame=int(F * 0.6))

out = A["out"] or str(lib.ROOT / "renders" / "v3" / "tests" / "test02_paper" / "f_")
lib.output(out)
if A["still"]:
    lib.render(int(A["still"]))
elif A["frames"]:
    a, b = (int(x) for x in A["frames"].split("-"))
    s.frame_start, s.frame_end = a, b
    lib.render()
else:
    lib.render()
