# WEBSITE INTEGRATION — hero loop

Status: **recommendation + local preview only.** Nothing on the live and.erbo site was changed. The site's code
was not reachable from the production environment, so the markup below is framework-neutral. In Next.js it drops
into the hero component as-is (as JSX).

Local preview: `integration/website-preview/index.html`. Copy the files from `renders/website/` into
`integration/website-preview/media/` (`cp renders/website/* integration/website-preview/media/`; the archive ships them only once, in `renders/website/`), then serve the folder
(`npx serve integration/website-preview`) and open it on desktop and phone.

## Files

| File | Use | Size |
| --- | --- | --- |
| `and-erbo-hero-desktop-v1.webm` | VP9, 1920×1080, 10 s loop, primary source for desktop | see EXPORT_MANIFEST |
| `and-erbo-hero-desktop-v1.mp4` | H.264 High, fallback (Safari < 17 / older iOS) | ≈ 3.3 MB |
| `and-erbo-hero-mobile-v1.webm` | VP9, 1080×1920, 9:16 composition (not a crop) | see EXPORT_MANIFEST |
| `and-erbo-hero-mobile-v1.mp4` | H.264 fallback | ≈ 2.8 MB |
| `and-erbo-hero-poster.webp` / `.jpg` | Frame 0 of the desktop loop: poster, LCP image, reduced-motion still | ≈ 15 / 25 KB |
| `and-erbo-hero-poster-mobile.webp` | Frame 0 of the mobile loop | ≈ 17 KB |

The poster **is** frame 0 of the loop, so the poster→video hand-off has no visible jump.

## Recommended markup

```html
<header class="hero">
  <video class="hero__video" muted loop playsinline autoplay preload="none"
         poster="/media/and-erbo-hero-poster.webp" aria-hidden="true" tabindex="-1">
    <source media="(max-width: 767px)" src="/media/and-erbo-hero-mobile-v1.webm" type="video/webm; codecs=vp9">
    <source media="(max-width: 767px)" src="/media/and-erbo-hero-mobile-v1.mp4"  type="video/mp4">
    <source src="/media/and-erbo-hero-desktop-v1.webm" type="video/webm; codecs=vp9">
    <source src="/media/and-erbo-hero-desktop-v1.mp4"  type="video/mp4">
  </video>
  <!-- headline, nav, CTA (EN / PL) live in HTML on top: the film has no text -->
  <button class="hero__motion" hidden>Pause motion</button>
</header>
```

```css
.hero { position: relative; min-height: 100svh; overflow: hidden;
        background: #360409 url(/media/and-erbo-hero-poster.webp) center / cover; }
.hero__video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
@media (prefers-reduced-motion: reduce) { .hero__video { display: none; } }
```

Notes on `<source media>`: browsers evaluate it only at load. The preview's script therefore picks the source in JS
(and re-picks on breakpoint change). It also avoids downloading anything for reduced-motion users. Use the
script approach if the site already ships JS; use the pure HTML version if it must work without JS.

## Attribute checklist

| Attribute / behaviour | Why |
| --- | --- |
| `muted` | Required for autoplay everywhere; the file has **no audio track** anyway |
| `autoplay` | Starts after the poster; blocked autoplay simply leaves the poster (no broken state) |
| `loop` | The film is mathematically periodic (QA: seam step ≤ an ordinary frame step) |
| `playsinline` | Prevents iOS from opening the fullscreen player |
| `poster` | Frame 0. It is the LCP element, so preload it: `<link rel="preload" as="image" href="…poster.webp">` |
| `preload="none"` (+ JS) or `"metadata"` | Video bytes never compete with fonts, CSS or LCP |
| `aria-hidden="true"`, `tabindex="-1"` | Decorative: nothing is lost for screen-reader users |
| Pause control | WCAG 2.2.2: moving content that lasts more than 5 s needs a pause mechanism |
| `prefers-reduced-motion: reduce` | Show the poster only, and do not fetch the video |

## Performance

- Desktop is about 3.3 MB (H.264) / about 2.9 MB (VP9); mobile is about 2.8 / 2.4 MB, all within the brief's budgets.
  The budget was met by design, not by crushing quality: grain is static across the loop, so the encoder spends no bits on temporal noise.
- Serve with `Cache-Control: public, max-age=31536000, immutable` and versioned names (`-v1`, `-v2`, …).
- Pause playback when the hero leaves the viewport or the tab is hidden (IntersectionObserver + visibilitychange; see preview).
- Consider `<link rel="preload">` **only for the poster**, never for the video.
- Optionally skip the video on `navigator.connection.saveData === true` or effective type `2g`/`slow-2g`.
- Text contrast: the desktop film darkens its left third on purpose (headline zone), and the mobile film
  darkens the top and bottom bands. Ivory text (#F1EEE5) on the darkest burgundy is about 14:1. Check the actual
  headline position against frames at 0 s, 5 s and 9 s, because the silk highlight passes through the centre.

## Mobile

The mobile film is its own composition (9:16, folds re-scaled and rotated for a tall frame), not a crop of desktop.
If the site's mobile breakpoint differs from 767 px, change the media query only.

## Fallback ladder

1. VP9 WebM → 2. H.264 MP4 → 3. Poster image (also the CSS background) → 4. Solid `#360409` background.

## Changes required on the site (for approval)

1. Add the four video files and two posters to the site's static/media folder.
2. Replace the current hero background with the markup above (or wrap it in a `HeroVideo` component).
3. Add the pause control and reduced-motion CSS.
4. Keep the existing EN / PL copy and nav as HTML on top. The Polish line in the preview is a placeholder translation.
5. Test: Safari iOS (Low Power Mode blocks autoplay, so the poster must look finished), Chrome Android, Firefox, reduced motion on.
