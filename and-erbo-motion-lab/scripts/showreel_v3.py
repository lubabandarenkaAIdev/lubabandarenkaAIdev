"""V3 preview showreel: the accepted Cycles benchmark shots cut together with title and end cards in the approved
identity (Bodoni Moda + Manrope, Bordeaux #390B0E on Creme ivory), scored with the studio's own synthesised track.

Every frame of picture is a path-traced render from v3/blender; nothing is upscaled — the reel is 960x540, the
resolution the cloud previews were rendered at. Hard cuts (no fades). Output: renders/v3/showreel/

usage: python scripts/showreel_v3.py
"""
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
TESTS = ROOT / "renders" / "v3" / "tests"
OUT = ROOT / "renders" / "v3" / "showreel"
FONTS = ROOT / "v3" / "fonts"
AUDIO = ROOT / "assets" / "audio" / "behance.flac"
W, H, FPS = 960, 540, 30
BORDEAUX, IVORY, CHARCOAL = "#390B0E", "#F2EEE5", "#55534F"

# shot order: form → fabric → light → print. Only shots accepted in docs/V3_BENCHMARK_CRITIQUE.md.
SHOTS = ["test03_lines", "test01_silk", "test04_light", "test02_paper"]


def latest(test):
    """the current revision's MP4 (the run folder without an r<N>_ prefix)"""
    mp4 = TESTS / test / "960x540_32spp_30fps" / f"{test}.mp4"
    if not mp4.exists():
        raise SystemExit(f"missing {mp4}")
    return mp4


def card(path, lines):
    """ivory card; lines: (text, font file, size px, colour, y, tracking em)"""
    s = 2  # draw at 2x, downsample: clean hairlines in Bodoni
    im = Image.new("RGB", (W * s, H * s), IVORY)
    d = ImageDraw.Draw(im)
    for text, font, size, colour, y, track in lines:
        f = ImageFont.truetype(str(FONTS / font), size * s)
        widths = [d.textlength(c, font=f) for c in text]
        total = sum(widths) + track * size * s * (len(text) - 1)
        x = (W * s - total) / 2
        for c, w in zip(text, widths):
            d.text((x, y * s), c, font=f, fill=colour, anchor="ls")
            x += w + track * size * s
    im.resize((W, H), Image.LANCZOS).save(path)


def clip_from_still(png, seconds, out):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-t", str(seconds), "-framerate", str(FPS),
                    "-i", str(png), "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", "-r", str(FPS), str(out)],
                   check=True)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    tmp = OUT / "parts"
    tmp.mkdir(exist_ok=True)
    card(tmp / "title.png", [
        ("and.erbo", "bodoni-moda-display-400.ttf", 64, BORDEAUX, 250, 0.02),
        ("The Art of Becoming", "bodoni-moda-display-italic-400.ttf", 30, BORDEAUX, 305, 0.0),
        ("MOTION LAB · PROJECT 001", "manrope-500.ttf", 11, CHARCOAL, 360, 0.3),
    ])
    card(tmp / "end.png", [
        ("Every form begins as a line.", "bodoni-moda-display-italic-400.ttf", 28, BORDEAUX, 255, 0.0),
        ("and.erbo", "bodoni-moda-display-400.ttf", 40, BORDEAUX, 320, 0.02),
        ("INDEPENDENT CREATIVE & DIGITAL STUDIO", "manrope-500.ttf", 10, CHARCOAL, 360, 0.3),
    ])
    clip_from_still(tmp / "title.png", 3, tmp / "00_title.mp4")
    clip_from_still(tmp / "end.png", 3, tmp / "99_end.mp4")
    parts = [tmp / "00_title.mp4"] + [latest(t) for t in SHOTS] + [tmp / "99_end.mp4"]
    lst = tmp / "list.txt"
    lst.write_text("".join(f"file '{p}'\n" for p in parts))
    # re-encode on concat (sources differ slightly in stream parameters); score trimmed to picture, 2 s fade-out
    dur = sum(float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
                                    str(p)], capture_output=True, text=True).stdout) for p in parts)
    out = OUT / "and-erbo-v3-showreel-preview-960x540.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lst),
                    "-i", str(AUDIO), "-map", "0:v", "-map", "1:a",
                    "-af", f"afade=t=out:st={max(dur - 2, 0):.2f}:d=2", "-shortest",
                    "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-r", str(FPS),
                    "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
                    "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", str(out)], check=True)
    print(out, f"{dur:.2f}s")


if __name__ == "__main__":
    main()
