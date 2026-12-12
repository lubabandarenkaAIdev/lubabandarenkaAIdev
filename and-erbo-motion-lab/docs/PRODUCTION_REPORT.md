# PRODUCTION REPORT — and.erbo Motion Lab, Project 001 "The Art of Becoming"

Date: 2026-12-10 · Produced by and.erbo with AI-assisted tools (technical direction, motion engineering, sound, QA)
for review by the Founder & Creative Director.

## 1. What was built

1. **A production engine** (`and-erbo-motion-lab/`): Remotion + React + TypeScript for the edit, one custom GLSL
   material shader, a typography and geometry component library, transitions, motion presets, JSON timelines,
   procedural audio, batch render, encoding, QA and preview tooling.
2. **Five directed films**, each composed for its own purpose and aspect ratio (no crops of a single edit):
   website hero loop (desktop 16:9 + mobile 9:16), Instagram Reel, TikTok edit (+ two A/B hook variants),
   Behance case-study film, portfolio showcase.
3. **Review and publication material**: posters, covers, Behance keyframes, storyboards, contact sheets, GIFs,
   visual direction board, palette board, three visual tests, logo animation study, website integration preview.
4. **Documentation**: README, creative direction, this report, QA report, website integration, asset register,
   export manifest, Behance case copy, social copy, client template.

## 2. Phase 01: environment & brand audit (findings)

| Looked for | Found | Consequence |
| --- | --- | --- |
| Attached images (logo, references) | **None reached the production environment** | Palette taken from the brief + studio documents; logo slot built, provisional mark used |
| Original logo files (SVG/PNG) | Not in the repository, not in any accessible document | **Logo marked BLOCKED for final approval** (see §7) |
| and.erbo website code / design tokens | Repository not accessible (only `lubabandarenkaAIdev/lubabandarenkaAIdev` is attached; it contains a profile README). The studio documents describe the portfolio site as "plan only" | Integration delivered as a framework-neutral recommendation + local preview |
| Palette in studio documents | "Studio Concept briefs" (2026-12-08): Bordeaux #390B0E, Ivory #F2EEE5, Noir #141414, Charcoal #55534F, Stone #A49F97 | Reconciled with the brief values (see CREATIVE_DIRECTION) |
| Studio fonts | None defined for the studio (the LUMI demo uses Geist) | Cormorant Garamond + Inter (both OFL) chosen |
| LUMI / The Art of Scent materials | LUMI site host blocked by the environment's network policy; no Art of Scent files | **No project fragments used, none invented** |
| Network | npm registry reachable; GitHub raw, Google Fonts, Netlify blocked | Fonts installed from npm (Fontsource); no external runtime dependencies |
| Compute | 4 CPU cores, 15 GB RAM, no GPU; Node 22, FFmpeg 6.1, Python 3.13, Chrome Headless Shell + SwiftShader, ImageMagick | WebGL rendered in software, at about 5 frames/s at 1080p |
| Blender / Three.js | Blender not installed. Three.js not needed: a single full-screen shader was faster, lighter and fully deterministic | Raw WebGL |

## 3. Technical architecture

```
src/brand/brand.config.ts      client data: name, colours, fonts, logo slot, copy
src/brand/fonts.ts             local font + logo loading (delayRender, no network)
src/shaders/surface.frag.ts    GLSL uber-shader (silk | lacquer | paper, relief, sweep, grain, loop-safe)
src/materials/                 Surface (WebGL host), presets, relief maps (type / shapes / logo artwork)
src/animation/motion.ts        easing vocabulary, tween, envelope, loopPhase, seeded PRNG
src/scenes/                    Shot (camera on material), IdentityScene (logo resolve)
src/components/                Type, Geometry, Editorial modules, BrandMark (logo slot)
src/transitions/               LightWipe, MaterialWipe, Slit, Iris, Dissolve
src/timelines/*.json           scene boundaries + sound cues (shared by picture and sound)
src/compositions/              Hero, Reel, TikTok, Behance, Showcase, Studies, Boards, formats/safe zones
scripts/                       render-video.sh, render-all.sh, encode.py, audio/synth.py, qa.py, previews.py, stills.mjs
```

**Determinism.** Each frame is a pure function of the frame number: no `Math.random`, no wall-clock time, a seeded
grain hash, and fonts loaded from local files before the first frame (`delayRender`). The audio synthesiser uses a
fixed seed. Re-rendering produces the same frames.

**Loop mathematics.** The website loop drives every animated value with integer multiples of
`w = 2π·frame/300` (fold phases, camera orbit, light direction, flatten "breath"). The light sweep crosses the
frame once and is off-screen at both ends. The TikTok loop ends on exactly the parameters of its first frame.

**Frame accuracy.** Picture and sound share `src/timelines/*.json`. A cue at frame 394 is a sound at 13.133 s.

## 4. The five films

| Film | Duration | Direction | Signature moment |
| --- | --- | --- | --- |
| Website hero | 10 s loop, 16:9 + 9:16 | Pure material, no text; left third (desktop) / top+bottom bands (mobile) kept dark for HTML copy | Silk breathes toward a plane mid-loop; one raking light crosses |
| Instagram Reel | 18 s, 9:16 | Fashion-campaign editorial in chapters: Material → Form → Expression → Identity | Arch rises from the ivory sheet and frames the silk |
| TikTok | 15 s, 9:16, 120 BPM | Fast, beat-cut, one word per beat; seamless narrative loop | "a.e" rises out of moving silk at 0.4–0.7 s (hook A); a letterpressed word turns to silk while staying in place (hook B) |
| Behance | 30 s, 16:9 | Slow, explanatory: concept, materials, typography, composition, palette, identity, system | Triptych of the three materials, live; the format system with all films running side by side |
| Showcase | 30 s, 16:9 | Showreel: each discipline named once, in the scene that demonstrates it | The studio's own site mock-up running the hero; the project's real shader code as "Creative Technology" |

## 5. Sound

Original procedural sound design (`scripts/audio/synth.py`), no samples. It has these layers:
- a sub and pad bed (D, open fifths);
- silk "fabric" movement (band-passed noise with irregular swells and moving pan);
- paper handling (brush + fibre crackle);
- a letterpress impact (pitch-dropping thump + felt click);
- editorial ticks;
- a soft muted kick and hats on the TikTok and montage grids;
- raking-light air sweeps;
- a bell-like D major add9 resolve on every logo.

A synthetic stereo reverb ties the layers together. Loudness is normalised two-pass: −14 LUFS for social, −16 LUFS
for the films, with true peak ≤ −1.5 dBTP.
**Limitation:** the sound was verified by measurement (loudness, true peak, spectrum) and by cue timing. **It was
not listened to.** This environment has no audio monitoring, so a listening review by the Creative Director is required.

## 6. Problems met and decisions taken

| Problem | Decision |
| --- | --- |
| First silk render read as a blurry gradient | Higher fold frequency, crease valleys, stronger slope gain, deeper shadow ramp |
| Highlights drifted salmon / brown | Highlight moved to #A1302B and specular warmed: the burgundy stays dominant |
| Lacquer looked like a flat dark field | Added reflected studio strip-lights (environment term with Fresnel) |
| Emboss invisible on paper | Relief gain and blur radius tuned; burgundy ink tint added so the mark reads on a phone |
| Burgundy↔ivory colour morph went muddy grey-pink | All material changes are raking-light wipes (`MaterialWipe`); Behance cross-dissolves replaced too |
| "becoming" on lacquer was illegible (dark on dark) | Letters inlaid in ivory |
| Mobile hero showed too few, too large folds | Separate 9:16 composition: higher frequency, rotated folds, less flattening |
| Per-frame grain made web files large | Static grain in the hero loop: 3.3 MB desktop / 2.8 MB mobile H.264 at CRF 20/21, no visible loss. VP9 raised to CRF 15/16 after a level-boosted crop showed mottling at CRF 32 |
| Masters with animated grain are large (CRF 10 ≈ 50–60 Mbit/s) | Deliverables at x264 CRF 15 (Behance) / 17 (social, showcase master, slow preset); CRF 10 intermediates are regenerable and not shipped |
| One TikTok beat shot was an empty dark frame | Replaced with a silk shot |
| No original logo available | Logo slot with a one-line switch (`brand.logoFile`), including relief/emboss support for the artwork; provisional typeset mark meanwhile |

## 7. Logo swap (when the original artwork is supplied)

1. Save the vector artwork as `public/brand/monogram.svg` (or wordmark). It should be a single colour on transparent.
2. In `src/brand/brand.config.ts` set `logoFile: 'brand/monogram.svg'` and `logoIsProvisional: false`.
3. Re-render the films that show the mark: `bash scripts/render-all.sh Reel TikTok TikTokHookA TikTokHookB Behance Showcase StudyC-Identity LogoStudy`,
   then `python3 scripts/encode.py all`, `python3 scripts/previews.py`, `python3 scripts/qa.py`.
   Both the flat mark (`BrandMark`) and the embossed or risen versions (`brandRelief`) switch automatically.
   About 20 minutes of rendering. Check the scale of the mark on the end cards, because artwork proportions differ from the typeset placeholder.

## 8. Highest-value next steps

1. Supply the original logo SVG and re-render (above). This is the only blocker for publication.
2. Do a listening review of the four scores on studio monitors and on a phone speaker; adjust levels in `synth.py`.
3. Integrate the hero on the site (see WEBSITE_INTEGRATION.md) once the site repository is accessible.
4. Add real project fragments (LUMI, The Art of Scent) as a "Work" chapter once the materials are available.
   The engine already supports image or video inserts inside `ArchWindow` and `BrowserFrame`.
5. Optional: a 4:5 feed cut and a 1:1 version from the same scenes (formats are already defined in `formats.ts`).

## Delivery & storage

- The GitHub repository `lubabandarenkaAIdev/lubabandarenkaAIdev` is **public**. Pushing films or their soundtracks there would publish them, and the brief forbids that. So only source code and docs are committed, on branch `claude/and-erbo-motion-lab-s6opgt`. `renders/`, `previews/`, `dist/` and the audio files are git-ignored.
- `scripts/package.sh` builds **one** delivery archive, `dist/and-erbo-motion-lab-v1-full.zip`, tests it with `unzip -t` and writes `dist/SHA256SUMS.txt`. The archive holds:
  - the source code, docs, fonts and website preview;
  - all films, covers, posters, Behance keyframes and motion studies;
  - the storyboards, contact sheets, boards and the logo-study GIF;
  - the soundtracks as lossless FLAC. Decoded samples are bit-identical to the WAV; `encode.py` reads either format.
- Left out to stay under the 400 MiB file-transfer limit, all regenerable with `python3 scripts/previews.py`: the working preview keyframes (`previews/keyframes`) and the hero/hook GIFs. The CRF-10 intermediates in `renders/masters` are also left out; regenerate them with `scripts/render-all.sh`.
- The archive and the Russian summary report (`dist/and-erbo-motion-lab-report-ru.pdf`, source `docs/REPORT_RU.md`) were handed to the founder directly as files in the session, not via a public URL.
- Rebuild from source: `npm ci`, then `scripts/render-all.sh`, `python3 scripts/encode.py all`, `python3 scripts/previews.py`, `python3 scripts/qa.py`, `scripts/package.sh`.
