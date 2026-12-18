#!/usr/bin/env python3
"""
Builds every deliverable from the silent masters + synthesised audio.

  masters (renders/masters/*-master.mp4, H.264 CRF 10)  ──┐
  audio   (assets/audio/*.wav, 48 kHz / 24-bit)           ├──>  renders/<platform>/...
                                                          ┘
Loudness: two-pass ffmpeg loudnorm (social −14 LUFS, films −16 LUFS, true peak ≤ −1.5 dBTP).
usage: python3 scripts/encode.py [website|instagram|tiktok|behance|portfolio|all]
"""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
M = ROOT / "renders" / "masters"
A = ROOT / "assets" / "audio"
R = ROOT / "renders"
P = ROOT / "previews"


def track(name):
    """soundtrack: the WAV from scripts/audio/synth.py, or the lossless FLAC shipped in the delivery archive"""
    wav = A / f"{name}.wav"
    return wav if wav.exists() else A / f"{name}.flac"


def run(cmd):
    print("  $", " ".join(str(c) for c in cmd)[:220])
    subprocess.run([str(c) for c in cmd], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def loudnorm_filter(wav, target, tp=-1.5, lra=11):
    """two-pass loudnorm: measure, then apply linear normalisation"""
    r = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(wav), "-af", f"loudnorm=I={target}:TP={tp}:LRA={lra}:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True, check=True)
    js = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", r.stderr, re.S).group(0))
    return (f"loudnorm=I={target}:TP={tp}:LRA={lra}:measured_I={js['input_i']}:measured_TP={js['input_tp']}:"
            f"measured_LRA={js['input_lra']}:measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true,"
            f"aresample=48000")


X264_SOCIAL = ["-c:v", "libx264", "-preset", "slow", "-crf", "17", "-profile:v", "high", "-level", "4.2",
               "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
               "-movflags", "+faststart"]


def mux(video, wav, out, target, vcodec=None, abr="256k", extra_af=None):
    af = loudnorm_filter(wav, target)
    if extra_af:
        af = extra_af + "," + af
    v = vcodec or ["-c:v", "copy"]
    run(["ffmpeg", "-y", "-i", video, "-i", wav, "-map", "0:v:0", "-map", "1:a:0", *v,
         "-af", af, "-c:a", "aac", "-b:a", abr, "-ar", "48000", "-shortest", "-movflags", "+faststart", out])


def silent(video, out, vcodec=None):
    run(["ffmpeg", "-y", "-i", video, "-map", "0:v:0", *(vcodec or ["-c:v", "copy"]), "-an", "-movflags", "+faststart", out])


def still(video, t, out, q=88, vf=None):
    run(["ffmpeg", "-y", "-ss", str(t), "-i", video, "-frames:v", "1", *(["-vf", vf] if vf else []),
         *(["-c:v", "libwebp", "-quality", str(q), "-compression_level", "6"] if str(out).endswith(".webp") else []), out])


def website():
    d = R / "website"
    d.mkdir(parents=True, exist_ok=True)
    for name, src, crf, vp9crf in [("desktop", "hero-desktop", 20, 15), ("mobile", "hero-mobile", 21, 16)]:
        m = M / f"{src}-master.mp4"
        run(["ffmpeg", "-y", "-i", m, "-c:v", "libx264", "-preset", "veryslow", "-crf", str(crf), "-profile:v", "high",
             "-level", "4.1", "-pix_fmt", "yuv420p", "-tune", "film", "-x264-params", "keyint=300:min-keyint=300:scenecut=0",
             "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
             "-an", "-movflags", "+faststart", d / f"and-erbo-hero-{name}-v1.mp4"])
        run(["ffmpeg", "-y", "-i", m, "-c:v", "libvpx-vp9", "-crf", str(vp9crf), "-b:v", "0", "-row-mt", "1",
             "-deadline", "good", "-cpu-used", "1", "-g", "300", "-pix_fmt", "yuv420p", "-an", d / f"and-erbo-hero-{name}-v1.webm"])
    # Poster = frame 0, so the poster→video hand-off is invisible.
    still(M / "hero-desktop-master.mp4", 0, d / "and-erbo-hero-poster.webp", q=86)
    still(M / "hero-mobile-master.mp4", 0, d / "and-erbo-hero-poster-mobile.webp", q=86)
    still(M / "hero-desktop-master.mp4", 0, d / "and-erbo-hero-poster.jpg")


def instagram():
    d = R / "instagram"
    d.mkdir(parents=True, exist_ok=True)
    m = M / "reel-master.mp4"
    mux(m, track("reel"), d / "and-erbo-instagram-reel-v1.mp4", -14, vcodec=X264_SOCIAL)
    silent(m, d / "and-erbo-instagram-reel-silent-v1.mp4", vcodec=X264_SOCIAL)
    still(m, 4.0, d / "and-erbo-instagram-cover.webp")  # "Material." chapter


def tiktok():
    d = R / "tiktok"
    d.mkdir(parents=True, exist_ok=True)
    m = M / "tiktok-master.mp4"
    mux(m, track("tiktok"), d / "and-erbo-tiktok-v1.mp4", -14, vcodec=X264_SOCIAL)
    silent(m, d / "and-erbo-tiktok-silent-v1.mp4", vcodec=X264_SOCIAL)
    still(m, 0.75, d / "and-erbo-tiktok-cover.webp")  # a.e risen out of silk
    for h in ("a", "b"):
        # hooks reuse the first 3 s of the score; short fade at the cut
        mux(M / f"tiktok-hook-{h}-master.mp4", track("tiktok"), d / f"and-erbo-tiktok-hook-{h}.mp4", -14,
            vcodec=X264_SOCIAL, extra_af="atrim=0:3,afade=t=out:st=2.7:d=0.3")


def behance():
    d = R / "behance"
    (d / "keyframes").mkdir(parents=True, exist_ok=True)
    m = M / "behance-master.mp4"
    mux(m, track("behance"), d / "and-erbo-behance-film-v1.mp4", -16,
        vcodec=["-c:v", "libx264", "-preset", "slow", "-crf", "15", "-profile:v", "high", "-pix_fmt", "yuv420p",
                "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"], abr="320k")
    still(m, 1.9, d / "and-erbo-behance-cover.webp")
    still(m, 1.9, d / "and-erbo-behance-cover-808x632.webp", vf="scale=-2:632,crop=808:632")
    for i, t in enumerate([1.9, 5.2, 9.5, 13.2, 17.6, 21.4, 24.6, 26.4, 29.5], 1):
        still(m, t, d / "keyframes" / f"and-erbo-behance-keyframe-{i:02d}.png")


def portfolio():
    d = R / "portfolio"
    d.mkdir(parents=True, exist_ok=True)
    m = M / "showcase-master.mp4"
    # Delivery master: high-quality H.264 (CRF 17, ~75 MB: transferable as a single file), shared by the sound and silent versions.
    hq = d / ".showcase-hq.mp4"
    run(["ffmpeg", "-y", "-i", m, "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-profile:v", "high", "-level", "4.2",
         "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-an", hq])
    mux(hq, track("showcase"), d / "and-erbo-showcase-master-v1.mp4", -16, abr="320k")
    silent(hq, d / "and-erbo-showcase-silent-v1.mp4")
    hq.unlink()
    mux(m, track("showcase"), d / "and-erbo-showcase-optimized-v1.mp4", -16, abr="160k",
        vcodec=["-c:v", "libx264", "-preset", "veryslow", "-crf", "23", "-profile:v", "high", "-pix_fmt", "yuv420p",
                "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"])
    still(m, 28.5, d / "and-erbo-showcase-poster.webp")


def studies():
    """Visual tests A/B/C and the logo animation study, silent, for the Behance case (motion studies)."""
    d = R / "behance" / "studies"
    d.mkdir(parents=True, exist_ok=True)
    for s in ["study-a-material", "study-b-typography", "study-c-identity", "logo-animation-study"]:
        run(["ffmpeg", "-y", "-i", str(M / f"{s}-master.mp4"), "-c:v", "libx264", "-preset", "slow", "-crf", "20",
             "-profile:v", "high", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709",
             "-color_trc", "bt709", "-movflags", "+faststart", "-an", str(d / f"and-erbo-{s}.mp4")])


STEPS = {"website": website, "instagram": instagram, "tiktok": tiktok, "behance": behance, "portfolio": portfolio, "studies": studies}

if __name__ == "__main__":
    targets = sys.argv[1:] or ["all"]
    if targets == ["all"]:
        targets = list(STEPS)
    for t in targets:
        print("==", t)
        STEPS[t]()
