import { Easing, interpolate } from 'remotion';

/** Motion presets — the brand's timing vocabulary. */
export const EASE = {
  /** slow luxurious settle (default for reveals) */
  settle: Easing.bezier(0.16, 1, 0.3, 1),
  /** symmetric, for camera drifts */
  drift: Easing.bezier(0.45, 0, 0.55, 1),
  /** exit / gather */
  gather: Easing.bezier(0.7, 0, 0.84, 0),
  /** editorial cut-in: fast in, long tail */
  editorial: Easing.bezier(0.22, 1, 0.36, 1),
  linear: (t: number) => t,
};

/** clamped interpolate with an easing — the workhorse */
export const tween = (
  f: number,
  [a, b]: [number, number],
  [from, to]: [number, number],
  ease: (t: number) => number = EASE.settle,
) =>
  interpolate(f, [a, b], [from, to], {
    easing: ease,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

/** 0→1→0 envelope over [a, b] with fade length */
export const envelope = (f: number, a: number, b: number, fade: number) =>
  Math.min(tween(f, [a, a + fade], [0, 1], EASE.drift), tween(f, [b - fade, b], [1, 0], EASE.drift));

/** loop phase in radians for a periodic composition */
export const loopPhase = (frame: number, period: number, cycles = 1) =>
  (frame / period) * Math.PI * 2 * cycles;

/** Deterministic PRNG (mulberry32) — use instead of Math.random */
export const seeded = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
