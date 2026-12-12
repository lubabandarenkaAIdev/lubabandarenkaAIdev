import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { brand, C } from '../brand/brand.config';
import { Shot } from './Shot';
import { brandRelief, textRelief } from '../materials/relief';
import { markRelief, BrandMark } from '../components/BrandMark';
import { lin } from '../materials/presets';
import { Kicker } from '../components/Type';
import { EASE, tween } from '../animation/motion';

/**
 * IDENTITY — the resolution of every film.
 * `paper`: the mark is letterpressed (burgundy ink deboss) into warm ivory paper,
 *          revealed by a raking light that crosses the sheet.
 * `silk` : dark burgundy silk settles; the ivory mark appears in the calm.
 */
export const IdentityScene: React.FC<{
  dur: number;
  look: 'paper' | 'silk';
  variant?: 'wordmark' | 'monogram';
  descriptor?: boolean;
  markSize?: number; // fraction of height
  markY?: number;
  descY?: number;
  descSize?: number;
  revealAt?: number;
  /** extra line above mark (e.g. campaign title) */
  kicker?: string;
}> = ({ dur, look, variant = 'wordmark', descriptor = true, markSize, markY = 0.48, descY, descSize, revealAt = 6, kicker }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const vertical = H > W;
  const size = markSize ?? (vertical ? 0.075 : 0.15);
  const dY = descY ?? markY + size * 0.95;
  const dSize = descSize ?? (vertical ? 26 : 22);

  const relief = useMemo(
    () => brandRelief(`mark-${variant}-${size}-${markY}-${W}x${H}`, variant, size, 0.5, markY, 0.0035),
    [variant, size, markY, W, H],
  );

  const descOpacity = tween(f, [revealAt + 34, revealAt + 64], [0, 1], EASE.drift);

  if (look === 'paper') {
    return (
      <AbsoluteFill style={{ background: C.ivory }}>
        <Shot
          material="paper"
          dur={dur}
          speed={0.004}
          zoom={[1.04, 1.0]}
          relief={relief}
          over={(fr) => ({
            reliefAmt: tween(fr, [revealAt, revealAt + 40], [0, -0.03], EASE.settle),
            reliefTint: tween(fr, [revealAt + 6, revealAt + 50], [0, 0.92], EASE.drift),
            reliefColor: lin(C.burgundy, 1.4),
            sweep: tween(fr, [revealAt - 6, revealAt + 70], [-0.6, 1.6], EASE.drift),
            sweepAmt: 0.22,
          })}
        />
        {kicker && (
          <AbsoluteFill style={{ alignItems: 'center', top: H * (markY - size * 1.25) }}>
            <Kicker size={dSize * 0.8} color={C.charcoal} style={{ opacity: descOpacity }}>
              {kicker}
            </Kicker>
          </AbsoluteFill>
        )}
        {descriptor && (
          <AbsoluteFill style={{ alignItems: 'center', top: H * dY }}>
            <Kicker size={dSize} color={C.charcoal} tracking={0.22} style={{ opacity: descOpacity }}>
              {brand.descriptor}
            </Kicker>
          </AbsoluteFill>
        )}
      </AbsoluteFill>
    );
  }

  // silk look
  const markT = tween(f, [revealAt, revealAt + 46], [0, 1], EASE.settle);
  return (
    <AbsoluteFill style={{ background: C.black }}>
      <Shot
        material="silk"
        dur={dur}
        speed={0.006}
        zoom={[1.15, 1.05]}
        over={(fr) => ({
          exposure: tween(fr, [0, 30], [0.4, 0.55], EASE.drift),
          flatten: tween(fr, [0, dur], [0.2, 0.45], EASE.drift),
          vignette: 0.85,
        })}
      />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-start' }}>
        <div
          style={{
            position: 'absolute',
            top: H * markY,
            transform: `translateY(-50%) scale(${1.04 - 0.04 * markT})`,
            opacity: markT,
            filter: `blur(${(1 - markT) * 8}px)`,
          }}
        >
          <BrandMark variant={variant} height={H * size * 0.62} color={C.ivory} />
        </div>
        {descriptor && (
          <div style={{ position: 'absolute', top: H * dY }}>
            <Kicker size={dSize} color={C.ivory} tracking={0.22} style={{ opacity: descOpacity * 0.82 }}>
              {brand.descriptor}
            </Kicker>
          </div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
