import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { EASE, tween } from './motion';

/** Slow camera push on flat (DOM) compositions: keeps typographic holds alive. */
export const Drift: React.FC<{ dur: number; from?: number; to?: number; x?: number; children: React.ReactNode }> = ({
  dur, from = 1, to = 1.025, x = 0, children,
}) => {
  const f = useCurrentFrame();
  const s = tween(f, [0, dur], [from, to], EASE.drift);
  const tx = tween(f, [0, dur], [0, x], EASE.drift);
  return <AbsoluteFill style={{ transform: `translateX(${tx}px) scale(${s})` }}>{children}</AbsoluteFill>;
};
