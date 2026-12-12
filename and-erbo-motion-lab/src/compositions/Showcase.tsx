import React, { useMemo } from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame } from 'remotion';
import { C } from '../brand/brand.config';
import { Shot } from '../scenes/Shot';
import { IdentityScene } from '../scenes/Identity';
import { Display, Kicker, Reveal } from '../components/Type';
import { ArchWindow, Field } from '../components/Geometry';
import { BrowserFrame, CodePanel, CurveStudy, Palette, SiteMock } from '../components/Editorial';
import { Dissolve, MaterialWipe, Slit } from '../transitions';
import { EASE, tween } from '../animation/motion';
import { lin } from '../materials/presets';
import { brandRelief, textRelief } from '../materials/relief';
import { markRelief } from '../components/BrandMark';
import cues from '../timelines/showcase.json';

/**
 * VIDEO 05 — PORTFOLIO & STUDIO SHOWCASE (30 s, 1920×1080)
 * A showreel, not a slide deck: one continuous material story; each discipline
 * is named once, in the scene that demonstrates it.
 */
export const SHOWCASE_FRAMES = cues.duration;
const S = cues.scenes as unknown as Record<string, [number, number]>;
const len = (k: string) => S[k][1] - S[k][0];

const Word: React.FC<{ text: string; color?: string; at?: number; out?: number; x?: number; y?: number; n?: string }> = ({
  text, color = C.ivory, at = 6, out, x = 120, y = 800, n,
}) => (
  <div style={{ position: 'absolute', left: x, top: y }}>
    {n && <Reveal at={at} dur={22} out={out}><Kicker size={15} color={color} style={{ opacity: 0.7, marginBottom: 16 }}>{n}</Kicker></Reveal>}
    <Reveal at={at + 4} dur={30} out={out} distance={0.45}><Display size={132} italic color={color}>{text}</Display></Reveal>
  </div>
);

export const Showcase: React.FC = () => {
  const wordmark = useMemo(() => brandRelief('sc-word', 'wordmark', 0.12, 0.3, 0.46, 0.0035), []);
  const ae = useMemo(() => textRelief('sc-ae', [{ text: 'a.e', size: 0.26, x: 0.5, y: 0.47, weight: 400 }], 0.005), []);
  const montage = [
    { m: 'silk', z: [1.8, 1.6], s: 4.5, r: 0.8 },
    { m: 'lacquer', z: [1.6, 1.4], s: 1.5, r: -0.3 },
    { m: 'paper', z: [1.2, 1.1], s: 1.2, r: 0, rel: true },
    { m: 'silk', z: [1.4, 1.2], s: 3.0, r: -0.6 },
    { m: 'lacquer', z: [2.2, 1.9], s: 1.3, r: 0.4 },
    { m: 'silk', z: [1.2, 1.1], s: 2.6, r: 0.15 },
  ] as const;
  const mLen = Math.floor(len('montage') / montage.length);

  return (
    <AbsoluteFill style={{ background: C.black }}>
      {/* ORIGIN — light opens on the material */}
      <Sequence from={S.origin[0]} durationInFrames={len('origin') + len('direction')}>
        <Slit at={6} dur={60}>
          <Shot material="silk" dur={len('origin') + len('direction')} speed={0.014} zoom={[1.6, 1.15]}
            over={(f) => ({ exposure: tween(f, [0, 70], [0.25, 1], EASE.drift), scale: 3.2 })} />
        </Slit>
      </Sequence>
      {/* Creative Direction */}
      <Sequence from={S.direction[0]} durationInFrames={len('direction')}>
        <Word text="Creative Direction" n="and.erbo — Studio" out={len('direction') - 14} />
      </Sequence>

      {/* Brand Identity */}
      <Sequence from={S.identity[0]} durationInFrames={len('identity') + 14}>
        <Dissolve at={0} dur={14}>
          <Shot material="paper" dur={len('identity') + 14} speed={0.004} zoom={[1.05, 1.0]} relief={wordmark}
            over={(f) => ({ reliefAmt: tween(f, [6, 40], [0, -0.03], EASE.settle), reliefTint: tween(f, [10, 50], [0, 0.92]),
              reliefColor: lin(C.burgundy, 1.4), sweep: tween(f, [0, 80], [-0.6, 1.6]), sweepAmt: 0.2 })} />
          <Palette at={14} x={1180} y={330} w={600} h={300} labels={false} />
          <Word text="Brand Identity" color={C.burgundy} y={760} out={len('identity') - 6} />
        </Dissolve>
      </Sequence>

      {/* Visual Content */}
      <Sequence from={S.visual[0]} durationInFrames={len('visual') + 12}>
        <Dissolve at={0} dur={12}>
          <Shot material="lacquer" dur={len('visual') + 12} speed={0.03} zoom={[1.7, 1.35]} ease={EASE.settle} over={{ scale: 1.5 }} />
          <Word text="Visual Content" out={len('visual') - 6} />
        </Dissolve>
      </Sequence>

      {/* Motion Design */}
      <Sequence from={S.motion[0]} durationInFrames={len('motion') + 12}>
        <MotionScene dur={len('motion') + 12} />
      </Sequence>

      {/* Digital Experiences / Web Design */}
      <Sequence from={S.web[0]} durationInFrames={len('web') + 12}>
        <Dissolve at={0} dur={12}>
          <WebScene dur={len('web') + 12} />
        </Dissolve>
      </Sequence>

      {/* Creative Technology */}
      <Sequence from={S.tech[0]} durationInFrames={len('tech') + 10}>
        <Dissolve at={0} dur={10}>
          <Shot material="lacquer" dur={len('tech') + 10} speed={0.015} zoom={[1.2, 1.1]} over={{ exposure: 0.45, scale: 1.3 }} />
          <CodePanel x={1080} y={140} w={720} h={800} at={4} />
          <Word text="Creative Technology" y={780} out={len('tech') - 4} />
        </Dissolve>
      </Sequence>

      {/* Montage on the beat */}
      {montage.map((b, i) => (
        <Sequence key={i} from={S.montage[0] + i * mLen} durationInFrames={i === montage.length - 1 ? len('montage') - i * mLen : mLen}>
          <Shot material={b.m} dur={mLen} speed={0.05} phase0={i * 1.1} zoom={[b.z[0], b.z[1]]} ease={EASE.settle}
            relief={'rel' in b ? ae : undefined}
            over={'rel' in b ? { reliefAmt: -0.035, reliefTint: 0.92, reliefColor: lin(C.burgundy, 1.4) } : { scale: b.s, rot: b.r }} />
        </Sequence>
      ))}

      {/* END */}
      <Sequence from={S.end[0]} durationInFrames={len('end')}>
        <Dissolve at={0} dur={16}>
          <IdentityScene dur={len('end')} look="silk" variant="wordmark" markY={0.44} revealAt={12} />
        </Dissolve>
      </Sequence>
    </AbsoluteFill>
  );
};

const MotionScene: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const grow = tween(f, [30, 66], [0, 1], EASE.settle);
  const light = f > 34;
  return (
    <AbsoluteFill>
      <MaterialWipe at={22} dur={24} angle={110}
        from={<Shot material="silk" dur={dur} speed={0.025} zoom={[1.3, 1.1]} over={(lf) => ({ flatten: tween(lf, [0, 34], [0, 0.85]) })} />}
        to={<Shot material="paper" dur={dur} speed={0.004} over={{ vignette: 0.15 }} />} />
      {f > 30 && (
        <ArchWindow x={1080} y={200} w={380} h={560} grow={grow} outline outlineColor={C.charcoal}>
          <Shot material="silk" dur={dur} speed={0.025} phase0={2} zoom={[1.4, 1.2]} over={{ scale: 4.4 }} />
        </ArchWindow>
      )}
      {f > 30 && <CurveStudy at={40} x={1540} y={470} size={200} />}
      <Word text="Motion Design" color={light ? C.burgundy : C.ivory} out={dur - 18} />
    </AbsoluteFill>
  );
};

const WebScene: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const t1 = tween(f, [4, 34], [0, 1], EASE.settle);
  const t2 = tween(f, [26, 56], [0, 1], EASE.settle);
  return (
    <AbsoluteFill>
      <Field color={C.ivory} />
      <BrowserFrame x={640} y={170} w={1040} h={620} t={t1}>
        <SiteMock w={1040} h={586} dur={dur} />
      </BrowserFrame>
      <div style={{ position: 'absolute', left: 1530, top: 430, width: 250, height: 520, borderRadius: 30, overflow: 'hidden',
        opacity: t2, transform: `translateY(${(1 - t2) * 40}px)`, boxShadow: '0 30px 70px rgba(20,4,6,0.3)', border: `6px solid ${C.black}` }}>
        <SiteMock w={238} h={508} mobile dur={dur} />
      </div>
      <div style={{ position: 'absolute', left: 120, top: 330 }}>
        <Reveal at={14} dur={22} out={dur - 18}><Kicker size={15} color={C.charcoal} style={{ marginBottom: 18 }}>Digital Experiences</Kicker></Reveal>
        <Reveal at={18} dur={30} out={dur - 18} distance={0.45}><Display size={110} italic color={C.burgundy}>{'Web\nDesign'}</Display></Reveal>
      </div>
    </AbsoluteFill>
  );
};
