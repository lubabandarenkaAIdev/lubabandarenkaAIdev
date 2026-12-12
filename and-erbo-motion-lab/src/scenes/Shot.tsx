import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Surface, ReliefSpec } from '../materials/Surface';
import { MATERIALS, MaterialName, SurfaceParams, mixParams } from '../materials/presets';
import { EASE, tween } from '../animation/motion';

/**
 * SHOT — a camera on a material.
 * The universal building block: every film is a sequence of Shots + typography.
 */
export type ShotProps = {
  material: MaterialName | SurfaceParams;
  /** morph to a second material over [from,to] local frames */
  morph?: { to: MaterialName | SurfaceParams; at: number; dur: number; ease?: (t: number) => number };
  dur: number;
  speed?: number; // radians per frame (fold animation)
  phase0?: number;
  zoom?: [number, number];
  pan?: [[number, number], [number, number]];
  rot?: [number, number];
  ease?: (t: number) => number;
  over?: Partial<SurfaceParams> | ((f: number) => Partial<SurfaceParams>);
  relief?: ReliefSpec;
  fadeIn?: number;
  fadeOut?: number;
  width?: number;
  height?: number;
  style?: React.CSSProperties;
};

const resolve = (m: MaterialName | SurfaceParams): SurfaceParams => (typeof m === 'string' ? MATERIALS[m] : m);

export const shotParams = (f: number, p: ShotProps): SurfaceParams => {
  const e = p.ease ?? EASE.drift;
  let m = resolve(p.material);
  if (p.morph) {
    const t = tween(f, [p.morph.at, p.morph.at + p.morph.dur], [0, 1], p.morph.ease ?? EASE.drift);
    m = mixParams(m, resolve(p.morph.to), t);
  }
  const z = p.zoom ? tween(f, [0, p.dur], p.zoom, e) : m.zoom;
  const off: [number, number] = p.pan
    ? [tween(f, [0, p.dur], [p.pan[0][0], p.pan[1][0]], e), tween(f, [0, p.dur], [p.pan[0][1], p.pan[1][1]], e)]
    : m.offset;
  const r = p.rot ? tween(f, [0, p.dur], p.rot, e) : m.rot;
  const extra = typeof p.over === 'function' ? p.over(f) : p.over ?? {};
  let exposure = m.exposure;
  if (p.fadeIn) exposure *= tween(f, [0, p.fadeIn], [0, 1], EASE.drift);
  if (p.fadeOut) exposure *= tween(f, [p.dur - p.fadeOut, p.dur], [1, 0], EASE.drift);
  return {
    ...m,
    phase: (p.phase0 ?? 0) + f * (p.speed ?? 0.012),
    zoom: z,
    offset: off,
    rot: r,
    exposure,
    ...extra,
  };
};

export const Shot: React.FC<ShotProps> = (p) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={p.style}>
      <Surface params={shotParams(f, p)} relief={p.relief} width={p.width} height={p.height} />
    </AbsoluteFill>
  );
};
