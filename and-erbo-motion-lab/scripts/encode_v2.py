#!/usr/bin/env python3
"""
V2 deliverables from the V2 silent masters (renders/masters/v2-*-master.mp4) and the same
synthesised soundtracks as V1 (V2 keeps the V1 timelines, so every cue still lands).
Output goes to renders/v2/<platform>/ ; V1 files are never touched.

usage: python3 scripts/encode_v2.py [website|instagram|tiktok|behance|portfolio|all]
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from encode import M, X264_SOCIAL as _X264, mux, run, silent, still, track  # noqa: E402

# V2 frames carry fine film grain; CRF 19 keeps them clean at roughly V1 file sizes (platforms re-encode on upload anyway)
X264_SOCIAL = [("19" if a == "17" else a) for a in _X264]

R = Path(__file__).resolve().parents[1] / "renders" / "v2"
FILM = ["-c:v", "libx264", "-preset", "slow", "-crf", "17", "-profile:v", "high", "-pix_fmt", "yuv420p",
        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"]
# website budgets (brief): desktop 3–5 MB, mobile 2–3 MB
WEB = {"desktop": (22, 29), "mobile": (24, 30)}


def website():
    d = R / "website"
    d.mkdir(parents=True, exist_ok=True)
    for name, (crf, vp9crf) in WEB.items():
        m = M / f"v2-hero-{name}-master.mp4"
        run(["ffmpeg", "-y", "-i", m, "-c:v", "libx264", "-preset", "veryslow", "-crf", str(crf), "-profile:v", "high",
             "-level", "4.1", "-pix_fmt", "yuv420p", "-tune", "film", "-x264-params", "keyint=300:min-keyint=300:scenecut=0",
             "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
             "-an", "-movflags", "+faststart", d / f"and-erbo-hero-{name}-v2.mp4"])
        run(["ffmpeg", "-y", "-i", m, "-c:v", "libvpx-vp9", "-crf", str(vp9crf), "-b:v", "0", "-row-mt", "1",
             "-deadline", "good", "-cpu-used", "1", "-g", "300", "-pix_fmt", "yuv420p", "-an", d / f"and-erbo-hero-{name}-v2.webm"])
        # poster = frame 0, so the poster -> video hand-off is invisible
        still(m, 0, d / f"and-erbo-hero-{name}-poster-v2.webp", q=86)
    still(M / "v2-hero-desktop-master.mp4", 0, d / "and-erbo-hero-desktop-poster-v2.jpg")


def instagram():
    d = R / "instagram"
    d.mkdir(parents=True, exist_ok=True)
    m = M / "v2-reel-master.mp4"
    mux(m, track("reel"), d / "and-erbo-instagram-reel-v2.mp4", -14, vcodec=X264_SOCIAL)
    silent(m, d / "and-erbo-instagram-reel-silent-v2.mp4", vcodec=X264_SOCIAL)
    still(m, 3.4, d / "and-erbo-instagram-cover-v2.webp")  # "Material." over silk


def tiktok():
    d = R / "tiktok"
    d.mkdir(parents=True, exist_ok=True)
    m = M / "v2-tiktok-master.mp4"
    mux(m, track("tiktok"), d / "and-erbo-tiktok-v2.mp4", -14, vcodec=X264_SOCIAL)
    silent(m, d / "and-erbo-tiktok-silent-v2.mp4", vcodec=X264_SOCIAL)
    still(m, 8.6, d / "and-erbo-tiktok-cover-v2.webp")  # flight into the counter of the "o"
    # hook A = the first 3 s of the film itself; hook B has its own master
    hook_a = d / ".hook-a.mp4"
    run(["ffmpeg", "-y", "-i", m, "-frames:v", "90", "-c:v", "libx264", "-crf", "10", "-preset", "slow", "-pix_fmt", "yuv420p", "-an", hook_a])
    for h, src in (("a", hook_a), ("b", M / "v2-tiktok-hook-b-master.mp4")):
        mux(src, track("tiktok"), d / f"and-erbo-tiktok-hook-{h}-v2.mp4", -14,
            vcodec=X264_SOCIAL, extra_af="atrim=0:3,afade=t=out:st=2.7:d=0.3")
    hook_a.unlink()


def behance():
    d = R / "behance"
    (d / "keyframes").mkdir(parents=True, exist_ok=True)
    m = M / "v2-behance-master.mp4"
    mux(m, track("behance"), d / "and-erbo-behance-film-v2.mp4", -16, vcodec=FILM, abr="320k")
    still(m, 2.6, d / "and-erbo-behance-cover-v2.webp")
    still(m, 2.6, d / "and-erbo-behance-cover-808x632-v2.webp", vf="scale=-2:632,crop=808:632")
    for i, t in enumerate([2.6, 5.6, 8.2, 9.4, 11.0, 14.6, 18.6, 20.8, 23.6, 25.6, 28.4], 1):
        still(m, t, d / "keyframes" / f"and-erbo-behance-v2-keyframe-{i:02d}.png")


def portfolio():
    d = R / "portfolio"
    d.mkdir(parents=True, exist_ok=True)
    m = M / "v2-showcase-master.mp4"
    hq = d / ".showcase-hq.mp4"
    run(["ffmpeg", "-y", "-i", m, *FILM[:5], "17", *FILM[6:], "-an", hq])
    mux(hq, track("showcase"), d / "and-erbo-showcase-master-v2.mp4", -16, abr="320k")
    silent(hq, d / "and-erbo-showcase-silent-v2.mp4")
    hq.unlink()
    mux(m, track("showcase"), d / "and-erbo-showcase-optimized-v2.mp4", -16, abr="160k",
        vcodec=["-c:v", "libx264", "-preset", "veryslow", "-crf", "24", "-profile:v", "high", "-pix_fmt", "yuv420p",
                "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"])
    still(m, 28.0, d / "and-erbo-showcase-poster-v2.webp")


STEPS = {"website": website, "instagram": instagram, "tiktok": tiktok, "behance": behance, "portfolio": portfolio}

if __name__ == "__main__":
    targets = sys.argv[1:] or ["all"]
    if targets == ["all"]:
        targets = list(STEPS)
    for t in targets:
        print("==", t)
        STEPS[t]()
