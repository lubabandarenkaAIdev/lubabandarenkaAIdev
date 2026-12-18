# and.erbo Motion Lab

Programmable motion production engine of **and.erbo — Independent Creative & Digital Studio**.
Project 001: **The Art of Becoming**, five films for the studio itself.

Everything you see in the films is generated in code. Materials (silk, lacquer, letterpress paper) are
GLSL shaders, typography is HTML/CSS, the edit is React (Remotion), and sound is synthesised in Python.
There are no stock assets, no AI-generated images and no third-party music.

```
brand.config.ts ─▶ materials (GLSL) ─▶ scenes (Shot, Identity…) ─▶ compositions (5 films)
       │                                                               │
       └──── timelines/*.json (scene + sound cues) ──▶ synth.py ───────┤
                                                                       ▼
                         render-all.sh (silent masters) ─▶ encode.py (deliverables) ─▶ qa.py (checks + manifest)
```

## Requirements

| Tool | Version used | Notes |
| --- | --- | --- |
| Node.js | 22.x | `npm install` installs Remotion 4.0.549 + React 19 (pinned) |
| Chrome Headless Shell | any recent | Remotion downloads it automatically, or set `REMOTION_BROWSER=/path/to/chrome-headless-shell` |
| FFmpeg / ffprobe | 6.x | with libx264, libvpx-vp9, libwebp, aac |
| Python | 3.11+ | `pip install numpy scipy` (audio + QA) |
| ImageMagick | 6/7 | `montage`, `convert` (contact sheets only) |

No GPU is required: WebGL runs on SwiftShader (software). Expect about 5 frames/s on 4 CPU cores.

## Install

```bash
cd and-erbo-motion-lab
npm install
pip install numpy scipy
```

## Preview (interactive)

```bash
npm run studio            # opens Remotion Studio at http://localhost:3000
```

Every film, study and board is listed in folders (01-Website … 05-Portfolio, 00-Studies).
Scrub, play, and change props live.

## Render

```bash
python3 scripts/audio/synth.py all      # 1. sound design -> assets/audio/*.wav (about 5 s)
bash scripts/render-all.sh              # 2. silent masters -> renders/masters/ (about 15 min)
bash scripts/render-all.sh Reel TikTok  #    …or only selected compositions
python3 scripts/encode.py all           # 3. deliverables -> renders/{website,instagram,tiktok,behance,portfolio}/ + behance/studies/
python3 scripts/previews.py             # 4. contact sheets, storyboards, keyframes, GIFs -> previews/
node scripts/stills.mjs previews/boards DirectionBoard:60:direction-board PaletteBoard:60:palette-board
python3 scripts/qa.py                   # 5. technical QA -> reports/qa-results.json + docs/EXPORT_MANIFEST.md
bash scripts/package.sh                 # 6. one verified delivery archive -> dist/and-erbo-motion-lab-v1-full.zip
```

The delivery archive carries the soundtracks as lossless FLAC (`assets/audio/*.flac`); `encode.py` uses them when the WAVs are absent.

A single frame: `npx remotion still src/index.ts Showcase out.png --frame=700`.

## Project map

| Path | What it is |
| --- | --- |
| `src/brand/brand.config.ts` | **The client file**: name, colours, fonts, logo slot, copy |
| `src/shaders/surface.frag.ts` | One GLSL "uber-shader": silk / lacquer / paper, relief (emboss/deboss), light sweep, grain |
| `src/materials/` | Shader host (`Surface.tsx`), material presets, relief maps from type or shapes |
| `src/animation/motion.ts` | Easing vocabulary (settle, drift, gather, editorial), tween helpers, seeded RNG |
| `src/scenes/` | `Shot` (a camera on a material) and `IdentityScene` (universal logo resolve) |
| `src/components/` | Typography (Display, Kicker, Reveal, Stagger), geometry (Arch, Hairline, Registration), editorial modules, logo slot |
| `src/transitions/` | LightWipe, MaterialWipe, Slit, Iris, Dissolve |
| `src/timelines/*.json` | Scene boundaries **and** sound cues per film: one source of truth for picture and sound |
| `src/compositions/` | Hero, Reel, TikTok, Behance, Showcase, Studies, Boards, export formats + safe zones |
| `scripts/` | render, encode, audio synthesis, QA, previews, batch stills |
| `integration/website-preview/` | Local hero integration demo (does not touch the live site) |
| `docs/` | Creative direction, production report, QA, integration, assets, Behance copy, client template |

## Moving to another computer

1. Copy the folder **without** `node_modules/` (or unpack `and-erbo-motion-lab-source.zip`).
2. Install Node 22, FFmpeg, Python 3 + numpy/scipy, ImageMagick.
3. Run `npm install`, then the render steps above. Output is deterministic: the same code renders the same frames.

## Logo

The original and.erbo monogram file was **not available** in the production environment. Films currently show a
*provisional typeset mark* (Cormorant Garamond). To switch every film to the original artwork:

1. Put the SVG at `public/brand/monogram.svg` (and, if relevant, `wordmark.svg`).
2. In `src/brand/brand.config.ts` set `logoFile: 'brand/monogram.svg'` and `logoIsProvisional: false`.
3. Re-render (`render-all.sh`, `encode.py`). For the embossed or risen-from-silk versions, see `docs/PRODUCTION_REPORT.md` → "Logo swap".

## V2 — Visual Detail & Motion Complexity

V2 re-builds the same eight prototypes on a physically lit 3D stage (Three.js / React Three Fiber inside Remotion):

- silk, paper, lacquer and plaster materials;
- moving light and arcade shadows;
- extruded type and a cinematic camera with depth of field;
- material transitions: a silk veil, the camera passing through a letter, a light-streak border, paper opening into digital space.

V1 is unchanged.

- Code: `src/v2/` (Remotion Studio folder "V2").
- Deliverables: `renders/v2/`.
- Review boards: `previews/v2/`.
- How it works and how to rebuild: `docs/V2_CREATIVE_TECHNICAL.md`.
- Report (RU): `docs/REPORT_V2_RU.md`.
- Measured QA: `docs/EXPORT_MANIFEST_V2.md`.
