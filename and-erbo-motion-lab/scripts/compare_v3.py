"""V1 / V2 / V3 comparison boards by theme (silk, typography, form).
V1/V2 tiles are cut from the existing previews/v2/v1-vs-v2-behance.jpg board (8 tiles x 2 rows, 480x270 each);
V3 tiles are keyframes of the Cycles benchmark tests. Output: previews/v3/compare-<theme>.jpg

usage: python scripts/compare_v3.py [v3-render-dir]   (default renders/v3/tests)
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
BOARD = ROOT / "previews" / "v2" / "v1-vs-v2-behance.jpg"
TESTS = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "renders" / "v3" / "tests"
OUT = ROOT / "previews" / "v3"
FONT = ROOT / "v3" / "fonts" / "inter-latin-500-normal.ttf"
TW, TH = 640, 360

# theme: (V1 tile index, V2 tile index, V3 test, which keyframe: 0..3)
THEMES = {
    "silk": (4, 4, "test01_silk", 3),
    "typography": (6, 6, "test02_paper", 2),
    "form": (2, 1, "test03_lines", 2),
}


def tile(board, row, idx):
    return board.crop((idx * 480, row * 270, idx * 480 + 480, row * 270 + 270)).resize((TW, TH), Image.LANCZOS)


def v3_frame(test, k):
    runs = sorted((TESTS / test).glob("*/keyframes"))
    if not runs:
        return None
    kf = sorted(runs[-1].glob("*.png"))
    return Image.open(kf[min(k, len(kf) - 1)]).convert("RGB").resize((TW, TH), Image.LANCZOS)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    board = Image.open(BOARD).convert("RGB")
    font = ImageFont.truetype(str(FONT), 18)
    for theme, (i1, i2, test, k) in THEMES.items():
        v3 = v3_frame(test, k)
        if v3 is None:
            print(f"skip {theme}: no V3 keyframes for {test}")
            continue
        im = Image.new("RGB", (TW * 3 + 40, TH + 50), (241, 238, 229))
        d = ImageDraw.Draw(im)
        for j, (lab, t) in enumerate((("V1 — WebGL shader", tile(board, 0, i1)), ("V2 — three.js stage", tile(board, 1, i2)),
                                      ("V3 — Cycles path tracing", v3))):
            x = 10 + j * (TW + 10)
            im.paste(t, (x, 40))
            d.text((x, 12), lab, font=font, fill=(54, 4, 9))
        p = OUT / f"compare-{theme}.jpg"
        im.save(p, quality=90)
        print(p)


if __name__ == "__main__":
    main()
