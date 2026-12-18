import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { C } from '../brand/brand.config';
import { EASE, tween } from '../animation/motion';

/** Hairline that draws itself. Coordinates in px. */
export const Hairline: React.FC<{
  x1: number; y1: number; x2: number; y2: number;
  at: number; dur?: number; color?: string; opacity?: number; width?: number;
}> = ({ x1, y1, x2, y2, at, dur = 30, color = C.ivory, opacity = 0.35, width = 1 }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const t = tween(f, [at, at + dur], [0, 1], EASE.settle);
  const len = Math.hypot(x2 - x1, y2 - y1);
  return (
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
      <line
        x1={x1} y1={y1} x2={x2} y2={y2}
        stroke={color} strokeOpacity={opacity} strokeWidth={width}
        strokeDasharray={len} strokeDashoffset={len * (1 - t)}
      />
    </svg>
  );
};

/** Architectural arch path (round-top window). */
export const archPath = (x: number, y: number, w: number, h: number) => {
  const r = w / 2;
  return `M ${x} ${y + h} L ${x} ${y + r} A ${r} ${r} 0 0 1 ${x + w} ${y + r} L ${x + w} ${y + h} Z`;
};

/**
 * Arch window: children are visible only inside an arch that grows from its base.
 * `grow` 0..1 controls the rise.
 */
export const ArchWindow: React.FC<{
  x: number; y: number; w: number; h: number; grow: number; children: React.ReactNode;
  outline?: boolean; outlineColor?: string;
}> = ({ x, y, w, h, grow, children, outline, outlineColor = C.ivory }) => {
  const gh = Math.max(h * grow, 0.001);
  const gy = y + h - gh;
  const effW = Math.min(w, gh * 2);
  const ex = x + (w - effW) / 2;
  const d = archPath(ex, gy, effW, gh);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `path('${d}')` }}>{children}</AbsoluteFill>
      {outline && (
        <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
          <path d={archPath(x - 14, y - 14, w + 28, h + 28)} fill="none" stroke={outlineColor} strokeOpacity={0.3 * grow} strokeWidth={1} />
        </svg>
      )}
    </AbsoluteFill>
  );
};

/** Corner registration marks — a quiet editorial frame. */
export const Registration: React.FC<{ inset: number; at: number; color?: string; size?: number }> = ({
  inset, at, color = C.ivory, size = 22,
}) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const o = tween(f, [at, at + 20], [0, 0.5], EASE.drift);
  const pts: [number, number, number, number][] = [
    [inset, inset, 1, 1], [W - inset, inset, -1, 1], [inset, H - inset, 1, -1], [W - inset, H - inset, -1, -1],
  ];
  return (
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0, opacity: o }}>
      {pts.map(([x, y, sx, sy], i) => (
        <path key={i} d={`M ${x} ${y + sy * size} L ${x} ${y} L ${x + sx * size} ${y}`} stroke={color} fill="none" strokeWidth={1} />
      ))}
    </svg>
  );
};

/** Flat colour field with deterministic grain (DOM scenes without a shader). */
export const Field: React.FC<{ color: string; grain?: number; seed?: number }> = ({ color, grain = 0.06, seed = 0 }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: color }}>
      <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: grain, mixBlendMode: 'overlay' }}>
        <filter id={`g${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={(Math.floor(f / 2) % 97) + seed} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#g${seed})`} />
      </svg>
    </AbsoluteFill>
  );
};
