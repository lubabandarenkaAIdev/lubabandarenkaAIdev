import React, { useMemo } from 'react';
import * as THREE from 'three';
import { AbsoluteFill } from 'remotion';
import { brand } from '../brand/brand.config';
import { EASE, tween } from '../animation/motion';
import { CameraRig, KeyLight, Stage, Surface3D, Vec3 } from './stage/Stage';
import { makeMaterial } from './stage/materials';

/**
 * V2 transitions — each one is an event inside the material world, not a video effect:
 *   Veil        a silk sheet sweeps across the lens; the cut hides behind the fabric
 *   LightBorder a travelling highlight becomes the border between two scenes
 *   PageTurn    a paper sheet lifts on its hinge and opens onto the next (digital) space
 *   PortalHole  (used inside TypeScene) the backdrop opens behind a letter's counter
 */

type T = { f: number; at: number; dur: number; w: number; h: number; from: React.ReactNode; to: React.ReactNode };

// ───────────────────────────────────────────────────────────────── veil ──
export const veilCover = (f: number, at: number, dur: number) => tween(f, [at, at + dur], [0, 1], EASE.linear);

/** A silk sheet crossing the camera. `side` = direction (+1 left→right). The swap happens at full cover. */
export const VeilSheet: React.FC<{ p: number; w: number; h: number; side?: number; material?: 'silk' | 'ivorySilk'; vertical?: boolean }> = ({
  p, w, h, side = 1, material = 'silk', vertical = false,
}) => {
  // sheet travels from off-screen to off-screen; centred (full cover) at p = 0.5
  const span = vertical ? 7 : 12;
  const x = (EASE.drift(p) - 0.5) * 2 * span * side;
  const bend = Math.sin(p * Math.PI);
  return (
    <Stage width={w} height={h} background="transparent" dof={{ focus: 3.2, range: 1.4, bokeh: 7 }} vignette={0}>
      <CameraRig pos={[0, 0, 3.2]} target={[0, 0, 0]} fov={vertical ? 70 : 50} />
      <KeyLight pos={[-4 * side, 4, 5]} intensity={3.4} area={8} />
      <KeyLight pos={[4 * side, -2, 1]} intensity={1.6} shadow={false} color="#F4B9A8" />
      <group position={[vertical ? 0 : x, vertical ? -x : 0, 0]} rotation={[0, 0, vertical ? 0 : -0.12 * side]}>
        <Surface3D material={material} size={vertical ? [9, 14] : [14, 8]} seg={[200, 140]}
          deform={{ phase: p * 6, amp: 0.45, scale: 1.1, crease: 0.5, wrinkle: 0.05, wave: [0, 1.6, 0.6 * bend, vertical ? Math.PI / 2 : 0] }} />
      </group>
    </Stage>
  );
};

export const Veil: React.FC<T & { side?: number; material?: 'silk' | 'ivorySilk'; vertical?: boolean }> = ({ f, at, dur, w, h, from, to, side, material, vertical }) => {
  const p = veilCover(f, at, dur);
  const showTo = p >= 0.5;
  return (
    <AbsoluteFill>
      {showTo ? to : from}
      {p > 0 && p < 1 && <AbsoluteFill><VeilSheet p={p} w={w} h={h} side={side} material={material} vertical={vertical} /></AbsoluteFill>}
    </AbsoluteFill>
  );
};

// ──────────────────────────────────────────────────────────── light border ──
/**
 * The next scene is revealed behind a moving line of warm light; the line has a hot core,
 * a soft bloom and a faint anamorphic streak, and it slightly overexposes the old scene as it passes.
 */
export const LightBorder: React.FC<T & { angle?: number }> = ({ f, at, dur, w, h, from, to, angle = 100 }) => {
  const p = tween(f, [at, at + dur], [0, 1], EASE.editorial);
  if (p <= 0) return <>{from}</>;
  if (p >= 1) return <>{to}</>;
  const diag = Math.hypot(w, h);
  const pos = -diag / 2 + p * diag * 1.0;
  const rad = (angle * Math.PI) / 180;
  const nx = Math.cos(rad), ny = Math.sin(rad);
  // clip polygon: half-plane behind the line
  const big = diag * 2;
  const cx = w / 2 + nx * pos, cy = h / 2 + ny * pos;
  const tx = -ny, ty = nx;
  const pts = [
    [cx + tx * big, cy + ty * big], [cx - tx * big, cy - ty * big],
    [cx - tx * big - nx * big, cy - ty * big - ny * big], [cx + tx * big - nx * big, cy + ty * big - ny * big],
  ].map(([a, b]) => `${a}px ${b}px`).join(',');
  const glow = Math.sin(p * Math.PI);
  return (
    <AbsoluteFill>
      {from}
      <AbsoluteFill style={{ clipPath: `polygon(${pts})` }}>{to}</AbsoluteFill>
      <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'screen' }}>
        <div style={{
          position: 'absolute', left: cx - diag, top: cy - 3, width: diag * 2, height: 6,
          transform: `rotate(${angle - 90}deg)`, transformOrigin: `${diag}px 3px`,
          background: 'linear-gradient(90deg, rgba(255,236,220,0) 0%, rgba(255,236,220,0.95) 50%, rgba(255,236,220,0) 100%)',
          filter: 'blur(1.5px)', opacity: glow,
        }} />
        <div style={{
          position: 'absolute', left: cx - diag, top: cy - 90, width: diag * 2, height: 180,
          transform: `rotate(${angle - 90}deg)`, transformOrigin: `${diag}px 90px`,
          background: 'radial-gradient(ellipse at center, rgba(244,185,168,0.45) 0%, rgba(161,48,43,0.12) 40%, rgba(0,0,0,0) 70%)',
          opacity: glow,
        }} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ───────────────────────────────────────────────────────────── page turn ──
/** A paper sheet on a top hinge lifts toward the camera and sweeps out, opening the next space. */
export const PageSheet: React.FC<{ p: number; w: number; h: number; print?: React.ComponentProps<typeof Surface3D>['print']; relief?: React.ComponentProps<typeof Surface3D>['relief']; size?: [number, number]; fov?: number; dist?: number }> = ({
  p, w, h, print, relief, size = [12, 6.75], fov = 34, dist = 6.6,
}) => {
  const ang = EASE.gather(p) * Math.PI * 0.62;
  return (
    <Stage width={w} height={h} background="transparent" env="ivory" envIntensity={1.15} dof={null} vignette={0.1}>
      <CameraRig pos={[0, -0.6, dist]} target={[0, 0, 0]} fov={fov} />
      <KeyLight pos={[-8, 2.6, 3]} intensity={3.4} color="#FFF8F0" area={10} />
      <group position={[0, size[1] / 2, 0]} rotation={[-ang, 0, 0]}>
        <Surface3D material="paper" size={size} seg={[120, 80]} position={[0, -size[1] / 2, 0]} print={print} relief={relief}
          deform={{ curl: [0.003, 0.004 + 0.03 * Math.sin(p * Math.PI)] }} />
      </group>
    </Stage>
  );
};

export const PageTurn: React.FC<T & { sheet: (p: number) => React.ReactNode }> = ({ f, at, dur, from, to, sheet }) => {
  const p = tween(f, [at, at + dur], [0, 1], EASE.linear);
  if (p <= 0) return <>{from}</>;
  return (
    <AbsoluteFill>
      {to}
      {p < 1 && <AbsoluteFill>{sheet(p)}</AbsoluteFill>}
    </AbsoluteFill>
  );
};

// ──────────────────────────────────────────────────────────── portal hole ──
/** Flat backdrop with a circular opening (behind a letter's counter); radius grows to open the next scene. */
export const PortalBackdrop: React.FC<{ center: Vec3; radius: number; z?: number; material?: 'velvet' | 'plaster' | 'lacquer'; color?: string }> = ({
  center, radius, z = -1.6, material = 'velvet', color = brand.colors.wine,
}) => {
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  const mat = useMemo(() => makeMaterial(material, { color })!, [material, color]);
  useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-60, -40); s.lineTo(60, -40); s.lineTo(60, 40); s.lineTo(-60, 40); s.lineTo(-60, -40);
    if (radius > 0.001) {
      const hole = new THREE.Path();
      hole.absarc(center[0], center[1], radius, 0, Math.PI * 2, true);
      s.holes.push(hole);
    }
    const g = new THREE.ShapeGeometry(s, 96);
    geo.copy(g);
    g.dispose();
  }, [geo, center[0], center[1], radius]);
  return <mesh geometry={geo} material={mat} position={[0, 0, z]} receiveShadow={z < -0.6} />;
};
