# CREATIVE DIRECTION — The Art of Becoming

## Concept

> Material becomes form. Form becomes expression. Expression becomes identity.

The campaign does not present a logo. It shows how a studio idea is made, in four states of matter:

| State | Material | What it says about the studio |
| --- | --- | --- |
| **Material** | Deep burgundy silk in slow folds | Raw sensibility: colour, texture, taste |
| **Form** | The silk settles into a plane; an architectural arch frames it | Direction gives the material a shape |
| **Expression** | Editorial typography, grids, cuts between materials | The shape becomes a visual language |
| **Identity** | The mark is letterpressed into warm ivory paper | Language becomes a recognisable identity |

The final mark is never "presented". It is **pressed**. It arrives as the logical end of a material process, the
way a studio's work ends in a printed, finished object.

## Visual system

**Three materials, one shader.** All materials come from a single procedural GLSL shader
(`src/shaders/surface.frag.ts`), so they share light, grain and colour science:

- **Silk**: a domain-warped fold field with crease valleys and anisotropic sheen along the folds. It is the dominant image.
- **Lacquer**: slow viscous folds that mirror two studio strip lights. Used for contrast, gloss and "Visual Content".
- **Paper**: warm ivory stock with fibre grain. It accepts *relief* (letterpress deboss with burgundy ink), and the identity lives here.

**Relief.** Any typography or shape can be pushed into or out of a material. That one mechanism produces three
signature moments: letters rising out of silk (TikTok hook A), "becoming" inlaid in lacquer (TikTok), and the
letterpressed mark (every finale).

**Light.** One key light from the upper left, plus a *raking light sweep* that crosses the frame at moments of change.
Transitions between materials are wipes along that light (`MaterialWipe`), never colour cross-fades.
Tests showed that a burgundy→ivory cross-mix turns grey-pink and muddy.

**Geometry.** Restrained architecture: a round-top arch (window), hairlines, corner registration marks.
No 3D primitives and no chrome.

**Grain.** Deterministic film grain, also used as a dither against banding in dark burgundy gradients.
It is static in the website loop (this keeps the file 3–5× smaller) and refreshes at 15 fps in the films.

## Palette reconciliation

Two sources existed:

| Role | Brief value (campaign) | Studio document value (Studio Concept briefs, 2026-12-08) | Used as |
| --- | --- | --- | --- |
| Deep Burgundy | #610C0D | — | **dominant** colour, silk base, display type on ivory |
| Dark Wine / Bordeaux | #360409 | #390B0E | shadow tone, website background fallback |
| Warm Ivory | #F1EEE5 | #F2EEE5 | **dominant** light colour, paper, type on dark |
| Black / Noir | #030303 | #141414 | deep shadow, system chapter |
| Warm Charcoal | #5C5955 | #55534F | small type on ivory |
| Warm Grey / Taupe / Stone | #9C9891 | #A49F97 | secondary labels |

Decision: the campaign uses the brief's values exactly. The differences from the studio document are small
(Ivory ΔE < 1; Bordeaux vs Dark Wine is a shade apart), so both read as the same palette. **The site palette was
not changed.** No site design tokens were available, and the site's code was not accessible from the production environment.
Material highlight tones (`silkHighlight #A1302B`, `paperShadow #CFC8BA`) are lighting ramps, not brand colours.

## Typography

| Role | Typeface | Licence | Use |
| --- | --- | --- | --- |
| Display | **Cormorant Garamond** Light / Regular / Italic | SIL OFL 1.1 | Chapter words, titles, provisional mark |
| Text / system | **Inter** Regular / Medium | SIL OFL 1.1 | Uppercase labels with 0.2–0.28 em tracking, descriptor |

Why: Cormorant is a high-contrast Garamond with a fashion-weight italic. At 150–230 px it has the editorial tension
the brief asks for without looking like a magazine imitation. Inter in small spaced capitals is the quiet
counter-voice. No existing and.erbo brand typeface was found (the LUMI demo uses Geist, but that is a product,
not the studio identity).

Rules: one display word per beat; italic for the chapter words; never more than two lines of copy on screen; labels
never below 12 px at 1080p.

## Motion language

| Preset | Curve | Use |
| --- | --- | --- |
| `settle` | cubic-bezier(0.16, 1, 0.3, 1) | reveals, camera arrivals: fast start, long weighted landing |
| `drift` | (0.45, 0, 0.55, 1) | material breathing, sweeps, dissolves |
| `editorial` | (0.22, 1, 0.36, 1) | type entering on a cut |
| `gather` | (0.7, 0, 0.84, 0) | exits |

The motion is slow and has weight. Nothing bounces or overshoots, and no element moves without a reason.

## Phase 02: visual tests and the decision

Three tests were built and rendered (`renders/behance/studies/and-erbo-study-*.mp4`, `previews/`):

| Test | Result | Verdict |
| --- | --- | --- |
| **A. Material & Sculpture**: silk, lacquer, settled plane | The strongest image and instantly "luxury", but on its own it reads as a texture and does not speak | Keep as the **image** layer |
| **B. Editorial Typography**: type on flat ivory | Clear and elegant, but generic without material. It could be any studio | Keep as the **voice** layer, never alone |
| **C. Identity Transformation**: mark rises from silk, then is pressed into paper | The only test where the mark *means* something; it carries the concept | Use as the **narrative spine** |

**Chosen direction: C as the spine, A as the image, B as the voice.** Every film is built from these three layers in
different proportions:

| Film | A (material) | B (type) | C (transformation) |
| --- | --- | --- | --- |
| Website hero | 100 % | — | implied (the silk settles toward a plane mid-loop) |
| Instagram Reel | high | chapters | finale |
| TikTok | high, fast | single words | the hook *and* the loop |
| Behance | demonstrative | specimen | explained |
| Showcase | cinematic | disciplines | finale |

## Logo animation study

Four treatments were compared (`renders/behance/studies/and-erbo-logo-animation-study.mp4`):

1. Letterpress into paper: **chosen for the social formats and Behance (identity application).** It is quiet, tactile and finished.
2. Rising from silk: **chosen as the TikTok hook.** It is the most surprising, but too theatrical for a closing frame.
3. Calm ivory on dark silk: **chosen for the Showcase and Behance end cards**, the cinematic sign-off.
4. Flat monogram stagger: rejected. It is the "template" look the brief warns against.

## What was deliberately avoided

Neon, chrome spheres, glitch, particles, gradient blobs, 3D logo spins, lens flares, motivational copy,
corporate music. The "old money" reference is about colour and restraint only: no interiors, crests or gold.
