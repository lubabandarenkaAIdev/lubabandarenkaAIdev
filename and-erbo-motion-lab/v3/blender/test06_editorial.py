"""
V3 realism benchmark — Test 06: Editorial Reality.
A magazine-page still life on a honed stone table by a window: an open cotton-paper booklet ("The Art of Becoming",
Project 001 — real page-stack thickness and spine curvature, letterpress-dark type that sits in the paper), a glass of
water (refraction + caustics on the stone), a glazed burgundy cup, and a fold of silk slipping under the book.
Window light from the left, low bounce; 85 mm, f/2.8, slow lateral dolly with a rack from the glass to the title.
All copy is real brand copy (no placeholder numbers, no technical labels).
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
SPREAD = (0.30, 0.21)
TEX = lib.ROOT / "v3" / "cache"


def print_plate(w=4096):
    """the spread's ink: left page title, right page a short text — rendered at 4K, slightly spread like real ink"""
    TEX.mkdir(parents=True, exist_ok=True)
    h = int(w * SPREAD[1] / SPREAD[0])
    im = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(im)
    serif_i = ImageFont.truetype(str(lib.FONTS / "cormorant-garamond-latin-500-italic.ttf"), int(h * 0.085))
    serif = ImageFont.truetype(str(lib.FONTS / "cormorant-garamond-latin-400-normal.ttf"), int(h * 0.034))
    sans = ImageFont.truetype(str(lib.FONTS / "inter-latin-500-normal.ttf"), int(h * 0.017))
    L = w * 0.25
    d.text((L, h * 0.43), "The Art", font=serif_i, fill=255, anchor="ms")
    d.text((L, h * 0.53), "of Becoming", font=serif_i, fill=255, anchor="ms")

    def tracked(x, y, s, font, em, track=0.28, anchor_mid=True):
        widths = [d.textlength(c, font=font) + em * track for c in s]
        x0 = x - sum(widths) / 2 if anchor_mid else x
        for c, wd in zip(s, widths):
            d.text((x0, y), c, font=font, fill=255, anchor="ls")
            x0 += wd
    tracked(L, h * 0.64, "PROJECT 001", sans, h * 0.017)
    tracked(L, h * 0.88, "and.erbo", sans, h * 0.017, track=0.1)
    R0 = w * 0.57
    body = ["Every form begins as a line.", "A line becomes a surface,", "a surface becomes a space —",
            "and a space becomes", "an experience."]
    for i, ln in enumerate(body):
        d.text((R0, h * (0.36 + 0.062 * i)), ln, font=serif, fill=255, anchor="ls")
    tracked(R0, h * 0.88, "MOTION LAB", sans, h * 0.017, anchor_mid=False)
    im = im.filter(ImageFilter.GaussianBlur(1.1))
    im.save(TEX / "t06_ink.png")
    return TEX / "t06_ink.png"


def sim(s):
    tbl = lib.rounded_box("Table", (2.4, 1.4, 0.05), loc=(0, 0.2, -0.025), bevel=0.006)
    tbl.name = "Table"
    wall = lib.cyclorama(width=8, depth=0.01, height=4, radius=0.01)
    wall.name = "Wall"
    wall.location = (0, 1.4, 0)
    # open booklet: one spread grid, z rises from the spine like real bound pages; solidify = page stack
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=400, y_subdivisions=12, size=1)
    bk = bpy.context.object
    bk.name = "Book"
    bk.scale = (SPREAD[0], SPREAD[1], 1)
    bpy.ops.object.transform_apply(scale=True)
    for v in bk.data.vertices:
        x = v.co.x
        u = min(abs(x) / 0.055, 1.0)
        v.co.z = 0.016 * (1 - (1 - u) ** 2.2) + 0.002 * (abs(x) / 0.15) ** 3 + 0.0012 * math.sin(v.co.y * 9 + x * 3)
    for p in bk.data.polygons:
        p.use_smooth = True
    so = bk.modifiers.new("PageStack", "SOLIDIFY")
    so.thickness, so.offset = 0.009, -1.0
    bk.location = (0.02, 0.12, 0.009)
    bk.rotation_euler = (0, 0, math.radians(-7))
    # silk fold under the book: procedural drape (soft travelling folds, decaying away from the book)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=260, y_subdivisions=160, size=1)
    sk = bpy.context.object
    sk.name = "Scarf"
    sk.scale = (0.7, 0.42, 1)
    bpy.ops.object.transform_apply(scale=True)
    for v in sk.data.vertices:
        x, y = v.co.x, v.co.y
        env = math.exp(-(y / 0.15) ** 2)
        ridge = (0.5 + 0.5 * math.sin(x * 17 + 2.4 * math.sin(y * 6.5))) ** 2
        fold = 0.022 * ridge * env + 0.004 * math.sin(x * 41 + y * 13) * env
        v.co.z = fold + 0.0008
    for p in sk.data.polygons:
        p.use_smooth = True
    sk.modifiers.new("Thick", "SOLIDIFY").thickness = 0.0008
    lib.smooth(sk, levels=1)
    sk.location = (-0.52, 0.1, 0.0)
    sk.rotation_euler = (0, 0, math.radians(22))
    # glass of water and a cup: turned profiles
    lib.lathe("Glass", [(0.0, 0.0), (0.03, 0.0), (0.034, 0.004), (0.036, 0.06), (0.038, 0.11), (0.039, 0.12)],
              wall=0.0025, loc=(-0.2, -0.17, 0.0))
    lib.lathe("Water", [(0.0, 0.004), (0.0325, 0.004), (0.0345, 0.05), (0.0352, 0.075), (0.0, 0.075)], wall=0,
              loc=(-0.2, -0.17, 0.0))
    lib.lathe("Cup", [(0.0, 0.0), (0.024, 0.0), (0.03, 0.006), (0.042, 0.03), (0.047, 0.052), (0.048, 0.058)],
              wall=0.003, loc=(0.19, -0.16, 0.0))


def look(s):
    F = s.frame_end
    O = bpy.data.objects
    lib.world("interior", strength=0.12, rotation=math.radians(150), tint="#F1EEE5", tint_mix=0.5)
    s.view_settings.exposure = -1.6
    O["Table"].data.materials.append(lib.stone("polished", "#D9D0C1", name="table_stone"))
    O["Wall"].data.materials.append(lib.plaster("#E4DCCE", tone=0.3, name="wall_plaster"))
    O["Scarf"].data.materials.append(lib.silk("burgundy", weave_scale=1800, name="scarf_silk"))
    O["Glass"].data.materials.append(lib.glass("tumbler", rough=0.0))
    wm = lib.glass("water", rough=0.0, tint="#E8F0F0", tint_amount=0.05)
    wm.node_tree.nodes["Principled BSDF"].inputs["IOR"].default_value = 1.333
    O["Water"].data.materials.append(wm)
    O["Cup"].data.materials.append(lib.ceramic("#5A1416", name="cup_glaze"))
    # printed spread: cotton paper + ink plate (ink is darker, slightly smoother, and sits in the felt)
    pm = lib.paper("ivory", name="book_paper", fibre=0.8)
    nt = pm.node_tree
    g = lib.N(pm)
    p = nt.nodes["Principled BSDF"]
    base_link = next(l for l in nt.links if l.to_socket == p.inputs["Base Color"])
    src = base_link.from_socket
    nt.links.remove(base_link)
    img = g.add("ShaderNodeTexImage")
    img.image = bpy.data.images.load(str(print_plate()))
    img.image.colorspace_settings.name = "Non-Color"
    uv = g.add("ShaderNodeTexCoord")
    g.link(uv.outputs["UV"], img.inputs["Vector"])
    mixc = g.add("ShaderNodeMix", _data_type="RGBA")
    g.link(img.outputs["Color"], mixc.inputs["Factor"])
    g.link(src, mixc.inputs["A"])
    mixc.inputs["B"].default_value = lib.mix("black", "wine", 0.25)
    g.link(mixc.outputs["Result"], p.inputs["Base Color"])
    O["Book"].data.materials.append(pm)
    # window light (large soft source, left/back) + low cool bounce
    lib.area_light("Window", (-1.6, 0.9, 1.1), (0, 0.05, 0.02), 340, (1.2, 1.6), color=(1.0, 0.95, 0.88))
    lib.area_light("Bounce", (1.2, -1.4, 0.6), (0, 0.05, 0.03), 22, (1.5, 1.0), color=(0.94, 0.96, 1.0))
    focus = lib.empty("Focus", (-0.2, -0.17, 0.07))
    focus.keyframe_insert("location", frame=1)
    focus.keyframe_insert("location", frame=int(F * 0.25))
    focus.location = (-0.03, 0.1, 0.02)
    focus.keyframe_insert("location", frame=int(F * 0.7))
    for fc in lib.iter_fcurves(focus.animation_data.action):
        for kp in fc.keyframe_points:
            kp.interpolation = "BEZIER"
            kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"
    cam = lib.camera((0, -1, 0.6), focal=85, fstop=2.8)
    cam.data.dof.focus_object = focus
    lib.follow_path(cam, [(-0.42, -1.05, 0.52), (-0.2, -1.1, 0.55), (0.05, -1.08, 0.58), (0.22, -1.0, 0.6)], (1, F),
                    target=lib.empty("Aim", (-0.02, 0.02, 0.02)))
    s.cycles.caustics_refractive = True        # justified here: light through water onto stone


lib.staged("test06_editorial", sim, look, A, fps=int(A["fps"] or 30), seconds=6, samples=192)
