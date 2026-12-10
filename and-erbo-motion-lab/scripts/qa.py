#!/usr/bin/env python3
"""
Technical QA for every deliverable + EXPORT_MANIFEST.md generation.

Checks per video: exists, decodes end-to-end, resolution, aspect, fps, frame count,
duration, codecs, audio presence/absence as specified, file size budget,
black frames (blackdetect), frozen stretches (freezedetect), loudness and true peak.
Website loops: seam difference (last→first frame) vs. median consecutive difference.

usage: python3 scripts/qa.py   -> reports/qa-results.json, docs/EXPORT_MANIFEST.md
"""
import json
import re
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]

# name -> spec
SPEC = {
    "website/and-erbo-hero-desktop-v1.mp4": dict(w=1920, h=1080, dur=(8, 12), audio=False, max_mb=5, loop=True),
    "website/and-erbo-hero-desktop-v1.webm": dict(w=1920, h=1080, dur=(8, 12), audio=False, max_mb=5, loop=True),
    "website/and-erbo-hero-mobile-v1.mp4": dict(w=1080, h=1920, dur=(8, 12), audio=False, max_mb=3, loop=True),
    "website/and-erbo-hero-mobile-v1.webm": dict(w=1080, h=1920, dur=(8, 12), audio=False, max_mb=3, loop=True),
    "instagram/and-erbo-instagram-reel-v1.mp4": dict(w=1080, h=1920, dur=(15, 20), audio=True, lufs=-14),
    "instagram/and-erbo-instagram-reel-silent-v1.mp4": dict(w=1080, h=1920, dur=(15, 20), audio=False),
    "tiktok/and-erbo-tiktok-v1.mp4": dict(w=1080, h=1920, dur=(12, 18), audio=True, lufs=-14, loop=True),
    "tiktok/and-erbo-tiktok-silent-v1.mp4": dict(w=1080, h=1920, dur=(12, 18), audio=False, loop=True),
    "tiktok/and-erbo-tiktok-hook-a.mp4": dict(w=1080, h=1920, dur=(2.9, 3.1), audio=True, lufs=-14),
    "tiktok/and-erbo-tiktok-hook-b.mp4": dict(w=1080, h=1920, dur=(2.9, 3.1), audio=True, lufs=-14),
    "behance/and-erbo-behance-film-v1.mp4": dict(w=1920, h=1080, dur=(25, 35), audio=True, lufs=-16),
    "portfolio/and-erbo-showcase-master-v1.mp4": dict(w=1920, h=1080, dur=(25, 35), audio=True, lufs=-16),
    "portfolio/and-erbo-showcase-optimized-v1.mp4": dict(w=1920, h=1080, dur=(25, 35), audio=True, lufs=-16, max_mb=20),
    "portfolio/and-erbo-showcase-silent-v1.mp4": dict(w=1920, h=1080, dur=(25, 35), audio=False),
    # Behance motion studies (4 s tests). Test B ends on a deliberate 2 s typographic hold.
    "behance/studies/and-erbo-study-a-material.mp4": dict(w=1920, h=1080, dur=(3.9, 4.1), audio=False),
    "behance/studies/and-erbo-study-b-typography.mp4": dict(w=1920, h=1080, dur=(3.9, 4.1), audio=False, hold_ok=True),
    "behance/studies/and-erbo-study-c-identity.mp4": dict(w=1920, h=1080, dur=(3.9, 4.1), audio=False),
    "behance/studies/and-erbo-logo-animation-study.mp4": dict(w=1920, h=1080, dur=(3.9, 4.1), audio=False),
}
IMAGES = [
    "website/and-erbo-hero-poster.webp", "website/and-erbo-hero-poster-mobile.webp", "website/and-erbo-hero-poster.jpg",
    "instagram/and-erbo-instagram-cover.webp", "tiktok/and-erbo-tiktok-cover.webp",
    "behance/and-erbo-behance-cover.webp", "behance/and-erbo-behance-cover-808x632.webp",
    "portfolio/and-erbo-showcase-poster.webp",
]


def probe(p):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(p)],
                       capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


def ff_filter(p, af=None, vf=None):
    cmd = ["ffmpeg", "-hide_banner", "-nostats", "-i", str(p)]
    if vf:
        cmd += ["-vf", vf]
    if af:
        cmd += ["-af", af]
    cmd += ["-f", "null", "-"]
    return subprocess.run(cmd, capture_output=True, text=True).stderr


def seam(p, w, h):
    sw, sh = 320, int(320 * h / w)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-vf", f"scale={sw}:{sh}", "-f", "rawvideo",
                          "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
    a = np.frombuffer(raw, np.uint8).reshape(-1, sh, sw, 3).astype(np.float32)
    d = np.abs(np.diff(a, axis=0)).mean(axis=(1, 2, 3))
    return float(np.abs(a[-1] - a[0]).mean()), float(np.median(d)), float(d.max())


def check_video(rel, spec):
    p = ROOT / "renders" / rel
    res = {"file": rel, "exists": p.exists()}
    if not p.exists():
        res["pass"] = False
        return res
    info = probe(p)
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    a = [s for s in info["streams"] if s["codec_type"] == "audio"]
    num, den = map(int, v["r_frame_rate"].split("/"))
    dur = float(info["format"]["duration"])
    size = p.stat().st_size
    # decode every frame (catches truncation / corrupt packets) and count frames
    dec = subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries",
                          "stream=nb_read_frames", "-of", "csv=p=0", str(p)], capture_output=True, text=True)
    frames = int(dec.stdout.strip().split(",")[0]) if dec.returncode == 0 else -1
    blk = ff_filter(p, vf="blackdetect=d=0.25:pix_th=0.06")
    frz = ff_filter(p, vf="freezedetect=n=0.0008:d=1.5")
    res.update(
        codec=v["codec_name"], profile=v.get("profile"), pix_fmt=v["pix_fmt"], width=v["width"], height=v["height"],
        fps=round(num / den, 3), frames=frames, duration=round(dur, 3), size_mb=round(size / 1e6, 2),
        audio=bool(a), audio_codec=a[0]["codec_name"] if a else None,
        audio_rate=int(a[0]["sample_rate"]) if a else None,
        black_segments=len(re.findall(r"black_start", blk)),
        frozen_segments=len(re.findall(r"freeze_start", frz)),
    )
    checks = {
        "resolution": (v["width"], v["height"]) == (spec["w"], spec["h"]),
        "fps_30": abs(num / den - 30) < 0.01,
        "duration": spec["dur"][0] <= dur <= spec["dur"][1],
        "frames_match_duration": abs(frames - round(dur * 30)) <= 1,
        "audio_as_specified": bool(a) == spec["audio"],
        "no_black_segments": res["black_segments"] == 0,
        "no_frozen_segments": res["frozen_segments"] == 0 or spec.get("hold_ok", False),
        "decodes": frames > 0,
    }
    if "max_mb" in spec:
        checks["size_budget"] = size / 1e6 <= spec["max_mb"]
    if a:
        e = ff_filter(p, af="ebur128=peak=true")
        summ = e[e.rfind("Summary:"):]
        lufs = float(re.search(r"I:\s+(-?[\d.]+) LUFS", summ).group(1))
        tp = float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", summ).group(1))
        res.update(lufs=lufs, true_peak_dbfs=tp)
        checks["loudness_target_±1"] = abs(lufs - spec["lufs"]) <= 1.0
        checks["true_peak_below_-1"] = tp <= -1.0
    if spec.get("loop"):
        s, med, mx = seam(p, v["width"], v["height"])
        res.update(seam_diff=round(s, 3), median_frame_diff=round(med, 3), max_frame_diff=round(mx, 3))
        # the seam must look like any other frame step (a cut would be ~10x larger)
        checks["seamless_loop"] = s <= max(mx, med * 2.5)
    res["checks"] = checks
    res["pass"] = all(checks.values())
    return res


def check_image(rel):
    p = ROOT / "renders" / rel
    if not p.exists():
        return {"file": rel, "exists": False, "pass": False}
    info = probe(p)
    v = info["streams"][0]
    return {"file": rel, "exists": True, "codec": v["codec_name"], "width": v["width"], "height": v["height"],
            "size_kb": round(p.stat().st_size / 1e3, 1), "pass": True}


def manifest(results, images):
    L = ["# EXPORT MANIFEST — and.erbo Motion Lab v1", "",
         "Generated by `scripts/qa.py` from the actual files (ffprobe / ffmpeg measurements, not estimates).", "",
         "| File | Format | Size | Resolution | FPS | Frames | Duration | Audio | Loudness | Technical check |",
         "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |"]
    for r in results:
        if not r["exists"]:
            L.append(f"| `{r['file']}` | — | — | — | — | — | — | — | — | MISSING |")
            continue
        fmt = f"{r['codec'].upper()} {r['pix_fmt']}" + (f" + {r['audio_codec'].upper()} {r['audio_rate'] // 1000} kHz" if r["audio"] else "")
        loud = f"{r['lufs']} LUFS / {r['true_peak_dbfs']} dBTP" if r.get("lufs") is not None else "—"
        failed = [k for k, ok in r["checks"].items() if not ok]
        status = "PASS" if r["pass"] else "FAIL: " + ", ".join(failed)
        if r.get("seam_diff") is not None:
            status += f" (loop seam {r['seam_diff']} vs median step {r['median_frame_diff']})"
        L.append(f"| `renders/{r['file']}` | {fmt} | {r['size_mb']} MB | {r['width']}×{r['height']} | {r['fps']} | "
                 f"{r['frames']} | {r['duration']} s | {'yes' if r['audio'] else 'no'} | {loud} | {status} |")
    L += ["", "## Stills", "", "| File | Format | Resolution | Size |", "| --- | --- | --- | --- |"]
    for i in images:
        if i["exists"]:
            L.append(f"| `renders/{i['file']}` | {i['codec'].upper()} | {i['width']}×{i['height']} | {i['size_kb']} KB |")
        else:
            L.append(f"| `renders/{i['file']}` | MISSING | | |")
    kf = sorted((ROOT / "renders" / "behance" / "keyframes").glob("*.png"))
    L += ["", f"Behance keyframes: {len(kf)} PNG files in `renders/behance/keyframes/` (1920×1080).", ""]
    masters = sorted((ROOT / "renders" / "masters").glob("*.mp4"))
    L += ["## Silent masters (H.264 CRF 10, yuv420p, BT.709)", "", "| File | Size | Frames |", "| --- | --- | --- |"]
    for m in masters:
        info = probe(m)
        v = next(s for s in info["streams"] if s["codec_type"] == "video")
        L.append(f"| `renders/masters/{m.name}` | {round(m.stat().st_size / 1e6, 1)} MB | {v.get('nb_frames')} |")
    return "\n".join(L) + "\n"


if __name__ == "__main__":
    results = [check_video(k, v) for k, v in SPEC.items()]
    images = [check_image(i) for i in IMAGES]
    (ROOT / "reports").mkdir(exist_ok=True)
    (ROOT / "reports" / "qa-results.json").write_text(json.dumps({"videos": results, "images": images}, indent=2))
    (ROOT / "docs" / "EXPORT_MANIFEST.md").write_text(manifest(results, images))
    for r in results:
        print(("PASS " if r["pass"] else "FAIL ") + r["file"], "" if r["pass"] else
              [k for k, ok in r.get("checks", {}).items() if not ok])
    print(f"{sum(r['pass'] for r in results)}/{len(results)} videos pass; {sum(i['pass'] for i in images)}/{len(images)} stills present")
