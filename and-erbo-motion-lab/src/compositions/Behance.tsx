import React, { useMemo } from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame } from 'remotion';
import { C } from '../brand/brand.config';
import { Shot } from '../scenes/Shot';
import { IdentityScene } from '../scenes/Identity';
import { Display, Kicker, Reveal } from '../components/Type';
import { ArchWindow, Field, Hairline, Registration } from '../components/Geometry';
import { ChapterLabel, CurveStudy, Palette, TypeSpecimen } from '../components/Editorial';
import { LightWipe, MaterialWipe, Slit } from '../transitions';
import { EASE, tween } from '../animation/motion';
import { Drift } from '../animation/Drift';
import { lin } from '../materials/presets';
import { brandRelief, textRelief } from '../materials/relief';
import { markRelief } from '../components/BrandMark';
import cues from '../timelines/behance.json';

/**
 * VIDEO 04 — BEHANCE CASE STUDY FILM (30 s, 1920×1080)
 * Slower and explanatory: shows the system behind the campaign, chapter by chapter.
 */
export const BEHANCE_FRAMES = cues.duration;
const S = cues.scenes as unknown as Record<string, [number, number]>;
const len = (k: string) => S[k][1] - S[k][0];

const Seq: React.FC<{ k: string; extra?: number; children: React.ReactNode }> = ({ k, extra = 0, children }) => (
  <Sequence from={S[k][0]} durationInFrames={len(k) + extra}>{children}</Sequence>
);

export const Behance: React.FC = () => {
  const aeRelief = useMemo(() => textRelief('bh-ae', [{ text: 'a.e', size: 0.22, x: 0.5, y: 0.47, weight: 400 }], 0.004), []);
  const wordRelief = useMemo(() => brandRelief('bh-word', 'wordmark', 0.13, 0.5, 0.5, 0.0035), []);

  return (
    <AbsoluteFill style={{ background: C.black }}>
      {/* TITLE */}
      <Seq k="title" extra={20}>
        <Slit at={0} dur={50}>
          <Shot material="silk" dur={len('title') + 20} speed={0.012} zoom={[1.3, 1.15]}
            over={{ exposure: 0.5, vignette: 0.9, flatten: 0.2 }} />
        </Slit>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
          <Reveal at={20} dur={30} out={len('title') - 6} outDur={20}>
            <Kicker size={16} color={C.ivory} style={{ textAlign: 'center', opacity: 0.8 }}>and.erbo Motion Lab — Project 001</Kicker>
          </Reveal>
          <Reveal at={28} dur={36} out={len('title') - 6} outDur={20} distance={0.4}>
            <Display size={150} italic color={C.ivory} style={{ marginTop: 26 }}>The Art of Becoming</Display>
          </Reveal>
        </AbsoluteFill>
      </Seq>

      {/* 01 CONCEPT */}
      <Seq k="concept" extra={18}>
        <LightWipe at={0} dur={22} angle={90} soft={10}>
          <Field color={C.ivory} />
          <Drift dur={len('concept') + 18} to={1.035} x={-20}>
            <ChapterLabel n="01" title="Concept" color={C.charcoal} />
            <ConceptRow />
          </Drift>
        </LightWipe>
      </Seq>

      {/* 02 MATERIAL & MOTION */}
      <Seq k="materials" extra={18}>
        <LightWipe at={0} dur={22} angle={90} soft={10}>
          <AbsoluteFill style={{ background: C.ivory }}>
            {(['silk', 'lacquer', 'paper'] as const).map((m, i) => (
              <div key={m} style={{ position: 'absolute', left: 120 + i * 570, top: 210, width: 540, height: 640, overflow: 'hidden' }}>
                <Shot material={m} dur={len('materials')} speed={m === 'paper' ? 0.004 : 0.02} phase0={i}
                  zoom={[1.25, 1.1]} width={540} height={640} relief={m === 'paper' ? aeRelief : undefined}
                  over={m === 'paper' ? { reliefAmt: -0.035, reliefTint: 0.92, reliefColor: lin(C.burgundy, 1.4), vignette: 0.2 }
                    : m === 'silk' ? { scale: 4.0 } : { scale: 1.5 }} />
              </div>
            ))}
            {['Silk — anisotropic sheen', 'Lacquer — studio reflections', 'Paper — letterpress relief'].map((t, i) => (
              <div key={t} style={{ position: 'absolute', left: 120 + i * 570, top: 880 }}>
                <Reveal at={14 + i * 6} dur={24}><Kicker size={14} color={C.charcoal}>{t}</Kicker></Reveal>
              </div>
            ))}
            <ChapterLabel n="02" title="Material & Motion" color={C.charcoal} />
          </AbsoluteFill>
        </LightWipe>
      </Seq>

      {/* 03 TYPOGRAPHY */}
      <Seq k="typography" extra={18}>
        <LightWipe at={0} dur={22} angle={90} soft={10}>
          <Field color={C.ivory} />
          <Drift dur={len('typography') + 18} to={1.04} x={-24}>
            <TypeSpecimen at={8} />
            <ChapterLabel n="03" title="Typography" color={C.charcoal} />
          </Drift>
        </LightWipe>
      </Seq>

      {/* 04 COMPOSITION — silk settles into a plane; an arch and the grid find it */}
      <Seq k="composition" extra={18}>
        <LightWipe at={0} dur={22} angle={90} soft={10}>
          <CompositionChapter dur={len('composition') + 18} />
        </LightWipe>
      </Seq>

      {/* 05 PALETTE */}
      <Seq k="palette" extra={18}>
        <LightWipe at={0} dur={22} angle={90} soft={10}>
          <Field color={C.ivory} />
          <Drift dur={len('palette') + 18} to={1.03}>
            <Palette at={10} x={120} y={300} w={1680} h={420} />
            <ChapterLabel n="05" title="Palette" color={C.charcoal} />
          </Drift>
        </LightWipe>
      </Seq>

      {/* 06 IDENTITY — letterpress */}
      <Seq k="identity" extra={18}>
        <LightWipe at={0} dur={22} angle={90} soft={10}>
          <Shot material="paper" dur={len('identity') + 18} speed={0.004} zoom={[1.06, 1.0]} relief={wordRelief}
            over={(f) => ({ reliefAmt: tween(f, [10, 50], [0, -0.03], EASE.settle), reliefTint: tween(f, [16, 60], [0, 0.92]),
              reliefColor: lin(C.burgundy, 1.4), sweep: tween(f, [0, 90], [-0.6, 1.6]), sweepAmt: 0.22 })} />
          <ChapterLabel n="06" title="Identity application" color={C.charcoal} />
          <div style={{ position: 'absolute', left: 120, bottom: 110 }}>
            <Reveal at={40} dur={24}><Kicker size={14} color={C.charcoal}>Burgundy ink deboss on warm ivory stock</Kicker></Reveal>
          </div>
        </LightWipe>
      </Seq>

      {/* 07 SYSTEM — one material language across formats */}
      <Seq k="system" extra={18}>
        <LightWipe at={0} dur={22} angle={90} soft={10}>
          <SystemChapter dur={len('system') + 18} />
        </LightWipe>
      </Seq>

      {/* END */}
      <Seq k="end">
        <LightWipe at={0} dur={24} angle={90} soft={10}>
          <IdentityScene dur={len('end')} look="silk" variant="wordmark" markY={0.45} revealAt={4} />
        </LightWipe>
      </Seq>
    </AbsoluteFill>
  );
};

const ConceptRow: React.FC = () => {
  const words = ['Material', 'Form', 'Expression', 'Identity'];
  return (
    <AbsoluteFill>
      {words.map((w, i) => (
        <div key={w} style={{ position: 'absolute', left: 150 + i * 440, top: 450 }}>
          <Reveal at={10 + i * 12} dur={30}>
            <Kicker size={14} color={C.taupe} style={{ marginBottom: 20 }}>{`0${i + 1}`}</Kicker>
          </Reveal>
          <Reveal at={14 + i * 12} dur={34} distance={0.5}>
            <Display size={96} italic color={i === 3 ? C.burgundy : C.black}>{w}</Display>
          </Reveal>
        </div>
      ))}
      {[0, 1, 2].map((i) => (
        <Hairline key={i} x1={150 + i * 440 + 0} y1={640} x2={150 + (i + 1) * 440 - 40} y2={640} at={30 + i * 12} dur={30} color={C.charcoal} opacity={0.5} />
      ))}
      <div style={{ position: 'absolute', left: 150, top: 720 }}>
        <Reveal at={70} dur={30}>
          <Kicker size={16} color={C.charcoal} tracking={0.2}>Material becomes form. Form becomes expression. Expression becomes identity.</Kicker>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

const CompositionChapter: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const grow = tween(f, [40, 80], [0, 1], EASE.settle);
  return (
    <AbsoluteFill style={{ background: C.ivory }}>
      <MaterialWipe at={26} dur={26} angle={110}
        from={<Shot material="silk" dur={dur} speed={0.02} zoom={[1.3, 1.1]} over={(lf) => ({ flatten: tween(lf, [0, 40], [0, 0.85]) })} />}
        to={<Shot material="paper" dur={dur} speed={0.004} over={{ vignette: 0.15 }} />} />
      {f > 40 && (
        <ArchWindow x={760} y={250} w={400} h={600} grow={grow} outline outlineColor={C.charcoal}>
          <Shot material="silk" dur={dur} speed={0.02} phase0={2} zoom={[1.4, 1.2]} over={{ scale: 4.4 }} />
        </ArchWindow>
      )}
      {f > 40 && <Registration inset={80} at={44} color={C.charcoal} />}
      {f > 40 && <Hairline x1={120} y1={540} x2={700} y2={540} at={50} color={C.charcoal} opacity={0.35} />}
      {f > 40 && <Hairline x1={1220} y1={540} x2={1800} y2={540} at={54} color={C.charcoal} opacity={0.35} />}
      {f > 40 && <CurveStudy at={60} x={1380} y={640} size={220} />}
      {f > 40 && (
        <div style={{ position: 'absolute', left: 1380, top: 890 }}>
          <Reveal at={70} dur={24}><Kicker size={12} color={C.charcoal}>Motion — settle curve (0.16, 1, 0.3, 1)</Kicker></Reveal>
        </div>
      )}
      <ChapterLabel n="04" title="Composition" color={f > 40 ? C.charcoal : C.ivory} />
    </AbsoluteFill>
  );
};

const SystemChapter: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const t = (d: number) => tween(f, [d, d + 26], [0, 1], EASE.settle);
  const boxes = [
    { x: 120, y: 260, w: 880, h: 495, label: 'Website hero — 16:9 loop', m: 'silk' as const, rot: 0.12, s: 2.9 },
    { x: 1060, y: 260, w: 278, h: 495, label: 'Reel — 9:16', m: 'lacquer' as const, rot: 0.4, s: 1.6 },
    { x: 1378, y: 260, w: 278, h: 495, label: 'TikTok — 9:16', m: 'silk' as const, rot: 0.3, s: 4.6 },
  ];
  return (
    <AbsoluteFill style={{ background: C.black }}>
      {boxes.map((b, i) => (
        <div key={i} style={{ position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h, overflow: 'hidden', opacity: t(6 + i * 6),
          transform: `translateY(${(1 - t(6 + i * 6)) * 30}px)` }}>
          <Shot material={b.m} dur={dur} speed={0.02} phase0={i} width={b.w} height={b.h} zoom={[1.1, 1.0]} over={{ rot: b.rot, scale: b.s }} />
        </div>
      ))}
      {boxes.map((b, i) => (
        <div key={i} style={{ position: 'absolute', left: b.x, top: b.y + b.h + 26, opacity: t(16 + i * 6) }}>
          <Kicker size={13} color={C.ivory} style={{ opacity: 0.7 }}>{b.label}</Kicker>
        </div>
      ))}
      <div style={{ position: 'absolute', left: 1700, top: 260, width: 120, opacity: t(30) }}>
        <Kicker size={13} color={C.taupe} style={{ lineHeight: 2.2 }}>{'Films\n16:9\n9:16\nStills\nWebP'}</Kicker>
      </div>
      <ChapterLabel n="07" title="One system, every format" color={C.ivory} />
    </AbsoluteFill>
  );
};
