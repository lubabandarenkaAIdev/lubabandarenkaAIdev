# CLIENT VIDEO TEMPLATE — using Motion Lab for a commercial project

Motion Lab is built so that a new client project changes **data**, not infrastructure: brand config, materials,
copy, timelines. Expect the first client film to take roughly half the time Project 001 took. Most of the remaining
work is creative (concept, timing, review rounds), not engineering.

## 1. What we need from the client

| Item | Format we need | Why / notes |
| --- | --- | --- |
| **Brand identity guide** | PDF or link | Tone, do/don't, existing campaigns |
| **Logo** | **SVG** (vector, outlined), plus a monochrome version; PNG ≥ 3000 px only as a fallback | The logo is used as SVG and as a relief map (emboss / rise-from-material). Never redrawn |
| **Colour palette** | HEX values (and Pantone if they print) | Goes into `brand.config.ts` → `colors` |
| **Fonts** | Font files **plus the licence**, or the names of open-licensed fonts | Web/video embedding must be allowed by the licence |
| **Product photography** | Original-resolution files, with usage rights for paid/organic social, web and duration | Used as textures, inserts or relief sources |
| **Product description** | 3–5 factual sentences; claims they are legally allowed to make | We do not write effect or medical claims |
| **Creative references** | 3–10 links / images, with what they like about each | References are for direction; we never copy them |
| **Formats** | Which of: website hero (16:9 / 9:16 loop), Reels, TikTok, Stories, YouTube, presentation film | Each format is directed separately, never just cropped |
| **Duration** | Per format | Defaults: hero 8–12 s, Reels 15–20 s, TikTok 12–18 s, film 25–35 s |
| **Target audience** | Who, where, which language(s) | Drives pace, copy, safe zones, subtitles |
| **Sound** | Silent / sound design / brand music they own | We synthesise original sound or use music they hold rights to |
| **Usage rights** | Channels, territories, paid media yes/no, duration | Written into the delivery note |
| **Deadline & review rounds** | Dates; who approves | Default: 2 review rounds |

## 2. Set-up (about 1 hour)

```bash
cp -r and-erbo-motion-lab client-<name>-motion   # or: git worktree / new repo
cd client-<name>-motion && rm -rf renders/* previews/* assets/audio/*.wav
npm install
```

1. **`src/brand/brand.config.ts`**: name, descriptor, colours, fonts, `logoFile`, copy lines.
2. **Fonts**: put woff2 files in `public/fonts/`, list them in `src/brand/fonts.ts`, and put licences in `assets/fonts/licenses/`.
3. **Logo**: put the SVG in `public/brand/` and set `logoFile`. For relief effects, draw it in a `shapeRelief` (see `src/materials/relief.ts`).
4. **Materials**: tune or add presets in `src/materials/presets.ts`. Colours come from the brand automatically via `lin(C.*)`.
   Ready-made looks: silk, lacquer, paper. New looks are parameter sets, not new shaders.
5. **Copy and timing**: duplicate a timeline in `src/timelines/` and edit the scene boundaries and sound cues.
6. **Compositions**: start from the closest film (`Hero`, `Reel`, `TikTok`, `Behance`, `Showcase`), duplicate it and register it in `src/Root.tsx`.
   Formats and safe zones are in `src/compositions/formats.ts`.

## 3. Production loop

```bash
npm run studio                                  # direct, scrub, adjust
node scripts/stills.mjs /tmp/check Comp:0 Comp:120 Comp:300   # fast frame review (one bundle)
bash scripts/render-all.sh <CompIds>            # silent masters
python3 scripts/audio/synth.py <timeline-id>    # sound from the same timeline
python3 scripts/encode.py <platform>            # deliverables
python3 scripts/previews.py && python3 scripts/qa.py
```

## 4. Toolkit reference

| Need | Use |
| --- | --- |
| Material on screen | `<Shot material="silk" dur zoom pan rot over />` |
| Change material | `<MaterialWipe from to at dur />` (raking-light wipe; avoids muddy colour mixes) |
| Text entering | `<Reveal at dur><Display …/></Reveal>`, `<Stagger>` |
| Labels | `<Kicker>` (uppercase, spaced) |
| Logo end card | `<IdentityScene look="paper" | "silk" variant="wordmark" | "monogram" />` |
| Logo pressed / risen | `textRelief(...)` or `shapeRelief(...)` + `reliefAmt` (negative = deboss) |
| Architecture | `<ArchWindow>`, `<Hairline>`, `<Registration>` |
| Brand system scenes | `<Palette>`, `<TypeSpecimen>`, `<CurveStudy>`, `<BrowserFrame>` + `<SiteMock>` |
| Loops | Drive all motion from `loopPhase(frame, duration)`; set `grainHold: 0` |
| Easing | `EASE.settle / drift / editorial / gather`, `tween()` |
| Randomness | `seeded(seed)`, never `Math.random()` |

## 5. Delivery checklist

- [ ] Original client logo used (no provisional marks)
- [ ] Font and music licences recorded in `docs/ASSET_REGISTER.md`
- [ ] Every format directed for its own aspect ratio; social safe zones respected
- [ ] `qa.py` passes: resolution, fps, duration, loudness (−14 LUFS social / −16 film), true peak ≤ −1 dBTP, no black or frozen segments, loop seam
- [ ] Frames reviewed by a person (contact sheets plus full-speed playback with sound)
- [ ] Export manifest + delivery note with usage rights
- [ ] Nothing published by us without written approval
