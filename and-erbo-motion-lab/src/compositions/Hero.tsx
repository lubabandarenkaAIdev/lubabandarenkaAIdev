import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { Surface } from '../materials/Surface';
import { MATERIALS } from '../materials/presets';
import { C } from '../brand/brand.config';

/**
 * VIDEO 01 — WEBSITE HERO LOOP
 * Pure material, no text (the site carries EN/PL copy).
 * Every animated value is a periodic function of w = 2π·frame/duration,
 * so frame N ≡ frame 0: a mathematically seamless loop.
 *
 * Narrative inside 10 s: the silk breathes, partially settles toward a plane
 * ("material becomes form"), a single raking light crosses it, then it folds again.
 */
export const HERO_FRAMES = 300;

export const Hero: React.FC<{ orientation: 'desktop' | 'mobile' }> = ({ orientation }) => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const w = (f / durationInFrames) * Math.PI * 2;
  const mobile = orientation === 'mobile';

  // smooth periodic 0..1 bump centred mid-loop
  const mid = (1 - Math.cos(w)) / 2;
  // light sweep: travels once per loop, invisible at the seam
  const sweep = -0.9 + (f / durationInFrames) * 2.8;

  const params = {
    ...MATERIALS.silk,
    phase: w,
    seed: mobile ? 1.7 : 0.0,
    scale: mobile ? 4.6 : 2.9,
    zoom: 1.06 + 0.025 * Math.sin(w),
    offset: [0.06 * Math.sin(w) + (mobile ? 0.55 : 0), 0.04 * Math.cos(w) + (mobile ? 0.2 : 0)] as [number, number],
    rot: mobile ? 0.32 + 0.03 * Math.sin(w) : 0.12 + 0.02 * Math.sin(w),
    flatten: 0.06 + (mobile ? 0.12 : 0.32) * mid,
    lightDir: [-0.55 + 0.12 * Math.sin(w), 0.65 + 0.08 * Math.cos(w)] as [number, number],
    sweep,
    sweepAmt: 0.14,
    exposure: 0.92,
    vignette: 0.6,
    darkSide: mobile ? 0 : -1,
    darkTop: mobile ? 0.35 : 0,
    grain: 0.01,
    grainHold: 0, // static grain: zero temporal noise -> small, clean web encodes
  };

  return (
    <AbsoluteFill style={{ background: C.wine }}>
      <Surface params={params} />
    </AbsoluteFill>
  );
};
