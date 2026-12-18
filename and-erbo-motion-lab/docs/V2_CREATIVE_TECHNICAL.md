# and.erbo Motion Lab — V2
## Visual Detail & Motion Complexity: what was built and how

V2 applies the "Additional Creative Direction" to the eight prototypes of Project 001
("The Art of Becoming"). There are no new prototypes:

1. Hero desktop
2. Hero mobile
3. Instagram Reel
4. TikTok
5. TikTok Hook A
6. TikTok Hook B
7. Behance case film
8. Portfolio Showcase

V1 is kept unchanged: its compositions, renders and documents are as delivered. V2 lives in:

- the `V2` folder in Remotion Studio;
- `src/v2/`;
- `renders/v2/`.

The palette, typefaces, lowercase wordmark and the "quiet luxury" tone are unchanged. The wordmark is
still **provisional**, as in V1. No new logo was drawn.

---

### 1. The big change: from 2D layers to a 3D stage

V1 composited 2D canvases. V2 renders a physically lit 3D scene for every shot. The stack:

- **Three.js** inside Remotion, through `@remotion/three`;
- **React Three Fiber**;
- custom GLSL.

All of it is open source (MIT / Zlib). Nothing paid and no external API was used.

| Brief requirement | How it is realised in V2 |
| --- | --- |
| Macro material detail, micro-textures | Procedural normal maps generated in code: silk weave with slubs and satin floats, cotton-paper fibres, plaster tooth. Physical materials: silk has sheen and anisotropy, lacquer has a clearcoat. |
| Realistic reflections, moving light | A procedural studio environment drives the reflections. Key lights travel along arcs during each shot. |
| Architectural shadows | An invisible arcade ("gobo") throws soft arch shadows (VSM) that drift over silk and paper. |
| Volumetric / sculptural elements | Extruded 3D type (Cormorant), with each letter a separate object. Plaster plinths, a lacquer dome and silk ribbons on splines. |
| Translucent layers | Glass-fronted screens (site and phone cards). A wireframe mesh turns into material through a moving clipping plane. |
| Depth of field, rack focus | A custom post-process: depth-based bokeh (40 taps), with focus distance animated per shot. Tone mapping, vignette and film grain are in the same pass. |
| Camera: macro, dolly, tracking, orbit, push/pull | A keyframed camera per shot (`camAt`) plus a subtle hand-held drift (`breathe`). |
| Material deformation | Cloth folds, wrinkles, bulges, curl and a travelling wave run in the vertex shader. They are shared with the shadow pass, so the shadows deform too. |
| Animated type, 2D↔3D | Letters assemble out of depth in 3D. Editorial type rises per letter through a mask with motion blur. |
| Thin lines, editorial captions | Plate numbers, folio with chapter progress, dimension lines, focus marks and a 12-column grid. |
| Graphics interacting with 3D | Overlays are placed by **projecting 3D points to the screen**. Dimension lines and focus marks therefore stay on the arch, the plinth or the phone while the camera moves. |

### 2. Transitions (all motivated by material)

| Brief | Implementation | Where |
| --- | --- | --- |
| Fabric covers the frame | A real silk sheet passes in front of the lens, and the cut happens behind it | Reel 0:01, TikTok hook A and loop, Showcase 0:02 / 0:11, Behance 0:07 / 0:16 |
| Camera passes through a letter | The camera flies into the counter of the "o" in *becoming*. The next scene is already visible through the opening. | TikTok 0:07–0:09 |
| A light streak becomes the scene border | A glowing line sweeps across, and the new scene opens behind it | Reel 0:04 and 0:12, Showcase, Behance plates |
| Paper opens into digital space | A sheet of cotton paper, hinged at the top, lifts away to reveal the 3D site and phone | Showcase 0:14–0:15, Behance 0:03 and 0:12 |
| Type becomes a 3D object | The extruded letters of *becoming* / *expression* / *Aa* | Reel, TikTok, Behance |
| Motion continues through the cut | Shot pairs keep the direction of movement. Montage cuts land on the kick. | Reel, TikTok, Showcase |

### 3. The films

**Hero (desktop 1920×1080 / mobile 1080×1920, 10 s seamless loop, no text)**

- Burgundy silk breathes in slow folds.
- An arcade's shadow drifts across it while the key light travels.
- The camera orbits in an elliptical dolly.
- Every value is a periodic function of time, so frame 300 meets frame 0 exactly.
- It is calmer than the social films by design, but it never stops.

**Instagram Reel (1080×1920, 18 s)**

- *becoming* in lacquer type, macro at a grazing angle, then a pull-back.
- A silk veil leads to the silk macro with a rack focus ("Material.").
- A light border leads to the still life, with the camera orbiting and the sun moving. "Form." appears with a measured arch.
- Three beat cuts on the music ticks: ribbons, ivory silk with a travelling wave, then a tracking shot along *expression*.
- A light border leads to cotton paper, where the wordmark is blind-debossed on the press cue.

**TikTok (1080×1920, 15 s, loops)**

- Hook A: the silk slides away to reveal the debossed wordmark, under the line "Before the brand — a material."
- Hook B: *becoming* crashes together out of depth.
- 1-second chapter cuts on the kicks, then four 0.5 s macro beats: lacquer type, deboss, ivory silk, plaster.
- The flight through the "o". "Becoming." on ivory silk, then fabric carries the cut to the letterpress hit.
- At the end, the silk returns across the lens to the exact frame-0 image, so the loop is invisible.

**Portfolio Showcase (1920×1080, 30 s, 9 chapters)**

- Origin: light finds the silk.
- Direction: still life.
- Identity: letterpress.
- Visual: ivory silk under arcade light.
- Motion: ribbons.
- Web: paper lifts into the digital space with the site and phone.
- Technology: the mesh turns into material, with the code card.
- Montage: six shots on the kicks.
- Paper end card.

**Behance case film (1920×1080, 30 s)**

The film is built like a printed case study, with a folio, plate numbers and measured drawings:

- title in 3D type;
- concept with dimensioned drawings;
- three material plates;
- typography (a 3D "Aa" on the grid);
- composition (grid plus horizon line);
- palette: six swatches land on the six music ticks;
- identity press;
- system (site, phone, specimen, palette);
- end card.

### 4. Sound

V2 keeps the V1 timelines frame for frame, so the V1 synthesized soundtracks still sync. They are original, generated in code, and carry no third-party rights. Every cut, press and sweep lands where the sound expects it.

The music has still **not been listened to by a person**, as in V1.

### 5. Honest limitations

- Rendering is CPU-based (SwiftShader, no GPU) at 1× resolution. The bokeh is a gather approximation, not ray-traced, and very fast camera moves have no true motion blur.
- Shadows at grazing angles can show slight stair-stepping in a few frames, for example at the bottom edge of the ivory silk shots.
- The site and phone screens are mock-ups painted in code from the studio's own palette and type. They are not screenshots of a real site.
- These are technical previews for review, not approved final commercial films. Nothing was published.

### 6. How to reproduce

```bash
npm install
# masters (silent, H.264 CRF 10)
scripts/render-video.sh V2-HeroDesktop renders/masters/v2-hero-desktop-master.mp4
scripts/render-video.sh V2-HeroMobile  renders/masters/v2-hero-mobile-master.mp4
scripts/render-video.sh V2-Reel        renders/masters/v2-reel-master.mp4 --timeout=240000
scripts/render-video.sh V2-TikTok      renders/masters/v2-tiktok-master.mp4 --timeout=240000
scripts/render-video.sh V2-TikTokHookB renders/masters/v2-tiktok-hook-b-master.mp4 --timeout=240000
scripts/render-video.sh V2-Showcase    renders/masters/v2-showcase-master.mp4 --timeout=240000
scripts/render-video.sh V2-Behance     renders/masters/v2-behance-master.mp4 --timeout=240000
# deliverables + QA
python3 scripts/encode_v2.py all
python3 scripts/qa_v2.py
```

If a render runs without a GPU, set `REMOTION_BROWSER` to a Chrome headless shell (see README). Each 10 s of
1080p takes about 12 minutes on 4 CPU cores.
