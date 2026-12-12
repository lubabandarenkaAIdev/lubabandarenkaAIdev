import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { brand } from '../../brand/brand.config';
import { EASE, tween } from '../../animation/motion';
import { brandRelief, textRelief } from '../../materials/relief';
import { assemble, PaperScene, SilkScene, TypeScene } from '../scenes/Materials';
import { FormScene, RibbonScene } from '../scenes/Spaces';
import { CamKey } from '../direction';
import { Veil } from '../transitions';
import { Caption, Kinetic, Line } from '../overlay/Editorial';
import { SAFE_VERTICAL } from '../../compositions/formats';
import timeline from '../../timelines/tiktok.json';

/**
 * TIKTOK V2 — 1080×1920, 15 s, V1 timeline (soundtrack sync kept).
 * Hook A: silk slides off the lens and reveals a blind-debossed wordmark.
 * Hook B: "becoming" crashes together out of depth.
 * Then 1-second chapter cuts, four beat macros, the camera flies into the counter of the "o",
 * fabric carries the cut to paper, a letterpress hit, and the silk returns to the frame-0 state (seamless loop).
 */
export const TIKTOK_V2_FRAMES = timeline.duration;
const W = 1080, H = 1920;
const C = brand.colors;
const S = SAFE_VERTICAL;
const sc = timeline.scenes as unknown as Record<string, [number, number]>;

const wordmark = brandRelief('tt2-wordmark', 'wordmark', 0.052, 0.5, 0.46, 0.0035);
const descriptor = textRelief('tt2-desc', [
  { text: brand.descriptor.toUpperCase(), size: 0.0068, x: 0.5, y: 0.53, family: brand.fonts.sans, tracking: 0.3, weight: 500 },
], 0.001);

// ── shared shots ──
const SILK_HOLD: CamKey[] = [
  { f: 0, pos: [0.3, -2.2, 4.4], target: [0, 0.5, 0], fov: 40, focus: 3.9 },
  { f: 60, pos: [0.45, -2.0, 4.0], target: [0.05, 0.6, 0], fov: 40, focus: 3.7 },
];
/** frame-0 silk — the film begins and ends on exactly this image */
const LoopSilk: React.FC<{ k: number }> = ({ k }) => (
  <SilkScene f={k} w={W} h={H} keys={SILK_HOLD} bokeh={8} envIntensity={1.3}
    light={{ arc: [2.4, 2.0], span: [0, 60], height: 4.5, intensity: 3.3 }}
    gobo={{ n: 4, w: 8, h: 7, open: 0.45, drift: (q) => [-2.6 + q * 0.01, 2.4, 3.6], rot: [0.34, -0.5, 0.08] }}
    deform={(q) => ({ phase: 0.5 + q * 0.01, amp: 0.55, scale: 1.1, crease: 0.45, wrinkle: 0.035 })} />
);
const PAPER: CamKey[] = [
  { f: 0, pos: [0.0, -2.2, 8.6], target: [0, 0.15, 0], fov: 46 },
  { f: 90, pos: [0.15, -1.6, 9.2], target: [0, 0.22, 0], fov: 46 },
];
const Paper: React.FC<{ k: number; press?: [number, number] }> = ({ k, press = [2, 16] }) => (
  <PaperScene f={k} w={W} h={H} keys={PAPER} relief={wordmark} print={descriptor} press={press} size={[6.75, 12]}
    sheets={[{ pos: [-0.3, 0.25, -0.22], rot: [0, 0, -0.035] }]} light={{ arc: [3.3, 2.6], span: [0, 120], height: 2.4 }} />
);

// hook B: letters crash in from depth toward a close camera that then pulls out
const CRASH: CamKey[] = [
  { f: 0, pos: [0.3, -0.4, 2.6], target: [0, 0.05, 0], fov: 44, focus: 2.6 },
  { f: 26, pos: [0.1, -0.5, 4.2], target: [0, 0.05, 0], fov: 40, focus: 4.2, ease: EASE.settle },
  { f: 60, pos: [-0.2, -0.6, 5.2], target: [0, 0.05, 0], fov: 38, focus: 5.2 },
];

const MAT: CamKey[] = [
  { f: 0, pos: [-0.9, -1.4, 3.0], target: [0.3, 0.6, 0], fov: 38, focus: 2.6 },
  { f: 30, pos: [0.6, -1.2, 2.6], target: [0.6, 0.7, 0], fov: 38, focus: 2.4, ease: EASE.linear },
];
const FORM: CamKey[] = [
  { f: 0, pos: [-5.2, 1.8, 11], target: [0, -0.4, 0], fov: 42 },
  { f: 30, pos: [-2.2, 1.2, 11.6], target: [0, -0.5, 0], fov: 42, ease: EASE.linear },
];
const RIB: CamKey[] = [
  { f: 0, pos: [-1.8, 0.4, 7.0], target: [0, 0, 0], fov: 44 },
  { f: 30, pos: [0.8, -0.2, 6.2], target: [0.4, 0, 0], fov: 44, ease: EASE.linear },
];
// beats: four 15-frame macros
const B_TYPE: CamKey[] = [
  { f: 0, pos: [-1.6, -0.35, 1.2], target: [-0.6, 0.05, 0], fov: 34, focus: 1.4 },
  { f: 15, pos: [-1.1, -0.3, 1.3], target: [-0.3, 0.05, 0], fov: 34, focus: 1.4, ease: EASE.linear },
];
const B_PAPER: CamKey[] = [
  { f: 0, pos: [-0.9, -1.5, 3.2], target: [-0.3, 0.2, 0], fov: 32, focus: 3.3 },
  { f: 15, pos: [-0.5, -1.4, 3.0], target: [0.0, 0.2, 0], fov: 32, focus: 3.1, ease: EASE.linear },
];
const B_SILK: CamKey[] = [
  { f: 0, pos: [-0.5, -0.8, 4.6], target: [0.1, 0.4, 0], fov: 38, focus: 4.2 },
  { f: 15, pos: [-0.1, -0.7, 4.3], target: [0.25, 0.5, 0], fov: 38, focus: 3.9, ease: EASE.linear },
];
const B_FORM: CamKey[] = [
  { f: 0, pos: [1.2, -1.2, 4.2], target: [0, -1.4, 0], fov: 34, focus: 4.1 },
  { f: 15, pos: [0.6, -1.25, 4.0], target: [0, -1.4, 0], fov: 34, focus: 3.9, ease: EASE.linear },
];
// becoming: assemble, then the camera flies into the counter of the "o"
// centre of the counter of the 'o' in "becoming" (Cormorant italic metrics, size 0.5, tracking 0.02)
const O_CENTER: [number, number, number] = [-0.165, 0.095, 0];
const FLY: CamKey[] = [
  { f: 0, pos: [0.5, -0.4, 6.6], target: [0, 0.15, 0], fov: 38, focus: 6.6 },
  { f: 30, pos: [0.05, -0.15, 5.4], target: [0, 0.12, 0], fov: 38, focus: 5.4 },
  { f: 48, pos: [O_CENTER[0] + 0.05, O_CENTER[1] - 0.04, 1.6], target: [O_CENTER[0], O_CENTER[1], 0], fov: 38, focus: 1.6 },
  { f: 60, pos: [O_CENTER[0], O_CENTER[1], -0.05], target: [O_CENTER[0], O_CENTER[1], -2], fov: 38, focus: 0.3, ease: EASE.linear },
];
const IVORY: CamKey[] = [
  { f: 0, pos: [-0.5, -0.8, 4.6], target: [0.1, 0.4, 0], fov: 38, focus: 4.2 },
  { f: 60, pos: [0.4, -0.5, 3.6], target: [0.4, 0.6, 0], fov: 38, focus: 3.4 },
];

const Hook: React.FC<{ f: number; variant: 'a' | 'b' }> = ({ f, variant }) => {
  if (variant === 'a') {
    return <Veil f={f} at={8} dur={30} w={W} h={H} vertical side={1} from={<LoopSilk k={f} />} to={<Paper k={f - 20} press={[24, 40]} />} />;
  }
  return <TypeScene f={f} w={W} h={H} keys={CRASH} text="becoming" size={0.48} depth={0.24} backdropColor={C.wine}
    letter={assemble(f, 0, 18, 2, 1.6)} light={{ arc: [-1.2, 0.4], span: [0, 60], height: 6, intensity: 4.4 }} />;
};

export const TikTokV2: React.FC<{ hook: 'a' | 'b' }> = ({ hook }) => {
  const f = useCurrentFrame();
  const L = (k: string) => f - sc[k][0];
  const beat = Math.floor((f - 150) / 15);

  let scene: React.ReactNode;
  if (f < 60) scene = <Hook f={f} variant={hook} />;
  else if (f < 90) scene = <SilkScene f={L('material')} w={W} h={H} keys={MAT} bokeh={8} envIntensity={1.3}
    light={{ arc: [2.6, 2.2], span: [0, 30], height: 4, intensity: 3.4 }}
    deform={(k) => ({ phase: 2.2 + k * 0.03, amp: 0.6, scale: 1.2, crease: 0.5, wrinkle: 0.035 })} />;
  else if (f < 120) scene = <FormScene f={L('form')} w={W} h={H} keys={FORM} sun={[-1.0, -0.6]} sunSpan={[0, 30]} />;
  else if (f < 150) scene = <RibbonScene f={L('expression')} w={W} h={H} keys={RIB} phase={(k) => 1 + k * 0.09} />;
  else if (f < 210) {
    const k = (f - 150) % 15;
    scene = [
      <TypeScene key="t" f={k} w={W} h={H} keys={B_TYPE} text="and.erbo" face="roman" size={0.62} depth={0.24} backdropColor={C.wine}
        light={{ arc: [1.4, 0.8], span: [0, 15], height: 6, intensity: 4.4 }} />,
      <PaperScene key="p" f={60 + k} w={W} h={H} keys={B_PAPER} relief={wordmark} size={[6.75, 12]} light={{ arc: [3.4, 3.2], span: [0, 200], height: 1.6 }} />,
      <SilkScene key="s" f={k} w={W} h={H} keys={B_SILK} material="ivorySilk" repeat={40} bokeh={5}
        light={{ arc: [-2.2, -1.9], span: [0, 15], height: 3.5, intensity: 3.4 }}
        deform={(q) => ({ phase: 2.4 + q * 0.03, amp: 0.5, scale: 1.2, crease: 0.4, wrinkle: 0.03 })} />,
      <FormScene key="f" f={k + 60} w={W} h={H} keys={B_FORM} sun={[-0.2, 0.1]} sunSpan={[0, 200]} showRibbon={false} />,
    ][beat];
  } else if (f < 270) {
    const k = L('becoming');
    scene = (
      <AbsoluteFill>
        {/* behind the portal: the ivory silk of the next chapter is already waiting */}
        <SilkScene f={0} w={W} h={H} keys={IVORY} material="ivorySilk" repeat={40} bokeh={8}
          light={{ arc: [-2.2, -1.6], span: [0, 60], height: 3.5, intensity: 3.4 }}
          deform={() => ({ phase: 2, amp: 0.5, scale: 1.2, crease: 0.4, wrinkle: 0.03 })} />
        <AbsoluteFill>
          <TypeScene f={k} w={W} h={H} keys={FLY} text="becoming" size={0.5} depth={0.24} backdropColor={C.wine}
            letter={assemble(k, -6, 26, 3, 0.8)} light={{ arc: [-0.9, 0.3], span: [0, 60], height: 6, intensity: 5.2 }}
            portal={{ center: [O_CENTER[0], O_CENTER[1], -0.25], radius: 0.06 + Math.max(0, k - 56) * 0.09 }} />
        </AbsoluteFill>
      </AbsoluteFill>
    );
  } else if (f < 330) {
    const k = L('transform');
    const ivory = (
      <SilkScene f={k} w={W} h={H} keys={IVORY} material="ivorySilk" repeat={40} bokeh={8}
        light={{ arc: [-2.2, -1.6], span: [0, 60], height: 3.5, intensity: 3.4 }}
        deform={(q) => ({ phase: 2 + q * 0.03, amp: 0.5, scale: 1.2, crease: 0.4, wrinkle: 0.03, wave: [q * 0.16 - 3.5, 1.6, 0.3, 0] })} />
    );
    scene = <Veil f={f} at={302} dur={28} w={W} h={H} side={-1} from={ivory} to={<Paper k={L('identity')} press={[0, 14]} />} />;
  } else if (f < 420) {
    scene = <Paper k={L('identity')} press={[0, 14]} />;
  } else {
    // loop: silk returns across the lens and settles on the frame-0 image
    scene = <Veil f={f} at={418} dur={28} w={W} h={H} vertical side={-1} from={<Paper k={L('identity')} press={[0, 14]} />} to={<LoopSilk k={f - 450} />} />;
  }

  const onIvory = (f >= 270 && f < 302) || (f >= 180 && f < 195);
  const ink = onIvory ? C.wine : C.ivory;
  const chapters: Array<[string, string]> = [['material', 'Material.'], ['form', 'Form.'], ['expression', 'Expression.']];

  return (
    <AbsoluteFill style={{ background: C.wine }}>
      {scene}
      {/* hook copy */}
      {f < 60 && hook === 'a' && <>
        <Kinetic f={f} at={4} out={50} text="Before the brand —" x={S.left} y={S.top + 60} size={96} italic color={f < 23 ? C.ivory : C.wine} />
        <Kinetic f={f} at={22} out={50} text="a material." x={S.left} y={S.top + 170} size={96} italic color={f < 23 ? C.ivory : C.wine} />
      </>}
      {f < 60 && hook === 'b' && <>
        <div style={{ position: 'absolute', left: S.left, top: S.top + 20 }}>
          <Line f={f} at={14} out={52} text={`${brand.name} — The Art of Becoming`} size={14} />
        </div>
        <Caption f={f} at={24} out={52} x={S.left} y={H - S.bottom - 120} lines={['A study in 3D type', 'Cormorant · burgundy lacquer']} />
      </>}
      {/* chapter cuts on the kick */}
      {chapters.map(([k, t]) => inRange(f, sc[k]) && (
        <Kinetic key={k} f={L(k)} at={0} out={26} text={t} x={S.left} y={H - S.bottom - 230} size={200} italic stagger={1} dur={8}
          color={k === 'form' ? C.wine : C.ivory} />
      ))}
      {/* beats: numbered plates */}
      {f >= 150 && f < 210 && <>
        <div style={{ position: 'absolute', left: S.left, top: H - S.bottom - 60 }}>
          <Line f={(f - 150) % 15} at={0} out={15} text={`0${beat + 1} / 04 — ${['Lacquer type', 'Cotton deboss', 'Ivory silk', 'Plaster light'][beat]}`} size={18} color={ink} />
        </div>
      </>}
      {/* becoming */}
      {inRange(f, sc.becoming) && <Caption f={L('becoming')} at={8} out={36} x={S.left} y={S.top + 10} lines={['Fig. 05 — The counter of the o', 'Camera passes through the letter']} />}
      {inRange(f, sc.transform) && f < 302 && (
        <Kinetic f={L('transform')} at={2} out={30} text="Becoming." x={S.left} y={H - S.bottom - 230} size={200} italic color={C.wine} />
      )}
      {/* identity */}
      {f >= 346 && f < 420 && <Caption f={f - 346} at={0} out={70} x={S.left} y={S.top + 10} color={C.burgundy} lines={['Pl. 06 — Blind deboss', 'Cotton paper · raking light']} />}
    </AbsoluteFill>
  );
};

const inRange = (f: number, r: [number, number]) => f >= r[0] && f < r[1];
