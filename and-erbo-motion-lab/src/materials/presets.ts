import { C, hexToRgb, Rgb } from '../brand/brand.config';

/** Shader parameters. Any field can be animated per-frame by a scene. */
export type SurfaceParams = {
  phase: number; // radians
  fold: number;
  scale: number;
  flatten: number;
  crease: number;
  bump: number;
  lightDir: [number, number];
  exposure: number;
  sheen: number;
  gloss: number;
  aniso: number;
  shadow: Rgb;
  base: Rgb;
  high: Rgb;
  spec: Rgb;
  reliefAmt: number;
  reliefTint: number;
  reliefColor: Rgb;
  paper: number;
  grain: number;
  sweep: number;
  sweepAmt: number;
  vignette: number;
  offset: [number, number];
  zoom: number;
  rot: number;
  seed: number;
  drift: number;
  darkSide: number;
  darkTop: number;
  env: number;
  /** frames to hold each grain pattern; 0 = static grain (best compression, used for loops) */
  grainHold: number;
};

/** sRGB hex -> linear RGB (shader lights in linear space) */
export const lin = (hex: string, gain = 1): Rgb =>
  hexToRgb(hex).map((v) => Math.pow(v, 2.2) * gain) as Rgb;

const base: SurfaceParams = {
  phase: 0,
  fold: 1,
  scale: 3.4,
  flatten: 0,
  crease: 0.55,
  bump: 0.32,
  lightDir: [-0.55, 0.65],
  exposure: 1,
  sheen: 0.4,
  gloss: 60,
  aniso: 1,
  shadow: lin(C.wine, 0.22),
  base: lin(C.burgundy),
  high: lin(C.silkHighlight),
  spec: lin('#EDB3A0', 0.34),
  reliefAmt: 0,
  reliefTint: 0,
  reliefColor: lin(C.ivory),
  paper: 0,
  grain: 0.018,
  sweep: -10,
  sweepAmt: 0,
  vignette: 0.55,
  offset: [0, 0],
  zoom: 1,
  rot: 0,
  seed: 0,
  drift: 0,
  darkSide: 0,
  darkTop: 0,
  env: 0,
  grainHold: 2,
};

export const MATERIALS = {
  /** Deep burgundy silk — the campaign's primary material */
  silk: base,
  /** Dark lacquer — viscous, high-gloss red-black */
  lacquer: {
    ...base,
    fold: 0.55,
    scale: 1.5,
    crease: 0.0,
    gloss: 220,
    aniso: 0,
    sheen: 0.9,
    env: 0.9,
    bump: 0.5,
    shadow: lin(C.black),
    base: lin(C.wine, 0.8),
    high: lin(C.burgundy),
    spec: lin('#FFE2CF', 0.95),
  } as SurfaceParams,
  /** Warm ivory paper — flat, fibrous, holds embossing */
  paper: {
    ...base,
    fold: 0.06,
    scale: 1.2,
    crease: 0,
    bump: 0.28,
    gloss: 12,
    aniso: 0,
    sheen: 0.06,
    shadow: lin(C.paperShadow, 0.75),
    base: lin(C.ivory, 0.92),
    high: lin(C.ivory, 1.0),
    spec: lin('#FFFFFF', 0.4),
    paper: 1,
    vignette: 0.18,
    lightDir: [-0.85, 0.4],
    reliefColor: lin(C.ivory),
    grain: 0.012,
  } as SurfaceParams,
} satisfies Record<string, SurfaceParams>;

export type MaterialName = keyof typeof MATERIALS;

/** Linear interpolation of two parameter sets (numbers, tuples and colours). */
export const mixParams = (a: SurfaceParams, b: SurfaceParams, t: number): SurfaceParams => {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(a) as (keyof SurfaceParams)[]) {
    const va = a[k] as unknown;
    const vb = b[k] as unknown;
    if (typeof va === 'number' && typeof vb === 'number') out[k] = va + (vb - va) * t;
    else if (Array.isArray(va) && Array.isArray(vb))
      out[k] = va.map((x: number, i: number) => x + ((vb[i] as number) - x) * t);
    else out[k] = t < 0.5 ? va : vb;
  }
  return out as SurfaceParams;
};
