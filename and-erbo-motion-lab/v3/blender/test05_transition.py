"""
V3 realism benchmark — Test 05: Cinematic Transition (no fades).
One continuous sculptural band — a wide ribbon swept along a NURBS spine with a slow twist — is shot in one unbroken
camera move. Three physical transitions happen inside the shot:
  1. material morph: the band is burgundy velvet at one end and burgundy lacquer at the other; the change travels
     along the band as a soft front (same shape, same colour, different physics of light);
  2. optical wipe: a frosted-glass pane crosses the foreground — the image is refracted and blurred by real glass,
     not by a dissolve;
  3. match of form: the band's last curve lands as the arch of a stone niche — line continuity into architecture.
Camera: 40 mm → follows the band on a spline, f/2.8, focus pulled along the morph front.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy  # noqa: E402
import lib  # noqa: E402

A = lib.args()


def sim(s):
    F = s.frame_end
    cove = lib.cyclorama(width=24, depth=16, height=8, radius=3.2)
    cove.name = "Cove"
    cove.location = (0, 3.2, 0)
    prof = lib.profile_rounded_rect("BandProfile", 0.42, 0.012, 0.005)
    pts = [(-3.2, -0.6, 0.02), (-2.4, -0.45, 0.03), (-1.6, -0.1, 0.25), (-0.8, 0.25, 0.75), (0.0, 0.35, 1.05),
           (0.8, 0.5, 0.95), (1.5, 0.85, 0.55), (2.1, 1.35, 0.6), (2.45, 1.9, 1.3), (2.75, 2.35, 1.75), (3.1, 2.6, 1.4),
           (3.4, 2.85, 0.75), (3.65, 3.0, 0.0)]
    tilts = [0, 0.08, 0.3, 0.6, 0.85, 0.95, 0.85, 0.6, 0.35, 0.15, 0.0, 0.0, 0.0]   # r2: max twist 0.95 rad (1.9 read as a crease)
    band = lib.nurbs("Band", pts, order=5, profile=prof, resolution=128, tilts=tilts)
    band.data.twist_mode = "MINIMUM"
    band.data.twist_smooth = 6.0
    # the niche the band resolves into (arch spine continues the band's last curve)
    sp = [(-0.75, 0, 0), (-0.75, 0, 1.0), (-0.75, 0, 1.6)]
    for i in range(1, 8):
        a = math.pi - math.pi * i / 8
        sp.append((0.75 * math.cos(a), 0, 1.6 + 0.75 * math.sin(a)))
    sp += [(0.75, 0, 1.6), (0.75, 0, 1.0), (0.75, 0, 0)]
    niche = lib.nurbs("Niche", sp, order=4, profile=lib.profile_rounded_rect("NicheProfile", 0.22, 0.4, 0.05), resolution=48)
    niche.location = (3.3, 3.0, 0)
    niche.rotation_euler = (0, 0, math.radians(-38))
    # foreground glass pane on a track (physical optical wipe)
    pane = lib.rounded_box("Pane", (0.9, 0.012, 1.6), loc=(-2.0, -2.2, 0.8), rot=(0, 0, math.radians(-22)), bevel=0.003)
    pane.name = "Pane"
    for f, x in ((int(F * 0.40), -2.6), (int(F * 0.62), 1.4)):
        pane.location.x = x
        pane.location.y = -2.2 + (x + 2.0) * 0.55
        pane.keyframe_insert("location", frame=f)
    # morph front: an empty that slides along the band; materials read its object-space X
    front = lib.empty("MorphFront", (-3.6, 0, 0))
    front.keyframe_insert("location", frame=1)
    front.location = (3.6, 0, 0)
    front.keyframe_insert("location", frame=int(F * 0.85))
    for o in (pane, front):
        for fc in lib.iter_fcurves(o.animation_data.action):
            for kp in fc.keyframe_points:
                kp.interpolation = "BEZIER"
                kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"


def morph_material(front):
    """velvet (ahead of the front) ↔ lacquer (behind it): a soft, slightly wavy front in the empty's space"""
    m, g, mx = lib.blend_materials("band_morph", lambda: lib.lacquer("bordeaux"), lambda: lib.velvet("burgundy"))
    tc = g.add("ShaderNodeTexCoord", _object=front)
    sep = g.add("ShaderNodeSeparateXYZ")
    g.link(tc.outputs["Object"], sep.inputs["Vector"])
    nz = g.add("ShaderNodeTexNoise", Scale=1.4)
    g.link(tc.outputs["Object"], nz.inputs["Vector"])
    add = g.add("ShaderNodeMath", _operation="MULTIPLY_ADD")
    add.inputs[1].default_value = 0.35
    g.link(nz.outputs["Fac"], add.inputs[0])
    g.link(sep.outputs["X"], add.inputs[2])
    mr = g.add("ShaderNodeMapRange", _interpolation_type="SMOOTHERSTEP")
    mr.inputs["From Min"].default_value = 0.05
    mr.inputs["From Max"].default_value = 0.45
    g.link(add.outputs[0], mr.inputs["Value"])
    g.link(mr.outputs["Result"], mx.inputs["Fac"])
    return m


def look(s):
    F = s.frame_end
    O = bpy.data.objects
    lib.world("studio", strength=0.12, rotation=math.radians(-30))
    s.view_settings.exposure = -1.8
    O["Cove"].data.materials.append(lib.plaster("#E6DED1", tone=0.3, name="cove"))
    O["Band"].data.materials.append(morph_material(O["MorphFront"]))
    O["Niche"].data.materials.append(lib.stone("matte", "#E2D9CA", name="niche_stone"))
    O["Pane"].data.materials.append(lib.glass("pane_frosted", rough=0.12))
    lib.studio(key=(-3.0, -2.6, 3.4), target=(0.3, 0.6, 0.8), key_power=360, fill_power=45, rim_power=360,
               rim=(3.4, 4.2, 2.8), key_size=(3.0, 2.0))
    aim = lib.empty("Aim", (-2.0, -0.3, 0.2))
    for f, loc in ((1, (-2.0, -0.3, 0.2)), (int(F * 0.45), (0.2, 0.4, 0.9)), (F, (3.0, 2.6, 1.0))):
        aim.location = loc
        aim.keyframe_insert("location", frame=f)
    cam = lib.camera((0, -4, 1), focal=40, fstop=2.8)
    cam.data.dof.focus_object = aim
    lib.follow_path(cam, [(-3.4, -2.6, 0.55), (-2.0, -3.3, 0.8), (-0.2, -3.6, 1.05), (1.5, -2.9, 1.15), (2.3, -1.4, 1.2),
                          (2.0, -0.4, 1.15)], (1, F), target=aim)


lib.staged("test05_transition", sim, look, A, fps=int(A["fps"] or 30), seconds=7, samples=160)
