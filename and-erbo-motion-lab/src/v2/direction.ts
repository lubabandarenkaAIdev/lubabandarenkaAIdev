import { EASE } from '../animation/motion';
import type { Vec3 } from './stage/Stage';

/**
 * Camera direction helpers. A shot is a list of keys; between keys the camera eases
 * (default: symmetric drift ease, so moves start and land softly like a dolly on a track).
 */
export type CamKey = {
  f: number;
  pos: Vec3;
  target: Vec3;
  fov?: number;
  focus?: number; // world distance in focus (rack focus)
  roll?: number;
  ease?: (t: number) => number;
};

export type CamState = { pos: Vec3; target: Vec3; fov: number; focus: number; roll: number };

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export const camAt = (f: number, keys: CamKey[]): CamState => {
  const k = [...keys].sort((a, b) => a.f - b.f);
  const state = (c: CamKey): CamState => ({
    pos: c.pos, target: c.target, fov: c.fov ?? 30, focus: c.focus ?? dist(c.pos, c.target), roll: c.roll ?? 0,
  });
  if (f <= k[0].f) return state(k[0]);
  if (f >= k[k.length - 1].f) return state(k[k.length - 1]);
  let i = 0;
  while (k[i + 1].f < f) i++;
  const a = state(k[i]), b = state(k[i + 1]);
  const t = (k[i + 1].ease ?? EASE.drift)((f - k[i].f) / (k[i + 1].f - k[i].f));
  return {
    pos: lerp3(a.pos, b.pos, t), target: lerp3(a.target, b.target, t), fov: lerp(a.fov, b.fov, t),
    focus: lerp(a.focus, b.focus, t), roll: lerp(a.roll, b.roll, t),
  };
};

/** point on a horizontal orbit around `c` */
export const orbit = (c: Vec3, radius: number, angle: number, height = 0): Vec3 => [
  c[0] + Math.sin(angle) * radius, c[1] + height, c[2] + Math.cos(angle) * radius,
];

/** hand-held breathing: tiny periodic offsets (deterministic), amplitude in world units */
export const breathe = (f: number, amp = 0.02, seed = 0): Vec3 => [
  Math.sin(f * 0.031 + seed) * amp, Math.sin(f * 0.023 + seed * 2.1) * amp * 0.7, Math.sin(f * 0.017 + seed * 0.7) * amp * 0.5,
];

export const add3 = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** 0..1 progress of f across [a,b] with ease */
export const prog = (f: number, a: number, b: number, ease: (t: number) => number = EASE.drift) =>
  ease(Math.min(1, Math.max(0, (f - a) / (b - a))));

import * as THREE from 'three';
const _cam = new THREE.PerspectiveCamera();
const _v = new THREE.Vector3();
/**
 * Project a world point to composition pixels with the same camera the 3D stage uses.
 * Lets editorial graphics (dimension lines, focus marks, captions) stick to real objects.
 */
export const project = (cam: CamState, w: number, h: number, p: Vec3): [number, number] => {
  _cam.fov = cam.fov; _cam.aspect = w / h; _cam.near = 0.02; _cam.far = 200;
  _cam.position.set(...cam.pos);
  _cam.up.set(Math.sin(cam.roll), Math.cos(cam.roll), 0);
  _cam.lookAt(...cam.target);
  _cam.updateProjectionMatrix();
  _cam.updateMatrixWorld();
  _v.set(...p).project(_cam);
  return [(_v.x * 0.5 + 0.5) * w, (-_v.y * 0.5 + 0.5) * h];
};
