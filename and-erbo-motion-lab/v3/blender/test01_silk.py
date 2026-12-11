"""
V3 realism benchmark — Test 01: Photorealistic Silk.
Burgundy silk charmeuse falls in slow motion over a honed-stone plinth in a warm studio cove, settles under its own
weight (cloth simulation: mass, tension, bending, air drag, self-collision) and keeps breathing in a faint draught.
Camera: 85 mm on full frame, f/2.8, slow push-in on a spline with a rack from the falling edge to the settled folds.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy  # noqa: E402
import lib  # noqa: E402

A = lib.args()
FPS = int(A["fps"] or 30)
SECONDS = 6
F = SECONDS * FPS
res = tuple(int(x) for x in A["res"].split("x")) if A["res"] else (1920, 1080)
s = lib.reset(fps=FPS, frames=F, res=res)
lib.render_setup(samples=int(A["samples"] or 160), preview=A["preview"], gpu=A["gpu"])
lib.world("studio", strength=0.25, rotation=math.radians(40))

cove = lib.cyclorama(material=lib.plaster("ivory", tone=0.12, name="cove_plaster"), radius=2.6)
plinth = lib.superellipse_plinth("Plinth", 0.34, 0.26, 0.62, n=4.5, bevel=0.03, material=lib.stone("polished", "ivory"))
lib.collider(plinth, friction=8)
floor_c = lib.collider(cove, friction=10)

silk = lib.cloth_sheet("Silk", size=(1.25, 1.05), cuts=110, loc=(0.06, -0.02, 1.25), rot=(math.radians(4), math.radians(-6), math.radians(18)),
                       material=lib.silk("burgundy", weave_scale=1400), kind="silk", frames=(1, F))
silk.modifiers["Cloth"].settings.time_scale = 0.42     # slow-motion fall (as if shot at ~70 fps)
# a faint draught for secondary motion after the drape settles
bpy.ops.object.effector_add(type="TURBULENCE", location=(-1.0, -0.6, 0.9))
tb = bpy.context.object
tb.field.strength = 1.4
tb.field.size = 0.6
tb.field.flow = 0.5

lib.studio(key=(-2.4, -2.0, 2.7), target=(0, 0, 0.55), key_power=520, fill_power=90, rim_power=420, rim=(1.9, 2.4, 1.9))

tgt = lib.empty("Focus", (0.0, 0.0, 0.62))
cam = lib.camera((0, -4.6, 1.25), focal=85, fstop=2.8)
cam.data.dof.focus_object = tgt
lib.follow_path(cam, [(-0.55, -4.9, 1.45), (-0.25, -4.35, 1.22), (0.12, -3.85, 1.05), (0.28, -3.55, 0.98)], (1, F), target=lib.empty("Aim", (0.02, 0.0, 0.58)))
# rack focus: falling top edge -> settled folds on the plinth top
tgt.location = (0.05, -0.05, 1.0)
tgt.keyframe_insert("location", frame=1)
tgt.location = (0.0, -0.18, 0.6)
tgt.keyframe_insert("location", frame=int(F * 0.55))

out = A["out"] or str(lib.ROOT / "renders" / "v3" / "tests" / "test01_silk" / "f_")
lib.output(out)
print("baking cloth…", flush=True)
lib.bake_cloth()
if A["still"]:
    lib.render(int(A["still"]))
elif A["frames"]:
    a, b = (int(x) for x in A["frames"].split("-"))
    s.frame_start, s.frame_end = a, b
    lib.render()
else:
    lib.render()
if "--save" in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=str(lib.ROOT / "v3" / "scenes" / "test01_silk.blend"))
