import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { C } from '../brand/brand.config';
import { Shot } from '../scenes/Shot';
import { Display, Kicker, Reveal, Stagger } from '../components/Type';
import { Field, Hairline } from '../components/Geometry';
import { BrandMark } from '../components/BrandMark';
import { MaterialWipe } from '../transitions';
import { EASE, tween } from '../animation/motion';
import { lin } from '../materials/presets';
import { brandRelief, textRelief } from '../materials/relief';
import { markRelief } from '../components/BrandMark';

/**
 * PHASE 02 — VISUAL TESTS (decision record in docs/CREATIVE_DIRECTION.md)
 * A. Material & Sculpture   B. Editorial Typography   C. Identity Transformation
 * plus the logo animation study (four reveal treatments side by side).
 */
export const STUDY_FRAMES = 120;

const Label: React.FC<{ t: string; dark?: boolean }> = ({ t, dark }) => (
  <div style={{ position: 'absolute', left: 60, bottom: 50 }}>
    <Kicker size={14} color={dark ? C.charcoal : C.ivory} style={{ opacity: 0.8 }}>{t}</Kicker>
  </div>
);

export const StudyA: React.FC = () => (
  <AbsoluteFill style={{ background: C.black }}>
    {(['silk', 'lacquer', 'silk'] as const).map((m, i) => (
      <div key={i} style={{ position: 'absolute', left: i * 640, top: 0, width: 640, height: 1080, overflow: 'hidden' }}>
        <Shot material={m} dur={STUDY_FRAMES} speed={0.03} phase0={i * 2} zoom={[1.3, 1.1]} width={640} height={1080}
          over={i === 2 ? { flatten: 0.55, scale: 5, sweep: 0.5, sweepAmt: 0.2 } : { scale: m === 'silk' ? 3.8 : 1.5 }} />
      </div>
    ))}
    <Label t="Test A — Material & Sculpture: silk folds · lacquer · settled silk plane" />
  </AbsoluteFill>
);

export const StudyB: React.FC = () => (
  <AbsoluteFill>
    <Field color={C.ivory} />
    <div style={{ position: 'absolute', left: 120, top: 180 }}>
      <Reveal at={4} dur={26}><Kicker size={16} color={C.charcoal}>The Art of Becoming</Kicker></Reveal>
    </div>
    <div style={{ position: 'absolute', left: 110, top: 260 }}>
      <Reveal at={10} dur={32}><Display size={230} italic color={C.burgundy}>Material.</Display></Reveal>
      <Reveal at={22} dur={32}><Display size={230} italic color={C.black}>Form.</Display></Reveal>
      <Reveal at={34} dur={32}><Display size={230} italic color={C.charcoal}>Expression.</Display></Reveal>
    </div>
    <Hairline x1={1300} y1={260} x2={1300} y2={900} at={20} color={C.charcoal} />
    <div style={{ position: 'absolute', left: 1340, top: 270, width: 440 }}>
      <Reveal at={40} dur={26}><Kicker size={14} color={C.charcoal} style={{ lineHeight: 2 }}>{'Creative Direction\nVisual Content\nBrand Design\nCreative Production\nWeb Design & Development'}</Kicker></Reveal>
    </div>
    <Label t="Test B — Editorial Typography: type only, flat ivory field" dark />
  </AbsoluteFill>
);

export const StudyC: React.FC = () => {
  const r = useMemo(() => brandRelief('st-c', 'monogram', 0.3, 0.5, 0.47, 0.006), []);
  return (
    <AbsoluteFill>
      <MaterialWipe at={60} dur={26} angle={110}
        from={<Shot material="silk" dur={STUDY_FRAMES} speed={0.03} zoom={[1.4, 1.2]} relief={r}
          over={(f) => ({ reliefAmt: tween(f, [6, 30], [0, 0.085], EASE.editorial), flatten: tween(f, [6, 40], [0, 0.4]) })} />}
        to={<Shot material="paper" dur={STUDY_FRAMES} speed={0.004} relief={r}
          over={{ reliefAmt: -0.035, reliefTint: 0.92, reliefColor: lin(C.burgundy, 1.4) }} />} />
      <Label t="Test C — Identity Transformation: the mark rises from silk, then is pressed into paper" />
    </AbsoluteFill>
  );
};

/** Logo animation study: four reveal treatments of the mark. */
export const LogoStudy: React.FC = () => {
  const f = useCurrentFrame();
  const word = useMemo(() => brandRelief('ls-w', 'wordmark', 0.1, 0.5, 0.5, 0.0035), []);
  const cell = (i: number) => ({ position: 'absolute' as const, left: (i % 2) * 960, top: Math.floor(i / 2) * 540, width: 960, height: 540, overflow: 'hidden' as const });
  const markT = tween(f, [10, 56], [0, 1], EASE.settle);
  return (
    <AbsoluteFill style={{ background: C.black }}>
      <div style={cell(0)}>
        <Shot material="paper" dur={STUDY_FRAMES} speed={0.004} width={960} height={540} relief={word}
          over={(fr) => ({ reliefAmt: tween(fr, [10, 50], [0, -0.03]), reliefTint: tween(fr, [16, 60], [0, 0.92]), reliefColor: lin(C.burgundy, 1.4),
            sweep: tween(fr, [0, 90], [-0.6, 1.6]), sweepAmt: 0.22 })} />
        <Label t="1 · Letterpress (paper)" dark />
      </div>
      <div style={cell(1)}>
        <Shot material="silk" dur={STUDY_FRAMES} speed={0.03} width={960} height={540} relief={word}
          over={(fr) => ({ reliefAmt: tween(fr, [10, 40], [0, 0.08], EASE.editorial), flatten: 0.35 })} />
        <Label t="2 · Rising from silk" />
      </div>
      <div style={cell(2)}>
        <Shot material="silk" dur={STUDY_FRAMES} speed={0.01} width={960} height={540} over={{ exposure: 0.5, vignette: 0.9, flatten: 0.3 }} />
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ opacity: markT, filter: `blur(${(1 - markT) * 8}px)`, transform: `scale(${1.04 - 0.04 * markT})` }}>
            <BrandMark variant="wordmark" height={52} />
          </div>
        </AbsoluteFill>
        <Label t="3 · Calm ivory on dark silk" />
      </div>
      <div style={cell(3)}>
        <Field color={C.ivory} />
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ fontFamily: 'Cormorant Garamond', fontSize: 120, color: C.burgundy }}>
            <Stagger text="a.e" at={10} step={6} dur={26} render={(ch) => ch} />
          </div>
        </AbsoluteFill>
        <Label t="4 · Monogram stagger (flat)" dark />
      </div>
    </AbsoluteFill>
  );
};

export const Studies = { StudyA, StudyB, StudyC, LogoStudy };
