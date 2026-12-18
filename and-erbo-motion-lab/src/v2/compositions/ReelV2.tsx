import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { brand } from '../../brand/brand.config';
import { EASE, tween } from '../../animation/motion';
import { brandRelief, textRelief } from '../../materials/relief';
import { assemble, PaperScene, SilkScene, TypeScene } from '../scenes/Materials';
import { FormScene, RibbonScene } from '../scenes/Spaces';
import { camAt, CamKey, project } from '../direction';
import { LightBorder, Veil } from '../transitions';
import { Caption, Dimension, FocusMark, Kinetic, Line } from '../overlay/Editorial';
import { SAFE_VERTICAL } from '../../compositions/formats';
import timeline from '../../timelines/reel.json';

/**
 * INSTAGRAM REEL V2 — 1080×1920, 18 s, same timeline (and soundtrack sync) as V1.
 * hook (lacquer macro -> reveal) · material (silk, rack focus) · form (orbit, moving sun)
 * · expression (tracking through an arcade, beat cuts) · identity (letterpress deboss).
 * Transitions: silk veil across the lens, a light streak as scene border, motion-matched cuts.
 */
export const REEL_V2_FRAMES = timeline.duration;
const W = 1080, H = 1920;
const C = brand.colors;
const S = SAFE_VERTICAL;
const sc = timeline.scenes as unknown as Record<string, [number, number]>;

// ── camera plans (shared by 3D and by the graphics that track objects) ──
const HOOK: CamKey[] = [
  { f: 0, pos: [-2.1, -0.35, 1.35], target: [-0.7, 0.08, 0], fov: 34, focus: 1.6 },
  { f: 18, pos: [-1.6, -0.25, 1.9], target: [-0.45, 0.06, 0], fov: 34, focus: 2.0, ease: EASE.linear },
  { f: 50, pos: [0.15, 0.25, 7.4], target: [0, 0.05, 0], fov: 36, focus: 7.4, ease: EASE.settle },
];
const MAT: CamKey[] = [
  { f: 0, pos: [0.2, -2.4, 4.6], target: [0, 0.6, 0], fov: 40, focus: 3.4 },
  { f: 96, pos: [0.55, -1.9, 3.7], target: [0.1, 0.9, 0], fov: 40, focus: 5.4 },
];
const FORM: CamKey[] = [
  { f: 0, pos: [-4.6, 2.4, 11.5], target: [-0.2, -0.2, 0], fov: 44 },
  { f: 114, pos: [3.6, 1.2, 12.2], target: [0.2, -0.4, 0], fov: 42 },
];
const ARC1: CamKey[] = [
  { f: 0, pos: [-0.5, -0.8, 4.6], target: [0.1, 0.4, 0], fov: 38, focus: 4.2 },
  { f: 28, pos: [0.3, -0.6, 3.9], target: [0.4, 0.6, 0], fov: 38, focus: 3.6, ease: EASE.linear },
];
const ARC2: CamKey[] = [
  { f: 0, pos: [-2.6, -0.3, 1.7], target: [-1.2, 0.05, 0], fov: 34, focus: 2.0 },
  { f: 28, pos: [0.2, -0.2, 2.1], target: [1.3, 0.05, 0], fov: 34, focus: 2.2, ease: EASE.linear },
];
const RIB1: CamKey[] = [
  { f: 0, pos: [-2.5, 0.3, 3.2], target: [-0.5, 0, 0], fov: 46, focus: 3.2 },
  { f: 28, pos: [-0.8, 0.2, 3.0], target: [1.2, 0, 0], fov: 46, focus: 3.0, ease: EASE.linear },
];
const RIB2: CamKey[] = [
  { f: 0, pos: [-1.2, 0.1, 9.5], target: [0, 0, 0], fov: 42 },
  { f: 32, pos: [0.4, 0, 8.6], target: [0.4, 0, 0], fov: 42 },
];
const IDN: CamKey[] = [
  { f: 0, pos: [0.0, -2.6, 9.6], target: [0, 0.1, 0], fov: 46 },
  { f: 160, pos: [0.2, -1.8, 9.0], target: [0, 0.22, 0], fov: 46 },
];

const wordmark = brandRelief('reel2-wordmark', 'wordmark', 0.052, 0.5, 0.46, 0.0035);
const descriptor = textRelief('reel2-desc', [
  { text: brand.descriptor.toUpperCase(), size: 0.0068, x: 0.5, y: 0.53, family: brand.fonts.sans, tracking: 0.3, weight: 500 },
  { text: 'THE ART OF BECOMING — 001', size: 0.0062, x: 0.5, y: 0.8, family: brand.fonts.sans, tracking: 0.3, weight: 400 },
], 0.001);

const inWin = (f: number, k: string, pad = 0) => f >= sc[k][0] - pad && f < sc[k][1] + pad;

const Hook: React.FC<{ f: number }> = ({ f }) => (
  <TypeScene f={f} w={W} h={H} text="becoming" size={0.62} depth={0.2} keys={HOOK} letter={assemble(f, -30, 34, 3, 0.6)}
    backdropColor={C.wine} light={{ arc: [-1.1, 2.4], span: [0, 50], height: 7, intensity: 4.4 }} />
);
const Material: React.FC<{ f: number }> = ({ f }) => (
  <SilkScene f={f} w={W} h={H} keys={MAT} bokeh={8} envIntensity={1.3}
    light={{ arc: [2.6, 1.2], span: [0, 110], height: 4.5, intensity: 3.3 }}
    gobo={{ n: 4, w: 8, h: 7, open: 0.45, drift: (k) => [-2.6 + k * 0.012, 2.4, 3.6], rot: [0.34, -0.5, 0.08] }}
    deform={(k) => ({ phase: 0.8 + k * 0.012, amp: 0.55, scale: 1.1, crease: 0.45, wrinkle: 0.035 })} />
);
const Form: React.FC<{ f: number }> = ({ f }) => <FormScene f={f} w={W} h={H} keys={FORM} sun={[-0.9, 0.7]} sunSpan={[0, 114]} />;

export const ReelV2: React.FC = () => {
  const f = useCurrentFrame();
  const L = (k: string) => f - sc[k][0];
  const hookCam = camAt(f, HOOK);
  const matCam = camAt(L('material'), MAT);
  const formCam = camAt(L('form'), FORM);

  // ── scene layer ──
  let scene: React.ReactNode = null;
  if (f < 70) {
    // hook -> material through a silk veil crossing the lens (vertical sweep)
    scene = <Veil f={f} at={40} dur={28} w={W} h={H} vertical side={-1} from={<Hook f={f} />} to={<Material f={L('material')} />} />;
  } else if (f < 140) {
    scene = <Material f={L('material')} />;
  } else if (f < 172) {
    scene = <LightBorder f={f} at={142} dur={22} w={W} h={H} angle={115} from={<Material f={L('material')} />} to={<Form f={L('form')} />} />;
  } else if (f < sc.expression[0]) {
    scene = <Form f={L('form')} />;
  } else if (f < 292) {
    scene = <RibbonScene f={f - 264} w={W} h={H} keys={RIB1} phase={(k) => 2 + k * 0.08} />;
  } else if (f < 320) {
    scene = <SilkScene f={f - 292} w={W} h={H} keys={ARC1} material="ivorySilk" repeat={40} bokeh={7} envIntensity={1.1}
      light={{ arc: [-2.2, -1.6], span: [0, 28], height: 3.5, intensity: 3.4 }}
      deform={(k) => ({ phase: 2 + k * 0.03, amp: 0.5, scale: 1.2, crease: 0.4, wrinkle: 0.03, wave: [k * 0.25 - 3.5, 1.6, 0.3, 0] })} />;
  } else if (f < 348) {
    scene = <TypeScene f={f - 320} w={W} h={H} keys={ARC2} text="expression" size={0.7} depth={0.24} backdropColor={C.wine}
      light={{ arc: [1.6, 0.6], span: [0, 28], height: 6, intensity: 4.2 }} />;
  } else if (f < 396) {
    scene = <LightBorder f={f} at={378} dur={18} w={W} h={H} angle={95}
      from={<RibbonScene f={f - 348} w={W} h={H} keys={RIB2} phase={(k) => 4 + k * 0.05} />}
      to={<PaperScene f={L('identity')} w={W} h={H} keys={IDN} relief={wordmark} print={descriptor} press={[6, 22]} size={[6.75, 12]}
        sheets={[{ pos: [0.35, -0.3, -0.22], rot: [0, 0, 0.04] }]} light={{ arc: [3.2, 2.5], span: [0, 160], height: 2.4 }} />} />;
  } else {
    scene = <PaperScene f={L('identity')} w={W} h={H} keys={IDN} relief={wordmark} print={descriptor} press={[6, 22]} size={[6.75, 12]}
      sheets={[{ pos: [0.35, -0.3, -0.22], rot: [0, 0, 0.04] }]} light={{ arc: [3.2, 2.5], span: [0, 160], height: 2.4 }} />;
  }

  // ── editorial layer (tracks the cameras) ──
  const fp = project(matCam, W, H, [0.4, 1.4, 0.3]);
  const arcTop = project(formCam, W, H, [1.5, 1.45, -1.2]);
  const arcBot = project(formCam, W, H, [1.5, -2.4, -1.2]);
  const arcX = project(formCam, W, H, [2.6, -0.5, -1.2])[0];
  const ink = f >= sc.identity[0] ? C.burgundy : C.ivory;

  return (
    <AbsoluteFill style={{ background: C.wine }}>
      {scene}
      {/* hook */}
      {f < 64 && <>
        <div style={{ position: 'absolute', left: S.left, top: S.top + 20 }}>
          <Line f={f} at={22} out={46} text={`${brand.name} — Project 001`} size={14} />
        </div>
        <Caption f={f} at={30} out={46} x={S.left} y={H - S.bottom - 120} lines={['The Art of Becoming', 'Lacquer · 3D type · Cormorant']} />
      </>}
      {/* material */}
      {inWin(f, 'material') && <>
        <Kinetic f={L('material')} at={14} out={84} text="Material." x={S.left} y={H - S.bottom - 210} size={190} italic />
        <Caption f={L('material')} at={20} out={84} x={S.left} y={S.top + 10} lines={['Pl. 01 — Silk charmeuse', 'Raking light · arcade shadow', 'Rack focus 3.4 → 5.4 m']} />
        <FocusMark f={L('material')} at={30} out={80} x={fp[0]} y={fp[1]} />
      </>}
      {/* form */}
      {inWin(f, 'form') && f >= 158 && <>
        <Kinetic f={L('form')} at={14} out={100} text="Form." x={S.left} y={H - S.bottom - 210} size={190} italic color={C.wine} />
        <Dimension f={L('form')} at={26} out={100} x1={arcX} y1={arcTop[1]} x2={arcX} y2={arcBot[1]} label="ARCH · 1 : 2.4" color={C.wine} />
        <Caption f={L('form')} at={22} out={100} x={S.left} y={S.top + 10} color={C.wine} lines={['Pl. 02 — Plaster, lacquer, silk', 'Sun path 110° → 40°']} />
      </>}
      {/* expression */}
      {inWin(f, 'expression') && <>
        <Kinetic f={L('expression')} at={6} out={108} text="Expression." x={S.left} y={H - S.bottom - 210} size={160} italic color={f >= 292 && f < 320 ? C.wine : C.ivory} />
        <div style={{ position: 'absolute', right: S.right, top: S.top + 10, textAlign: 'right' }}>
          {['292', '320', '348'].map((b, i) => (
            <Line key={b} f={f} at={Number(b) - 6} out={sc.expression[1] - 10} text={`0${i + 1} — ${['Silk', 'Type', 'Ribbon'][i]}`} size={13} color={f >= 292 && f < 320 ? C.wine : C.ivory} />
          ))}
        </div>
      </>}
      {/* identity */}
      {f >= sc.identity[0] + 30 && <>
        <Caption f={L('identity')} at={40} x={S.left} y={S.top + 10} color={ink} lines={['Pl. 04 — Blind deboss', 'Cotton paper · raking light']} />
      </>}
    </AbsoluteFill>
  );
};
