import React, { useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Font } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { makeMaterial, MaterialKind } from './materials';
import type { Vec3 } from './Stage';
import roman from '../fonts/cormorant-500.json';
import italic from '../fonts/cormorant-500-italic.json';

// ─────────────────────────────────────────── architecture: arched openings ──
/** Rectangle with N arched openings. As a gobo (invisible) it throws architectural shadows. */
export const archShape = (n: number, w: number, h: number, open = 0.55, archH = 0.62) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.lineTo(-w / 2, -h / 2);
  const cell = w / n, ow = cell * open, r = ow / 2;
  for (let i = 0; i < n; i++) {
    const cx = -w / 2 + cell * (i + 0.5);
    const bottom = -h * 0.42, top = bottom + h * archH;
    const p = new THREE.Path();
    p.moveTo(cx - r, bottom); p.lineTo(cx + r, bottom); p.lineTo(cx + r, top);
    p.absarc(cx, top, r, 0, Math.PI, false);
    p.lineTo(cx - r, bottom);
    s.holes.push(p);
  }
  return s;
};

export const ArchScreen: React.FC<{
  n?: number; w?: number; h?: number; depth?: number; position?: Vec3; rotation?: Vec3; visible?: boolean; material?: MaterialKind; open?: number;
}> = ({ n = 3, w = 9, h = 7, depth = 0.4, position = [0, 0, 0], rotation = [0, 0, 0], visible = false, material = 'plaster', open }) => {
  const geo = useMemo(
    () => new THREE.ExtrudeGeometry(archShape(n, w, h, open), { depth, bevelEnabled: visible, bevelSize: 0.02, bevelThickness: 0.02, curveSegments: 48 }),
    [n, w, h, depth, visible, open],
  );
  const mat = useMemo(() => {
    const m = makeMaterial(material)!;
    if (!visible) { m.colorWrite = false; m.depthWrite = false; }
    return m;
  }, [visible, material]);
  return <mesh geometry={geo} material={mat} position={position} rotation={rotation} castShadow receiveShadow={visible} />;
};

// ───────────────────────────────────────────────────── sculptural forms ──
export const Plinth: React.FC<{ r?: number; h?: number; position?: Vec3; rotation?: Vec3; kind?: 'cylinder' | 'block' | 'dome' | 'arch'; material?: MaterialKind; color?: string }> = ({
  r = 1, h = 1, position = [0, 0, 0], rotation = [0, 0, 0], kind = 'cylinder', material = 'plaster', color,
}) => {
  const geo = useMemo(() => {
    switch (kind) {
      case 'cylinder': return new THREE.CylinderGeometry(r, r, h, 128, 1);
      case 'block': return new THREE.BoxGeometry(r * 2, h, r * 2, 1, 1, 1);
      case 'dome': return new THREE.SphereGeometry(r, 128, 64, 0, Math.PI * 2, 0, Math.PI / 2);
      case 'arch': {
        const s = new THREE.Shape();
        s.moveTo(-r, -h / 2); s.lineTo(-r, h / 2 - r); s.absarc(0, h / 2 - r, r, Math.PI, 0, true); s.lineTo(r, -h / 2); s.lineTo(-r, -h / 2);
        return new THREE.ExtrudeGeometry(s, { depth: r * 0.5, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, curveSegments: 64 });
      }
    }
  }, [kind, r, h]);
  const mat = useMemo(() => makeMaterial(material, { color }), [material, color]);
  return <mesh geometry={geo} material={mat} position={position} rotation={rotation} castShadow receiveShadow />;
};

// ───────────────────────────────────────────────── volumetric typography ──
const fonts = { roman: new Font(roman as never), italic: new Font(italic as never) };
const geoCache = new Map<string, { geo: THREE.BufferGeometry; adv: number }>();

const glyph = (ch: string, face: 'roman' | 'italic', depth: number) => {
  const key = `${face}|${ch}|${depth}`;
  if (!geoCache.has(key)) {
    const f = fonts[face];
    const data = (f.data as unknown as { glyphs: Record<string, { ha: number }>; resolution: number });
    const adv = (data.glyphs[ch]?.ha ?? 300) / data.resolution;
    const geo = ch.trim()
      ? new TextGeometry(ch, { font: f, size: 1, depth, curveSegments: 14, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.008, bevelSegments: 3 })
      : new THREE.BufferGeometry();
    geo.computeVertexNormals();
    geoCache.set(key, { geo, adv });
  }
  return geoCache.get(key)!;
};

export type LetterPose = { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; s?: number; visible?: boolean };

/**
 * Extruded type in Cormorant (OFL). Every letter is its own mesh, so letters can assemble,
 * rotate in space and settle independently. `size` is cap-ish height in world units.
 */
export const Type3D: React.FC<{
  text: string; size?: number; depth?: number; face?: 'roman' | 'italic'; material?: MaterialKind; color?: string;
  position?: Vec3; rotation?: Vec3; tracking?: number; letter?: (i: number, n: number) => LetterPose; align?: 'center' | 'left';
  envIntensity?: number;
}> = ({ text, size = 1, depth = 0.12, face = 'roman', material = 'lacquer', color, position = [0, 0, 0], rotation = [0, 0, 0],
  tracking = 0, letter, align = 'center', envIntensity }) => {
  const mat = useMemo(() => makeMaterial(material, { color })!, [material, color]);
  useLayoutEffect(() => { if (envIntensity !== undefined) mat.envMapIntensity = envIntensity; });
  const chars = [...text];
  const g = chars.map((c) => glyph(c, face, depth));
  const total = g.reduce((a, b) => a + b.adv + tracking, -tracking);
  let x = align === 'center' ? -total / 2 : 0;
  return (
    <group position={position} rotation={rotation} scale={size}>
      {chars.map((c, i) => {
        const p = letter?.(i, chars.length) ?? {};
        const gx = x;
        x += g[i].adv + tracking;
        if (p.visible === false || !c.trim()) return null;
        // pivot each glyph around its own centre so rotations read as objects turning in space
        const cx = gx + g[i].adv / 2;
        return (
          <group key={i} position={[cx + (p.x ?? 0), 0.33 + (p.y ?? 0), p.z ?? 0]} rotation={[p.rx ?? 0, p.ry ?? 0, p.rz ?? 0]} scale={p.s ?? 1}>
            <mesh geometry={g[i].geo} material={mat} position={[-g[i].adv / 2, -0.33, -depth / 2]} castShadow receiveShadow />
          </group>
        );
      })}
    </group>
  );
};

// ─────────────────────────────────────────────────────── silk ribbon ──
/**
 * A silk ribbon flowing along a spline with twist. Used as a sculptural element and as
 * a transition: a wide ribbon sweeps across the lens and reveals the next scene.
 */
export const Ribbon: React.FC<{
  points: Vec3[]; width?: number; twist?: number; phase?: number; material?: MaterialKind; color?: string; segments?: number;
}> = ({ points, width = 0.6, twist = 2, phase = 0, material = 'silk', color, segments = 400 }) => {
  const mat = useMemo(() => makeMaterial(material, { color, repeat: 0.5 })!, [material, color]);
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  useLayoutEffect(() => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
    const frames = curve.computeFrenetFrames(segments, false);
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const c = curve.getPointAt(t);
      const a = twist * Math.PI * t + phase;
      const n = frames.normals[i].clone().multiplyScalar(Math.cos(a)).add(frames.binormals[i].clone().multiplyScalar(Math.sin(a)));
      const wv = width * (0.85 + 0.15 * Math.sin(t * 9 + phase * 2));
      for (const sgn of [-1, 1]) {
        const p = c.clone().addScaledVector(n, (sgn * wv) / 2);
        pos.push(p.x, p.y, p.z);
        uv.push(t * 12, sgn < 0 ? 0 : 1);
      }
      if (i < segments) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
  });
  return <mesh geometry={geo} material={mat} castShadow receiveShadow />;
};

// ───────────────────────────────────────────── painted cards (screens, prints) ──
import { DeformUniforms, DeformValues, deformDepthMaterial, makeDeformUniforms, patchDeform, setDeform } from './deform';

const cardTex = new Map<string, THREE.Texture>();
/**
 * A thin card (paper print, screen, phone) whose face is painted with a 2D canvas.
 * `frame` adds a lacquer bezel (screens); `glass` adds a clearcoat reflection over the face.
 */
export const Card3D: React.FC<{
  id: string; size: [number, number]; paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; res?: number;
  position?: Vec3; rotation?: Vec3; frame?: number; glass?: boolean; emissive?: number; opacity?: number;
}> = ({ id, size, paint, res = 1600, position = [0, 0, 0], rotation = [0, 0, 0], frame = 0, glass = false, emissive = 0, opacity = 1 }) => {
  const tex = useMemo(() => {
    if (cardTex.has(id)) return cardTex.get(id)!;
    const c = document.createElement('canvas');
    c.width = res; c.height = Math.round((res * size[1]) / size[0]);
    paint(c.getContext('2d')!, c.width, c.height);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    cardTex.set(id, t);
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const face = useMemo(() => new THREE.MeshPhysicalMaterial({
    map: tex, roughness: glass ? 0.25 : 0.8, clearcoat: glass ? 1 : 0, clearcoatRoughness: 0.05,
    emissive: new THREE.Color('#ffffff'), emissiveMap: emissive > 0 ? tex : null, emissiveIntensity: emissive, envMapIntensity: glass ? 1 : 0.5,
  }), [tex, glass, emissive]);
  const bezel = useMemo(() => makeMaterial('lacquer', { color: '#1A0507' })!, []);
  useLayoutEffect(() => { face.transparent = opacity < 1; face.opacity = opacity; bezel.transparent = opacity < 1; bezel.opacity = opacity; });
  return (
    <group position={position} rotation={rotation}>
      {frame > 0 && (
        <mesh material={bezel} position={[0, 0, -0.03]} castShadow receiveShadow>
          <boxGeometry args={[size[0] + frame * 2, size[1] + frame * 2, 0.05]} />
        </mesh>
      )}
      <mesh material={face} castShadow receiveShadow>
        <planeGeometry args={size} />
      </mesh>
    </group>
  );
};

/**
 * The same deformable surface drawn as its construction mesh (wireframe), with a moving
 * clip boundary: on one side the mesh, on the other the finished material.
 */
export const WireToMaterial: React.FC<{
  size: [number, number]; deform: Partial<DeformValues>; split: number; material?: MaterialKind; position?: Vec3; rotation?: Vec3; wireColor?: string;
}> = ({ size, deform, split, material = 'silk', position = [0, 0, 0], rotation = [0, 0, 0], wireColor = '#F1EEE5' }) => {
  const u = useMemo<DeformUniforms>(() => makeDeformUniforms(), []);
  const geo = useMemo(() => new THREE.PlaneGeometry(size[0], size[1], 300, 200), [size[0], size[1]]);
  const wgeo = useMemo(() => new THREE.PlaneGeometry(size[0], size[1], 90, 60), [size[0], size[1]]);
  const planeSolid = useMemo(() => new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), []);
  const planeWire = useMemo(() => new THREE.Plane(new THREE.Vector3(1, 0, 0), 0), []);
  const solid = useMemo(() => {
    const m = patchDeform(makeMaterial(material)! as THREE.MeshPhysicalMaterial, u);
    m.clippingPlanes = [planeSolid];
    return m;
  }, [material, u, planeSolid]);
  const wire = useMemo(() => {
    const m = patchDeform(new THREE.MeshBasicMaterial({ color: new THREE.Color(wireColor).multiplyScalar(0.9), wireframe: true, transparent: true, opacity: 0.55 }), u, false);
    m.clippingPlanes = [planeWire];
    return m;
  }, [u, planeWire, wireColor]);
  const depth = useMemo(() => deformDepthMaterial(u), [u]);
  useLayoutEffect(() => {
    setDeform(u, deform);
    // split is in the surface's local x; transform to world via the group (no rotation around y assumed)
    const x = position[0] + split;
    planeSolid.constant = x; // keeps x < split ... (normal -x): -x + c >= 0  -> x <= c
    planeWire.constant = -x; // x >= c
  });
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geo} material={solid} customDepthMaterial={depth} castShadow receiveShadow />
      <mesh geometry={wgeo} material={wire} position={[0, 0, 0.004]} />
    </group>
  );
};
