#!/usr/bin/env python3
"""
and.erbo Motion Lab — procedural sound design.

Every sound is synthesised from scratch (sines, filtered noise, synthetic
reverb): no samples, no third-party audio, no licensing questions.
The score is driven by the same timeline JSON the films use
(src/timelines/*.json), so every cue is frame-accurate.

usage: python3 scripts/audio/synth.py [reel|tiktok|behance|showcase|all]
output: assets/audio/<id>.wav  (48 kHz, 24-bit, stereo, peak-normalised;
        loudness is normalised later by scripts/encode.sh with ffmpeg loudnorm)
"""
import json
import sys
import wave
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

ROOT = Path(__file__).resolve().parents[2]
SR = 48000
RNG_SEED = 20261210  # fixed: identical audio on every run


def rng(salt=0):
    return np.random.default_rng(RNG_SEED + salt)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], btype="band", fs=SR, output="sos"), x)


def lp(x, f, order=2):
    return sosfilt(butter(order, f, btype="low", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, btype="high", fs=SR, output="sos"), x)


def env_adsr(n, a, d, s, r):
    """attack/decay/sustain-level/release in samples (a,d,r) and level (s)"""
    e = np.ones(n) * s
    a = min(a, n)
    e[:a] = np.linspace(0, 1, a, endpoint=False) if a else e[:a]
    d = min(d, n - a)
    e[a:a + d] = np.linspace(1, s, d, endpoint=False) if d else e[a:a + d]
    r = min(r, n)
    if r:
        e[n - r:] *= np.linspace(1, 0, r) ** 2
    return e


def pan(x, p):
    """equal-power pan, p in [-1,1] (scalar or array)"""
    ang = (np.asarray(p) + 1) * np.pi / 4
    return np.stack([x * np.cos(ang), x * np.sin(ang)], axis=0)


# ---------------------------------------------------------------- instruments

def sub_swell(n, f0=36.71, salt=0):
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f0 * t) + 0.35 * np.sin(2 * np.pi * f0 * 2 * t + 0.4)
    e = np.sin(np.linspace(0, np.pi, n)) ** 1.5
    return pan(np.tanh(1.6 * x) * e * 0.5, 0)


def pad(n, freqs, salt=0, bright=1800):
    """slow, detuned sine pad — the harmonic bed"""
    t = np.arange(n) / SR
    r = rng(salt)
    L = np.zeros(n)
    R = np.zeros(n)
    for i, f in enumerate(freqs):
        for d in (-0.07, 0.0, 0.08):
            ph = r.uniform(0, 2 * np.pi)
            lfo = 1 + 0.0015 * np.sin(2 * np.pi * r.uniform(0.05, 0.15) * t + ph)
            v = np.sin(2 * np.pi * (f + d) * lfo * t + ph) / (1 + i * 0.6)
            w = 0.5 + 0.5 * np.sin(2 * np.pi * r.uniform(0.03, 0.08) * t + ph)
            L += v * (0.6 + 0.4 * w)
            R += v * (0.6 + 0.4 * (1 - w))
    out = np.stack([lp(L, bright), lp(R, bright)])
    return out / max(len(freqs), 1) * 0.35


def fabric(n, salt=0, strength=1.0):
    """silk movement: band-passed noise with slow, irregular swells and a moving pan"""
    r = rng(100 + salt)
    x = r.standard_normal(n)
    x = bp(x, 900, 7500, order=2)
    t = np.linspace(0, 1, n)
    mod = np.zeros(n)
    for _ in range(4):
        c, w = r.uniform(0.1, 0.9), r.uniform(0.08, 0.25)
        mod += np.exp(-((t - c) / w) ** 2) * r.uniform(0.4, 1.0)
    mod = lp(mod, 30)
    x = x * mod * np.sin(np.pi * t) ** 0.7
    p = np.sin(2 * np.pi * t * r.uniform(0.5, 1.2) + r.uniform(0, 6)) * 0.6
    return pan(x * 0.22 * strength, p)


def paper(n, salt=0):
    """paper handling: soft broadband brush + sparse fibre crackle"""
    r = rng(200 + salt)
    brush = hp(r.standard_normal(n), 1500) * np.sin(np.linspace(0, np.pi, n)) ** 2 * 0.08
    crack = np.zeros(n)
    for _ in range(max(3, n // 2400)):
        i = r.integers(0, max(1, n - 400))
        k = r.standard_normal(200) * np.exp(-np.arange(200) / 30) * r.uniform(0.05, 0.18)
        crack[i:i + 200] += k
    crack = hp(crack, 2500)
    return pan(brush + crack, r.uniform(-0.3, 0.3))


def press(salt=0):
    """letterpress impact: weighted low thump + felt click"""
    n = int(0.9 * SR)
    t = np.arange(n) / SR
    f = 62 * np.exp(-t * 7) + 38
    thump = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6.5) * 0.9
    r = rng(300 + salt)
    click = bp(r.standard_normal(n), 700, 4000) * np.exp(-t * 90) * 0.35
    return pan(np.tanh(1.3 * thump) + click, 0)


def tick(salt=0, f=2600):
    n = int(0.12 * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 70) * 0.12
    x += hp(rng(400 + salt).standard_normal(n), 5000) * np.exp(-t * 200) * 0.05
    return pan(x, rng(401 + salt).uniform(-0.4, 0.4))


def kick(salt=0):
    """muted, felt-like kick — rhythm without aggression"""
    n = int(0.45 * SR)
    t = np.arange(n) / SR
    f = 95 * np.exp(-t * 28) + 44
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)
    return pan(np.tanh(1.8 * x) * 0.75, 0)


def hat(salt=0):
    n = int(0.08 * SR)
    t = np.arange(n) / SR
    x = hp(rng(500 + salt).standard_normal(n), 7000) * np.exp(-t * 60) * 0.06
    return pan(x, 0.25)


def sweep(n, salt=0):
    """raking light: a band of air that glides across the stereo field"""
    r = rng(600 + salt)
    x = r.standard_normal(n)
    out = np.zeros(n)
    seg = 2048
    t = np.linspace(0, 1, n)
    for s in range(0, n, seg):
        c = 600 + 4200 * np.sin(np.pi * t[min(s, n - 1)]) ** 2
        y = bp(x[max(0, s - 512):s + seg], c * 0.7, min(c * 1.4, 20000))
        out[s:s + seg] = y[-len(out[s:s + seg]):]
    out = lp(out, 9000) * np.sin(np.pi * t) ** 2 * 0.2
    return pan(out, np.linspace(-0.7, 0.7, n))


def riser(n, salt=0):
    r = rng(700 + salt)
    t = np.linspace(0, 1, n)
    x = hp(r.standard_normal(n), 2000) * t ** 2.5 * 0.18
    return pan(x, 0)


def resolve(n, salt=0):
    """final chord: bell-like partials over a warm pad (D major add9)"""
    t = np.arange(n) / SR
    root = 146.83  # D3
    out = np.zeros((2, n))
    for k, (ratio, amp, dec) in enumerate([(1, 0.5, 1.6), (1.5, 0.3, 2.2), (2.5198, 0.16, 2.6), (2.0, 0.22, 2.0), (2.2449, 0.12, 3.0)]):
        f = root * ratio
        bell = (np.sin(2 * np.pi * f * t) + 0.18 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 3)) * np.exp(-t / dec) * amp
        out += pan(bell, (k - 2) * 0.25)
    out += pad(n, [73.42, 110.0, 146.83, 220.0], salt=salt, bright=1200) * 0.9
    fade = np.ones(n)
    rel = min(int(0.6 * SR), n)
    fade[-rel:] = np.linspace(1, 0, rel) ** 1.5
    attack = np.minimum(1, t / 0.03)
    return out * fade * attack * 0.6


def cut(salt=0):
    n = int(0.06 * SR)
    t = np.arange(n) / SR
    x = bp(rng(800 + salt).standard_normal(n), 2000, 9000) * np.exp(-t * 120) * 0.08
    return pan(x, 0)


# ---------------------------------------------------------------- mix engine

def place(bus, clip, start):
    if start >= bus.shape[1]:
        return
    end = min(bus.shape[1], start + clip.shape[1])
    bus[:, start:end] += clip[:, : end - start]


def reverb_ir(seconds=2.4, salt=0):
    n = int(seconds * SR)
    t = np.arange(n) / SR
    r = rng(900 + salt)
    ir = r.standard_normal((2, n)) * np.exp(-t * 3.2)
    ir = np.stack([lp(ir[0], 5500), lp(ir[1], 5000)])
    ir[:, : int(0.012 * SR)] = 0
    return ir / np.sqrt((ir ** 2).sum(axis=1, keepdims=True))


def render(tl):
    fps = tl["fps"]
    n = int(tl["duration"] / fps * SR)
    f2s = lambda f: int(round(f / fps * SR))
    dry = np.zeros((2, n))
    wet_send = np.zeros((2, n))

    # harmonic bed for the whole film (quiet), shaped by section length
    bed = pad(n, [36.71, 73.42, 110.0, 164.81], salt=len(tl["id"]), bright=900) * 0.55
    fade_in = np.minimum(1, np.arange(n) / (0.25 * SR))
    bed *= fade_in
    dry += bed * 0.7
    wet_send += bed * 0.5

    for i, c in enumerate(tl["cues"]):
        s = f2s(c["f"])
        d = f2s(c.get("dur", 30))
        typ = c["type"]
        if typ == "swell":
            clip = sub_swell(d, salt=i) + pad(d, [73.42, 110.0, 146.83], salt=i) * np.sin(np.linspace(0, np.pi, d)) ** 2
            place(dry, clip, s); place(wet_send, clip * 0.6, s)
        elif typ == "fabric":
            clip = fabric(d, salt=i)
            place(dry, clip, s); place(wet_send, clip * 0.5, s)
        elif typ == "paper":
            clip = paper(d, salt=i)
            place(dry, clip, s); place(wet_send, clip * 0.3, s)
        elif typ == "press":
            clip = press(salt=i)
            place(dry, clip, s); place(wet_send, clip * 0.5, s)
        elif typ == "tick":
            clip = tick(salt=i)
            place(dry, clip, s); place(wet_send, clip * 0.8, s)
        elif typ == "kick":
            place(dry, kick(salt=i), s)
        elif typ == "sweep":
            clip = sweep(d, salt=i)
            place(dry, clip, s); place(wet_send, clip * 0.7, s)
        elif typ == "riser_short":
            clip = riser(d, salt=i)
            place(dry, clip, s); place(wet_send, clip * 0.6, s)
        elif typ == "resolve":
            clip = resolve(min(d, n - s), salt=i)
            place(dry, clip, s); place(wet_send, clip * 0.9, s)
        elif typ == "cut":
            place(dry, cut(salt=i), s)

    g = tl.get("groove")
    if g:
        every = g["every"]
        for k, f in enumerate(range(g["from"], g["to"], every)):
            place(dry, hat(salt=k), f2s(f + every / 2))
            if k % 2 == 0:
                place(dry, kick(salt=1000 + k) * 0.55, f2s(f))

    ir = reverb_ir(salt=len(tl["id"]))
    wet = np.stack([fftconvolve(wet_send[0], ir[0])[:n], fftconvolve(wet_send[1], ir[1])[:n]])
    mix = dry + wet * 0.32
    mix = hp(mix, 22, order=4)
    # gentle bus saturation, then fade the very end to digital silence
    mix = np.tanh(mix * 1.1) / 1.1
    tail = int(0.05 * SR)
    mix[:, -tail:] *= np.linspace(1, 0, tail)
    peak = np.abs(mix).max()
    return mix / peak * 10 ** (-3 / 20)  # -3 dBFS peak; loudness set at encode




def write_wav_fast(path, x):
    x = np.clip(x, -1, 1)
    pcm = (x.T * (2 ** 23 - 1)).astype("<i4").reshape(-1)
    raw = pcm.view(np.uint8).reshape(-1, 4)[:, :3].tobytes()
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(3)
        w.setframerate(SR)
        w.writeframes(raw)


if __name__ == "__main__":
    ids = sys.argv[1:] or ["all"]
    if ids == ["all"]:
        ids = ["reel", "tiktok", "behance", "showcase"]
    out_dir = ROOT / "assets" / "audio"
    out_dir.mkdir(parents=True, exist_ok=True)
    for i in ids:
        tl = json.loads((ROOT / "src" / "timelines" / f"{i}.json").read_text())
        mix = render(tl)
        write_wav_fast(out_dir / f"{i}.wav", mix)
        print(f"audio {i}: {mix.shape[1] / SR:.2f}s -> assets/audio/{i}.wav")
