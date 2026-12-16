"""
V3 realism benchmark — Test 01: Photorealistic Silk.
Burgundy silk charmeuse falls in slow motion over a travertine plinth in a warm studio cove, settles under its own
weight (cloth simulation: mass, tension, bending, air drag, self-collision) and keeps breathing in a faint draught.
Camera: 65 mm on full frame, f/3.2, slow push-in on a spline with a rack from the falling edge to the settled folds.

Two stages (see lib.staged): the cloth bake is cached once in v3/scenes; look changes re-render without re-baking.
  python test01_silk.py -- --still 120 --res 1280x720        # look iteration
  python test01_silk.py -- --res 1280x720 --samples 64       # motion preview
  blender -b -P test01_silk.py -- --gpu                      # full quality on a local GPU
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
    cove = lib.cyclorama(radius=2.6)
    cove.name = "Cove"
    lib.collider(cove, friction=5)
    # a turned drum (near-circular superellipse) reads as a sculptural pedestal, not a soft box
    plinth = lib.superellipse_plinth("Plinth", 0.3, 0.3, 0.78, n=2.15, bevel=0.012)
    # r3 physics: silk on stone has little grip (friction 3, was 8 — the high value glued the cloth to the drum's
    # vertical wall after it slid); the sheet drops centred so it drapes evenly and stays, instead of sliding off
    lib.collider(plinth, friction=2.5)
    # r4 (client direction): the silk falls onto the drum's edge — half of it lands on the top, half overhangs — and
    # its own weight drags it over the edge and down the side onto the floor, all inside the shot
    # r6 (client note): it falls from above and goes straight over the side — most of the sheet is outside the
    # drum's edge, so it never rests on the top; pre-roll so frame 1 already shows a falling, rippling sheet
    # r7: the silk is let go from two corners (as from a hand): it hangs first, so it falls with real gravity folds
    # instead of as a flat plane; held upright above the drum's edge, most of it outside, so it goes over the side
    silk = lib.cloth_sheet("Silk", size=(1.15, 0.95), cuts=110, loc=(0.46, 0.02, 1.62),
                           rot=(math.radians(90), 0, math.radians(22)), kind="silk", frames=(-4, F))
    silk.modifiers["Cloth"].settings.bending_stiffness = 0.8    # larger, rounder folds on the floor, no crinkles
    vs = silk.data.vertices
    wz = lambda v: (silk.matrix_world @ v.co).z
    top = max(wz(v) for v in vs)
    edge = [v for v in vs if wz(v) > top - 1e-4]
    corners = [min(edge, key=lambda v: v.co.x).index, max(edge, key=lambda v: v.co.x).index]
    for v in vs:      # a slight out-of-plane wave so the gathered silk buckles into folds instead of staying planar
        v.co.z += 0.012 * math.sin(v.co.x * 11.0) * math.cos(v.co.y * 5.0)
    silk.modifiers["Cloth"].settings.air_damping = 2.5
    # soften the sub-centimetre crinkles a fast floor contact leaves (charmeuse folds in rolls, not creases)
    sm = silk.modifiers.new("SoftFolds", "CORRECTIVE_SMOOTH")
    sm.factor, sm.iterations, sm.smooth_type = 0.7, 8, "LENGTH_WEIGHTED"
    silk.modifiers.move(silk.modifiers.find("SoftFolds"), 1)
    lib.cloth_prehang(silk, corners, frames=70, gather=0.3)
    silk.modifiers["Cloth"].settings.time_scale = 0.55      # slow-motion fall (as if shot at ~70 fps)
    bpy.ops.object.effector_add(type="TURBULENCE", location=(-1.0, -0.6, 0.9))   # faint draught → secondary motion
    tb = bpy.context.object
    tb.field.strength, tb.field.size, tb.field.flow = 0.35, 0.8, 0.5     # r3: a breath, not a push
    # the draught is a little stronger while the silk is in the air, then settles
    for fr, v in ((-4, 1.0), (12, 1.0), (26, 0.35)):
        tb.field.strength = v
        tb.field.keyframe_insert("strength", frame=fr)
    tb.field.strength = 0.35


def look(s):
    F = s.frame_end
    O = bpy.data.objects
    lib.world("studio", strength=0.12, rotation=math.radians(40))
    # calibrated (see docs): AgX Medium High Contrast at -1.8 EV renders lit silk ≈ #761812 → shadowed #4A0A0A
    # around brand burgundy #610C0D, travertine ≈ 190/255; the warm-grey seamless keeps the floor out of clipping
    s.view_settings.exposure = -1.8
    O["Cove"].data.materials.append(lib.plaster("#CFC6B8", tone=0.25, name="cove_plaster"))
    O["Plinth"].data.materials.append(lib.stone("matte", "#C9BCAA", name="travertine"))
    O["Silk"].data.materials.append(lib.silk("#3E080B", weave_scale=1400))
    # key from the side and slightly behind so every fold gets a lit flank and a shadowed flank; 1:6 fill ratio
    lib.studio(key=(-2.6, -0.5, 2.9), target=(0, 0, 0.75), key_power=240, fill_power=35, rim_power=300,
               rim=(2.0, 2.2, 1.8), key_size=(2.2, 1.4), key_spread=45)
    # background wash: a broad soft source on the cove behind, so the set reads as a lit space, not a grey void
    lib.area_light("CoveWash", (0.6, -0.4, 3.2), (0.3, 3.0, 1.2), 260, (3.0, 1.2), color=(1.0, 0.97, 0.93), spread=90)
    tgt = lib.empty("Focus", (0.05, -0.05, 1.0))
    cam = lib.camera((0, -4.6, 1.25), focal=65, fstop=3.2)
    cam.data.dof.focus_object = tgt
    lib.follow_path(cam, [(-0.9, -5.6, 1.3), (-0.5, -5.25, 1.22), (-0.05, -4.9, 1.15), (0.25, -4.6, 1.1)], (1, F),
                    target=lib.empty("Aim", (0.05, 0.0, 0.5)))
    tgt.keyframe_insert("location", frame=1)
    tgt.location = (0.0, -0.22, 0.7)
    tgt.keyframe_insert("location", frame=int(F * 0.55))


lib.staged("test01_silk", sim, look, A, fps=int(A["fps"] or 30), seconds=6, samples=160)
