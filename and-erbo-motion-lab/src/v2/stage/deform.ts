import * as THREE from 'three';

/**
 * Vertex deformation shared by every surface in V2: cloth folds (the V1 fold field, now real geometry),
 * a travelling bulge (form pushing through material), sheet curl (paper bending), and a travelling
 * wave (a fabric sheet sweeping through frame). Periodic in uPhase so loops stay seamless.
 * Normals are recomputed analytically, and the same code is used for the shadow-depth pass,
 * so folds self-shadow correctly.
 */
export type DeformValues = {
  phase: number;
  amp: number; // fold height (world units)
  scale: number; // fold frequency
  crease: number;
  seed: number;
  drift: number;
  flatten: number;
  wrinkle: number; // fine creases on top of the big folds
  bulge: [number, number, number, number]; // x, y, radius, height
  curl: [number, number]; // z += curl.x * x² + curl.y * y²
  wave: [number, number, number, number]; // position, width, height, direction(rad)
};

export const DEFAULT_DEFORM: DeformValues = {
  phase: 0, amp: 0, scale: 1, crease: 0.5, seed: 0, drift: 0, flatten: 0, wrinkle: 0,
  bulge: [0, 0, 1, 0], curl: [0, 0], wave: [0, 1, 0, 0],
};

const HEADER = /* glsl */ `
uniform float uPhase, uAmp, uScale, uCrease, uSeed, uDrift, uFlatten, uWrinkle;
uniform vec4 uBulge;
uniform vec2 uCurl;
uniform vec4 uWave;
float clothFolds(vec2 pos) {
  vec2 p = pos * uScale;
  float w = uPhase, s = uSeed;
  vec2 q = p;
  q += 0.42 * vec2(sin(1.3 * p.y + w + s), cos(1.1 * p.x - w + 2.0 * s));
  q += 0.18 * vec2(sin(2.7 * q.y - 2.0 * w + 0.7), sin(2.3 * q.x + w + 1.9));
  q.x += uDrift;
  float h = 0.0;
  h += 1.00 * sin(1.15 * q.x + 0.35 * q.y + w + s);
  h += 0.55 * sin(1.90 * q.x - 0.60 * q.y - w + 1.7 + s);
  h += 0.30 * sin(3.10 * q.x + 0.90 * q.y + 2.0 * w + 4.1);
  h += 0.16 * sin(5.30 * q.x - 1.40 * q.y - 2.0 * w + 2.3);
  float c = abs(sin(0.85 * q.x + 0.25 * q.y + w + 0.4 + s));
  h -= uCrease * 0.9 * (1.0 - c);
  return h * 0.5;
}
float deformH(vec2 pos) {
  float h = uAmp > 0.0 ? clothFolds(pos) * uAmp * (1.0 - uFlatten) : 0.0;
  if (uWrinkle > 0.0) {
    // smooth secondary ripples (band-limited so the mesh and the shadow map can resolve them)
    vec2 r = pos * uScale * 2.6;
    float k = sin(r.x * 1.7 + 0.6 * sin(r.y * 0.9 + uPhase) + uSeed);
    float k2 = sin(r.x * 0.8 - r.y * 1.9 + 0.8 * sin(r.x * 0.7 - uPhase) + 1.3);
    h += uWrinkle * (k * 0.6 + k2 * 0.4) * (1.0 - uFlatten);
  }
  vec2 d = pos - uBulge.xy;
  h += uBulge.w * exp(-dot(d, d) / (uBulge.z * uBulge.z));
  h += uCurl.x * pos.x * pos.x + uCurl.y * pos.y * pos.y;
  vec2 dir = vec2(cos(uWave.w), sin(uWave.w));
  float t = (dot(pos, dir) - uWave.x) / uWave.y;
  h += uWave.z * exp(-t * t) * (1.0 + 0.25 * sin(pos.y * 2.1 + pos.x * 0.7));
  return h;
}
`;

const NORMAL = /* glsl */ `
  float dEps = 0.004;
  float dh0 = deformH(position.xy);
  float dhx = deformH(position.xy + vec2(dEps, 0.0));
  float dhy = deformH(position.xy + vec2(0.0, dEps));
  vec3 objectNormal = normalize(vec3(-(dhx - dh0) / dEps, -(dhy - dh0) / dEps, 1.0));
  #ifdef USE_TANGENT
    vec3 objectTangent = vec3( tangent.xyz );
  #endif
`;
const BEGIN = /* glsl */ `
  vec3 transformed = vec3(position.xy, position.z + deformH(position.xy));
`;

export type DeformUniforms = Record<string, THREE.IUniform>;

export const makeDeformUniforms = (): DeformUniforms => ({
  uPhase: { value: 0 }, uAmp: { value: 0 }, uScale: { value: 1 }, uCrease: { value: 0.5 },
  uSeed: { value: 0 }, uDrift: { value: 0 }, uFlatten: { value: 0 }, uWrinkle: { value: 0 },
  uBulge: { value: new THREE.Vector4(0, 0, 1, 0) }, uCurl: { value: new THREE.Vector2() },
  uWave: { value: new THREE.Vector4(0, 1, 0, 0) },
});

export const setDeform = (u: DeformUniforms, v: Partial<DeformValues>) => {
  const d = { ...DEFAULT_DEFORM, ...v };
  u.uPhase.value = d.phase; u.uAmp.value = d.amp; u.uScale.value = d.scale; u.uCrease.value = d.crease;
  u.uSeed.value = d.seed; u.uDrift.value = d.drift; u.uFlatten.value = d.flatten; u.uWrinkle.value = d.wrinkle;
  (u.uBulge.value as THREE.Vector4).set(...d.bulge);
  (u.uCurl.value as THREE.Vector2).set(...d.curl);
  (u.uWave.value as THREE.Vector4).set(...d.wave);
};

/** Patch any built-in material (MeshPhysical / MeshDepth / MeshDistance) with the deformation. */
export const patchDeform = <M extends THREE.Material>(mat: M, u: DeformUniforms, withNormal = true): M => {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    let vs = HEADER + sh.vertexShader;
    if (withNormal) vs = vs.replace('#include <beginnormal_vertex>', NORMAL);
    vs = vs.replace('#include <begin_vertex>', BEGIN);
    sh.vertexShader = vs;
  };
  mat.customProgramCacheKey = () => 'deform-v2' + (withNormal ? 'n' : '');
  return mat;
};

export const deformDepthMaterial = (u: DeformUniforms) =>
  patchDeform(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), u, false);
