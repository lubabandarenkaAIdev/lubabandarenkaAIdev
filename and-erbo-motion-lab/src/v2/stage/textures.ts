import * as THREE from 'three';
import { seeded } from '../../animation/motion';

/**
 * Procedural micro-surface textures (seeded, deterministic, no image files).
 * Each returns a tangent-space normal map; they are what macro shots resolve:
 * the satin weave of silk, the fibres of cotton paper, the tooth of plaster.
 */

const cache = new Map<string, THREE.Texture>();

const valueNoise = (size: number, cell: number, rnd: () => number) => {
  const g = Math.ceil(size / cell) + 1;
  const grid = new Float32Array(g * g).map(() => rnd());
  const out = new Float32Array(size * size);
  const s = (t: number) => t * t * (3 - 2 * t);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const gx = x / cell, gy = y / cell;
      const ix = Math.floor(gx), iy = Math.floor(gy);
      const fx = s(gx - ix), fy = s(gy - iy);
      const w = (i: number, j: number) => grid[((iy + j) % (g - 1)) * g + ((ix + i) % (g - 1))];
      out[y * size + x] = (w(0, 0) * (1 - fx) + w(1, 0) * fx) * (1 - fy) + (w(0, 1) * (1 - fx) + w(1, 1) * fx) * fy;
    }
  return out;
};

/** height field -> RGBA normal map (tileable: wraps at the edges) */
const toNormalMap = (h: Float32Array, size: number, strength: number) => {
  const d = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const dx = (h[y * size + ((x + 1) % size)] - h[y * size + ((x - 1 + size) % size)]) * strength;
      const dy = (h[((y + 1) % size) * size + x] - h[((y - 1 + size) % size) * size + x]) * strength;
      const l = Math.hypot(dx, dy, 1);
      d[i * 4] = ((-dx / l) * 0.5 + 0.5) * 255;
      d[i * 4 + 1] = ((-dy / l) * 0.5 + 0.5) * 255;
      d[i * 4 + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      d[i * 4 + 3] = 255;
    }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.colorSpace = THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
};

const memo = (key: string, make: () => THREE.Texture) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key)!;
};

/** Satin silk: long warp floats with slubs (thread thickness irregularities) and a faint twill offset. */
export const silkWeave = () =>
  memo('silk', () => {
    const size = 512, threads = 96, rnd = seeded(11);
    const slub = valueNoise(size, 23, rnd);
    const thick = Array.from({ length: threads }, () => 0.75 + rnd() * 0.5);
    const h = new Float32Array(size * size);
    for (let y = 0; y < size; y++) {
      const tp = (y / size) * threads;
      const ti = Math.floor(tp), tf = tp - ti;
      for (let x = 0; x < size; x++) {
        // each thread is a rounded ridge; satin floats break every 8 threads with a step offset
        const ridge = Math.sin(Math.PI * tf) ** (1.4 / thick[ti % threads]);
        const float = ((Math.floor((x / size) * 64) + ti * 3) % 8) === 0 ? 0.55 : 1;
        h[y * size + x] = ridge * float * (0.8 + 0.4 * slub[y * size + x]);
      }
    }
    return toNormalMap(h, size, 2.2);
  });

/** Cotton paper: soft cloudy formation + short random fibres. */
export const paperFibre = () =>
  memo('paper', () => {
    const size = 1024, rnd = seeded(23);
    const a = valueNoise(size, 64, rnd), b = valueNoise(size, 16, rnd), c = valueNoise(size, 4, rnd);
    const h = new Float32Array(size * size);
    for (let i = 0; i < h.length; i++) h[i] = a[i] * 0.5 + b[i] * 0.3 + c[i] * 0.25;
    for (let f = 0; f < 2600; f++) {
      let x = rnd() * size, y = rnd() * size;
      const ang = rnd() * Math.PI, len = 10 + rnd() * 40, amp = 0.25 + rnd() * 0.35;
      for (let s = 0; s < len; s++) {
        x += Math.cos(ang); y += Math.sin(ang) * 0.6;
        const ix = ((Math.floor(x) % size) + size) % size, iy = ((Math.floor(y) % size) + size) % size;
        h[iy * size + ix] += amp;
      }
    }
    return toNormalMap(h, size, 1.6);
  });

/** Plaster / stone tooth for the sculptural forms. */
export const plasterTooth = () =>
  memo('plaster', () => {
    const size = 512, rnd = seeded(37);
    const a = valueNoise(size, 32, rnd), b = valueNoise(size, 8, rnd), c = valueNoise(size, 2, rnd);
    const h = new Float32Array(size * size);
    for (let i = 0; i < h.length; i++) h[i] = a[i] * 0.4 + b[i] * 0.35 + c[i] * 0.3;
    return toNormalMap(h, size, 2.5);
  });

/** Wrap a canvas (e.g. a brand relief canvas from materials/relief.ts) as a bump texture. */
export const canvasTexture = (key: string, canvas: HTMLCanvasElement) =>
  memo('cv:' + key, () => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });
