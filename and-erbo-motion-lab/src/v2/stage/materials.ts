import * as THREE from 'three';
import { brand } from '../../brand/brand.config';
import { paperFibre, plasterTooth, silkWeave } from './textures';

/**
 * Physically based material library for V2 (MeshPhysicalMaterial).
 *   silk     — anisotropic satin highlight + sheen + woven micro-normal
 *   velvet   — deep sheen, no specular: the "shadow" fabric
 *   lacquer  — dark clearcoat that mirrors the studio strip lights
 *   paper    — cotton paper with fibre micro-normal (accepts relief via bumpMap)
 *   plaster  — ivory sculptural forms with stone tooth
 *   ink      — matte burgundy for printed type
 */
const C = brand.colors;

const repeat = (t: THREE.Texture, rx: number, ry = rx) => {
  const c = t.clone();
  c.repeat.set(rx, ry);
  c.wrapS = c.wrapT = THREE.RepeatWrapping;
  c.needsUpdate = true;
  return c;
};

export type MaterialKind = 'silk' | 'velvet' | 'lacquer' | 'paper' | 'plaster' | 'ink' | 'ivorySilk';

export const makeMaterial = (kind: MaterialKind, opts: { repeat?: number; color?: string } = {}) => {
  const r = opts.repeat ?? 1;
  switch (kind) {
    case 'silk':
    case 'ivorySilk': {
      const ivory = kind === 'ivorySilk';
      return new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(opts.color ?? (ivory ? C.ivory : C.burgundy)),
        roughness: ivory ? 0.46 : 0.42,
        metalness: 0,
        sheen: 1,
        sheenColor: new THREE.Color(ivory ? '#FFF6EA' : C.silkHighlight),
        sheenRoughness: 0.3,
        specularIntensity: 0.55,
        specularColor: new THREE.Color(ivory ? '#FFFFFF' : '#E9C2C0'),
        anisotropy: 0.45,
        anisotropyRotation: Math.PI / 2,
        normalMap: repeat(silkWeave(), 14 * r, 14 * r),
        normalScale: new THREE.Vector2(0.22, 0.22),
        side: THREE.DoubleSide,
        envMapIntensity: 0.9,
      });
    }
    case 'velvet':
      return new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(opts.color ?? C.wine),
        roughness: 0.95,
        sheen: 1,
        sheenColor: new THREE.Color('#B4423B'),
        sheenRoughness: 0.75,
        specularIntensity: 0.15,
        side: THREE.DoubleSide,
        envMapIntensity: 0.5,
      });
    case 'lacquer':
      return new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(opts.color ?? C.wine),
        roughness: 0.3,
        clearcoat: 1,
        clearcoatRoughness: 0.035,
        specularIntensity: 0.6,
        side: THREE.DoubleSide,
        envMapIntensity: 1.35,
      });
    case 'paper':
      return new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(opts.color ?? C.ivory),
        roughness: 0.9,
        sheen: 0.25,
        sheenColor: new THREE.Color('#FFFFFF'),
        sheenRoughness: 0.9,
        specularIntensity: 0.25,
        normalMap: repeat(paperFibre(), 3 * r, 3 * r),
        normalScale: new THREE.Vector2(0.35, 0.35),
        side: THREE.DoubleSide,
        envMapIntensity: 0.55,
      });
    case 'plaster':
      return new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(opts.color ?? '#E9E3D6'),
        roughness: 0.85,
        specularIntensity: 0.3,
        normalMap: repeat(plasterTooth(), 4 * r, 4 * r),
        normalScale: new THREE.Vector2(0.5, 0.5),
        envMapIntensity: 0.6,
      });
    case 'ink':
      return new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(opts.color ?? C.burgundy),
        roughness: 0.55,
        clearcoat: 0.4,
        clearcoatRoughness: 0.25,
        envMapIntensity: 0.8,
      });
  }
};
