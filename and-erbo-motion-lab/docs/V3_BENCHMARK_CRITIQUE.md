# V3 realism benchmark — visual self-critique log

Every render was looked at (not only measured) and judged against the brief's questions, grouped here as 14 checks:

1. Material reads as a real physical material?  2. Shadows match a real light source?  3. Contact shadows present,
nothing floating?  4. Light has a direction, a ratio and falloff (not flat)?  5. Surfaces have micro-variation
(no CG-perfect uniformity)?  6. Lines and forms are smooth curves, no visible polygons or primitives?  7. Real depth
(fore/mid/background, occlusion, DOF)?  8. Camera behaves like a real lens and operator?  9. Motion has inertia and
easing, no mechanical linearity?  10. Each material moves according to its physics?  11. Burgundy reads as brand
burgundy, ivory as ivory; shadow and highlight detail kept?  12. Text is readable and meaningful, no technical labels?
13. No denoise flicker, smear or noise in motion?  14. Better than V1/V2 — would it pass as a photograph / film?

Settings of all motion previews: 960×540, Cycles CPU, 32 spp adaptive + OIDN, AgX Medium High Contrast,
motion blur 180°, 30 fps. Full-resolution renders are for a local GPU (see `V3_PIPELINE.md`).

---

## Iteration history (stills)

### 01 Silk
| Round | Finding | Change |
|---|---|---|
| r0 (1080p, 160 spp) | Real cloth folds, but burgundy reads **salmon**, plinth blown to white, no floor contact in frame, plinth like a soft box (Q1, Q4, Q11 fail) | Calibrated colour management (5 settings measured) → AgX MHC −1.8 EV; sheen 0.85 → 0.3 tinted to the dye |
| r1 | Burgundy holds in folds but lit planes cherry red; key too strong, framing cuts the base | Drum plinth (turned, n = 2.15), key from side/behind, background wash light, camera further |
| r2–r3 | Drum grounded with contact shadow, folds have lit/shadow flanks, burgundy in shadows; still slightly glossy "latex" in highlights | Roughness 0.26 → 0.31; travertine darker. **Accepted for motion.** |

### 02 Physical Typography
| Round | Finding | Change |
|---|---|---|
| r0 | Scene preparation hung > 50 min (bevel modifier on 540k-vertex card) | Two-stage pipeline: deboss geometry applied once in the sim stage |
| r1 | **Deboss is physical** (lit shoulder + shadowed floor), but paper overexposed, ink line reads as dust, camera too close | Exposure −1.9 EV, 85 mm further back, bolder letterpress line |
| r2 | Velvet reads dusty pink, one under-sheet renders **black**, ink pale | Velvet sheen in its own hue; sheets lifted by their thickness (they z-fought with the table); ink density ×1.8 |
| r3 | Real stack of cotton sheets with contact shadows, deboss legible, wine velvet. **Accepted.** | — |

### 03 Sculptural Lines
| Round | Finding | Change |
|---|---|---|
| r1 | Continuous NURBS arch and ribbon, no facets; overexposed → ribbon red | −1.8 EV. **Accepted for motion.** |

### 04 Lighting & Shadows
| Round | Finding | Change |
|---|---|---|
| r1 | Most photographic frame: long window shadows, penumbra widens with distance, contact shading; glaze too red; frosted disc balancing on its edge (implausible) | Darker glaze, −0.7 EV, disc leans on the vessel |
| r2 | Disc leans physically, vessel seen through frosted glass. **Accepted.** | — |

### 05 Cinematic Transition
| Round | Finding | Change |
|---|---|---|
| r1 | Strong continuous form (band → arch); silk → lacquer change **not legible**; stone veins look like cracks | Morph changed to velvet → lacquer (largest physical contrast); vein contrast reduced, matte stone vein-free |
| r2–r3 | Clean arch, burgundy band; lacquer reads only where it catches a reflection → judged in motion | Key softened |

### 06 Editorial Reality
| Round | Finding | Change |
|---|---|---|
| r1 | Overexposed: type grey, silk a flat pink sheet, water milky; cup out of frame | −1.6 EV, cup moved |
| r2 | Procedural "silk" is visibly fake (flat with a hole where it dipped under the table); water reads as milk | Scarf replaced by a **real cloth simulation** (pre-rolled from frame −150 so it is settled at frame 1); water removed (empty glass, clean caustics) |
| r3 | Glass and cup convincing; scarf crumpled into crepe ("seaweed") by a 10 % rest-length expansion | Expansion 3 %, lower table friction; re-baked in the motion run |

---

## Motion reviews

### 03 Sculptural Lines — motion r1
* Render: 180 frames, 5037 s (28 s/frame). MP4 0.59 MB.
* Temporal check: mean frame change 0.80, frame-to-frame jitter median 0.015 / p95 0.033 → **no denoise flicker**.
* Q6 ✔ one unbroken line, no facets · Q8 ✔ steady orbit on a spline, no jerks · Q9 ✔ eased draw-on ·
  Q3 ✔ ribbon touches the floor with contact shadow · Q11 ✔ burgundy lacquer, ivory stone.
* Weak point: the first ~1.5 s the line has not entered frame yet (camera still moves, so it is not static, but
  the action starts late). Fixed in the script (line starts 14 % drawn) for the next render.

## 04 Lighting & Shadows — motion r1

- 180 frames, 960×540, 32 spp, 30 fps; render 5597 s (≈31 s/frame, CPU).
- Temporal check: mean frame step 0.30, max 0.45 (frame 124); jitter median 0.005 / p95 0.014 — no denoiser flicker.
- What works: the sun arc visibly rotates and shortens the shadows; mullion shadows cross the wall and fade as the light warms; contact shadows under vessel, block, card and the leaning disc stay grounded; frosted glass diffuses the vessel behind it.
- Weak point: at −0.7 EV the glaze reads as brick red rather than and.erbo burgundy. Next iteration: darken the glaze base (≈ #3A0A0C) or lower the key, keep the wall exposure.
- Verdict: PASS for light behaviour; colour correction queued.

## 02 Physical Typography — motion r1

- 180 frames, 960×540, 32 spp, 30 fps; render 7368 s (≈41 s/frame, CPU).
- Temporal check: mean step 0.60, max 0.90 (frame 91); jitter median 0.010 / p95 0.026 — no flicker.
- What works: the "a.e" deboss is real geometry and reads as a pressed impression under the raking light, with a lit edge on one side and a shadowed edge on the other; the stack of three cards has true thickness and contact shadows; the rack focus lands on the monogram.
- Weak points:
  1. The velvet table reads as bright brick red, not wine: the tone is loud and takes attention from the paper.
  2. The letterpress line "INDEPENDENT CREATIVE & DIGITAL STUDIO" is too faint and pinkish at preview resolution.
- Changes for r2 (in the script, not in this MP4): table dye #240306 (deep wine), ink density ×2.6, ink colour mixed 45 % toward wine.
- Verdict: PASS for physical deboss and motion; colour pass r2 queued. The monogram is still the provisional Cormorant typesetting until the original logo file is supplied.

## 01 Photorealistic Silk — motion r1

- 180 frames, 960×540, 32 spp, 30 fps; render 5192 s (≈29 s/frame, CPU; bake reused from disk cache).
- Temporal check: mean step 0.83, max 2.10 (frame 39, the moment of impact — real motion, not noise); jitter median 0.017 / p95 0.122 (the impact frames; the settled drape is flicker-free).
- What works: the drape over the plinth, the fold rhythm, and above all the last two seconds, where the silk slides off the drum under its own weight and pools on the floor — physical, not keyframed.
- Weak points (honest):
  1. The first ~1.5 s show a flat, rigid-looking sheet falling: it reads as a CG plane and as salmon pink, because an unfolded sheet lit from above has no shading. This is the least realistic moment of the whole benchmark.
  2. The silk is too glossy at preview spp — it leans toward lacquer or latex rather than charmeuse.
  3. Colour reads bright red rather than and.erbo burgundy.
- Changes for r2 (needs `REBUILD=1`): the cloth sim pre-rolls 48 frames, so frame 1 opens as the silk touches the plinth; silk roughness 0.31 → 0.37 and specular 0.6 → 0.5 in the shared material; test01 dye #4E0A0C.
- Verdict: NOT YET — physics passes, but look and opening fail the "would this pass as filmed" check. Re-render r2 queued after the chain.

## 05 Cinematic Transition — motion r1

- 210 frames (7 s), 960×540, 32 spp, 30 fps; render 5734 s (≈27 s/frame, CPU).
- Temporal check: mean step 2.23, max 4.63 (frame 158) — high because the camera travels the whole length of the band; jitter median 0.040 / p95 0.110, no denoiser flicker.
- What works: the camera follows one continuous band from the floor up into the arch — a transition carried by form and movement, with no fade; the lacquer→velvet front is legible as the highlights die and the surface turns dark and matte; the plaster arch has weight and contact shadows.
- Weak points:
  1. The band's far end turns down in a hairpin beside the arch leg and reads as a kink or crease in frames ~40–100 — the most CG moment of the shot.
  2. The lacquer half reads bright red, not burgundy (same issue as silk at this exposure).
  3. The frosted pane in the foreground is hardly visible; the planned "wipe" does not register.
- Changes for r2 (needs `REBUILD=1`): the last control points are spread out so the end bends in a long curve, not a hairpin; lacquer dye #4E0A0C. The pane is left for the main films: it needs a stronger frosting or a backlight to register.
- Verdict: NOT YET — the idea and movement pass; the kink and colour must be fixed before it can count as filmed.

## 06 Editorial Reality — motion r1

- 180 frames, 960×540, 32 spp, 30 fps; render 8657 s (≈48 s/frame, CPU — refraction and caustics in the glass are the cost).
- Temporal check: mean step 0.95; jitter median 0.020 / p95 0.082; one outlier step 6.93 between frames 1 and 2 (see below).
- What works: the book is the strongest object of the benchmark — page stack with real thickness, spine curvature, real readable copy ("The Art / of Becoming", the "Every form begins as a line…" text) coming into focus as the camera dollies and racks from the glass to the book; the glass refracts the table and book correctly; the lacquered cup sits with a soft contact shadow.
- Weak points:
  1. The scarf fails: it buckled into a crepe-like "bark" texture — clearly simulated, not silk. Cause: rest length +3 % (shrink −0.03) on the light silk preset plus a steep drop compressed the sheet into micro-folds.
  2. Frame 1 is a ghost of the falling cloth (also seen in test01 r2): the centred 180° shutter sampled sub-frames before the cache was evaluated.
- Changes for r2 (needs `REBUILD=1`): scarf on the satin preset, no rest-length change, low drop (7 cm, 8°) across the book edge, 120-frame pre-roll; shared render setup now opens the shutter on the frame (`motion_blur_position = START`), which removes the first-frame ghost in all tests from now on. For the MP4s already rendered with the ghost, frame 1 is dropped at encode.
- Verdict: NOT YET — book, glass and cup pass; the scarf must pass before the scene counts.

## 01 Photorealistic Silk — motion r2

- 180 frames rendered, 960×540, 32 spp, 30 fps; render 3384 s (≈19 s/frame; the bake was re-done with the 48-frame pre-roll). Frame 1 carried the motion-blur ghost (the shutter fix landed in `lib.py` after this render had started), so it is dropped: the MP4 has 179 frames (5.97 s).
- Temporal check (frames 2–180): mean step 0.71; jitter median 0.015 / p95 0.075 — no flicker.
- Against r1: the flat falling sheet is gone — the shot opens on the drape already settling over the drum, then the silk slides off under its own weight and pools on the floor in one continuous take. Dye now reads deep burgundy in the folds (sRGB ≈ 63, 19, 16 in a shaded fold; brand burgundy 97, 12, 13); gloss is lower and the highlights follow the fold ridges like charmeuse.
- Remaining weak points (for the main films, not blockers for the benchmark): the pooled heap on the floor crinkles into small sharp folds — at final quality it needs more subdivision and a slightly heavier cloth weight; the lit top of the drape still leans warm red under the key light.
- Verdict: PASS (conditional) — physics, motion and colour now read as filmed fabric at preview quality; floor-pool detail to refine at full resolution.

## 05 Cinematic Transition — motion r2 → r3

- r2: 210 frames, render 4112 s (≈20 s/frame). Temporal check: mean step 2.26, jitter median 0.039 / p95 0.110 — no flicker.
- Honest finding: r2 looks almost identical to r1. The spread-out end points were applied (checked in the saved scene), but the crease beside the arch remained — so the end points were not the cause. The cause is the band's twist: the tilt curve peaked at 1.9 rad, turning the band edge-on in the middle of the shot, which reads as a fold. The lacquer still read bright red.
- r3 changes: twist halved (peak 0.95 rad, smooth ramp); lacquer dye set to the approved Bordeaux #390B0E. Two 16-spp test stills (frames 50 and 90) confirm that the crease is gone and the band reads bordeaux; the full r3 render is queued.
- Verdict r2: NOT YET. r3 pending.

## 06 Editorial Reality — motion r2

- 180 frames, render 6039 s (≈34 s/frame). Temporal check: mean step 0.91, max 1.59; jitter median 0.016 / p95 0.120 (the scarf's own movement). No first-frame ghost — the shutter fix works.
- Against r1: the "bark" is gone; the satin preset gives larger, soft folds and a believable fall over the book edge. The book copy is now set in Bodoni Moda and Manrope.
- Still not passing:
  1. The scarf is too large and lies over the left page, hiding the title "The Art / of Becoming" — the one line of copy the scene exists to show.
  2. It is still settling during the shot: fine ripples travel across it, which reads as water rather than fabric at rest.
  3. Its colour reads mauve-brown, not Bordeaux: with the darker palette dye the pale sheen dominates.
- r3 changes: smaller scarf (42 × 28 cm) placed so only its corner rests on the book's left edge; pre-roll 220 frames and air damping 4 so it is at rest; dye #4E0A0C as in test01 (renders as Bordeaux). A test bake and two stills are run before the full render.
- Verdict: NOT YET.

## 06 Editorial Reality — r3 test stills and decision

- Test bake (498 s) and two 16-spp stills (frames 1 and 170): the title spread now reads clearly — "The Art / of Becoming" in Bodoni Moda, body copy in Manrope — but the smaller scarf slid off the book and crumpled into the same crepe "bark" as r1.
- Decision: the scarf is removed from this test. After three cloth attempts it either crumpled, covered the title, or kept rippling, and each attempt costs a 2–3 h render on this CPU. Fabric realism is already benchmarked (and passed) in test01; the subject of test06 is the printed book with real light, glass and lacquer. A pinned, hand-placed drape is planned for the main films instead of a free drop.
- r3 full render (book + glass + cup) queued after test05 r3.

## 02 Physical Typography — motion r2 (approved identity)

- 180 frames, render 3557 s across several container restarts (resumed from the last complete frame each time). Temporal check: mean step 0.62, max 0.92; jitter median 0.011 / p95 0.026 — no flicker.
- Now in the approved identity: monogram typeset in Bodoni Moda, the letterpress line in Manrope, table dye #240306 (deep Bordeaux shadow tone).
- The deboss reads as before — a real pressed impression with a lit and a shadowed shoulder.
- Remaining: the velvet table still renders lighter than intended (≈ 105, 55, 54 sRGB in the lit corner — the pile sheen lifts it); the ink line reads grey rather than Bordeaux at this density. Both are colour, not form, and are noted for the main films.
- Verdict: PASS (deboss, motion, identity); colour refinements carried forward.

## Preview showreel (benchmark montage)

- `scripts/showreel_v3.py` cuts the four accepted shots — 03 lines, 01 silk (r2), 04 light, 02 paper (r2) — between a title and an end card set in Bodoni Moda + Manrope on Creme ivory, scored with the studio's own synthesised track (`assets/audio/behance.flac`). 29.97 s, 960×540, hard cuts, nothing upscaled.
- Tests 05 and 06 are not in the reel: their r3 renders were still in the queue when the reel was cut.

## Client direction change (16.12): one continuous film in one style

- References from the client: liquid metal behind reeded glass; nested metal rings. Direction: abstract 3D, scenes joined into one film, studio palette only. The silk stays, inside the same film and style. The ribbon test (03) is retired: r5 ran its roll through both arch legs (path along the legs' line, 0.108 m from their centres); r6 fixed it with a numeric clearance check, but the concept moved on.
- Styleframes (`concept01_flow.py`): bare red metal saturates every reflection to scarlet; a Bordeaux metallic base under a clear glossy coat keeps the body wine-coloured with white highlights.

## film01 "The Art of Becoming" (`v3/blender/film01_becoming.py`)

- One set, one light, one camera move, 20 s / 600 frames: line → three nested rings (radii 0.56 / 0.41 / 0.27 m, tube 0.045 m: concentric with clearance, they cannot touch in any orientation) → the rings become liquid (metaballs placed on the rings' exact circles at the switch frame) → drops behind reeded glass (true fluted geometry) → silk let go from above wipes the frame → "and.erbo" / THE ART OF BECOMING.
- Faults found and fixed before the final render:
  1. Liquid created at the floor: ring world matrices were read before evaluation. Now computed from the F-curves, with an assert that the ring centre is where it should be.
  2. Seam on the rings where the drawn line closed: the drawing curve is swapped for a seamless cyclic ring the frame it closes.
  3. Line joined the ring with a kink: the lead-in now arrives along the circle's own tangent.
  4. Melt read as beads: elements leave the ring progressively, neighbours together, with little jitter.
  5. Translucent membrane at f301: Cycles motion blur paired unrelated metaball vertices — motion blur is off for the liquid.
  6. Vertical cut: the hung silk showed at the top of the frame, and the title showed under it at the change — taller silk hung above frame, 85 mm, change moved to f486 (inside the measured full-cover window f480–500).
- Checks: every frame opened and sized; temporal outlier test (a frame much further from both neighbours than they are from each other) — none, in the 960×540 preview and in Full HD. Largest frame-to-frame changes are the silk wipe, as intended. f299 → f300 (rings → liquid) identical.
- Final: 1920×1080, 24 spp + denoise, ≈ 65 s/frame on the cloud CPU, ≈ 11 h across several container restarts (resumed from the last complete frame). Encoded H.264 BT.709 with the studio's own track; silent loop version for the site.
- Verdict: PASS (16:9). PASS (9:16): 1080×1920, 600/600 frames at the right size, no temporal outliers (median step 0.76, largest 13.2 at the silk drop, frames 515–519), encoded h264 600 frames 20.0 s with audio, 7.8 MB; silent 7.2 MB.
