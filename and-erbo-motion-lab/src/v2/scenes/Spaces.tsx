import React from 'react';
import { brand } from '../../brand/brand.config';
import { EASE, tween } from '../../animation/motion';
import { CameraRig, KeyLight, Stage, Surface3D, Vec3 } from '../stage/Stage';
import { ArchScreen, Card3D, Plinth, Ribbon, WireToMaterial } from '../stage/Objects';
import { add3, breathe, camAt } from '../direction';
import { SceneBase } from './Materials';
import { DeformValues } from '../stage/deform';

const C = brand.colors;

// ─────────────────────────────────────────────── FORM: sculptural still life ──
/**
 * Plaster plinth + lacquer dome + arch, a silk ribbon threading the composition, and the sun
 * moving through an (invisible) arcade so arch shadows travel across the forms.
 */
export const FormScene: React.FC<SceneBase & {
  sun?: [number, number]; sunSpan?: [number, number]; ribbonPhase?: (f: number) => number; background?: string; showRibbon?: boolean;
}> = ({ f, w, h, keys, sun = [-0.4, 0.5], sunSpan = [0, 200], ribbonPhase, background = '#D6CEC0', showRibbon = true, transparent, dofScale = 1 }) => {
  const cam = camAt(f, keys);
  const a = tween(f, sunSpan, sun, EASE.drift);
  const lp: Vec3 = [Math.sin(a) * 9, 7.5, Math.cos(a) * 6];
  const rp = ribbonPhase ? ribbonPhase(f) : f * 0.03;
  const wob = (k: number) => Math.sin(rp + k) * 0.25;
  return (
    <Stage width={w} height={h} background={transparent ? 'transparent' : background} env="gallery" envIntensity={0.9}
      dof={{ focus: cam.focus, range: Math.max(0.6, cam.focus * 0.25), bokeh: 4.5 * dofScale }}>
      <CameraRig pos={add3(cam.pos, breathe(f, 0.015, 7))} target={cam.target} fov={cam.fov} roll={cam.roll} />
      <KeyLight pos={lp} target={[0, -1, 0]} intensity={3.1} area={11} softness={6} />
      <KeyLight pos={[6, 2, 6]} intensity={0.5} shadow={false} color="#FFE6D8" />
      <ArchScreen n={3} position={[lp[0] * 0.45, 4.6, lp[2] * 0.45]} rotation={[Math.PI / 2 - 0.35, 0, a * 0.4]} w={12} h={10} open={0.5} />
      {/* ground + back wall: plaster */}
      <Plinth kind="block" r={12} h={0.4} position={[0, -2.6, 0]} color="#E4DCCD" />
      <Surface3D material="plaster" size={[40, 16]} seg={[2, 2]} position={[0, 3, -4.5]} color="#D8CFBF" />
      <Plinth kind="cylinder" r={1.05} h={1.7} position={[-1.5, -1.55, 0]} />
      <Plinth kind="dome" r={0.86} position={[-1.5, -0.7, 0]} material="lacquer" color={C.burgundy} />
      <Plinth kind="arch" r={0.95} h={3.8} position={[1.5, -0.5, -1.2]} />
      <Plinth kind="block" r={0.55} h={0.9} position={[3.2, -1.95, 0.6]} material="lacquer" color={C.wine} />
      <Plinth kind="cylinder" r={0.35} h={3.2} position={[-3.6, -0.8, -1.8]} />
      {showRibbon && (
        <Ribbon points={[[-7, 2.6 + wob(0), -1.5], [-3.4, 1.0 + wob(1), 1.0], [-0.4, 1.9 + wob(2), 0.6], [2.4, 0.7 + wob(3), 1.4], [5.5, 2.2 + wob(4), -0.6], [8, 1.2, -2]]}
          width={0.62} twist={3.2} phase={rp * 0.6} />
      )}
    </Stage>
  );
};

// ─────────────────────────────────────────────── EXPRESSION: colonnade + drapes ──
/** A plaster arcade in depth with silk drapes moving in a draught; the camera tracks between layers. */
export const ColonnadeScene: React.FC<SceneBase & { wind?: number; sunHeight?: number; drapeMaterial?: 'silk' | 'ivorySilk' }> = ({
  f, w, h, keys, wind = 1, sunHeight = 3.2, drapeMaterial = 'silk', transparent, dofScale = 1,
}) => {
  const cam = camAt(f, keys);
  const drape = (k: number): Partial<DeformValues> => ({
    phase: f * 0.012 * wind + k, amp: 0.35, scale: 0.9, crease: 0.2, wrinkle: 0.03,
    wave: [((f * 0.05 * wind + k * 3) % 14) - 7, 2.2, 0.35 * wind, 0],
  });
  return (
    <Stage width={w} height={h} background={transparent ? 'transparent' : '#2A0708'} env="studio" envIntensity={0.9}
      dof={{ focus: cam.focus, range: Math.max(0.6, cam.focus * 0.22), bokeh: 6 * dofScale }}>
      <CameraRig pos={add3(cam.pos, breathe(f, 0.02, 9))} target={cam.target} fov={cam.fov} roll={cam.roll} />
      <KeyLight pos={[-12, sunHeight, -2]} target={[0, -1, 0]} intensity={4.2} area={16} softness={5} color="#FFE9D4" />
      <KeyLight pos={[4, 3, 8]} intensity={0.55} shadow={false} color="#F4B9A8" />
      {/* floor */}
      <Surface3D material="plaster" size={[60, 40]} seg={[2, 2]} position={[0, -3, 0]} rotation={[-Math.PI / 2, 0, 0]} color="#CFC3B2" />
      {/* arcade layers */}
      <ArchScreen n={5} w={22} h={9} depth={0.9} position={[0, 0.9, -5]} visible open={0.62} />
      <ArchScreen n={4} w={18} h={9} depth={0.9} position={[1.5, 0.9, 1.5]} visible open={0.6} />
      {/* drapes hanging in the openings between the layers */}
      <Surface3D material={drapeMaterial} size={[2.6, 8]} seg={[90, 200]} position={[-2.2, 0.8, -2.4]} deform={drape(0)} />
      <Surface3D material={drapeMaterial} size={[2.6, 8]} seg={[90, 200]} position={[3.4, 0.8, -1.2]} deform={drape(2)} />
      <Surface3D material="velvet" color={C.wine} size={[60, 20]} seg={[2, 2]} position={[0, 4, -9]} />
    </Stage>
  );
};

// ─────────────────────────────────────────────── ribbons: energy for beats ──
export const RibbonScene: React.FC<SceneBase & { phase?: (f: number) => number; count?: number; background?: string }> = ({
  f, w, h, keys, phase, count = 3, background = '#1C0305', transparent, dofScale = 1,
}) => {
  const cam = camAt(f, keys);
  const p = phase ? phase(f) : f * 0.05;
  const ribbons: Array<{ pts: Vec3[]; w: number; mat: 'silk' | 'ivorySilk' | 'velvet' }> = [];
  for (let i = 0; i < count; i++) {
    const o = i * 1.7, y = (i - (count - 1) / 2) * 1.3;
    ribbons.push({
      mat: i === 1 ? 'ivorySilk' : 'silk', w: 0.5 + 0.25 * i,
      pts: [-8, -4, 0, 4, 8].map((x, k) => [x, y + Math.sin(p + k * 1.1 + o) * 0.9, Math.cos(p * 0.8 + k * 0.9 + o) * 1.4 - i * 0.8] as Vec3),
    });
  }
  return (
    <Stage width={w} height={h} background={transparent ? 'transparent' : background}
      dof={{ focus: cam.focus, range: Math.max(0.4, cam.focus * 0.2), bokeh: 7 * dofScale }}>
      <CameraRig pos={add3(cam.pos, breathe(f, 0.02, 11))} target={cam.target} fov={cam.fov} roll={cam.roll} />
      <KeyLight pos={[-5 + Math.sin(p * 0.3) * 3, 6, 6]} intensity={3.2} area={10} />
      <KeyLight pos={[6, -1, -3]} intensity={2} shadow={false} color="#F4B9A8" />
      {ribbons.map((r, i) => <Ribbon key={i} points={r.pts} width={r.w} twist={2.5 + i} phase={p * (0.7 + i * 0.2)} material={r.mat} />)}
      {!transparent && <Surface3D material="velvet" size={[40, 26]} seg={[120, 80]} position={[0, 0, -4]} deform={{ phase: p * 0.2, amp: 0.8, scale: 0.3 }} />}
    </Stage>
  );
};

// ─────────────────────────────────────────── DIGITAL: mesh -> material, screens ──
export type CardSpec = { id: string; size: [number, number]; paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; pos: (f: number) => Vec3; rot: (f: number) => Vec3; frame?: number; glass?: boolean; emissive?: number };

export const DigitalScene: React.FC<SceneBase & { split?: (f: number) => number; cards?: CardSpec[]; showWire?: boolean; background?: string }> = ({
  f, w, h, keys, split, cards = [], showWire = true, background = '#140203', transparent, dofScale = 1,
}) => {
  const cam = camAt(f, keys);
  return (
    <Stage width={w} height={h} background={transparent ? 'transparent' : background}
      dof={{ focus: cam.focus, range: Math.max(0.5, cam.focus * 0.25), bokeh: 5 * dofScale }}>
      <CameraRig pos={add3(cam.pos, breathe(f, 0.012, 13))} target={cam.target} fov={cam.fov} roll={cam.roll} />
      <KeyLight pos={[-6, 6, 7]} intensity={3} area={12} />
      <KeyLight pos={[6, 0, 3]} intensity={1.1} shadow={false} color="#F4B9A8" />
      {showWire && (
        <WireToMaterial size={[24, 14]} position={[0, 0, -2.5]} split={split ? split(f) : 0}
          deform={{ phase: f * 0.006, amp: 0.6, scale: 0.8, crease: 0.4 }} />
      )}
      {cards.map((c) => <Card3D key={c.id} id={c.id} size={c.size} paint={c.paint} position={c.pos(f)} rotation={c.rot(f)} frame={c.frame} glass={c.glass} emissive={c.emissive} />)}
    </Stage>
  );
};
