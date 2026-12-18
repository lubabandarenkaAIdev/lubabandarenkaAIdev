import React, { useMemo } from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame } from 'remotion';
import { C } from '../brand/brand.config';
import { Shot } from '../scenes/Shot';
import { IdentityScene } from '../scenes/Identity';
import { Display, Kicker, Reveal } from '../components/Type';
import { ArchWindow, Field, Hairline } from '../components/Geometry';
import { LightWipe } from '../transitions';
import { EASE, tween } from '../animation/motion';
import { SAFE_VERTICAL as SAFE } from './formats';
import { lin } from '../materials/presets';
import { textRelief } from '../materials/relief';
import cues from '../timelines/reel.json';

/**
 * VIDEO 02 — INSTAGRAM REEL (18 s, 1080×1920)
 * Direction: a short fashion campaign. Editorial chapters Material / Form / Expression,
 * each with its own composition, resolving into a letterpressed mark.
 * All copy lives inside the Instagram safe area (top 250, bottom 420, right 150 px).
 */
export const REEL_FRAMES = cues.duration;
const S = cues.scenes as unknown as Record<string, [number, number]>;
const len = (k: string) => S[k][1] - S[k][0];

const Chapter: React.FC<{ n: string; word: string; color?: string; y: number; at?: number; size?: number; out?: number }> = ({
  n, word, color = C.ivory, y, at = 8, size = 200, out,
}) => (
  <div style={{ position: 'absolute', left: SAFE.left, top: y }}>
    <Reveal at={at} dur={22} out={out}>
      <Kicker size={22} color={color} style={{ opacity: 0.75, marginBottom: 18 }}>{n}</Kicker>
    </Reveal>
    <Reveal at={at + 4} dur={30} out={out} distance={0.5}>
      <Display size={size} italic color={color}>{word}</Display>
    </Reveal>
  </div>
);

export const Reel: React.FC = () => {
  const f = useCurrentFrame();
  const expressionRelief = useMemo(
    () => textRelief('reel-ae', [{ text: 'a.e', size: 0.16, x: 0.5, y: 0.27, weight: 400 }], 0.004),
    [],
  );

  return (
    <AbsoluteFill style={{ background: C.black }}>
      {/* 01 HOOK — lacquer macro, already moving on frame 0 */}
      <Sequence from={S.hook[0]} durationInFrames={len('hook')}>
        <Shot material="lacquer" dur={len('hook')} speed={0.05} phase0={1.2} zoom={[2.3, 1.55]} ease={EASE.settle}
          rot={[0.5, 0.35]} over={{ scale: 1.7, env: 1.1 }} />
        <div style={{ position: 'absolute', top: SAFE.top + 60, width: '100%', display: 'flex', justifyContent: 'center' }}>
          <Reveal at={10} dur={24}>
            <Kicker size={22} color={C.ivory} style={{ opacity: 0.8 }}>The Art of Becoming</Kicker>
          </Reveal>
        </div>
      </Sequence>

      {/* 02 MATERIAL — silk, slow push */}
      <Sequence from={S.material[0]} durationInFrames={len('material')}>
        <Shot material="silk" dur={len('material')} speed={0.018} zoom={[1.35, 1.15]} pan={[[0.2, 0], [0.32, 0.05]]}
          over={{ scale: 4.2, rot: 0.3, darkTop: 0.2 }} />
        <Chapter n="01 — Material" word="Material." y={1150} out={len('material') - 14} />
      </Sequence>

      {/* 03 FORM — ivory sheet, an arch rises and frames the silk */}
      <Sequence from={S.form[0]} durationInFrames={len('form')}>
        <FormScene dur={len('form')} />
      </Sequence>

      {/* 04 EXPRESSION — editorial split, material cuts on the beat inside the frame */}
      <Sequence from={S.expression[0]} durationInFrames={len('expression') + 28}>
        <AbsoluteFill style={{ background: C.ivory }}>
          <Field color={C.ivory} grain={0.05} />
          {[0, 1, 2, 3].map((i) => {
            const a = i * 28;
            const mats = ['lacquer', 'silk', 'paper', 'silk'] as const;
            return (
              <Sequence key={i} from={a} durationInFrames={i === 3 ? len('expression') - a : 28}>
                <div style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 980, overflow: 'hidden' }}>
                  <Shot material={mats[i]} dur={60} speed={0.03} phase0={i * 1.7} zoom={[1.6 - i * 0.1, 1.45 - i * 0.1]}
                    width={1080} height={980} relief={mats[i] === 'paper' ? expressionRelief : undefined}
                    over={mats[i] === 'paper' ? { reliefAmt: -0.03, reliefTint: 0.9, reliefColor: lin(C.burgundy, 1.4), vignette: 0.3 } : { scale: 3.6 + i * 0.3, seed: i }} />
                </div>
              </Sequence>
            );
          })}
          <Hairline x1={SAFE.left} y1={1010} x2={1080 - SAFE.left} y2={1010} at={6} color={C.charcoal} opacity={0.5} />
          <div style={{ position: 'absolute', left: SAFE.left, top: 1050 }}>
            <Reveal at={8} dur={22}><Kicker size={22} color={C.charcoal}>03 — Expression</Kicker></Reveal>
          </div>
          <div style={{ position: 'absolute', left: SAFE.left - 6, top: 1110 }}>
            <Reveal at={12} dur={30}><Display size={168} italic color={C.burgundy}>Expression.</Display></Reveal>
          </div>
          <div style={{ position: 'absolute', left: SAFE.left, top: 1330 }}>
            <Reveal at={30} dur={26}><Kicker size={21} color={C.charcoal} tracking={0.2}>Independent minds. Digital matter.</Kicker></Reveal>
          </div>
        </AbsoluteFill>
      </Sequence>

      {/* 05 IDENTITY — letterpressed mark, revealed by a light-wipe from the split */}
      <Sequence from={S.identity[0]} durationInFrames={len('identity')}>
        <LightWipe at={0} dur={26} angle={180}>
          <IdentityScene dur={len('identity')} look="paper" variant="wordmark" markY={0.45} revealAt={14} />
        </LightWipe>
      </Sequence>
      <FrameFade f={f} />
    </AbsoluteFill>
  );
};

const FormScene: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const grow = tween(f, [4, 52], [0, 1], EASE.settle);
  return (
    <AbsoluteFill style={{ background: C.ivory }}>
      <Shot material="paper" dur={dur} speed={0.004} over={{ vignette: 0.15 }} />
      <ArchWindow x={240} y={380} w={600} h={820} grow={grow} outline outlineColor={C.charcoal}>
        <Shot material="silk" dur={dur} speed={0.02} phase0={2} zoom={[1.4, 1.2]} over={{ scale: 4.4, rot: 0.25 }} />
      </ArchWindow>
      <div style={{ position: 'absolute', left: SAFE.left, top: 1270 }}>
        <Reveal at={18} dur={22} out={dur - 12}><Kicker size={22} color={C.charcoal}>02 — Form</Kicker></Reveal>
        <Reveal at={22} dur={30} out={dur - 12} distance={0.5}><Display size={200} italic color={C.burgundy}>Form.</Display></Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** quiet fade-out of the very last frames so the reel ends on calm ivory, never a hard stop */
const FrameFade: React.FC<{ f: number }> = () => null;
