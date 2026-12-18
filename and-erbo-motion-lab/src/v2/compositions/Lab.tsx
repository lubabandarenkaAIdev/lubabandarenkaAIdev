import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { brandRelief, textRelief } from '../../materials/relief';
import { brand } from '../../brand/brand.config';
import { assemble, PaperScene, SilkScene, TypeScene } from '../scenes/Materials';
import { ColonnadeScene, DigitalScene, FormScene, RibbonScene } from '../scenes/Spaces';
import { paintSite } from '../scenes/paint';

/** Look-development lab: one scene per 30-frame block (used for stills during development). */
const mark = brandRelief('lab-mark', 'monogram', 0.3, 0.5, 0.46, 0.004);
const caption = textRelief('lab-cap', [
  { text: 'PLATE III — BLIND DEBOSS, COTTON 600 G/M²', size: 0.018, x: 0.5, y: 0.78, family: brand.fonts.sans, tracking: 0.25, weight: 500 },
], 0.001);

export const V2Lab: React.FC = () => {
  const f = useCurrentFrame();
  const b = Math.floor(f / 30), t = f % 30;
  const W = 1920, H = 1080;
  return (
    <AbsoluteFill>
      {b === 0 && <SilkScene f={t * 4} w={W} h={H} keys={[{ f: 0, pos: [0.6, -3.4, 6.8], target: [0, 0.4, 0], fov: 32 }]}
        gobo={{ n: 3, drift: () => [-3, 2.5, 4] }} />}
      {b === 1 && <TypeScene f={t * 2} w={W} h={H} text="becoming" letter={assemble(t * 2, 0, 30, 3)}
        keys={[{ f: 0, pos: [1.2, 0.5, 6.4], target: [0, 0, 0], fov: 30 }]} />}
      {b === 2 && <PaperScene f={t * 4} w={W} h={H} relief={mark} print={caption} press={[0, 40]}
        sheets={[{ pos: [0.5, -0.4, -0.25], rot: [0, 0, 0.05] }, { pos: [-0.6, 0.3, -0.45], rot: [0, 0, -0.04], color: brand.colors.paperShadow }]}
        keys={[{ f: 0, pos: [0.4, -1.4, 6.6], target: [0, 0, 0], fov: 34 }]} />}
      {b === 3 && <FormScene f={t * 4} w={W} h={H} keys={[{ f: 0, pos: [3.4, 1.4, 9.4], target: [0, -0.4, 0], fov: 30 }]} />}
      {b === 4 && <ColonnadeScene f={t * 4} w={W} h={H} keys={[{ f: 0, pos: [-1, 0, 9], target: [0.5, 0.2, -3], fov: 34 }]} />}
      {b === 5 && <RibbonScene f={t * 4} w={W} h={H} keys={[{ f: 0, pos: [0, 0, 8], target: [0, 0, 0], fov: 34 }]} />}
      {b === 6 && <DigitalScene f={t * 4} w={W} h={H} split={() => 0}
        keys={[{ f: 0, pos: [0, 0.5, 9], target: [0, 0, 0], fov: 34 }]}
        cards={[{ id: 'site', size: [4.8, 2.7], paint: paintSite, pos: () => [1.6, 0.4, 1.2], rot: () => [0.05, -0.35, 0.02], frame: 0.06, glass: true, emissive: 0.35 }]} />}
    </AbsoluteFill>
  );
};
