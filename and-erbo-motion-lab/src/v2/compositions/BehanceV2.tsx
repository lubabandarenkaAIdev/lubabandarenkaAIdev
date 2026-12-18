import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { brand } from '../../brand/brand.config';
import { EASE, tween } from '../../animation/motion';
import { brandRelief, textRelief } from '../../materials/relief';
import { assemble, PaperScene, SilkScene, TypeScene } from '../scenes/Materials';
import { CardSpec, DigitalScene, FormScene } from '../scenes/Spaces';
import { paintPalette, paintPhone, paintSite, paintType } from '../scenes/paint';
import { camAt, CamKey, project } from '../direction';
import { LightBorder, PageSheet, PageTurn, Veil } from '../transitions';
import { Caption, Dimension, Folio, Grid, Kinetic, Line } from '../overlay/Editorial';
import timeline from '../../timelines/behance.json';

/**
 * BEHANCE CASE FILM V2 — 1920×1080, 30 s, V1 timeline (soundtrack sync kept).
 * Reads like a printed case study: chapter folios, plate numbers, measured drawings.
 * title · concept · materials (three plates) · typography · composition · palette (swatches on the ticks)
 * · identity (letterpress) · system (applications) · end card.
 */
export const BEHANCE_V2_FRAMES = timeline.duration;
const W = 1920, H = 1080;
const C = brand.colors;
const M = 72;
const sc = timeline.scenes as unknown as Record<string, [number, number]>;
const ORDER = ['title', 'concept', 'materials', 'typography', 'composition', 'palette', 'identity', 'system', 'end'];
const TITLES: Record<string, string> = {
  title: 'Case Study', concept: 'Concept', materials: 'Materials', typography: 'Typography', composition: 'Composition',
  palette: 'Palette', identity: 'Identity', system: 'System', end: brand.name,
};
const serif = brand.fonts.display, sans = brand.fonts.sans;
const inRange = (f: number, r: [number, number]) => f >= r[0] && f < r[1];

const wordmark = brandRelief('be2-wordmark', 'wordmark', 0.085, 0.5, 0.45, 0.0035);
const descriptor = textRelief('be2-desc', [
  { text: brand.descriptor.toUpperCase(), size: 0.0175, x: 0.5, y: 0.575, family: brand.fonts.sans, tracking: 0.32, weight: 500 },
], 0.001);
const sheetPrint = textRelief('be2-sheet', [
  { text: 'THE ART OF BECOMING', size: 0.03, x: 0.5, y: 0.47, family: brand.fonts.sans, tracking: 0.4, weight: 500 },
  { text: 'Case study — Project 001', size: 0.022, x: 0.5, y: 0.53, family: brand.fonts.display, tracking: 0.02, weight: 400, italic: true },
], 0.001);
const typeSheet = textRelief('be2-typesheet', [
  { text: 'II — TYPOGRAPHY', size: 0.028, x: 0.5, y: 0.5, family: brand.fonts.sans, tracking: 0.4, weight: 500 },
], 0.001);

// ── cameras ──
const TITLE: CamKey[] = [
  { f: 0, pos: [-1.8, -0.6, 4.4], target: [-0.3, 0.15, 0], fov: 32, focus: 4.4 },
  { f: 100, pos: [0.9, -0.4, 5.6], target: [0.1, 0.15, 0], fov: 32, focus: 5.6 },
];
const CONCEPT: CamKey[] = [
  { f: 0, pos: [4.6, 1.6, 10.6], target: [0.2, -0.6, 0], fov: 30 },
  { f: 120, pos: [-3.4, 1.1, 11.4], target: [-0.1, -0.5, 0], fov: 30 },
];
const PL1: CamKey[] = [
  { f: 0, pos: [-0.8, -2.6, 4.6], target: [0, 0.5, 0], fov: 32, focus: 3.6 },
  { f: 50, pos: [-0.2, -2.3, 4.2], target: [0.1, 0.6, 0], fov: 32, focus: 4.6 },
];
const PL2: CamKey[] = [
  { f: 0, pos: [-1.4, -1.1, 2.6], target: [-0.5, 0.3, 0], fov: 32, focus: 2.9 },
  { f: 50, pos: [-0.2, -1.0, 2.5], target: [0.4, 0.3, 0], fov: 32, focus: 2.8 },
];
const PL3: CamKey[] = [
  { f: 0, pos: [3.4, -0.4, 8.2], target: [0, -1.0, 0], fov: 30, focus: 8.4 },
  { f: 50, pos: [1.8, -0.5, 7.8], target: [0, -1.0, 0], fov: 30, focus: 8.0 },
];
const TYPO: CamKey[] = [
  { f: 0, pos: [-2.4, -0.5, 5.4], target: [0, 0.4, 0], fov: 30, focus: 5.8 },
  { f: 120, pos: [2.2, -0.2, 5.0], target: [0, 0.4, 0], fov: 30, focus: 5.4 },
];
const COMP: CamKey[] = [
  { f: 0, pos: [0.0, 1.0, 12.6], target: [0, -0.6, 0], fov: 30 },
  { f: 120, pos: [1.2, 0.6, 11.6], target: [0.2, -0.6, 0], fov: 30 },
];
const PAL: CamKey[] = [
  { f: 0, pos: [-0.6, 0.6, 8.2], target: [0, 0, 0], fov: 34, focus: 8.0 },
  { f: 60, pos: [0.6, 0.3, 7.4], target: [0.1, 0, 0], fov: 34, focus: 7.3 },
];
const IDENT: CamKey[] = [
  { f: 0, pos: [-0.6, -2.5, 6.2], target: [0, 0.05, 0], fov: 38 },
  { f: 90, pos: [0.4, -1.8, 6.6], target: [0.1, 0.12, 0], fov: 36 },
];
const SYS: CamKey[] = [
  { f: 0, pos: [-1.2, 0.8, 11.8], target: [0.2, 0, 0], fov: 34, focus: 11.0 },
  { f: 60, pos: [0.8, 0.5, 10.9], target: [0.3, 0, 0], fov: 34, focus: 10.2 },
];
const END: CamKey[] = [
  { f: 0, pos: [0.0, -2.4, 7.8], target: [0, 0.0, 0], fov: 36 },
  { f: 90, pos: [0.15, -1.8, 7.3], target: [0, 0.06, 0], fov: 36 },
];

// palette swatches: six lacquered chips land on the six ticks
const SW: Array<[string, string]> = [['Burgundy', C.burgundy], ['Wine', C.wine], ['Ivory', C.ivory], ['Black', C.black], ['Charcoal', C.charcoal], ['Taupe', C.taupe]];
const swatch = (name: string, hex: string, i: number): CardSpec => ({
  id: `sw-${name}`, size: [1.05, 1.5], frame: 0.025,
  paint: (x, w, h) => {
    x.fillStyle = C.ivory; x.fillRect(0, 0, w, h);
    x.fillStyle = hex; x.fillRect(w * 0.08, w * 0.08, w * 0.84, h * 0.66);
    if (hex === C.ivory) { x.strokeStyle = C.taupe; x.lineWidth = 2; x.strokeRect(w * 0.08, w * 0.08, w * 0.84, h * 0.66); }
    x.fillStyle = C.black; x.textBaseline = 'top';
    x.font = `400 ${h * 0.07}px "${serif}"`; x.fillText(name, w * 0.08, h * 0.76);
    x.fillStyle = C.charcoal; x.font = `500 ${h * 0.04}px "${sans}"`; x.fillText(hex.toUpperCase(), w * 0.08, h * 0.87);
  },
  pos: (f) => {
    const t = tween(f, [i * 4, i * 4 + 14], [0, 1], EASE.settle);
    return [(i - 2.5) * 1.3, 2.4 * (1 - t), 1.2 * (1 - t)];
  },
  rot: (f) => {
    const t = tween(f, [i * 4, i * 4 + 14], [0, 1], EASE.settle);
    return [-0.9 * (1 - t), (i - 2.5) * -0.05, (i % 2 ? 0.2 : -0.2) * (1 - t)];
  },
});
const SWATCHES = SW.map(([n, h], i) => swatch(n, h, i));

const SYSCARDS: CardSpec[] = [
  { id: 'site', size: [4.2, 2.36], paint: paintSite, frame: 0.05, glass: true, emissive: 0.35, pos: (f) => [-0.9 + f * 0.003, 0.3, 0.4], rot: () => [0.03, 0.22, 0] },
  { id: 'phone', size: [1.05, 2.1], paint: paintPhone, frame: 0.05, glass: true, emissive: 0.35, pos: (f) => [2.0, -0.2 + f * 0.002, 1.4], rot: () => [0.02, -0.3, 0.03] },
  { id: 'type', size: [1.7, 2.2], paint: paintType, frame: 0.03, pos: (f) => [-3.6, -0.4 - f * 0.002, 1.0], rot: () => [0, 0.42, -0.02] },
  { id: 'palette', size: [2.0, 1.2], paint: paintPalette, frame: 0.03, pos: (f) => [3.6, 1.4 - f * 0.002, 0.2], rot: () => [0, -0.4, 0.03] },
];

// ── scenes ──
const Title: React.FC<{ k: number }> = ({ k }) => (
  <TypeScene f={k} w={W} h={H} keys={TITLE} text="becoming" size={0.78} depth={0.22} backdropColor={C.wine}
    letter={assemble(k, 6, 40, 4, 0.9)} light={{ arc: [-1.0, 1.0], span: [0, 100], height: 6, intensity: 4.4 }} />
);
const Concept: React.FC<{ k: number }> = ({ k }) => <FormScene f={k} w={W} h={H} keys={CONCEPT} sun={[0.6, -0.7]} sunSpan={[0, 120]} />;
const Plate1: React.FC<{ k: number }> = ({ k }) => (
  <SilkScene f={k} w={W} h={H} keys={PL1} bokeh={7} envIntensity={1.3}
    light={{ arc: [2.8, 2.2], span: [0, 50], height: 4.2, intensity: 3.4 }}
    gobo={{ n: 5, w: 10, h: 8, open: 0.45, drift: (q) => [-3.2 + q * 0.02, 2.5, 3.8], rot: [0.34, -0.55, 0.08] }}
    deform={(q) => ({ phase: 1.2 + q * 0.012, amp: 0.55, scale: 1, crease: 0.45, wrinkle: 0.035 })} />
);
const Plate2: React.FC<{ k: number }> = ({ k }) => (
  <PaperScene f={60 + k} w={W} h={H} keys={PL2} relief={wordmark} light={{ arc: [3.4, 3.1], span: [0, 200], height: 1.5 }} />
);
const Plate3: React.FC<{ k: number }> = ({ k }) => <FormScene f={40 + k} w={W} h={H} keys={PL3} sun={[-0.2, 0.2]} sunSpan={[0, 100]} showRibbon={false} />;
const Typography: React.FC<{ k: number }> = ({ k }) => (
  <TypeScene f={k} w={W} h={H} keys={TYPO} text="Aa" face="roman" size={2.2} depth={0.4} backdropColor={C.wine}
    letter={(i) => ({ ry: Math.sin(k * 0.02 + i) * 0.08, z: i * 0.15 })}
    light={{ arc: [-1.4, 1.2], span: [0, 120], height: 6, intensity: 4.2 }} />
);
const Composition: React.FC<{ k: number }> = ({ k }) => <FormScene f={k} w={W} h={H} keys={COMP} sun={[-0.8, 0.4]} sunSpan={[0, 120]} />;
const Palette: React.FC<{ k: number }> = ({ k }) => <DigitalScene f={k} w={W} h={H} keys={PAL} showWire={false} cards={SWATCHES} background="#1C0305" />;
const Identity: React.FC<{ k: number }> = ({ k }) => (
  <PaperScene f={k} w={W} h={H} keys={IDENT} relief={wordmark} print={descriptor} press={[10, 24]}
    sheets={[{ pos: [0.6, -0.45, -0.25], rot: [0, 0, 0.05] }, { pos: [-0.8, 0.35, -0.45], rot: [0, 0, -0.04], color: C.paperShadow }]} />
);
const System: React.FC<{ k: number }> = ({ k }) => <DigitalScene f={k} w={W} h={H} keys={SYS} split={() => 1.2} cards={SYSCARDS} />;

export const BehanceV2: React.FC = () => {
  const f = useCurrentFrame();
  const L = (k: string) => f - sc[k][0];
  const chapter = ORDER.find((k) => inRange(f, sc[k])) ?? 'end';
  const ci = ORDER.indexOf(chapter);
  const plate = Math.min(2, Math.floor(Math.max(0, L('materials')) / 50));
  const pk = L('materials') - plate * 50;

  let scene: React.ReactNode;
  if (f < 96) scene = <Title k={f} />;
  else if (f < 130) scene = <PageTurn f={f} at={96} dur={32} w={W} h={H} from={<Title k={f} />} to={<Concept k={L('concept')} />}
    sheet={(p) => <PageSheet p={p} w={W} h={H} print={{ spec: sheetPrint, color: C.burgundy }} />} />;
  else if (f < 206) scene = <Concept k={L('concept')} />;
  else if (f < 240) scene = <Veil f={f} at={208} dur={30} w={W} h={H} side={1} from={<Concept k={L('concept')} />} to={<Plate1 k={L('materials')} />} />;
  else if (f < 366) {
    const P = [Plate1, Plate2, Plate3];
    const Cur = P[plate];
    // each plate hands over to the next through a light streak
    if (plate < 2 && pk >= 40) { const Nx = P[plate + 1]; scene = <LightBorder f={pk} at={40} dur={14} w={W} h={H} angle={100} from={<Cur k={pk} />} to={<Nx k={pk - 50} />} />; }
    else if (plate > 0 && pk < 4) { const Pv = P[plate - 1]; scene = <LightBorder f={pk + 50} at={40} dur={14} w={W} h={H} angle={100} from={<Pv k={pk + 50} />} to={<Cur k={pk} />} />; }
    else scene = <Cur k={pk} />;
  }
  else if (f < 400) scene = <PageTurn f={f} at={366} dur={32} w={W} h={H} from={<Plate3 k={pk} />} to={<Typography k={L('typography')} />}
    sheet={(p) => <PageSheet p={p} w={W} h={H} print={{ spec: typeSheet, color: C.burgundy }} />} />;
  else if (f < 480) scene = <Typography k={L('typography')} />;
  else if (f < 516) scene = <Veil f={f} at={484} dur={30} w={W} h={H} side={-1} vertical from={<Typography k={L('typography')} />} to={<Composition k={L('composition')} />} />;
  else if (f < 600) scene = <Composition k={L('composition')} />;
  else if (f < 666) scene = <Palette k={L('palette')} />;
  else if (f < 690) scene = <LightBorder f={f} at={666} dur={18} w={W} h={H} angle={100} from={<Palette k={L('palette')} />} to={<Identity k={L('identity')} />} />;
  else if (f < 756) scene = <Identity k={L('identity')} />;
  else if (f < 816) scene = <System k={L('system')} />;
  else scene = <PaperScene f={L('end')} w={W} h={H} keys={END} relief={wordmark} print={descriptor} press={[4, 20]}
    light={{ arc: [3.2, 2.7], span: [0, 90], height: 2.4 }} sheets={[{ pos: [0.5, -0.4, -0.25], rot: [0, 0, 0.04] }]} />;

  const lightBg = ['concept', 'identity', 'composition', 'end'].includes(chapter) || (chapter === 'materials' && plate > 0);
  const ink = lightBg ? C.wine : C.ivory;

  // measured drawing over the still life
  const cc = camAt(L('concept'), CONCEPT);
  const a1 = project(cc, W, H, [1.5, 1.45, -1.2]), a2 = project(cc, W, H, [1.5, -2.4, -1.2]);
  const ax = project(cc, W, H, [2.55, 0, -1.2])[0];
  const p1 = project(cc, W, H, [-2.6, -2.4, 0.6]), p2 = project(cc, W, H, [-0.6, -2.4, 0.6]);
  const compCam = camAt(L('composition'), COMP);
  const hz = project(compCam, W, H, [0, -2.4, -4])[1];

  return (
    <AbsoluteFill style={{ background: C.wine }}>
      {scene}
      {chapter !== 'end' && chapter !== 'title' && <Folio f={f} w={W} chapter={TITLES[chapter]} index={ci} total={8} color={ink} side={M}
        progress={(f - sc[chapter][0]) / (sc[chapter][1] - sc[chapter][0])} at={4} />}

      {chapter === 'title' && <>
        <div style={{ position: 'absolute', left: M, top: 60 }}>
          <Line f={f} at={10} out={90} text={`${brand.name} — Motion Lab`} size={14} />
        </div>
        <Kinetic f={f} at={40} out={90} text="The Art of Becoming" x={M} y={H - 230} size={118} italic />
        <Caption f={f} at={52} out={90} x={M} y={H - 110} lines={['Case study — Project 001', 'Material · Light · Form · Time']} />
      </>}
      {chapter === 'concept' && f >= 128 && <>
        <Dimension f={L('concept')} at={14} out={110} x1={ax} y1={a1[1]} x2={ax} y2={a2[1]} label="ARCH · 1 : 2.4" color={C.wine} />
        <Dimension f={L('concept')} at={26} out={110} x1={p1[0]} y1={p1[1] + 40} x2={p2[0]} y2={p2[1] + 40} label="PLINTH · Ø 1.6" color={C.wine} />
        <div style={{ position: 'absolute', left: M, top: 150 }}>
          {['Material', 'Light', 'Form', 'Time'].map((t, i) => (
            <Line key={t} f={f} at={[106, 118, 130, 142][i]} out={sc.concept[1]} text={`0${i + 1} — ${t}`} size={14} color={C.wine} />
          ))}
        </div>
        <Kinetic f={L('concept')} at={36} out={112} text="A brand that is becoming." x={M} y={H - 150} size={84} italic color={C.wine} />
      </>}
      {chapter === 'materials' && f >= 232 && (
        <Caption f={pk} at={plate === 0 ? 10 : 6} out={44} x={M} y={H - 120} color={ink}
          lines={[['Pl. 01 — Silk charmeuse', 'Pl. 02 — Cotton paper', 'Pl. 03 — Plaster & lacquer'][plate], ['Arcade light, slow fold', 'Blind deboss, raking light', 'Sun path, architectural shadow'][plate]]} />
      )}
      {chapter === 'typography' && f >= 398 && <>
        <Grid f={L('typography')} at={34} out={116} w={W} h={H} cols={12} rows={6} opacity={0.12} />
        <Caption f={L('typography')} at={40} out={116} x={W - M - 360} y={H - 140} width={360}
          lines={['Cormorant Garamond — display, italic', 'Inter — captions, tracking 0.24 em', 'Lowercase wordmark: and.erbo']} />
      </>}
      {chapter === 'composition' && f >= 512 && <>
        <Grid f={L('composition')} at={26} out={116} w={W} h={H} cols={12} rows={6} opacity={0.16} color={C.wine} />
        <div style={{ position: 'absolute', left: 0, right: 0, top: hz, height: 1, background: C.wine, opacity: 0.5 * tween(L('composition'), [30, 50], [0, 1]) }} />
        <Caption f={L('composition')} at={34} out={116} x={M} y={H - 120} color={C.wine} lines={['12-column grid · horizon at ⅔', 'Asymmetric balance, generous margins']} />
      </>}
      {chapter === 'palette' && (
        <Caption f={L('palette')} at={28} out={60} x={M} y={H - 120} lines={['Six colours, no gradients', 'Burgundy leads, ivory breathes']} />
      )}
      {chapter === 'identity' && f >= 690 && (
        <Caption f={L('identity')} at={24} out={88} x={M} y={H - 120} color={C.wine} lines={['Wordmark — provisional', 'Blind deboss into cotton']} />
      )}
      {chapter === 'system' && <>
        <Kinetic f={L('system')} at={6} out={58} text="One system, every surface." x={M} y={H - 150} size={76} italic />
      </>}
      {chapter === 'end' && (
        <Caption f={L('end')} at={30} x={M} y={H - 120} color={C.burgundy} lines={['The Art of Becoming — Project 001', 'Motion Lab · technical preview']} />
      )}
    </AbsoluteFill>
  );
};
