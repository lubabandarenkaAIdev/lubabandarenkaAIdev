# and.erbo Motion Lab — V3 physical rendering pipeline

V3 changes the production method. V1/V2 drew materials with real-time shaders in a browser (three.js under
Remotion, rendered by a software GPU). V3 renders with **Blender 5.3 / Cycles**: path tracing, global illumination,
physically based materials, real cloth simulation, real lens (focal length, sensor, aperture, focus distance,
shutter). Remotion/FFmpeg are kept only for assembly, typography overlays and the edit.

V1 and V2 are untouched (`src/`, `renders/` of earlier versions, their docs and archives).

## 1. Technical audit (cloud environment, measured)

| Item | Finding |
|---|---|
| CPU | 4 cores |
| GPU | none (no NVIDIA/AMD/Intel device, no `/dev/dri`) — Cycles runs on CPU |
| RAM | 15 GB |
| Blender | Official `bpy` 5.3.1 module from PyPI (GPL, Blender Foundation) in a local venv; `download.blender.org` is blocked by the network policy, so the standalone binary could not be fetched |
| Denoiser | Intel Open Image Denoise (CPU) — available |
| HDRI | Blender's bundled studio HDRIs (CC0) — used only for reflections/ambient, toned to the palette |
| Fonts | Approved typefaces Bodoni Moda (display) and Manrope (text), OFL, static TTF instances in `v3/fonts/` with their licences (the Cormorant/Inter files there are V1/V2 leftovers, no longer used by V3) |

Nothing was bought, no paid API or render farm was used.

### Measured render cost (CPU, 960×540, 32 spp adaptive + OIDN, one still incl. scene sync)

| Test | s / frame | 6 s @ 30 fps |
|---|---|---|
| 01 Silk | 33 | ≈ 1.6 h (+ 4–6 min cloth bake, once) |
| 02 Paper | 44 | ≈ 2.2 h |
| 03 Lines | 32 | ≈ 1.6 h |
| 04 Light | 50 | ≈ 2.5 h |
| 05 Transition | 36 | ≈ 2.1 h (7 s) |
| 06 Editorial | 52 | ≈ 2.6 h |

At 1920×1080 and 128–192 spp the same frames cost roughly 8–12× more on this CPU (estimated ≈ 5–8 min per frame), i.e.
a 6-second shot would take 15–25 hours here. **Conclusion:** the cloud renders the benchmark tests as reduced-
resolution motion previews (960×540) plus full-resolution keyframes; final-resolution animation is meant for a
local GPU (estimate, not measured here: an RTX-class card should render these scenes at 1080p/128 spp in roughly 5–20 s per frame). The scenes,
caches and exact commands are provided — the artistic standard is not lowered to fit the cloud.

## 2. Two-stage scenes (`v3/blender/lib.py → staged()`)

Every test is one Python file with two functions:

* `sim(scene)` — geometry and simulation. Cloth is baked **once** to a disk cache next to
  `v3/scenes/<test>.blend` (`blendcache_<test>/`). Heavy modifiers (e.g. the 540k-vertex deboss) are applied here.
* `look(scene)` — materials, world, lights, camera, exposure. Rebuilt on every run, so the look can be iterated
  without re-simulating. Objects created by `look` are tagged and removed on the next run.

The saved `.blend` contains both stages and opens in desktop Blender for inspection or GPU rendering.

## 3. Colour management (decided by test, not by default)

Calibration renders of the silk scene (same lights, five settings), sRGB pixel medians:

| Transform | Lit silk | Stone plinth | Verdict |
|---|---|---|---|
| AgX MHC, 0 EV | 216, 97, 88 | 236 | burgundy washes to salmon |
| AgX MHC, −1 EV | 173, 50, 42 | 216 | still red |
| **AgX MHC, −2 EV** | **118, 24, 18** | 189 | close to the V1/V2 burgundy #610C0D (97, 12, 13), stone keeps texture |
| Standard, −1 EV | 171, 63, 61 | 255, 255, 231 | highlights clip and shift yellow |
| Standard, −2 EV | 124, 44, 42 | 207 | burgundy desaturates toward pink |

**Approved identity (12.12):** the brand Bordeaux is **#390B0E** (57, 11, 14), as on the studio site; palette Bordeaux
#390B0E, Ivory #F2EEE5, Ink #141414, Charcoal #55534F, Stone #A49F97 (`lib.PALETTE`). The calibration above was made
against #610C0D; the scene dyes chosen since (#4E0A0C silk and lacquer, #3A0A0C glaze) render their shaded folds at
≈ 63, 19, 16 — already near #390B0E. Every test re-rendered after 12.12 is checked against #390B0E.

Decision: **AgX, look "Medium High Contrast"**, scene exposure −1.6 … −1.9 EV depending on the set (window-lit
scenes need less). Production renders are 16-bit PNG, display-referred; MP4 is H.264 High, BT.709.

## 4. Material library (`lib.py`)

All materials are Principled BSDF networks with physically meaningful parameters plus micro-variation (no
perfectly uniform roughness anywhere):

* **silk** — anisotropic highlight along the warp (UV tangent), low dye-tinted sheen, light subsurface, woven
  micro-normal (two band textures + slub noise), roughness drift. Thickness from solidify on the simulated sheet.
* **velvet** — high roughness, pile sheen in the dye's own hue (a pale sheen turned wine velvet pink in tests).
* **paper** — cotton: subsurface (edges glow), felt + fibre relief, pulp mottling. Debossing is **geometry**
  (displaced dense sheet, 0.75 mm, rounded press shoulder) — not a painted shadow.
* **lacquer** — pigmented base under a clear coat with orange-peel coat normal and coat-roughness drift.
* **glass** (clear/frosted), **stone** (polished with soft veins / matte travertine), **ceramic** (glazed coat),
  **plaster** (trowel marks, pigment clouding), **satin metal** (brushed anisotropy), matte.
* `blend_materials()` mixes two complete BSDFs in one material (used for the velvet → lacquer morph).

## 5. Light

* `studio()` — softbox key, broad fill, strip rim and a real white bounce card (geometry, so its bounce appears in
  GI and reflections). Key/fill ratio around 1:6.
* Window light (tests 04, 06) — a small distant source behind real window geometry, so penumbrae widen with
  distance as in a photograph; sun arc and colour temperature are animated.
* Cyclorama cove with an eased (G2-like) fillet: no horizon line, real contact shadows on the floor.

## 6. Camera

`camera()` — focal length, 36 mm sensor, f-stop, 9 aperture blades, focus object (rack focus by animating it).
`follow_path()` — NURBS (order 4) spline path, eased evaluation, Track-To aim. Motion blur on, 180° shutter.

## 7. Local GPU rendering

```bash
# 1. Blender 5.x from blender.org (desktop), or: pip install bpy  (Python 3.13)
# 2. Render a test at full quality on the GPU (CUDA / OptiX / HIP / Metal detected automatically):
BLENDER=/path/to/blender RES=1920x1080 SPP=160 GPU=1 v3/render_test.sh test01_silk
# 3. 60 fps variant (re-bakes the simulation at 60 fps):
BLENDER=/path/to/blender RES=1920x1080 SPP=128 GPU=1 FPS=60 v3/render_test.sh test01_silk
```

Output: `renders/v3/tests/<test>/<res>_<spp>spp_<fps>fps/` — PNG sequence, `<test>.mp4`, `keyframes/`, `render.log`.
The `.blend` files can also be opened in the Blender UI (`v3/scenes/`) and rendered from there.

## 8. Monogram

The a.e monogram in V3 is still **typeset** (now in Bodoni Moda) — the studio's own mark exists as a raster file
and has not yet been supplied to this pipeline. The deboss pipeline takes any black-on-white mask: when the original
file arrives, it replaces the typeset mask in `test02_paper.py → masks()` with no other change.
