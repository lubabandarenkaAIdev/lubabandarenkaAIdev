import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { EASE, tween } from '../animation/motion';

/**
 * Transition library. Each wraps the INCOMING layer; place it above the outgoing one.
 * All transitions are masks/opacity only (no glitch, no flashes).
 */

/** Soft diagonal light-wipe — a raking light reveals the next material. */
export const LightWipe: React.FC<{
  at: number;
  dur?: number;
  angle?: number;
  soft?: number; // % softness
  children: React.ReactNode;
}> = ({ at, dur = 24, angle = 105, soft = 18, children }) => {
  const f = useCurrentFrame();
  const p = tween(f, [at, at + dur], [-soft, 100 + soft], EASE.drift);
  const mask = `linear-gradient(${angle}deg, #000 ${p - soft}%, transparent ${p + soft}%)`;
  return <AbsoluteFill style={{ WebkitMaskImage: mask, maskImage: mask }}>{children}</AbsoluteFill>;
};

/** Vertical slit opening from darkness — the "Origin" gesture. */
export const Slit: React.FC<{ at: number; dur?: number; children: React.ReactNode; horizontal?: boolean }> = ({
  at,
  dur = 40,
  children,
  horizontal,
}) => {
  const f = useCurrentFrame();
  const w = tween(f, [at, at + dur], [0, 60], EASE.settle);
  const dir = horizontal ? '180deg' : '90deg';
  const mask = `linear-gradient(${dir}, transparent ${50 - w - 6}%, #000 ${50 - w}%, #000 ${50 + w}%, transparent ${50 + w + 6}%)`;
  return <AbsoluteFill style={{ WebkitMaskImage: mask, maskImage: mask }}>{children}</AbsoluteFill>;
};

/** Dissolve */
export const Dissolve: React.FC<{ at: number; dur?: number; children: React.ReactNode; out?: boolean }> = ({
  at,
  dur = 18,
  children,
  out,
}) => {
  const f = useCurrentFrame();
  const o = tween(f, [at, at + dur], out ? [1, 0] : [0, 1], EASE.drift);
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

/** Iris: circular aperture (soft) from a point. */
export const Iris: React.FC<{ at: number; dur?: number; x?: number; y?: number; children: React.ReactNode }> = ({
  at,
  dur = 30,
  x = 50,
  y = 50,
  children,
}) => {
  const f = useCurrentFrame();
  const r = tween(f, [at, at + dur], [0, 130], EASE.settle);
  const mask = `radial-gradient(circle at ${x}% ${y}%, #000 ${r}%, transparent ${r + 8}%)`;
  return <AbsoluteFill style={{ WebkitMaskImage: mask, maskImage: mask }}>{children}</AbsoluteFill>;
};

/**
 * Material change by raking light — never a colour cross-mix (which goes muddy
 * between burgundy and ivory). The incoming material is revealed along a soft front.
 */
export const MaterialWipe: React.FC<{
  at: number;
  dur: number;
  angle?: number;
  soft?: number;
  from: React.ReactNode;
  to: React.ReactNode;
}> = ({ at, dur, angle = 115, soft = 14, from, to }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      {f < at + dur && <AbsoluteFill>{from}</AbsoluteFill>}
      {f >= at && (
        <LightWipe at={at} dur={dur} angle={angle} soft={soft}>
          {to}
        </LightWipe>
      )}
    </AbsoluteFill>
  );
};
