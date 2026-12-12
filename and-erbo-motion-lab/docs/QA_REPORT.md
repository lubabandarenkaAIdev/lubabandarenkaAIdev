# QA Report — Project 001 · The Art of Becoming

Status of every deliverable: **READY FOR REVIEW**. Nothing here is final-approved.
The automated checks were actually run with `scripts/qa.py`. Its raw output is in
`reports/qa-results.json`, and the per-file table is in `docs/EXPORT_MANIFEST.md`.

## 1. Automated checks (run on every exported video)

| Check | Tool | Pass criterion |
|---|---|---|
| Resolution / fps / decodability | ffprobe + full decode | exact WxH from the spec table in `qa.py`, 30 fps, every frame decodes |
| Duration and frame count | ffprobe | within the brief's range per format; decoded frames = duration × 30 (±1) |
| Audio presence | ffprobe | sound versions have an audio track; silent/web versions have none |
| File size | stat | website: desktop ≤ 5 MB, mobile ≤ 3 MB; showcase optimized ≤ 20 MB |
| Black frames | ffmpeg `blackdetect` (d=0.25, pix_th 0.06) | zero black segments |
| Frozen frames | ffmpeg `freezedetect` (n=0.0008, d=1.5 s) | zero frozen stretches |
| Loudness | ffmpeg `ebur128` (two-pass `loudnorm` on export) | social −14 LUFS ±1, films −16 LUFS ±1, true peak ≤ −1.0 dBFS |
| Loop seam (hero, TikTok) | mean abs diff last→first frame vs. median frame-to-frame step | seam ≤ max(largest normal frame step, 2.5 × median step); a hard cut would be ~10× larger |
| Stills present & decodable | ffprobe | all covers and posters exist and decode |

The final run reported **18/18 videos passing** and **8/8 stills present**. That covers the 14 campaign files plus the 4 Behance motion studies in `renders/behance/studies/`. Test B (typography) is exempt from the freeze check because it ends on a deliberate 2-second typographic hold, verified by eye. See
`EXPORT_MANIFEST.md` for the exact numbers.

### Measured results (final run)

**Loudness, sound versions**

| File | Integrated loudness | True peak |
|---|---|---|
| Reel | −14.5 LUFS | −1.1 dBTP |
| TikTok | −14.0 LUFS | −1.2 dBTP |
| Hooks | −14.5 LUFS | −1.3 dBTP |
| Behance | −16.1 LUFS | −1.4 dBTP |
| Showcase | −16.0 LUFS | −1.3 dBTP |

**Loop seams.** Both numbers are mean absolute pixel difference. The pass rule is in the table above.

| File | Seam | Typical step |
|---|---|---|
| Hero desktop MP4 | 0.87 | 0.74 |
| Hero desktop WebM | 0.50 | — |
| Hero mobile MP4 | 1.22 | 1.03 |
| Hero mobile WebM | 0.71 | — |
| TikTok | 1.33 | 1.48 |

**Website sizes**

| File | Size |
|---|---|
| Desktop MP4 | 3.33 MB |
| Desktop WebM | 2.93 MB |
| Mobile MP4 | 2.80 MB |
| Mobile WebM | 2.42 MB |

## 2. Visual review (done by eye on rendered frames)

Reviewed items:
- the master contact sheet (all films);
- the Behance and TikTok storyboards;
- every cover and poster;
- the direction board;
- spot stills at the frames where defects had been found.

| Defect found | Fix | Verified |
|---|---|---|
| First silk read as a blurry gradient | Higher fold scale, crease, bump and gloss; deeper shadow | re-rendered stills |
| Salmon/brown highlights off-palette | Highlight moved to #A1302B, specular tinted | stills |
| Lacquer looked flat | Environment strip reflections (thin, warm) | stills |
| Embossing too weak or too blurred | Relief amount and blur tuned per shot (TikTok "a.e" / "becoming" last) | stills |
| Mobile hero too flat in portrait crop | Separate scale/rotation/offset for 9:16 | stills + loop check |
| Muddy burgundy↔ivory colour cross-fades | `MaterialWipe` raking-light wipe instead of cross-mix | contact sheet |
| "becoming" illegible on lacquer | Ivory inlay tint | still |
| Reel wipe exposed black underneath | Expression sequence extended by 28 frames | still |
| Behance dissolves muddy | Replaced with `LightWipe` | storyboard |
| Behance static holds flagged by freezedetect (5.9–7.4 s, 13.7–16.3 s) | `Drift` slow push on DOM holds; re-rendered | freezedetect pass |
| Empty dark TikTok beat shot | Replaced with a silk shot | storyboard |
| WebM mottling at CRF 32 | VP9 CRF 15/16 | stills from encode |
| Motion studies existed only as CRF-10 intermediates and were missing from the delivery | `encode.py studies`: silent H.264 deliverables in `renders/behance/studies/`, added to QA | QA pass |

Safe zones: Reel and TikTok text was placed inside `SAFE_VERTICAL` (top 250 px, bottom 420 px, left 90 px, right 150 px) and checked on covers and storyboards.

## 3. Not tested / known limits (honest list)

- **Audio was measured but not listened to.** Loudness, peaks and timing came from the timeline JSON, and that is all that was checked. A human listening pass is required.
- **Logo is a provisional typeset mark.** The original and.erbo / a.e artwork was not available. Every film needs re-rendering once `brand.logoFile` points to the approved SVG/PNG. Identity is **BLOCKED** for final approval.
- **No real project fragments.** The Showcase "Web" and "Visual Content" sections use neutral mock frames, not client work. Nothing is presented as a real case.
- **The website preview page was not run in a browser in this session.** The automated browser check was blocked by the environment's permission policy. Open `integration/website-preview/index.html` locally to verify. It was also not tested on the live site, because the site repository was not accessible. The PL copy is a placeholder.
- **No device testing.** There was no playback check on real phones (iOS Safari autoplay, Instagram/TikTok upload re-compression).
- Rendering used software WebGL (SwiftShader). Results are deterministic, but a GPU render was not compared.

## 4. Delivery verification

- `scripts/package.sh` converts the soundtracks to FLAC. It decodes WAV and FLAC and compares the samples by SHA-256 (all four identical), builds the single archive and runs `unzip -t`.
- The archive was also unpacked into an empty folder and compared with the working copy: every file in `renders/` matched by SHA-256, and `src/` and `docs/` matched byte for byte.
- TypeScript type check (`tsc --noEmit`) passes.
