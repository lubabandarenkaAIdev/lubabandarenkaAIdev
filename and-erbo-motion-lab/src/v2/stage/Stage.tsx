import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { continueRender, delayRender, useCurrentFrame } from 'remotion';
import { makeStudioEnv, EnvLook } from './env';
import { DeformValues, deformDepthMaterial, makeDeformUniforms, patchDeform, setDeform } from './deform';
import { makeMaterial, MaterialKind } from './materials';
import { buildReliefCanvas, ReliefSpec } from '../../materials/Surface';
import { fontsLoaded, fontsReady } from '../../brand/fonts';
import { canvasTexture } from './textures';
import { Pipeline } from './Pipeline';
import { brand } from '../../brand/brand.config';

export type Vec3 = [number, number, number];

// ───────────────────────────────────────────────────────── scene setup ──
const Setup: React.FC<{ background: string; exposure: number; env: EnvLook; envIntensity: number; envRotation: number }> = ({
  background, exposure, env, envIntensity, envRotation,
}) => {
  const { gl, scene } = useThree();
  const envTex = useMemo(() => makeStudioEnv(gl, env), [gl, env]);
  useLayoutEffect(() => {
    scene.environment = envTex;
    scene.background = background === 'transparent' ? null : new THREE.Color(background);
    scene.environmentIntensity = envIntensity;
    scene.environmentRotation.set(0, envRotation, 0);
    gl.toneMappingExposure = exposure;
    gl.localClippingEnabled = true;
    if (gl.shadowMap.type !== THREE.VSMShadowMap) { gl.shadowMap.type = THREE.VSMShadowMap; gl.shadowMap.needsUpdate = true; }
  });
  return null;
};

/** Virtual camera: position, look-at target, fov (lens), roll. */
export const CameraRig: React.FC<{ pos: Vec3; target: Vec3; fov?: number; roll?: number }> = ({ pos, target, fov = 30, roll = 0 }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(...pos);
    cam.up.set(Math.sin(roll), Math.cos(roll), 0);
    cam.lookAt(...target);
    cam.fov = fov;
    cam.near = 0.02;
    cam.far = 200;
    cam.updateProjectionMatrix();
  });
  return null;
};

/** Key light with soft shadow; animate its position to move highlights and shadows. */
export const KeyLight: React.FC<{ pos: Vec3; target?: Vec3; intensity?: number; color?: string; shadowSize?: number; area?: number; softness?: number; shadow?: boolean }> = ({
  pos, target = [0, 0, 0], intensity = 3, color = '#FFF1E4', shadowSize = 2048, area = 8, softness = 9, shadow = true,
}) => {
  const light = useMemo(() => {
    const l = new THREE.DirectionalLight(color, intensity);
    l.castShadow = shadow;
    l.shadow.mapSize.set(shadowSize, shadowSize);
    // soft variance shadows: no stair-stepping at grazing angles, painterly penumbra
    l.shadow.bias = -0.0002;
    l.shadow.normalBias = 0.01;
    l.shadow.radius = 9;
    l.shadow.blurSamples = 16;
    return l;
  }, [color, shadowSize, shadow]);
  useLayoutEffect(() => {
    light.position.set(...pos);
    light.target.position.set(...target);
    light.target.updateMatrixWorld();
    light.intensity = intensity;
    light.shadow.radius = softness;
    const c = light.shadow.camera as THREE.OrthographicCamera;
    c.left = -area; c.right = area; c.top = area; c.bottom = -area; c.near = 0.1; c.far = 60;
    c.updateProjectionMatrix();
  });
  return (
    <>
      <primitive object={light} />
      <primitive object={light.target} />
    </>
  );
};

// ───────────────────────────────────────────── relief (brand mark, type) ──
/**
 * Relief canvas -> one normal map that also carries the material's micro-normal (three.js ignores a bump map
 * when a normal map is present, so both are baked together). `depth` > 0 embosses, < 0 debosses.
 */
export const useRelief = (
  spec: ReliefSpec | undefined, w = 2048, h = 1152, depth = 8,
  ink?: { base: string; ink: string; amount: number },
  detail?: { tex: THREE.Texture; repeat: [number, number]; strength: number },
) => {
  // the Stage mounts only after fonts are loaded, so the relief can be built synchronously
  const ready = !spec || fontsLoaded();
  return useMemo(() => {
    if (!ready || !spec || typeof document === 'undefined') return null;
    const cv = buildReliefCanvas(spec, w, h);
    const src = cv.getContext('2d')!.getImageData(0, 0, w, h).data;
    // height (R = soft mask) -> tangent-space normals, combined with the tiled micro-normal
    const micro = detail?.tex.image as { data: Uint8Array; width: number; height: number } | undefined;
    const out = new Uint8Array(w * h * 4);
    const H = (x: number, y: number) => src[(Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4] / 255;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let dx = (H(x + 1, y) - H(x - 1, y)) * depth;
        let dy = (H(x, y - 1) - H(x, y + 1)) * depth;
        if (micro && detail) {
          const mx = Math.floor((x / w) * micro.width * detail.repeat[0]) % micro.width;
          const my = Math.floor(((h - 1 - y) / h) * micro.height * detail.repeat[1]) % micro.height;
          const k = (my * micro.width + mx) * 4;
          dx -= ((micro.data[k] / 255) * 2 - 1) * detail.strength;
          dy -= ((micro.data[k + 1] / 255) * 2 - 1) * detail.strength;
        }
        const l = Math.hypot(dx, dy, 1);
        const i = ((h - 1 - y) * w + x) * 4; // DataTexture rows are bottom-up
        out[i] = (-dx / l * 0.5 + 0.5) * 255;
        out[i + 1] = (-dy / l * 0.5 + 0.5) * 255;
        out[i + 2] = (1 / l * 0.5 + 0.5) * 255;
        out[i + 3] = 255;
      }
    const normal = new THREE.DataTexture(out, w, h, THREE.RGBAFormat);
    normal.colorSpace = THREE.NoColorSpace;
    normal.generateMipmaps = true;
    normal.minFilter = THREE.LinearMipmapLinearFilter;
    normal.magFilter = THREE.LinearFilter;
    normal.anisotropy = 8;
    normal.needsUpdate = true;
    let map: THREE.Texture | null = null;
    if (ink && ink.amount > 0) {
      const m = document.createElement('canvas');
      m.width = w; m.height = h;
      const mc = m.getContext('2d')!;
      const img = mc.createImageData(w, h);
      const b = new THREE.Color(ink.base), k = new THREE.Color(ink.ink);
      for (let i = 0; i < w * h; i++) {
        const t = (src[i * 4 + 1] / 255) * ink.amount; // sharp mask
        img.data[i * 4] = 255 * (b.r + (k.r - b.r) * t);
        img.data[i * 4 + 1] = 255 * (b.g + (k.g - b.g) * t);
        img.data[i * 4 + 2] = 255 * (b.b + (k.b - b.b) * t);
        img.data[i * 4 + 3] = 255;
      }
      mc.putImageData(img, 0, 0);
      map = new THREE.CanvasTexture(m);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
    }
    return { normal, map };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, spec?.key, w, h, depth, ink?.amount, ink?.ink, ink?.base]);
};

/** Printed layer: base colour + ink where the spec draws (sharp mask). */
const printCache = new Map<string, THREE.Texture>();
const usePrint = (print: SurfaceProps['print'], base: string, size: [number, number]) =>
  useMemo(() => {
    if (!print || typeof document === 'undefined' || !fontsLoaded()) return null;
    const [w, h] = print.res ?? [2048, Math.round((2048 * size[1]) / size[0])];
    const key = `${print.spec.key}|${base}|${print.color}|${w}x${h}`;
    if (printCache.has(key)) return printCache.get(key)!;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d')!;
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    const m = document.createElement('canvas');
    m.width = w; m.height = h;
    const mx = m.getContext('2d')!;
    mx.fillStyle = print.color ?? brand.colors.burgundy;
    mx.strokeStyle = print.color ?? brand.colors.burgundy;
    print.spec.draw(mx, w, h);
    x.drawImage(m, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    printCache.set(key, t);
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [print?.spec.key, base, print?.color]);

// ────────────────────────────────────────────── deformable surface mesh ──
export type SurfaceProps = {
  material: MaterialKind;
  size: [number, number];
  seg?: [number, number];
  deform?: Partial<DeformValues>;
  position?: Vec3;
  rotation?: Vec3;
  scale?: number;
  repeat?: number;
  color?: string;
  relief?: { spec: ReliefSpec; amount: number; ink?: { amount: number; color?: string }; res?: [number, number]; scale?: number };
  /** printed ink layer (captions, rules, colour chips) drawn from its own spec's sharp mask */
  print?: { spec: ReliefSpec; color?: string; res?: [number, number] };
  castShadow?: boolean;
  receiveShadow?: boolean;
  opacity?: number;
  envIntensity?: number;
  roughness?: number;
};

export const Surface3D: React.FC<SurfaceProps> = ({
  material, size, seg = [256, 256], deform, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1,
  repeat, color, relief, print, castShadow = true, receiveShadow = true, opacity = 1, envIntensity, roughness,
}) => {
  const uniforms = useMemo(() => makeDeformUniforms(), []);
  const geo = useMemo(() => new THREE.PlaneGeometry(size[0], size[1], seg[0], seg[1]), [size[0], size[1], seg[0], seg[1]]);
  const mat = useMemo(
    () => patchDeform(makeMaterial(material, { repeat, color }) as THREE.MeshPhysicalMaterial, uniforms),
    [material, repeat, color, uniforms],
  );
  const depth = useMemo(() => deformDepthMaterial(uniforms), [uniforms]);
  const [rw, rh] = relief?.res ?? [2048, Math.round((2048 * size[1]) / size[0])];
  const rel = useRelief(
    relief?.spec, rw, rh, relief?.amount ?? 0,
    relief?.ink ? { base: color ?? brand.colors.ivory, ink: relief.ink.color ?? brand.colors.burgundy, amount: relief.ink.amount } : undefined,
    relief && mat.normalMap ? { tex: mat.normalMap, repeat: [mat.normalMap.repeat.x, mat.normalMap.repeat.y], strength: mat.normalScale.x } : undefined,
  );
  const printMap = usePrint(print, color ?? brand.colors.ivory, size);
  useLayoutEffect(() => {
    setDeform(uniforms, deform ?? {});
    if (rel && mat.userData.reliefNormal !== rel.normal) {
      mat.normalMap = rel.normal;
      mat.userData.reliefNormal = rel.normal;
      if (rel.map) mat.map = rel.map;
      mat.needsUpdate = true;
    }
    if (rel) mat.normalScale.set(relief?.scale ?? 1, relief?.scale ?? 1);
    if (printMap && mat.map !== printMap) { mat.map = printMap; mat.needsUpdate = true; }
    mat.transparent = opacity < 1;
    mat.opacity = opacity;
    if (envIntensity !== undefined) mat.envMapIntensity = envIntensity;
    if (roughness !== undefined) mat.roughness = roughness;
  });
  return (
    <mesh geometry={geo} material={mat} customDepthMaterial={depth} position={position} rotation={rotation}
      scale={scale} castShadow={castShadow} receiveShadow={receiveShadow} />
  );
};

// ─────────────────────────────────────────────────────────────── stage ──
export type DofSettings = { focus: number; range: number; bokeh: number };

export type StageProps = {
  width: number;
  height: number;
  background?: string;
  exposure?: number;
  env?: EnvLook;
  envIntensity?: number;
  envRotation?: number;
  dof?: DofSettings | null;
  grain?: number;
  /** hold grain still (website loop compression) */
  grainStatic?: boolean;
  vignette?: number;
  ambient?: number;
  /** MSAA samples of the HDR target */
  samples?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
};

/** Waits for the brand webfonts before mounting the 3D scene (relief maps and 3D type need them). */
const useFonts = () => {
  const [ready, setReady] = useState(fontsLoaded());
  const [handle] = useState(() => (fontsLoaded() ? null : delayRender('v2 stage fonts')));
  useEffect(() => {
    if (ready) return;
    fontsReady().then(() => { setReady(true); if (handle !== null) continueRender(handle); });
  }, [handle, ready]);
  return ready;
};

export const Stage: React.FC<StageProps> = ({
  width, height, background = brand.colors.wine, exposure = 1, env = 'studio', envIntensity = 1, envRotation = 0,
  dof = null, grain = 0.03, grainStatic = false, vignette = 0.22, ambient = 0, samples = 4, style, children,
}) => {
  const ready = useFonts();
  if (!ready) return null;
  return (
    <ThreeCanvas width={width} height={height} shadows dpr={1} style={style}
      gl={{ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance', alpha: true, premultipliedAlpha: true }}
      camera={{ fov: 30, near: 0.02, far: 200, position: [0, 0, 10] }}>
      <Setup background={background} exposure={exposure} env={env} envIntensity={envIntensity} envRotation={envRotation} />
      {ambient > 0 && <ambientLight intensity={ambient} />}
      {children}
      <Pipeline width={width} height={height} dof={dof} exposure={exposure} grain={grain} grainStatic={grainStatic}
        vignette={vignette} samples={samples} transparent={background === 'transparent'} />
    </ThreeCanvas>
  );
};
