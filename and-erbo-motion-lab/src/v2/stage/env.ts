import * as THREE from 'three';
import { brand } from '../../brand/brand.config';

/**
 * Procedural photo-studio environment for reflections (no HDRI download, deterministic).
 * A dark wine room lit by warm softboxes: lacquer and silk reflect long, elegant strip highlights
 * instead of the generic "grey room" look.
 */
export type EnvLook = 'studio' | 'gallery' | 'ivory';

export const makeStudioEnv = (renderer: THREE.WebGLRenderer, look: EnvLook = 'studio') => {
  const scene = new THREE.Scene();
  const wall = look === 'ivory'
    ? new THREE.Color(brand.colors.ivory).multiplyScalar(0.55)
    : new THREE.Color(brand.colors.wine).multiplyScalar(look === 'gallery' ? 0.55 : 0.18);
  scene.add(new THREE.Mesh(new THREE.BoxGeometry(24, 12, 24), new THREE.MeshBasicMaterial({ color: wall, side: THREE.BackSide })));

  const warm = new THREE.Color(look === 'ivory' ? '#FFF7EE' : '#FFE9D6');
  const panel = (w: number, h: number, pos: [number, number, number], rotY: number, rotX: number, k: number, color = warm) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: color.clone().multiplyScalar(k), side: THREE.DoubleSide }),
    );
    m.position.set(...pos);
    m.rotation.set(rotX, rotY, 0);
    scene.add(m);
  };
  // two tall strip boxes (the signature long reflections on lacquer)
  panel(0.7, 7, [-6, 1, 3], Math.PI / 2.6, 0, 9);
  panel(0.45, 7, [6.5, 0.5, 1], -Math.PI / 2.4, 0, 6);
  // large soft overhead
  panel(8, 4, [0, 5.8, 0], 0, Math.PI / 2, look === 'gallery' ? 4 : 2.2);
  // low warm bounce off a burgundy floor card
  panel(10, 2, [0, -5.5, 2], 0, -Math.PI / 2, 0.9, new THREE.Color(look === 'ivory' ? brand.colors.paperShadow : brand.colors.silkHighlight));
  // window behind camera, very faint (gives paper a believable fill)
  panel(6, 4, [0, 1, 11], Math.PI, 0, look === 'gallery' ? 2.5 : 1.2);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0.035);
  pmrem.dispose();
  scene.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
  return rt.texture;
};
