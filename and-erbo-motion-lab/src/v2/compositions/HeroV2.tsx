import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { SilkScene } from '../scenes/Materials';
import { Surface3D, Vec3 } from '../stage/Stage';

/**
 * WEBSITE HERO V2 — calm, deep, continuous. 10 s seamless loop.
 * Every animated value is a periodic function of w = 2πf/300 with integer multipliers, so frame 300 == frame 0:
 *   camera  slow elliptical dolly-orbit + periodic rack focus (near fold <-> far folds)
 *   light   key light travels across the folds and back (moving sheen)
 *   shadow  an arcade outside the frame throws arch shadows that drift over the silk
 *   depth   an out-of-focus foreground fold breathes at the edge of frame
 * No text: the site's headline and navigation live in HTML above the film.
 */
export const HERO_V2_FRAMES = 300;

export const HeroV2: React.FC = () => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const mobile = H > W;
  const w = (f / HERO_V2_FRAMES) * Math.PI * 2;
  const s = Math.sin, c = Math.cos;
  const pos: Vec3 = mobile
    ? [0.25 + s(w) * 0.3, -3.0 + s(2 * w) * 0.1, 7.0 + c(w) * 0.25]
    : [0.5 + s(w) * 0.38, -3.3 + s(2 * w) * 0.12, 6.8 + c(w) * 0.26];
  const target: Vec3 = [s(w) * 0.12, mobile ? 0.7 : 0.4, 0];
  const focus = 7.5 + 0.7 * s(w + 0.6);
  const lightPos: Vec3 = [c(1.9 + 0.45 * s(w)) * 9, 5 + 0.6 * s(2 * w), 6 + s(1.9 + 0.45 * s(w)) * 3.6];
  return (
    <AbsoluteFill style={{ background: '#360409' }}>
      <SilkScene f={f} w={W} h={H} grainStatic bokeh={5.5} envIntensity={1.7} exposure={1.08}
        keys={[{ f: 0, pos, target, fov: mobile ? 42 : 32, focus }]}
        lightPos={lightPos} light={{ arc: [0, 0], span: [0, 1], intensity: 3.1 }}
        gobo={{ n: 5, w: 9, h: 7.5, open: 0.42, drift: () => [-2.6 + s(w) * 1.1, 2.4, 3.8 + c(w) * 0.3], rot: [0.34, -0.5 + 0.05 * s(w), 0.08] }}
        deform={() => ({ phase: w, amp: 0.55, scale: mobile ? 0.9 : 1, crease: 0.45, wrinkle: 0.035 })}
        extra={
          <Surface3D material="silk" size={[7, 3.2]} seg={[160, 80]} position={mobile ? [-1.2, -2.9, 3.6] : [-2.4, -2.8, 3.7]} rotation={[-1.05, 0.2, 0.3]}
            deform={{ phase: w + 1.2, amp: 0.35, scale: 1.4, crease: 0.5 }} />
        } />
    </AbsoluteFill>
  );
};
