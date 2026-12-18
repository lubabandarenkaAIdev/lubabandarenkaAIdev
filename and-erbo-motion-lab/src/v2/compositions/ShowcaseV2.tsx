import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { brand } from '../../brand/brand.config';
import { EASE, tween } from '../../animation/motion';
import { brandRelief, textRelief } from '../../materials/relief';
import { assemble, PaperScene, SilkScene, TypeScene } from '../scenes/Materials';
import { CardSpec, DigitalScene, FormScene, RibbonScene } from '../scenes/Spaces';
import { paintCode, paintPalette, paintPhone, paintSite, paintType } from '../scenes/paint';
import { camAt, CamKey, project } from '../direction';
import { LightBorder, PageSheet, PageTurn, Veil } from '../transitions';
import { Caption, Dimension, Folio, FocusMark, Grid, Kinetic, Line } from '../overlay/Editorial';
import timeline from '../../timelines/showcase.json';

/**
 * PORTFOLIO SHOWCASE V2 — 1920×1080, 30 s, nine chapters on the V1 timeline (soundtrack sync kept).
 * origin (light finds silk) · direction (still life, orbit) · identity (letterpress) · visual (ivory silk, arcade light)
 * · motion (ribbons) · web (paper lifts into a digital space) · tech (mesh becomes material, code)
 * · montage (cuts on the kick) · end card.
 */
export const SHOWCASE_V2_FRAMES = timeline.duration;
const W = 1920, H = 1080;
const C = brand.colors;
const M = 72; // editorial margin
const sc = timeline.scenes as unknown as Record<string, [number, number]>;
const ORDER = ['origin', 'direction', 'identity', 'visual', 'motion', 'web', 'tech', 'montage', 'end'];
const TITLES: Record<string, string> = {
  origin: 'Origin', direction: 'Creative Direction', identity: 'Identity', visual: 'Visual Content', motion: 'Motion',
  web: 'Web', tech: 'Creative Technology', montage: 'Index', end: brand.name,
};

const wordmark = brandRelief('sc2-wordmark', 'wordmark', 0.085, 0.5, 0.45, 0.0035);
const descriptor = textRelief('sc2-desc', [
  { text: brand.descriptor.toUpperCase(), size: 0.0175, x: 0.5, y: 0.575, family: brand.fonts.sans, tracking: 0.32, weight: 500 },
], 0.001);
const plate = textRelief('sc2-plate', [
  { text: 'PL. 03 — IDENTITY · BLIND DEBOSS · COTTON', size: 0.014, x: 0.08, y: 0.88, family: brand.fonts.sans, tracking: 0.25, weight: 500, align: 'left' },
], 0.001);

// ── cameras ──
const ORIGIN: CamKey[] = [
  { f: 0, pos: [-0.6, -3.0, 4.4], target: [0.2, 0.6, 0], fov: 34, focus: 3.6 },
  { f: 100, pos: [0.4, -2.6, 5.2], target: [0.3, 0.5, 0], fov: 34, focus: 4.8 },
];
const DIRECTION: CamKey[] = [
  { f: 0, pos: [-6.2, 2.0, 10.4], target: [0, -0.5, 0], fov: 32 },
  { f: 100, pos: [3.8, 1.0, 11.4], target: [0.2, -0.6, 0], fov: 30 },
];
const IDENT: CamKey[] = [
  { f: 0, pos: [-0.8, -2.6, 6.0], target: [0, 0.05, 0], fov: 38 },
  { f: 100, pos: [0.5, -1.7, 6.6], target: [0.1, 0.15, 0], fov: 36 },
];
const VISUAL: CamKey[] = [
  { f: 0, pos: [-1.2, -2.8, 5.8], target: [0, 0.5, 0], fov: 34, focus: 4.4 },
  { f: 100, pos: [1.0, -2.2, 5.0], target: [0.3, 0.6, 0], fov: 34, focus: 5.6 },
];
const MOTION: CamKey[] = [
  { f: 0, pos: [-2.4, 0.6, 7.6], target: [-0.6, 0, 0], fov: 34, focus: 7.6 },
  { f: 100, pos: [1.6, -0.4, 6.4], target: [0.8, 0, 0], fov: 34, focus: 6.4 },
];
const WEB: CamKey[] = [
  { f: 0, pos: [-1.2, 0.5, 9.4], target: [0.5, 0.1, 0], fov: 34, focus: 8.8 },
  { f: 120, pos: [0.9, 0.3, 8.4], target: [0.7, 0.1, 0], fov: 34, focus: 7.8 },
];
const TECH: CamKey[] = [
  { f: 0, pos: [-2.6, 1.2, 7.8], target: [0, 0, -1], fov: 36, focus: 8.4 },
  { f: 90, pos: [2.0, 0.6, 7.0], target: [0.4, 0, -1], fov: 34, focus: 7.6 },
];
const END: CamKey[] = [
  { f: 0, pos: [0.0, -2.4, 7.8], target: [0, 0.0, 0], fov: 36 },
  { f: 120, pos: [0.2, -1.6, 7.2], target: [0, 0.08, 0], fov: 36 },
];

const site: CardSpec = { id: 'site', size: [4.4, 2.48], paint: paintSite, frame: 0.05, glass: true, emissive: 0.35,
  pos: (f) => [-0.6 + f * 0.002, 0.25, 0.6], rot: (f) => [0.04, 0.28 - f * 0.0015, 0.0] };
const phone: CardSpec = { id: 'phone', size: [1.1, 2.2], paint: paintPhone, frame: 0.05, glass: true, emissive: 0.35,
  pos: (f) => [2.15, -0.25 + Math.sin(f * 0.03) * 0.04, 1.6], rot: (f) => [0.02, -0.36 + f * 0.001, 0.03] };
const palette: CardSpec = { id: 'palette', size: [1.8, 1.1], paint: paintPalette, frame: 0.03,
  pos: (f) => [-2.7, 1.3 - f * 0.001, 1.7], rot: () => [0.0, 0.42, -0.04] };
const code: CardSpec = { id: 'code', size: [3.2, 2.0], paint: paintCode, frame: 0.04, glass: true, emissive: 0.45,
  pos: (f) => [1.7, 0.2 + f * 0.002, 1.0], rot: (f) => [0.03, -0.32 + f * 0.0012, 0.0] };
const typeCard: CardSpec = { id: 'type', size: [2.0, 2.6], paint: paintType, frame: 0.03,
  pos: (f) => [-2.4, 0.3 - f * 0.001, 0.4], rot: () => [0.0, 0.36, 0.02] };

// ── scenes ──
const Origin: React.FC<{ k: number }> = ({ k }) => (
  <SilkScene f={k} w={W} h={H} keys={ORIGIN} bokeh={7} envIntensity={tween(k, [0, 60], [0.25, 1.2])}
    light={{ arc: [3.0, 1.6], span: [0, 100], height: 4.2, intensity: tween(k, [0, 50], [0.4, 3.4], EASE.drift) }}
    gobo={{ n: 5, w: 10, h: 8, open: 0.45, drift: (q) => [-3.4 + q * 0.012, 2.5, 3.8], rot: [0.34, -0.55, 0.08] }}
    deform={(q) => ({ phase: 0.4 + q * 0.008, amp: 0.55, scale: 1, crease: 0.45, wrinkle: 0.035 })} />
);
const Direction: React.FC<{ k: number }> = ({ k }) => <FormScene f={k} w={W} h={H} keys={DIRECTION} sun={[-1.0, 0.6]} sunSpan={[0, 100]} />;
const Identity: React.FC<{ k: number; press?: [number, number] }> = ({ k, press = [16, 30] }) => (
  <PaperScene f={k} w={W} h={H} keys={IDENT} relief={wordmark} print={descriptor} press={press}
    sheets={[{ pos: [0.6, -0.45, -0.25], rot: [0, 0, 0.05] }, { pos: [-0.8, 0.35, -0.45], rot: [0, 0, -0.04], color: C.paperShadow }]}
    gobo={{ n: 3, drift: (q) => [-6 + q * 0.01, 3, 4.5], rot: [0.2, -1.0, 0] }} />
);
const Visual: React.FC<{ k: number }> = ({ k }) => (
  <SilkScene f={k} w={W} h={H} keys={VISUAL} material="ivorySilk" repeat={40} bokeh={6} envIntensity={1.1}
    light={{ arc: [-2.3, -1.4], span: [0, 100], height: 4, intensity: 3.2 }}
    gobo={{ n: 4, w: 9, h: 7, open: 0.5, drift: (q) => [2.8 - q * 0.012, 2.6, 3.8], rot: [0.34, 0.5, -0.08] }}
    deform={(q) => ({ phase: 1.6 + q * 0.01, amp: 0.5, scale: 1.1, crease: 0.4, wrinkle: 0.03 })} />
);
const Motion: React.FC<{ k: number }> = ({ k }) => <RibbonScene f={k} w={W} h={H} keys={MOTION} phase={(q) => 0.5 + q * 0.045} />;
const Web: React.FC<{ k: number }> = ({ k }) => (
  <DigitalScene f={k} w={W} h={H} keys={WEB} split={() => 0} cards={[site, phone, palette]} />
);
const Tech: React.FC<{ k: number }> = ({ k }) => (
  <DigitalScene f={k} w={W} h={H} keys={TECH} split={(q) => tween(q, [6, 80], [-0.2, 1.1], EASE.drift)} cards={[code, typeCard]} />
);

// montage: six shots, one per kick (21 frames)
const MONT: Array<(k: number) => React.ReactNode> = [
  (k) => <TypeScene f={k} w={W} h={H} text="becoming" size={0.9} depth={0.24} backdropColor={C.wine}
    keys={[{ f: 0, pos: [-2.0, -0.4, 1.9], target: [-0.6, 0.1, 0], fov: 34, focus: 2.1 }, { f: 21, pos: [-1.1, -0.35, 2.0], target: [0.1, 0.1, 0], fov: 34, focus: 2.1, ease: EASE.linear }]}
    light={{ arc: [1.4, 0.9], span: [0, 21], height: 6, intensity: 4.6 }} />,
  (k) => <SilkScene f={k} w={W} h={H} bokeh={8} envIntensity={1.3} repeat={6}
    keys={[{ f: 0, pos: [0.9, -1.4, 3.0], target: [0.2, 0.6, 0], fov: 34, focus: 2.9 }, { f: 21, pos: [0.4, -1.3, 2.7], target: [0, 0.6, 0], fov: 34, focus: 2.6, ease: EASE.linear }]}
    light={{ arc: [2.8, 2.5], span: [0, 21], height: 4, intensity: 3.4 }}
    deform={(q) => ({ phase: 3 + q * 0.03, amp: 0.6, scale: 1.2, crease: 0.5, wrinkle: 0.035 })} />,
  (k) => <PaperScene f={80 + k} w={W} h={H} relief={wordmark}
    keys={[{ f: 0, pos: [-1.6, -1.2, 2.6], target: [-0.6, 0.3, 0], fov: 32, focus: 2.9 }, { f: 120, pos: [0.6, -1.1, 2.6], target: [0.6, 0.3, 0], fov: 32, focus: 2.9, ease: EASE.linear }]}
    light={{ arc: [3.4, 3.2], span: [0, 200], height: 1.6 }} />,
  (k) => <FormScene f={60 + k} w={W} h={H} sun={[-0.3, -0.1]} sunSpan={[0, 140]}
    keys={[{ f: 0, pos: [2.4, -1.0, 5.4], target: [0, -1.2, 0], fov: 30, focus: 5.6 }, { f: 120, pos: [-1.2, -1.0, 5.6], target: [0, -1.2, 0], fov: 30, focus: 5.6, ease: EASE.linear }]} />,
  (k) => <RibbonScene f={k} w={W} h={H} phase={(q) => 3 + q * 0.09}
    keys={[{ f: 0, pos: [-1.0, 0.2, 3.4], target: [0.4, 0, 0], fov: 40, focus: 3.4 }, { f: 21, pos: [0.4, 0.1, 3.2], target: [1.4, 0, 0], fov: 40, focus: 3.2, ease: EASE.linear }]} />,
  (k) => <Visual k={60 + k} />,
];

const inRange = (f: number, r: [number, number]) => f >= r[0] && f < r[1];

export const ShowcaseV2: React.FC = () => {
  const f = useCurrentFrame();
  const L = (k: string) => f - sc[k][0];
  const chapter = ORDER.find((k) => inRange(f, sc[k])) ?? 'end';
  const ci = ORDER.indexOf(chapter);

  let scene: React.ReactNode;
  if (f < 66) scene = <Origin k={f} />;
  else if (f < 104) scene = <Veil f={f} at={70} dur={30} w={W} h={H} side={1} from={<Origin k={f} />} to={<Direction k={L('direction')} />} />;
  else if (f < 162) scene = <Direction k={L('direction')} />;
  else if (f < 190) scene = <LightBorder f={f} at={164} dur={20} w={W} h={H} angle={100} from={<Direction k={L('direction')} />} to={<Identity k={L('identity')} />} />;
  else if (f < 260) scene = <Identity k={L('identity')} />;
  else if (f < 344) scene = <Visual k={L('visual')} />;
  else if (f < 380) scene = <Veil f={f} at={344} dur={30} w={W} h={H} side={-1} vertical from={<Visual k={L('visual')} />} to={<Motion k={L('motion')} />} />;
  else if (f < 440) scene = <Motion k={L('motion')} />;
  else if (f < 476) scene = <PageTurn f={f} at={440} dur={34} w={W} h={H} from={<Motion k={L('motion')} />} to={<Web k={L('web')} />}
    sheet={(p) => <PageSheet p={p} w={W} h={H} print={{ spec: plate }} />} />;
  else if (f < 556) scene = <Web k={L('web')} />;
  else if (f < 576) scene = <LightBorder f={f} at={554} dur={18} w={W} h={H} angle={80} from={<Web k={L('web')} />} to={<Tech k={L('tech')} />} />;
  else if (f < 650) scene = <Tech k={L('tech')} />;
  else if (f < 780) { const i = Math.min(5, Math.floor((f - 650) / 21)); scene = MONT[i](f - 650 - i * 21); }
  else scene = <PaperScene f={L('end')} w={W} h={H} keys={END} relief={wordmark} print={descriptor} press={[10, 26]}
    light={{ arc: [3.2, 2.7], span: [0, 120], height: 2.4 }} sheets={[{ pos: [0.5, -0.4, -0.25], rot: [0, 0, 0.04] }]} />;

  const light = chapter === 'direction' || chapter === 'identity' || chapter === 'visual' || chapter === 'end' || (chapter === 'web' && f < 452);
  const ink = light ? C.wine : C.ivory;
  // graphics that follow objects in 3D
  const dirCam = camAt(L('direction'), DIRECTION);
  const archTop = project(dirCam, W, H, [1.5, 1.45, -1.2]);
  const archBot = project(dirCam, W, H, [1.5, -2.4, -1.2]);
  const archX = project(dirCam, W, H, [2.55, 0, -1.2])[0];
  const webCam = camAt(L('web'), WEB);
  const phoneP = project(webCam, W, H, phone.pos(L('web')));
  const visCam = camAt(L('visual'), VISUAL);
  const visP = project(visCam, W, H, [0.3, 0.7, 0.3]);

  return (
    <AbsoluteFill style={{ background: C.wine }}>
      {scene}
      {chapter !== 'end' && <Folio f={f} w={W} chapter={TITLES[chapter]} index={ci + 1} total={9} color={ink} side={M}
        progress={(f - sc[chapter][0]) / (sc[chapter][1] - sc[chapter][0])} at={8} />}

      {chapter === 'origin' && <>
        <Kinetic f={f} at={22} out={64} text="The Art of Becoming" x={M} y={H - 250} size={124} italic />
        <Caption f={f} at={34} out={64} x={M} y={H - 100} lines={['Project 001 — Motion Lab', 'A study of material, light and form']} />
      </>}
      {chapter === 'direction' && <>
        <Kinetic f={L('direction')} at={22} out={84} text="Direction." x={M} y={H - 240} size={140} italic color={C.wine} />
        <Dimension f={L('direction')} at={28} out={80} x1={archX} y1={archTop[1]} x2={archX} y2={archBot[1]} label="ARCH · 1 : 2.4" color={C.wine} />
        <Caption f={L('direction')} at={30} out={84} x={W - M - 330} y={H - 120} width={330} color={C.wine}
          lines={['Still life — plaster, lacquer, silk', 'Sun path 34° → 57°']} />
      </>}
      {chapter === 'identity' && <>
        <Caption f={L('identity')} at={36} out={86} x={M} y={H - 120} color={C.wine} lines={['Wordmark — lowercase, Cormorant', 'Blind deboss, raking light']} />
      </>}
      {chapter === 'visual' && <>
        <Kinetic f={L('visual')} at={8} out={80} text="Visual content." x={M} y={H - 240} size={130} italic color={C.wine} />
        <FocusMark f={L('visual')} at={20} out={78} x={visP[0]} y={visP[1]} color={C.wine} />
        <Caption f={L('visual')} at={16} out={80} x={W - M - 330} y={H - 120} width={330} color={C.wine} lines={['Pl. 04 — Ivory charmeuse', 'Arcade light, 4 openings']} />
      </>}
      {chapter === 'motion' && <>
        <Kinetic f={L('motion')} at={28} out={86} text="Motion." x={M} y={H - 240} size={150} italic stagger={2} skew={-6} />
        <Caption f={L('motion')} at={34} out={86} x={W - M - 330} y={H - 120} width={330} lines={['Three silk ribbons', 'Spline-driven, continuous twist']} />
      </>}
      {chapter === 'web' && f >= 474 && <>
        <Grid f={L('web')} at={36} out={116} w={W} h={H} cols={12} rows={6} opacity={0.12} />
        <Kinetic f={L('web')} at={40} out={116} text="Web." x={M} y={H - 150} size={150} italic />
        <FocusMark f={L('web')} at={56} out={112} x={phoneP[0]} y={phoneP[1]} />
        <Caption f={L('web')} at={50} out={116} x={W - M - 330} y={H - 120} width={330} lines={['Hero loop — desktop & mobile', 'The film becomes the interface']} />
      </>}
      {chapter === 'tech' && <>
        <Kinetic f={L('tech')} at={18} out={86} text="Creative technology." x={M} y={H - 240} size={120} italic />
        <div style={{ position: 'absolute', left: M, top: 150 }}>
          {['Mesh', 'Normal', 'Light', 'Material', 'Grain', 'Render'].map((t, i) => (
            <Line key={t} f={L('tech')} at={i * 15} out={86} text={`${String(i + 1).padStart(2, '0')} — ${t}`} size={13} />
          ))}
        </div>
      </>}
      {chapter === 'montage' && (
        <div style={{ position: 'absolute', left: M, bottom: 80 }}>
          <Line f={(f - 650) % 21} at={0} out={21} size={16}
            text={`${String(Math.min(6, Math.floor((f - 650) / 21) + 1)).padStart(2, '0')} / 06 — ${['Type', 'Silk', 'Paper', 'Form', 'Ribbon', 'Light'][Math.min(5, Math.floor((f - 650) / 21))]}`} />
        </div>
      )}
      {chapter === 'end' && (
        <Caption f={L('end')} at={44} x={M} y={H - 120} color={C.burgundy} lines={['The Art of Becoming — Project 001', 'Motion Lab · technical preview']} />
      )}
    </AbsoluteFill>
  );
};
