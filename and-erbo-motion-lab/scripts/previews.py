#!/usr/bin/env python3
"""
Review material: contact sheets, storyboards (from timeline scene starts), keyframes, GIFs.
Uses ffmpeg + ImageMagick (montage). Labels use the system Inter (OFL).

usage: python3 scripts/previews.py
"""
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
M = ROOT / "renders" / "masters"
PV = ROOT / "previews"
FONT = "/usr/share/fonts/opentype/inter/Inter-Regular.otf"
FILMS = [  # id, master, timeline, fps
    ("hero-desktop", "hero-desktop-master.mp4", None),
    ("hero-mobile", "hero-mobile-master.mp4", None),
    ("reel", "reel-master.mp4", "reel"),
    ("tiktok", "tiktok-master.mp4", "tiktok"),
    ("behance", "behance-master.mp4", "behance"),
    ("showcase", "showcase-master.mp4", "showcase"),
]


def sh(*cmd):
    subprocess.run([str(c) for c in cmd], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def grab(video, t, out, width):
    sh("ffmpeg", "-y", "-v", "error", "-ss", f"{t:.3f}", "-i", video, "-frames:v", "1", "-vf", f"scale={width}:-2", out)


def duration(video):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(video)],
                       capture_output=True, text=True, check=True)
    return float(r.stdout)


def montage(files, labels, out, tile, title):
    args = ["montage"]
    for f, l in zip(files, labels):
        args += ["-label", l, str(f)]
    args += ["-font", FONT, "-pointsize", "14", "-fill", "#5C5955", "-background", "#F1EEE5",
             "-tile", tile, "-geometry", "+10+10", "-title", title, str(out)]
    sh(*args)


def main():
    tmp = PV / ".tmp"
    tmp.mkdir(parents=True, exist_ok=True)
    rows = []
    for fid, master, tlname in FILMS:
        v = M / master
        if not v.exists():
            print("skip", fid)
            continue
        dur = duration(v)
        vertical = "mobile" in fid or fid in ("reel", "tiktok")
        w = 220 if vertical else 384
        # 1) contact sheet: one frame per second
        files, labels = [], []
        n = int(dur)
        for i in range(n):
            t = i + 0.5
            f = tmp / f"{fid}-{i:03d}.png"
            grab(v, t, f, w)
            files.append(f)
            labels.append(f"{t:05.2f}s")
        cols = 9 if vertical else 6
        montage(files, labels, PV / "contact-sheets" / f"{fid}-contact-sheet.jpg", f"{cols}x",
                f"and.erbo — {fid} — 1 frame per second")
        rows.append((fid, files[:: max(1, n // 8)][:8]))
        # 2) storyboard from timeline scenes
        if tlname:
            tl = json.loads((ROOT / "src" / "timelines" / f"{tlname}.json").read_text())
            sf, sl = [], []
            for name, (a, b) in tl["scenes"].items():
                t = (a + (b - a) * 0.6) / tl["fps"]
                f = tmp / f"{fid}-sb-{name}.png"
                grab(v, t, f, 300 if vertical else 480)
                sf.append(f)
                sl.append(f"{name}  {a / tl['fps']:.1f}–{b / tl['fps']:.1f}s")
            montage(sf, sl, PV / "storyboards" / f"{fid}-storyboard.jpg", f"{min(len(sf), 5 if vertical else 3)}x",
                    f"and.erbo — {fid} — storyboard")
        # 3) keyframes (full resolution PNG)
        kd = PV / "keyframes" / fid
        kd.mkdir(parents=True, exist_ok=True)
        for k in range(6):
            t = dur * (k + 0.5) / 6
            sh("ffmpeg", "-y", "-v", "error", "-ss", f"{t:.3f}", "-i", v, "-frames:v", "1", kd / f"{fid}-{k + 1:02d}.png")
    # 4) master contact sheet: one row per film
    all_files, all_labels = [], []
    for fid, fs in rows:
        for f in fs:
            all_files.append(f)
            all_labels.append(fid)
        for _ in range(8 - len(fs)):
            all_files.append(fs[-1])
            all_labels.append(fid)
    norm = []
    for i, f in enumerate(all_files):
        o = tmp / f"norm-{i:03d}.png"
        sh("convert", f, "-resize", "300x300", "-background", "#030303", "-gravity", "center", "-extent", "300x300", o)
        norm.append(o)
    montage(norm, all_labels, PV / "contact-sheets" / "and-erbo-master-contact-sheet.jpg", "8x",
            "and.erbo — The Art of Becoming — master contact sheet")
    # 5) GIFs (small, for quick sharing in chats / docs)
    for name, src, width in [("hero-desktop-loop", "hero-desktop-master.mp4", 480), ("logo-animation-study", "logo-animation-study-master.mp4", 480),
                             ("tiktok-hook-a", "tiktok-hook-a-master.mp4", 240), ("tiktok-hook-b", "tiktok-hook-b-master.mp4", 240)]:
        v = M / src
        if not v.exists():
            continue
        pal = tmp / "pal.png"
        sh("ffmpeg", "-y", "-v", "error", "-i", v, "-vf", f"fps=15,scale={width}:-2:flags=lanczos,palettegen=stats_mode=diff", pal)
        sh("ffmpeg", "-y", "-v", "error", "-i", v, "-i", pal, "-lavfi",
           f"fps=15,scale={width}:-2:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=4", PV / "gifs" / f"{name}.gif")
    # cleanup temp frames
    for f in tmp.glob("*"):
        f.unlink()
    tmp.rmdir()
    print("previews done")


if __name__ == "__main__":
    for d in ("contact-sheets", "storyboards", "keyframes", "gifs"):
        (PV / d).mkdir(parents=True, exist_ok=True)
    main()
