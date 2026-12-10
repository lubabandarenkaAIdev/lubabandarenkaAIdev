import React from 'react';
import { brand } from '../../brand/brand.config';
import { EASE, tween } from '../../animation/motion';
import { ReliefSpec } from '../../materials/Surface';
import { CameraRig, KeyLight, Stage, Surface3D, Vec3 } from '../stage/Stage';
import { ArchScreen, LetterPose, Type3D } from '../stage/Objects';
import { MaterialKind } from '../stage/materials';
import { add3, breathe, camAt, CamKey } from '../direction';
import { DeformValues } from '../stage/deform';
import { EnvLook } from '../stage/env';
import { PortalBackdrop } from '../transitions';

const C = brand.colors;
export type SceneBase = { f: number; w: number; h: number; keys: CamKey[]; transparent?: boolean; grainStatic?: boolean; dofScale?: number };

const lightArc = (f: number, a: [number, number], span: [number, number], r = 9, height = 5, z = 6): Vec3 => {
  const ang = tween(f, span, a, EASE.drift);
  return [Math.cos(ang) * r, height, Math.sin(ang) * r * 0.4 + z];
};

// ─────────────────────────────────────────────────────────────── silk ──
export const SilkScene: React.FC<SceneBase & {
  material?: MaterialKind;
  deform?: (f: number) => Partial<DeformValues>;
  light?: { arc: [number, number]; span: [number, number]; height?: number; intensity?: number };
  gobo?: { n: number; drift: (f: number) => Vec3; rot?: Vec3; w?: number; h?: number; open?: number } | null;
  rim?: string;
  relief?: { spec: ReliefSpec; amount: number; scale: (f: number) => number; ink?: number };
  size?: [number, number];
  background?: string;
  bokeh?: number;
  exposure?: number;
  env?: EnvLook;
  lightPos?: Vec3;
  extra?: React.ReactNode;
  envIntensity?: number;
  repeat?: number;
}> = ({ f, w, h, keys, repeat, material = 'silk', deform, light, gobo, lightPos, extra, envIntensity = 1, rim = '#F4B9A8', relief, size = [22, 14], background = C.wine,
  transparent, grainStatic, bokeh = 6, exposure = 1, env = 'studio', dofScale = 1 }) => {
  const cam = camAt(f, keys);
  const L = light ?? { arc: [2.2, 1.4], span: [0, 300] as [number, number] };
  const lp = lightPos ?? lightArc(f, L.arc, L.span, 9, L.height ?? 5);
  return (
    <Stage width={w} height={h} background={transparent ? 'transparent' : background} exposure={exposure} env={env} envIntensity={envIntensity} grainStatic={grainStatic}
      dof={{ focus: cam.focus, range: Math.max(0.4, cam.focus * 0.35), bokeh: bokeh * dofScale }}>
      <CameraRig pos={add3(cam.pos, breathe(f, 0.012))} target={cam.target} fov={cam.fov} roll={cam.roll} />
      <KeyLight pos={lp} intensity={L.intensity ?? 3.2} area={12} shadowSize={4096} />
      <KeyLight pos={[-lp[0] * 0.6, 1, -4]} intensity={1.6} shadow={false} color={rim} />
      {gobo && <ArchScreen n={gobo.n} position={gobo.drift(f)} rotation={gobo.rot ?? [0.3, -0.5, 0.1]} w={gobo.w ?? 12} h={gobo.h ?? 9} open={gobo.open} />}
      <Surface3D material={material} size={size} seg={[380, 260]} repeat={repeat}
        relief={relief ? { spec: relief.spec, amount: relief.amount, scale: relief.scale(f), ink: relief.ink ? { amount: relief.ink, color: C.ivory } : undefined } : undefined}
        deform={{ amp: 0.55, scale: 1, crease: 0.45, wrinkle: 0.06, ...(deform?.(f) ?? { phase: f * 0.004 }) }} />
      {extra}
    </Stage>
  );
};

// ────────────────────────────────────────────────── volumetric typography ──
/** letters gather from a scattered, rotated state into the word (staggered), with a lacquer light sweep */
export const assemble = (f: number, at: number, dur = 34, stagger = 3, spread = 1) => (i: number, n: number): LetterPose => {
  const t = tween(f, [at + i * stagger, at + i * stagger + dur], [0, 1], EASE.settle);
  const s = Math.sin(i * 12.9898) * 43758.5453, r = s - Math.floor(s);
  const u = 1 - t;
  return {
    x: u * (r - 0.5) * 0.6 * spread, y: u * (0.6 + r * 0.5) * spread, z: u * (1.5 + r * 2) * spread,
    rx: u * (0.9 + r) , ry: u * (i - n / 2) * 0.25, rz: u * (r - 0.5) * 0.6, s: 0.6 + 0.4 * t, visible: t > 0.001,
  };
};

export const TypeScene: React.FC<SceneBase & {
  text: string; face?: 'roman' | 'italic'; material?: MaterialKind; color?: string; size?: number; depth?: number;
  letter?: (i: number, n: number) => LetterPose; backdrop?: MaterialKind; backdropColor?: string; background?: string;
  light?: { arc: [number, number]; span: [number, number]; height?: number; intensity?: number };
  typePos?: Vec3; typeRot?: Vec3; tracking?: number; env?: EnvLook; extra?: React.ReactNode;
  portal?: { center: Vec3; radius: number };
}> = ({ f, w, h, keys, text, face = 'italic', material = 'lacquer', color = C.burgundy, size = 1.4, depth = 0.22, letter,
  backdrop = 'velvet', backdropColor, background = '#170204', light, typePos = [0, 0, 0], typeRot = [0, 0, 0], tracking = 0.02,
  transparent, env = 'studio', extra, dofScale = 1, portal }) => {
  const cam = camAt(f, keys);
  const L = light ?? { arc: [0.6, 1.4], span: [0, 120] as [number, number], height: 6 };
  const lp = lightArc(f, L.arc, L.span, 7, L.height ?? 6, 5);
  return (
    <Stage width={w} height={h} background={transparent || portal ? 'transparent' : background} env={env}
      dof={{ focus: cam.focus, range: Math.max(0.3, cam.focus * 0.18), bokeh: 6 * dofScale }}>
      <CameraRig pos={add3(cam.pos, breathe(f, 0.01, 3))} target={cam.target} fov={cam.fov} roll={cam.roll} />
      <KeyLight pos={lp} intensity={L.intensity ?? 2.6} area={8} />
      <KeyLight pos={[-4, -1, 3]} intensity={0.9} shadow={false} color="#F4B9A8" />
      <Type3D text={text} face={face} size={size} depth={depth} material={material} color={color} letter={letter}
        position={typePos} rotation={typeRot} tracking={tracking} />
      {portal && <PortalBackdrop center={portal.center} radius={portal.radius} z={portal.center[2]} material={backdrop === 'velvet' ? 'velvet' : 'plaster'} color={backdropColor ?? brand.colors.wine} />}
      {backdrop && !transparent && !portal && (
        <Surface3D material={backdrop} color={backdropColor} size={[34, 22]} seg={[180, 130]} position={[0, 0, -1.6]}
          deform={{ phase: f * 0.006, amp: 0.7, scale: 0.32, crease: 0.4 }} />
      )}
      {extra}
    </Stage>
  );
};

// ───────────────────────────────────────────────── letterpress paper ──
export const PaperScene: React.FC<SceneBase & {
  relief?: ReliefSpec; reliefDepth?: number; press?: [number, number];
  print?: ReliefSpec; printColor?: string;
  sheets?: Array<{ pos: Vec3; rot: Vec3; color?: string }>;
  light?: { arc: [number, number]; span: [number, number]; height?: number; intensity?: number };
  curl?: [number, number]; background?: string; gobo?: { n: number; drift: (f: number) => Vec3; rot?: Vec3 } | null;
  extra?: React.ReactNode; paperColor?: string; size?: [number, number];
}> = ({ f, w, h, keys, relief, reliefDepth = -10, press, print, printColor, sheets = [], light, curl = [0.003, 0.005],
  background = C.ivory, gobo, extra, paperColor, size = [12, 6.75], transparent, dofScale = 1 }) => {
  const cam = camAt(f, keys);
  const L = light ?? { arc: [3.0, 2.6], span: [0, 150] as [number, number], height: 2.6 };
  const ang = tween(f, L.span, L.arc, EASE.drift);
  const lp: Vec3 = [Math.cos(ang) * 9, L.height ?? 2.6, 2.6 + Math.sin(ang) * 2];
  const pressT = press ? tween(f, press, [0, 1], EASE.settle) : 1;
  return (
    <Stage width={w} height={h} background={transparent ? 'transparent' : background} env="ivory" envIntensity={1.15}
      dof={{ focus: cam.focus, range: Math.max(0.5, cam.focus * 0.3), bokeh: 5 * dofScale }}>
      <CameraRig pos={add3(cam.pos, breathe(f, 0.008, 5))} target={cam.target} fov={cam.fov} roll={cam.roll} />
      <KeyLight pos={lp} intensity={L.intensity ?? 3.4} color="#FFF8F0" area={9} />
      {gobo && <ArchScreen n={gobo.n} position={gobo.drift(f)} rotation={gobo.rot ?? [0.2, -1.0, 0]} w={12} h={9} />}
      {sheets.map((s, i) => (
        <Surface3D key={i} material="paper" color={s.color} size={size} seg={[60, 40]} position={s.pos} rotation={s.rot}
          deform={{ curl: [curl[0] * 0.6, curl[1] * 0.6] }} />
      ))}
      <Surface3D material="paper" color={paperColor} size={size} seg={[200, 120]}
        relief={relief ? { spec: relief, amount: reliefDepth, scale: 0.15 + 0.85 * pressT } : undefined}
        print={print ? { spec: print, color: printColor } : undefined}
        deform={{ curl }} />
      {extra}
    </Stage>
  );
};
