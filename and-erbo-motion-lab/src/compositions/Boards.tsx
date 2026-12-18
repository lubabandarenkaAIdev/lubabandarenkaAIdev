import React, { useMemo } from 'react';
import { AbsoluteFill } from 'remotion';
import { brand, C } from '../brand/brand.config';
import { Shot } from '../scenes/Shot';
import { Display, Kicker } from '../components/Type';
import { Field } from '../components/Geometry';
import { Palette } from '../components/Editorial';
import { lin } from '../materials/presets';
import { textRelief } from '../materials/relief';

/** Still boards (rendered with scripts/stills.mjs at frame 60). */

export const PaletteBoard: React.FC = () => (
  <AbsoluteFill>
    <Field color={C.ivory} />
    <div style={{ position: 'absolute', left: 120, top: 110 }}>
      <Kicker size={15} color={C.charcoal}>and.erbo — The Art of Becoming — Brand palette (campaign working values)</Kicker>
    </div>
    <Palette at={0} x={120} y={220} w={1680} h={520} />
    <div style={{ position: 'absolute', left: 120, top: 900, width: 1680 }}>
      <Kicker size={13} color={C.charcoal} tracking={0.16} style={{ lineHeight: 2, whiteSpace: 'normal' }}>
        Dominant: Deep Burgundy + Warm Ivory · Shadow tone: Dark Wine · Support: Black, Warm Charcoal, Taupe ·
        Studio document values for reference: Bordeaux #390B0E · Ivory #F2EEE5 · Noir #141414 · Charcoal #55534F · Stone #A49F97
      </Kicker>
    </div>
  </AbsoluteFill>
);

export const DirectionBoard: React.FC = () => {
  const ae = useMemo(() => textRelief('db-ae', [{ text: 'a.e', size: 0.3, x: 0.5, y: 0.47, weight: 400 }], 0.006), []);
  const tile = (x: number, y: number, w: number, h: number, children: React.ReactNode) => (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, overflow: 'hidden' }}>{children}</div>
  );
  return (
    <AbsoluteFill>
      <Field color={C.ivory} />
      {tile(60, 60, 600, 640, <Shot material="silk" dur={120} phase0={1} width={600} height={640} over={{ scale: 4 }} />)}
      {tile(680, 60, 380, 310, <Shot material="lacquer" dur={120} phase0={2} width={380} height={310} over={{ scale: 1.5 }} />)}
      {tile(680, 390, 380, 310, <Shot material="paper" dur={120} width={380} height={310} relief={ae}
        over={{ reliefAmt: -0.035, reliefTint: 0.92, reliefColor: lin(C.burgundy, 1.4) }} />)}
      {tile(1080, 60, 380, 640, <Shot material="silk" dur={120} phase0={4} width={380} height={640} over={{ flatten: 0.6, scale: 5, sweep: 0.5, sweepAmt: 0.25 }} />)}
      <div style={{ position: 'absolute', left: 1500, top: 70, width: 360 }}>
        <Kicker size={13} color={C.charcoal}>Visual direction</Kicker>
        <Display size={64} italic color={C.burgundy} style={{ marginTop: 20, whiteSpace: 'normal' }}>The Art of Becoming</Display>
        <Kicker size={12} color={C.charcoal} tracking={0.14} style={{ marginTop: 28, lineHeight: 2.1, whiteSpace: 'normal' }}>
          Material becomes form. Form becomes expression. Expression becomes identity.
        </Kicker>
        <Kicker size={12} color={C.taupe} tracking={0.14} style={{ marginTop: 28, lineHeight: 2.1, whiteSpace: 'normal' }}>
          Silk · Lacquer · Letterpress paper · Arch · Raking light · Editorial type · Negative space
        </Kicker>
      </div>
      <div style={{ position: 'absolute', left: 60, top: 760, width: 1000 }}>
        <Display size={120} italic color={C.black}>Material. Form.</Display>
        <Display size={120} italic color={C.burgundy}>Expression.</Display>
      </div>
      <div style={{ position: 'absolute', left: 1080, top: 780, width: 780 }}>
        <Kicker size={12} color={C.charcoal} tracking={0.14} style={{ lineHeight: 2.2, whiteSpace: 'normal' }}>
          {'Yes: quiet luxury · old-money colour · editorial restraint · slow, weighted motion · real light on real-feeling materials.\n'}
        </Kicker>
        <Kicker size={12} color={C.taupe} tracking={0.14} style={{ lineHeight: 2.2, whiteSpace: 'normal', marginTop: 10 }}>
          No: neon · chrome spheres · glitch · particle noise · startup gradients · stock motion templates.
        </Kicker>
        <div style={{ marginTop: 40, display: 'flex', alignItems: 'baseline', gap: 30 }}>
          <Display size={54} weight={400} color={C.burgundy}>{brand.name}</Display>
          <Kicker size={11} color={C.charcoal}>{brand.descriptor}</Kicker>
        </div>
      </div>
    </AbsoluteFill>
  );
};
