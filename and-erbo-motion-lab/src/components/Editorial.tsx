import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { brand, C } from '../brand/brand.config';
import { EASE, tween } from '../animation/motion';
import { Display, Kicker } from './Type';
import { Shot } from '../scenes/Shot';
import { SURFACE_FRAG } from '../shaders/surface.frag';

/** Chapter label: "01 — Concept" with a short rule. */
export const ChapterLabel: React.FC<{ n: string; title: string; at?: number; color?: string; x?: number; y?: number }> = ({
  n, title, at = 4, color = C.ivory, x = 120, y = 110,
}) => {
  const f = useCurrentFrame();
  const t = tween(f, [at, at + 24], [0, 1], EASE.settle);
  return (
    <div style={{ position: 'absolute', left: x, top: y, display: 'flex', alignItems: 'center', gap: 22, opacity: t }}>
      <Kicker size={15} color={color}>{n}</Kicker>
      <div style={{ width: 60 * t, height: 1, background: color, opacity: 0.5 }} />
      <Kicker size={15} color={color}>{title}</Kicker>
    </div>
  );
};

/** Animated palette swatches. */
export const Palette: React.FC<{ at: number; x: number; y: number; w: number; h: number; labels?: boolean; dark?: boolean }> = ({
  at, x, y, w, h, labels = true, dark,
}) => {
  const f = useCurrentFrame();
  const items: [string, string][] = [
    ['Deep Burgundy', C.burgundy], ['Dark Wine', C.wine], ['Warm Ivory', C.ivory],
    ['Black', C.black], ['Warm Charcoal', C.charcoal], ['Taupe', C.taupe],
  ];
  const gap = 14;
  const sw = (w - gap * (items.length - 1)) / items.length;
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h + (labels ? 70 : 0) }}>
      {items.map(([name, hex], i) => {
        const t = tween(f, [at + i * 4, at + i * 4 + 30], [0, 1], EASE.settle);
        return (
          <div key={name} style={{ position: 'absolute', left: i * (sw + gap), top: 0, width: sw }}>
            <div style={{ height: h, background: hex, transformOrigin: 'bottom', transform: `scaleY(${t})`,
              outline: hex === C.ivory ? `1px solid ${C.taupe}55` : undefined }} />
            {labels && (
              <div style={{ marginTop: 16, opacity: t }}>
                <Kicker size={12} color={dark ? C.ivory : C.charcoal} tracking={0.18}>{name}</Kicker>
                <Kicker size={12} color={dark ? C.taupe : C.taupe} tracking={0.18} style={{ marginTop: 6 }}>{hex.toUpperCase()}</Kicker>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

/** Motion study: the brand easing curve drawn, with a travelling point. */
export const CurveStudy: React.FC<{ at: number; x: number; y: number; size: number; color?: string }> = ({
  at, x, y, size, color = C.charcoal,
}) => {
  const f = useCurrentFrame();
  const draw = tween(f, [at, at + 40], [0, 1], EASE.drift);
  const pts: string[] = [];
  const N = 80;
  for (let i = 0; i <= N * draw; i++) {
    const t = i / N;
    pts.push(`${x + t * size},${y + size - EASE.settle(t) * size}`);
  }
  const p = ((f - at - 30) % 50 + 50) % 50 / 50;
  const show = f > at + 30;
  return (
    <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
      <rect x={x} y={y} width={size} height={size} fill="none" stroke={color} strokeOpacity={0.25 * draw} />
      <line x1={x} y1={y + size} x2={x + size} y2={y} stroke={color} strokeOpacity={0.15 * draw} strokeDasharray="4 6" />
      <polyline points={pts.join(' ')} fill="none" stroke={C.burgundy} strokeWidth={2} />
      {show && <circle cx={x + p * size} cy={y + size - EASE.settle(p) * size} r={6} fill={C.burgundy} />}
      {show && <circle cx={x + size + 40} cy={y + size - EASE.settle(p) * size} r={10} fill={C.burgundy} fillOpacity={0.85} />}
    </svg>
  );
};

/** Minimal browser frame with live content. */
export const BrowserFrame: React.FC<{ x: number; y: number; w: number; h: number; children: React.ReactNode; t: number }> = ({
  x, y, w, h, children, t,
}) => (
  <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, opacity: t,
    transform: `translateY(${(1 - t) * 40}px)`, boxShadow: '0 40px 90px rgba(20,4,6,0.28)', background: C.wine, overflow: 'hidden', borderRadius: 6 }}>
    <div style={{ height: 34, background: '#E9E5DC', display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 14 }}>
      {[0, 1, 2].map((i) => <div key={i} style={{ width: 9, height: 9, borderRadius: 5, background: C.taupe, opacity: 0.6 }} />)}
    </div>
    <div style={{ position: 'absolute', top: 34, left: 0, width: w, height: h - 34, overflow: 'hidden' }}>{children}</div>
  </div>
);

/** A schematic of the studio's own homepage hero using the campaign film (not a client project). */
export const SiteMock: React.FC<{ w: number; h: number; mobile?: boolean; dur: number }> = ({ w, h, mobile, dur }) => (
  <AbsoluteFill>
    <Shot material="silk" dur={dur} speed={0.02} width={w} height={h} zoom={[1.1, 1.05]}
      over={{ scale: mobile ? 4.4 : 2.9, rot: mobile ? 0.32 : 0.12, darkSide: mobile ? 0 : -1, darkTop: mobile ? 0.35 : 0, exposure: 0.92 }} />
    <div style={{ position: 'absolute', left: mobile ? 22 : 48, right: mobile ? 22 : 48, top: mobile ? 22 : 28, display: 'flex', justifyContent: 'space-between' }}>
      <Display size={mobile ? 20 : 26} weight={400} color={C.ivory}>{brand.name}</Display>
      {!mobile && (
        <div style={{ display: 'flex', gap: 34 }}>
          {['Work', 'Studio', 'Contact'].map((s) => <Kicker key={s} size={11} color={C.ivory}>{s}</Kicker>)}
        </div>
      )}
    </div>
    <div style={{ position: 'absolute', left: mobile ? 22 : 48, bottom: mobile ? 70 : 64 }}>
      <Display size={mobile ? 40 : 66} italic color={C.ivory}>{mobile ? 'Where ideas\ntake form.' : 'Where ideas take form.'}</Display>
      <Kicker size={mobile ? 9 : 11} color={C.ivory} style={{ marginTop: 16, opacity: 0.75 }}>{brand.descriptor}</Kicker>
    </div>
  </AbsoluteFill>
);

/** Real shader source of this project, scrolling — "creative technology". */
export const CodePanel: React.FC<{ x: number; y: number; w: number; h: number; at: number; color?: string }> = ({
  x, y, w, h, at, color = C.ivory,
}) => {
  const f = useCurrentFrame();
  const lines = SURFACE_FRAG.split('\n').filter((l) => l.trim() && !l.trim().startsWith('//')).slice(30, 110);
  const scroll = Math.max(0, f - at) * 1.4;
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, overflow: 'hidden',
      WebkitMaskImage: 'linear-gradient(180deg, transparent, #000 18%, #000 82%, transparent)' }}>
      <div style={{ transform: `translateY(${-scroll}px)` }}>
        {lines.map((l, i) => (
          <div key={i} style={{ fontFamily: `"${brand.fonts.sans}", sans-serif`, fontWeight: 300, fontSize: 17, lineHeight: '30px',
            color, opacity: tween(f, [at + i * 0.6, at + i * 0.6 + 12], [0, 0.55]), whiteSpace: 'pre', fontFeatureSettings: '"tnum" 1' }}>
            {l}
          </div>
        ))}
      </div>
    </div>
  );
};

/** Typographic specimen. */
export const TypeSpecimen: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const t = (d: number) => tween(f, [at + d, at + d + 30], [0, 1], EASE.settle);
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 150, top: 210, opacity: t(0), transform: `translateY(${(1 - t(0)) * 30}px)` }}>
        <Display size={560} weight={300} color={C.burgundy} lineHeight={1}>Aa</Display>
      </div>
      <div style={{ position: 'absolute', left: 1000, top: 300, width: 780 }}>
        <div style={{ opacity: t(8) }}>
          <Kicker size={14} color={C.taupe}>Display</Kicker>
          <Display size={64} weight={400} color={C.black} style={{ marginTop: 14 }}>Cormorant Garamond</Display>
          <Display size={40} italic color={C.charcoal} style={{ marginTop: 12 }}>Light · Regular · Italic</Display>
        </div>
        <div style={{ opacity: t(20), marginTop: 70 }}>
          <Kicker size={14} color={C.taupe}>Text & system</Kicker>
          <div style={{ fontFamily: `"${brand.fonts.sans}"`, fontSize: 40, fontWeight: 400, color: C.black, marginTop: 14 }}>Inter</div>
          <Kicker size={15} color={C.charcoal} style={{ marginTop: 14 }}>Independent Creative & Digital Studio</Kicker>
        </div>
        <div style={{ opacity: t(34), marginTop: 70 }}>
          <Display size={54} italic color={C.burgundy}>Where ideas take form.</Display>
        </div>
      </div>
    </AbsoluteFill>
  );
};
