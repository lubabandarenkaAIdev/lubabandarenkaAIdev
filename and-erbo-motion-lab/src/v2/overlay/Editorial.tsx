import React from 'react';
import { brand } from '../../brand/brand.config';
import { EASE, tween } from '../../animation/motion';

/**
 * V2 editorial layer. Every element carries information about the image it sits on
 * (plate numbers, material and light notes, chapter, measured dimensions, focus marks),
 * the way a fashion or architecture monograph annotates its plates.
 * All positions are in px of the composition; `px`/`py` add parallax offsets driven by the camera.
 */
const C = brand.colors;
const sans = `"${brand.fonts.sans}", sans-serif`;
const serif = `"${brand.fonts.display}", serif`;

type P = { f: number; at: number; out?: number; px?: number; py?: number; color?: string };

const fadeOut = (f: number, out?: number, dur = 12) => (out === undefined ? 1 : tween(f, [out, out + dur], [1, 0], EASE.gather));

/** Mask-revealed line of small caps: rises out of a slot, tracking settles. */
export const Line: React.FC<P & { text: string; size?: number; tracking?: number; weight?: number; serifFace?: boolean; italic?: boolean; delay?: number }> = ({
  f, at, out, text, size = 13, tracking = 0.22, weight = 400, color = C.ivory, serifFace = false, italic = false, delay = 0,
}) => {
  const t = tween(f, [at + delay, at + delay + 22], [0, 1], EASE.editorial);
  return (
    <div style={{ overflow: 'hidden', lineHeight: 1.35, paddingBottom: 2 }}>
      <div style={{
        transform: `translateY(${(1 - t) * 110}%)`,
        opacity: fadeOut(f, out) * (0.3 + 0.7 * t),
        fontFamily: serifFace ? serif : sans, fontSize: size, fontWeight: weight, fontStyle: italic ? 'italic' : 'normal',
        letterSpacing: `${tracking + (1 - t) * 0.12}em`, textTransform: serifFace ? 'none' : 'uppercase', color, whiteSpace: 'nowrap',
      }}>{text}</div>
    </div>
  );
};

/** Plate caption block with a drawn hairline rule above it. */
export const Caption: React.FC<P & { x: number; y: number; lines: string[]; align?: 'left' | 'right'; size?: number; width?: number; ruleColor?: string }> = ({
  f, at, out, x, y, lines, align = 'left', size = 12, width = 220, color = C.ivory, ruleColor, px = 0, py = 0,
}) => {
  const r = tween(f, [at, at + 28], [0, 1], EASE.editorial);
  return (
    <div style={{ position: 'absolute', left: align === 'left' ? x + px : undefined, right: align === 'right' ? x - px : undefined, top: y + py, textAlign: align }}>
      <div style={{ height: 1, width: width * r, background: ruleColor ?? color, opacity: 0.55 * fadeOut(f, out), marginBottom: 10, marginLeft: align === 'right' ? 'auto' : 0 }} />
      {lines.map((l, i) => (
        <Line key={i} f={f} at={at + 6} delay={i * 4} out={out} text={l} size={i === 0 ? size : size - 1}
          tracking={i === 0 ? 0.24 : 0.16} color={color} weight={i === 0 ? 500 : 400} />
      ))}
    </div>
  );
};

/** Running header + chapter progress rule (top) — orientation inside the film. */
export const Folio: React.FC<{ f: number; w: number; chapter: string; index: number; total: number; color?: string; top?: number; side?: number; progress: number; at?: number }> = ({
  f, w, chapter, index, total, color = C.ivory, top = 56, side = 72, progress, at = 0,
}) => {
  const o = tween(f, [at, at + 20], [0, 1]);
  const n = (k: number) => String(k).padStart(2, '0');
  return (
    <div style={{ position: 'absolute', left: side, right: side, top, opacity: o * 0.85, color, fontFamily: sans, fontSize: 11, letterSpacing: '0.24em', textTransform: 'uppercase' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span style={{ fontFamily: serif, fontSize: 17, letterSpacing: '0.02em', textTransform: 'none' }}>{brand.name}</span>
        <span>{chapter}</span>
        <span>{n(index)} / {n(total)}</span>
      </div>
      <div style={{ position: 'relative', height: 1, marginTop: 12, background: `${color}33`, width: w - side * 2 }}>
        <div style={{ position: 'absolute', left: 0, top: 0, height: 1, width: `${Math.min(1, progress) * 100}%`, background: color }} />
      </div>
    </div>
  );
};

/** Architectural dimension line: ticks + measured label, drawn from the centre out. */
export const Dimension: React.FC<P & { x1: number; y1: number; x2: number; y2: number; label: string; size?: number }> = ({
  f, at, out, x1, y1, x2, y2, label, color = C.ivory, size = 11, px = 0, py = 0,
}) => {
  const t = tween(f, [at, at + 26], [0, 1], EASE.editorial);
  const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
  const ax = cx + (x1 - cx) * t, ay = cy + (y1 - cy) * t, bx = cx + (x2 - cx) * t, by = cy + (y2 - cy) * t;
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const nx = -Math.sin(ang) * 7, ny = Math.cos(ang) * 7;
  const o = fadeOut(f, out) * 0.8;
  return (
    <>
      <svg style={{ position: 'absolute', left: px, top: py, overflow: 'visible', opacity: o }} width={1} height={1}>
        <line x1={ax} y1={ay} x2={bx} y2={by} stroke={color} strokeWidth={1} />
        {t > 0.98 && <>
          <line x1={x1 - nx} y1={y1 - ny} x2={x1 + nx} y2={y1 + ny} stroke={color} strokeWidth={1} />
          <line x1={x2 - nx} y1={y2 - ny} x2={x2 + nx} y2={y2 + ny} stroke={color} strokeWidth={1} />
        </>}
      </svg>
      <div style={{ position: 'absolute', left: cx + px - 200, width: 400, top: cy + py + 10, textAlign: 'center', opacity: o * tween(f, [at + 14, at + 30], [0, 1]), color, fontFamily: sans, fontSize: size, letterSpacing: '0.2em' }}>{label}</div>
    </>
  );
};

/** Camera focus brackets: show where the lens is focusing during a rack focus. */
export const FocusMark: React.FC<P & { x: number; y: number; size?: number }> = ({ f, at, out, x, y, size = 46, color = C.ivory, px = 0, py = 0 }) => {
  const t = tween(f, [at, at + 14], [0, 1], EASE.editorial);
  const s = size * (1.5 - 0.5 * t), l = 10;
  const o = t * fadeOut(f, out, 10) * 0.75;
  const c = (dx: number, dy: number) => (
    <path d={`M ${dx * s} ${dy * (s - l)} L ${dx * s} ${dy * s} L ${dx * (s - l)} ${dy * s}`} stroke={color} strokeWidth={1} fill="none" />
  );
  return (
    <svg style={{ position: 'absolute', left: x + px, top: y + py, overflow: 'visible', opacity: o }} width={1} height={1}>
      {c(-1, -1)}{c(1, -1)}{c(-1, 1)}{c(1, 1)}
      <circle r={1.6} fill={color} />
    </svg>
  );
};

/**
 * Kinetic display type: each letter rises out of its own slot with blur and settles,
 * tracking tightens; exits by letting letters fall back in reverse order.
 */
export const Kinetic: React.FC<P & {
  text: string; x: number; y: number; size: number; italic?: boolean; weight?: number; align?: 'left' | 'center' | 'right';
  tracking?: number; stagger?: number; dur?: number; skew?: number;
}> = ({ f, at, out, text, x, y, size, italic = false, weight = 400, color = C.ivory, align = 'left', tracking = -0.01, stagger = 2, dur = 26, px = 0, py = 0, skew = 0 }) => {
  const chars = [...text];
  const anchor = align === 'center' ? '-50%' : align === 'right' ? '-100%' : '0';
  return (
    <div style={{ position: 'absolute', left: x + px, top: y + py, transform: `translate(${anchor}, -50%) skewX(${skew}deg)`, whiteSpace: 'nowrap',
      fontFamily: serif, fontSize: size, fontStyle: italic ? 'italic' : 'normal', fontWeight: weight, color, lineHeight: 1.1 }}>
      {chars.map((c, i) => {
        const tin = tween(f, [at + i * stagger, at + i * stagger + dur], [0, 1], EASE.settle);
        const tout = out === undefined ? 0 : tween(f, [out + (chars.length - i) * 1.2, out + (chars.length - i) * 1.2 + 16], [0, 1], EASE.gather);
        const v = tin * (1 - tout);
        return (
          <span key={i} style={{ display: 'inline-block', overflow: 'hidden', verticalAlign: 'top', paddingBottom: '0.08em', paddingRight: italic ? '0.04em' : 0 }}>
            <span style={{
              display: 'inline-block', transform: `translateY(${(1 - tin) * 105 - tout * 105}%) rotate(${(1 - tin) * 4}deg)`,
              filter: `blur(${(1 - v) * 6}px)`, opacity: 0.2 + 0.8 * v, letterSpacing: `${tracking + (1 - tin) * 0.08}em`,
            }}>{c === ' ' ? ' ' : c}</span>
          </span>
        );
      })}
    </div>
  );
};

/** Hairline grid that draws itself (the "digital" register of the studio). */
export const Grid: React.FC<P & { w: number; h: number; cols: number; rows: number; opacity?: number }> = ({ f, at, out, w, h, cols, rows, color = C.ivory, opacity = 0.18, px = 0, py = 0 }) => {
  const lines: React.ReactNode[] = [];
  for (let i = 1; i < cols; i++) {
    const t = tween(f, [at + i * 2, at + i * 2 + 30], [0, 1], EASE.editorial);
    lines.push(<line key={'c' + i} x1={(w / cols) * i} y1={0} x2={(w / cols) * i} y2={h * t} stroke={color} strokeWidth={1} />);
  }
  for (let j = 1; j < rows; j++) {
    const t = tween(f, [at + j * 2 + 6, at + j * 2 + 36], [0, 1], EASE.editorial);
    lines.push(<line key={'r' + j} x1={0} y1={(h / rows) * j} x2={w * t} y2={(h / rows) * j} stroke={color} strokeWidth={1} />);
  }
  return <svg style={{ position: 'absolute', left: px, top: py, opacity: opacity * fadeOut(f, out, 20) }} width={w} height={h}>{lines}</svg>;
};

/** Small index number in serif (plate / chapter numerals). */
export const Numeral: React.FC<P & { n: string; x: number; y: number; size?: number }> = ({ f, at, out, n, x, y, size = 120, color = C.ivory, px = 0, py = 0 }) => (
  <div style={{ position: 'absolute', left: x + px, top: y + py, opacity: 0.9 }}>
    <Kinetic f={f} at={at} out={out} text={n} x={0} y={0} size={size} italic color={color} stagger={4} />
  </div>
);
