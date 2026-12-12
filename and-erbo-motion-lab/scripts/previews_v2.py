#!/usr/bin/env python3
"""
Review boards for V2 (previews/v2/):
  contact-<film>.jpg   — 12 evenly spaced frames of each V2 film
  v1-vs-v2-<film>.jpg  — V1 (top) and V2 (bottom) at the same timestamps, for the side-by-side review
usage: python3 scripts/previews_v2.py
"""
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
R = ROOT / "renders"
OUT = ROOT / "previews" / "v2"
FONT = ROOT / "public" / "fonts"

FILMS = {
    "hero-desktop": ("website/and-erbo-hero-desktop-v1.mp4", "v2/website/and-erbo-hero-desktop-v2.mp4"),
    "hero-mobile": ("website/and-erbo-hero-mobile-v1.mp4", "v2/website/and-erbo-hero-mobile-v2.mp4"),
    "reel": ("instagram/and-erbo-instagram-reel-silent-v1.mp4", "v2/instagram/and-erbo-instagram-reel-silent-v2.mp4"),
    "tiktok": ("tiktok/and-erbo-tiktok-silent-v1.mp4", "v2/tiktok/and-erbo-tiktok-silent-v2.mp4"),
    "tiktok-hook-b": ("tiktok/and-erbo-tiktok-hook-b.mp4", "v2/tiktok/and-erbo-tiktok-hook-b-v2.mp4"),
    "behance": ("behance/and-erbo-behance-film-v1.mp4", "v2/behance/and-erbo-behance-film-v2.mp4"),
    "showcase": ("portfolio/and-erbo-showcase-silent-v1.mp4", "v2/portfolio/and-erbo-showcase-silent-v2.mp4"),
}


def duration(p):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)],
                                capture_output=True, text=True, check=True).stdout)


def frame(p, t, w):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", str(p), "-frames:v", "1", "-vf", f"scale={w}:-2",
                          "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True, check=True).stdout
    from io import BytesIO
    return Image.open(BytesIO(raw)).convert("RGB")


def label(img, text):
    d = ImageDraw.Draw(img)
    try:
        f = ImageFont.truetype(str(next(FONT.glob("inter-latin-500*"))), 18)
    except (StopIteration, OSError):
        f = ImageFont.load_default()
    d.rectangle([0, 0, 12 + len(text) * 10, 30], fill=(3, 3, 3))
    d.text((8, 5), text, fill=(241, 238, 229), font=f)


def board(rows, n, tile_w, titles):
    fr = [[frame(p, t, tile_w) for t in ts] for p, ts in rows]
    th = fr[0][0].height
    S = Image.new("RGB", (tile_w * n, th * len(rows)), (3, 3, 3))
    for r, row in enumerate(fr):
        for i, im in enumerate(row):
            S.paste(im, (i * tile_w, r * th))
        label_img = S.crop((0, r * th, tile_w, r * th + 32))
        label(label_img, titles[r])
        S.paste(label_img, (0, r * th))
    return S


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for name, (v1, v2) in FILMS.items():
        p1, p2 = R / v1, R / v2
        if not p2.exists():
            print("skip", name)
            continue
        vertical = "mobile" in name or name.startswith(("reel", "tiktok"))
        tw = 270 if vertical else 480
        d2 = duration(p2)
        n = 12 if vertical else 8
        ts = [d2 * (i + 0.5) / n for i in range(n)]
        board([(p2, ts)], n, tw, [f"V2 — {name}"]).save(OUT / f"contact-{name}.jpg", quality=86)
        if p1.exists():
            d1 = duration(p1)
            t1 = [min(t, d1 - 0.05) for t in ts]
            board([(p1, t1), (p2, ts)], n, tw, [f"V1 — {name}", f"V2 — {name}"]).save(OUT / f"v1-vs-v2-{name}.jpg", quality=86)
        print("ok", name)
