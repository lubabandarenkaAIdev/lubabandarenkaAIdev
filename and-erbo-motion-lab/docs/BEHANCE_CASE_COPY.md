# BEHANCE CASE COPY — ready to paste (English)

> Draft for review. Not published. Statements describe only what was actually made.

---

**Project title**
The Art of Becoming — and.erbo Motion Lab, Project 001

**Tagline (one line)**
Material becomes form. Form becomes expression. Expression becomes identity.

**Fields / tags**
Motion Design · Art Direction · Brand Identity · Creative Technology · Generative Design · Typography

---

### Overview

The Art of Becoming is the first motion campaign of and.erbo, an independent creative and digital studio.
We were our own client. The brief was to show how we think, not to list what we do.

The campaign follows one idea through four states. Silk moves in the dark. It settles into a plane and an arch
gives it a form. Type and grid turn the form into a language. Finally the studio's mark is pressed into warm
ivory paper, like the last step of a printed object.

### Concept

Most studio reels end with a logo that appears. We wanted ours to be *made*. Every film resolves the same way:
material, then form, then expression, then identity. Each format tells that story at a different speed.

### Materials & motion

All three materials (burgundy silk, dark lacquer and letterpress paper) come from a single custom shader written
for the project. They share one light, one grain and one colour science, which keeps five different films in one world.
Silk carries anisotropic sheen along its folds. Lacquer mirrors two studio strip lights. Paper accepts relief, so type
can be debossed into it or raised out of the cloth.

Motion follows a small vocabulary of four curves. *Settle* is a fast start with a long weighted landing and is used for
every arrival. Materials change only along a raking light, never through a colour cross-fade.

### Typography

Cormorant Garamond, a high-contrast Garamond with a fashion-weight italic, carries the chapter words.
Inter in small spaced capitals is the quiet second voice. One word per beat; never more than two lines on screen.

### Palette

Deep Burgundy and Warm Ivory lead. Dark Wine, Black, Warm Charcoal and Taupe support. The palette is an "old money"
colour culture used with restraint: no gold, no ornament.

### Identity

The mark is letterpressed in burgundy ink into ivory stock and revealed by a raking light. In the social edit it rises
out of moving silk; in the films it signs off in ivory on dark silk.

### One system, five films

- **Website hero**: a silent 10-second loop with no visible seam, in separate 16:9 and 9:16 compositions, under 5 MB.
- **Instagram Reel**: an 18-second editorial in three chapters (Material, Form, Expression).
- **TikTok edit**: 15 seconds on a 120 BPM grid, with type rising from silk in the first second and an end that loops back to the start.
- **Case study film**: 30 seconds explaining the system chapter by chapter.
- **Studio showcase**: a 30-second showreel of the disciplines.

### Process & tools

Built as a reusable production engine: React and Remotion for the edit, GLSL for the materials, FFmpeg for
mastering and delivery. The sound is synthesised in Python, with every cue driven by the same timeline as the picture.
Every frame is rendered deterministically from code, with no stock footage and no generated imagery.

### Credits

and.erbo — creative direction, design, motion, code and sound.

---

## Suggested Behance layout (modules)

1. Cover: `renders/behance/and-erbo-behance-cover-808x632.webp` (thumbnail) + 16:9 cover.
2. Film: `renders/behance/and-erbo-behance-film-v1.mp4` (upload as video, or embed Vimeo/YouTube).
3. Text: Overview + Concept.
4. Image: `previews/boards/and-erbo-visual-direction-board.png`.
5. Keyframes 01–03 (`renders/behance/keyframes/`) full width.
6. Text: Materials & motion. Image: `renders/behance/studies/and-erbo-study-a-material.mp4` as a video module.
7. Image: `previews/boards/and-erbo-brand-palette.png`; then keyframe 04 (typography).
8. Storyboard: `previews/storyboards/behance-storyboard.jpg`.
9. Logo animation study (`renders/behance/studies/and-erbo-logo-animation-study.mp4`, or GIF `previews/gifs/logo-animation-study.gif`).
10. Keyframes 05–09; formats grid (reel and TikTok covers side by side).
11. Text: Process & tools.
12. Closing: showcase poster.
