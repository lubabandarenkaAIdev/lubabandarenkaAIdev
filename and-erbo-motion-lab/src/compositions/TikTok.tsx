import React, { useMemo } from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame } from 'remotion';
import { C } from '../brand/brand.config';
import { Shot } from '../scenes/Shot';
import { IdentityScene } from '../scenes/Identity';
import { Display, Kicker, Reveal } from '../components/Type';
import { EASE, tween } from '../animation/motion';
import { MaterialWipe } from '../transitions';
import { lin, MATERIALS, SurfaceParams } from '../materials/presets';
import { brandRelief, textRelief } from '../materials/relief';
import { markRelief } from '../components/BrandMark';
import cues from '../timelines/tiktok.json';

/**
 * VIDEO 03 — TIKTOK EDIT (15 s, 1080×1920, 120 BPM: 1 beat = 15 frames)
 * Hook A: type rises out of moving silk within the first 0.7 s.
 * Hook B: letterpressed paper turns into silk while the word stays — material changes, type persists.
 * Narrative loop: the last frame resolves back into frame 0, so the platform loop is seamless.
 */
export const TIKTOK_FRAMES = cues.duration;
const S = cues.scenes as unknown as Record<string, [number, number]>;
const len = (k: string) => S[k][1] - S[k][0];

// Frame-0 state of hook A — shared with the closing shot so the loop meets itself.
const HOOK_SILK: SurfaceParams = { ...MATERIALS.silk, scale: 3.9, rot: 0.28, seed: 0.6, vignette: 0.7 };
const P0 = 0.9;
const HOOK_SPEED = 0.03;
const HOOK_ZOOM = 1.5;

const Center: React.FC<{ y?: number; children: React.ReactNode }> = ({ y = 860, children }) => (
  <div style={{ position: 'absolute', top: y, left: 0, width: 1080 - 60, display: 'flex', justifyContent: 'center' }}>
    {children}
  </div>
);

const HookA: React.FC = () => {
  const relief = useMemo(
    () => textRelief('tt-ae', [{ text: 'a.e', size: 0.2, x: 0.5, y: 0.47, weight: 400 }], 0.011),
    [],
  );
  return (
    <Shot material={HOOK_SILK} dur={60} speed={HOOK_SPEED} phase0={P0} zoom={[HOOK_ZOOM, 1.3]} ease={EASE.settle}
      relief={relief}
      over={(f) => ({
        reliefAmt: tween(f, [2, 20], [0, 0.1], EASE.editorial),
        flatten: tween(f, [2, 24], [0, 0.35], EASE.settle),
        sweep: tween(f, [4, 40], [-0.95, 1.5], EASE.drift),
        sweepAmt: 0.25,
      })}
    />
  );
};

const HookB: React.FC = () => {
  const relief = useMemo(
    () => textRelief('tt-becoming', [{ text: 'becoming', size: 0.105, x: 0.47, y: 0.47, italic: true, weight: 400 }], 0.004),
    [],
  );
  // paper → silk while the word stays in place: the material changes, the type persists
  return (
    <MaterialWipe at={14} dur={20} angle={100} soft={10}
      from={<Shot material="paper" dur={60} speed={0.004} zoom={[1.1, 1.0]} relief={relief}
        over={(f) => ({ reliefAmt: -0.035, reliefTint: 0.95, reliefColor: lin(C.burgundy, 1.4),
          sweep: tween(f, [0, 22], [-0.4, 1.4], EASE.drift), sweepAmt: 0.25 })} />}
      to={<Shot material={HOOK_SILK} dur={60} speed={0.03} phase0={2.1} zoom={[1.1, 1.0]} relief={relief}
        over={(f) => ({ reliefAmt: tween(f, [14, 40], [0.02, 0.075], EASE.editorial), flatten: 0.3,
          sweep: tween(f, [24, 58], [-0.5, 1.5], EASE.drift), sweepAmt: 0.2 })} />}
    />
  );
};

export const TikTok: React.FC<{ hook: 'a' | 'b' }> = ({ hook }) => {
  const f = useCurrentFrame();
  const formRelief = useMemo(
    () => textRelief('tt-form', [{ text: 'Form.', size: 0.13, x: 0.47, y: 0.46, italic: true, weight: 400 }], 0.004),
    [],
  );
  const becoming = useMemo(
    () => textRelief('tt-becoming-lac', [{ text: 'becoming', size: 0.11, x: 0.47, y: 0.47, italic: true, weight: 400 }], 0.003),
    [],
  );
  const wordmark = useMemo(() => brandRelief('tt-wordmark', 'wordmark', 0.075, 0.5, 0.45, 0.0035), []);
  const beatShots = [
    { m: 'silk', z: [2.2, 1.9], s: 5.0, r: 0.9 },
    { m: 'lacquer', z: [1.9, 1.6], s: 1.8, r: -0.4 },
    { m: 'silk', z: [1.7, 1.5], s: 3.2, r: 1.4 },
    { m: 'silk', z: [1.3, 1.15], s: 2.4, r: -0.2 },
  ] as const;

  return (
    <AbsoluteFill style={{ background: C.black }}>
      <Sequence from={0} durationInFrames={len('hook')}>{hook === 'a' ? <HookA /> : <HookB />}</Sequence>

      <Sequence from={S.material[0]} durationInFrames={len('material')}>
        <Shot material="lacquer" dur={30} speed={0.05} phase0={0.4} zoom={[1.7, 1.45]} ease={EASE.settle} over={{ scale: 1.6 }} />
        <Center><Reveal at={0} dur={10} blur={10}><Display size={190} italic>Material.</Display></Reveal></Center>
      </Sequence>

      <Sequence from={S.form[0]} durationInFrames={len('form')}>
        <Shot material="paper" dur={30} speed={0.004} zoom={[1.08, 1.0]} ease={EASE.settle} relief={formRelief}
          over={(lf) => ({ reliefAmt: tween(lf, [0, 8], [0, -0.035], EASE.editorial), reliefTint: 0.92, reliefColor: lin(C.burgundy, 1.4),
            sweep: tween(lf, [0, 30], [-0.3, 1.4]), sweepAmt: 0.2 })} />
      </Sequence>

      <Sequence from={S.expression[0]} durationInFrames={len('expression')}>
        <Shot material="silk" dur={30} speed={0.03} phase0={3.3} zoom={[1.5, 1.3]} ease={EASE.settle} over={{ scale: 4.2, rot: -0.3 }} />
        <Center><Reveal at={0} dur={10} blur={10}><Display size={160} italic>Expression.</Display></Reveal></Center>
      </Sequence>

      {beatShots.map((b, i) => (
        <Sequence key={i} from={S.beats[0] + i * 15} durationInFrames={15}>
          <Shot material={b.m} dur={15} speed={0.06} phase0={i * 1.3} zoom={[b.z[0], b.z[1]]} ease={EASE.settle}
            over={{ scale: b.s, rot: b.r }} />
        </Sequence>
      ))}

      <Sequence from={S.becoming[0]} durationInFrames={len('becoming')}>
        <Shot material="lacquer" dur={len('becoming')} speed={0.02} phase0={5} zoom={[1.25, 1.1]} relief={becoming}
          over={(lf) => ({ scale: 1.4, reliefAmt: tween(lf, [2, 26], [0, 0.012], EASE.editorial), bump: 0.4,
            reliefTint: tween(lf, [2, 20], [0, 0.95], EASE.drift), reliefColor: lin(C.ivory, 0.9) })} />
        <div style={{ position: 'absolute', top: 1180, width: 1020, display: 'flex', justifyContent: 'center' }}>
          <Reveal at={22} dur={20}><Kicker size={24} color={C.ivory} style={{ opacity: 0.85 }}>The Art of Becoming</Kicker></Reveal>
        </div>
      </Sequence>

      <Sequence from={S.transform[0]} durationInFrames={len('transform')}>
        <MaterialWipe at={18} dur={26} angle={110}
          from={<Shot material="silk" dur={len('transform')} speed={0.03} phase0={6.2} zoom={[1.4, 1.1]}
            over={(lf) => ({ scale: 3.4, flatten: tween(lf, [0, 34], [0, 0.85], EASE.drift) })} />}
          to={<Shot material="paper" dur={len('transform')} speed={0.004} zoom={[1.06, 1.0]}
            over={(lf) => ({ sweep: tween(lf, [18, 50], [-0.4, 1.4]), sweepAmt: 0.2 })} />} />
        <Center y={1250}>
          <Reveal at={6} dur={18} out={46} outDur={10}>
            <Kicker size={24} color={tween(f - S.transform[0], [26, 34], [0, 1]) > 0.5 ? C.charcoal : C.ivory}>Material becomes form.</Kicker>
          </Reveal>
        </Center>
      </Sequence>

      <Sequence from={S.identity[0]} durationInFrames={len('identity')}>
        <IdentityScene dur={len('identity')} look="paper" variant="wordmark" markY={0.45} revealAt={0} />
      </Sequence>

      {/* LOOP CLOSE — paper gives way to the silk of frame 0 (identical parameters at frame 450 ≡ 0) */}
      <Sequence from={S.loop[0]} durationInFrames={len('loop')}>
        <MaterialWipe at={0} dur={len('loop') - 4} angle={290}
          from={<Shot material="paper" dur={len('loop')} speed={0.004} relief={wordmark}
            over={{ reliefAmt: -0.03, reliefTint: 0.92, reliefColor: lin(C.burgundy, 1.4) }} />}
          to={<Shot material={HOOK_SILK} dur={len('loop')} speed={HOOK_SPEED} phase0={P0 - len('loop') * HOOK_SPEED}
            over={(lf) => ({ zoom: 1.35 + (HOOK_ZOOM - 1.35) * EASE.drift(lf / len('loop')) })} />} />
      </Sequence>
    </AbsoluteFill>
  );
};
