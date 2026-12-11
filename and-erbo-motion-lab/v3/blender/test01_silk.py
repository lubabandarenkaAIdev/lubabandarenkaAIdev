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
    lib.collider(cove, friction=10)
    plinth = lib.superellipse_plinth("Plinth", 0.34, 0.26, 0.62, n=4.5, bevel=0.03)
    lib.collider(plinth, friction=8)
    silk = lib.cloth_sheet("Silk", size=(1.25, 1.05), cuts=110, loc=(0.06, -0.02, 1.25),
                           rot=(math.radians(4), math.radians(-6), math.radians(18)), kind="silk", frames=(1, F))
    silk.modifiers["Cloth"].settings.time_scale = 0.42      # slow-motion fall (as if shot at ~70 fps)
    bpy.ops.object.effector_add(type="TURBULENCE", location=(-1.0, -0.6, 0.9))   # faint draught → secondary motion
    tb = bpy.context.object
    tb.field.strength, tb.field.size, tb.field.flow = 1.4, 0.6, 0.5


def look(s):
    F = s.frame_end
    O = bpy.data.objects
    lib.world("studio", strength=0.12, rotation=math.radians(40))
    O["Cove"].data.materials.append(lib.plaster("ivory", tone=0.3, name="cove_plaster"))
    O["Plinth"].data.materials.append(lib.stone("matte", "#DCD3C4", name="travertine"))
    O["Silk"].data.materials.append(lib.silk("burgundy", weave_scale=1400))
    # key from the side and slightly behind so every fold gets a lit flank and a shadowed flank; 1:6 fill ratio
    lib.studio(key=(-2.9, -0.7, 2.3), target=(0, 0, 0.5), key_power=420, fill_power=45, rim_power=320,
               rim=(2.0, 2.2, 1.8), key_size=(2.2, 1.4))
    tgt = lib.empty("Focus", (0.05, -0.05, 1.0))
    cam = lib.camera((0, -4.6, 1.25), focal=65, fstop=3.2)
    cam.data.dof.focus_object = tgt
    lib.follow_path(cam, [(-0.8, -4.9, 1.25), (-0.45, -4.45, 1.12), (0.0, -4.05, 1.0), (0.3, -3.75, 0.94)], (1, F),
                    target=lib.empty("Aim", (0.02, 0.0, 0.46)))
    tgt.keyframe_insert("location", frame=1)
    tgt.location = (0.0, -0.18, 0.55)
    tgt.keyframe_insert("location", frame=int(F * 0.55))


lib.staged("test01_silk", sim, look, A, fps=int(A["fps"] or 30), seconds=6, samples=160)
