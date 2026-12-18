import React from 'react';
import { useCurrentFrame } from 'remotion';
import { brand, C } from '../brand/brand.config';
import { EASE, tween } from '../animation/motion';

/** Display serif — Cormorant Garamond. Sizes in px at composition resolution. */
export const Display: React.FC<{
  children: React.ReactNode;
  size: number;
  italic?: boolean;
  weight?: number;
  color?: string;
  tracking?: number; // em
  style?: React.CSSProperties;
  lineHeight?: number;
}> = ({ children, size, italic, weight = 300, color = C.ivory, tracking = -0.01, style, lineHeight = 0.92 }) => (
  <div
    style={{
      fontFamily: `"${brand.fonts.display}", serif`,
      fontSize: size,
      fontStyle: italic ? 'italic' : 'normal',
      fontWeight: weight,
      color,
      letterSpacing: `${tracking}em`,
      lineHeight,
      fontFeatureSettings: '"liga" 1, "kern" 1',
      whiteSpace: 'pre',
      ...style,
    }}
  >
    {children}
  </div>
);

/** Small uppercase sans label — Inter. */
export const Kicker: React.FC<{
  children: React.ReactNode;
  size?: number;
  color?: string;
  tracking?: number;
  weight?: number;
  style?: React.CSSProperties;
}> = ({ children, size = 16, color = C.ivory, tracking = 0.28, weight = 400, style }) => (
  <div
    style={{
      fontFamily: `"${brand.fonts.sans}", sans-serif`,
      fontSize: size,
      fontWeight: weight,
      textTransform: 'uppercase',
      letterSpacing: `${tracking}em`,
      color,
      whiteSpace: 'pre',
      ...style,
    }}
  >
    {children}
  </div>
);

/**
 * Line reveal: text rises out of a mask, with a slight de-blur.
 * `at` = start frame (local), `dur` = frames.
 */
export const Reveal: React.FC<{
  at: number;
  dur?: number;
  out?: number; // frame to start exit
  outDur?: number;
  children: React.ReactNode;
  distance?: number; // em of travel
  blur?: number;
  style?: React.CSSProperties;
}> = ({ at, dur = 28, out, outDur = 16, children, distance = 0.6, blur = 6, style }) => {
  const f = useCurrentFrame();
  const t = tween(f, [at, at + dur], [0, 1], EASE.editorial);
  const o = out !== undefined ? tween(f, [out, out + outDur], [0, 1], EASE.gather) : 0;
  const y = (1 - t) * distance * 100 - o * distance * 40;
  const op = Math.min(tween(f, [at, at + dur * 0.6], [0, 1], EASE.drift), 1 - o);
  return (
    <div style={{ overflow: 'hidden', paddingBottom: '0.08em', ...style }}>
      <div
        style={{
          transform: `translateY(${y}%)`,
          opacity: op,
          filter: blur ? `blur(${(1 - t) * blur + o * blur}px)` : undefined,
        }}
      >
        {children}
      </div>
    </div>
  );
};

/** Letter-by-letter fade with stagger (for short words / monogram). */
export const Stagger: React.FC<{
  text: string;
  at: number;
  step?: number;
  dur?: number;
  render: (ch: string, i: number) => React.ReactNode;
}> = ({ text, at, step = 2, dur = 22, render }) => {
  const f = useCurrentFrame();
  return (
    <span style={{ display: 'inline-flex' }}>
      {text.split('').map((ch, i) => {
        const t = tween(f, [at + i * step, at + i * step + dur], [0, 1], EASE.settle);
        return (
          <span key={i} style={{ opacity: t, transform: `translateY(${(1 - t) * 0.25}em)`, filter: `blur(${(1 - t) * 4}px)` }}>
            {render(ch === ' ' ? ' ' : ch, i)}
          </span>
        );
      })}
    </span>
  );
};
