import { useEffect, useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { useCurrentFrame } from 'remotion';

/**
 * Deterministic render pipeline for V2 (replaces R3F's automatic draw).
 *   1. scene -> HDR half-float target (MSAA) + depth texture
 *   2. one full-screen pass: depth-of-field gather (golden-angle bokeh, CoC from real depth),
 *      Khronos PBR Neutral tone mapping (keeps brand colours honest), sRGB, vignette,
 *      seeded film grain.
 * It runs in a passive effect after every commit of the R3F tree, i.e. after all scene updates
 * for the current Remotion frame, and the automatic R3F draw is disabled so nothing overwrites it.
 */
export type PostSettings = {
  dof: { focus: number; range: number; bokeh: number } | null;
  exposure: number;
  grain: number;
  grainStatic: boolean;
  vignette: number;
  samples: number;
  /** keep alpha (layered transitions: a scene composited over another) */
  transparent: boolean;
};

const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform vec2 uRes;
uniform float uNear, uFar;
uniform float uFocus, uRange, uBokeh, uDof;
uniform float uExposure, uGrain, uVig, uSeed, uTransparent;
varying vec2 vUv;

float linDepth(float d) {
  float z = d * 2.0 - 1.0;
  return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
}
float coc(vec2 uv) {
  float z = linDepth(texture2D(tDepth, uv).r);
  return clamp(abs(z - uFocus) / uRange - 0.15, 0.0, 1.0);
}
vec3 neutral(vec3 color) {
  const float startCompression = 0.8 - 0.04;
  const float desaturation = 0.15;
  float x = min(color.r, min(color.g, color.b));
  float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
  color -= offset;
  float peak = max(color.r, max(color.g, color.b));
  if (peak < startCompression) return color;
  const float d = 1.0 - startCompression;
  float newPeak = 1.0 - d * d / (peak + d - startCompression);
  color *= newPeak / peak;
  float g = 1.0 - 1.0 / (desaturation * (peak - newPeak) + 1.0);
  return mix(color, newPeak * vec3(1.0), g);
}
vec3 toSRGB(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed * 0.731) * 43758.5453); }

void main() {
  vec4 src = texture2D(tColor, vUv);
  vec3 col = src.rgb;
  float alpha = src.a;
  if (uDof > 0.5) {
    float c0 = coc(vUv);
    float rad = c0 * uBokeh;
    if (rad > 0.35) {
      vec3 acc = col; float wsum = 1.0; float aacc = alpha;
      const int N = 40;
      for (int i = 1; i < N; i++) {
        float fi = float(i);
        float r = sqrt(fi / float(N)) * rad;
        float a = fi * 2.39996323;
        vec2 o = vec2(cos(a), sin(a)) * r / uRes;
        vec2 suv = vUv + o;
        float cs = coc(suv) * uBokeh;
        // background may not bleed over sharp foreground: weight by the sample's own CoC
        float w = smoothstep(r - 0.5, r + 0.5, max(cs, 0.0)) ;
        w = max(w, 0.08);
        vec4 s4 = texture2D(tColor, suv);
        vec3 s = s4.rgb;
        aacc += s4.a * w;
        // gentle highlight bloom inside bokeh discs
        w *= 1.0 + 0.6 * smoothstep(0.9, 2.5, dot(s, vec3(0.333)));
        acc += s * w; wsum += w;
      }
      col = acc / wsum;
      alpha = aacc / wsum;
    }
  }
  if (uTransparent > 0.5) col /= max(alpha, 1e-4); // un-premultiply for grading
  col *= uExposure;
  col = neutral(col);
  vec2 q = (vUv - 0.5) * vec2(1.0, 0.85);
  col *= mix(1.0 - uVig, 1.0, smoothstep(0.78, 0.18, length(q)));
  col = toSRGB(clamp(col, 0.0, 1.0));
  float g = hash(floor(vUv * uRes)) - 0.5;
  col += g * uGrain * (0.55 + 0.45 * (1.0 - dot(col, vec3(0.333))));
  if (uTransparent > 0.5) { gl_FragColor = vec4(col * alpha, alpha); return; }
  gl_FragColor = vec4(col, 1.0);
}`;

const VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export const Pipeline: React.FC<PostSettings & { width: number; height: number }> = ({
  dof, exposure, grain, grainStatic, vignette, samples, width, height, transparent,
}) => {
  const { gl, scene, camera } = useThree();
  const frame = useCurrentFrame();

  const res = useMemo(() => {
    const depthTexture = new THREE.DepthTexture(width, height);
    depthTexture.type = THREE.UnsignedIntType;
    const rt = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType, samples, depthTexture, colorSpace: THREE.LinearSRGBColorSpace,
    });
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false,
      uniforms: {
        tColor: { value: rt.texture }, tDepth: { value: depthTexture }, uRes: { value: new THREE.Vector2(width, height) },
        uNear: { value: 0.02 }, uFar: { value: 200 }, uFocus: { value: 5 }, uRange: { value: 2 }, uBokeh: { value: 0 }, uDof: { value: 0 },
        uExposure: { value: 1 }, uGrain: { value: 0.03 }, uVig: { value: 0.2 }, uSeed: { value: 0 }, uTransparent: { value: 0 },
      },
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    quad.frustumCulled = false;
    const qScene = new THREE.Scene();
    qScene.add(quad);
    return { rt, mat, qScene, qCam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
  }, [gl, width, height, samples]);

  // disable R3F's own automatic draw (it would overwrite the composited frame)
  useLayoutEffect(() => {
    const original = gl.render.bind(gl);
    const r = gl as THREE.WebGLRenderer & { __v2Render?: typeof original; __v2Active?: boolean };
    r.__v2Render = original;
    gl.render = (s: THREE.Object3D, c: THREE.Camera) => {
      if (r.__v2Active) original(s, c);
    };
    return () => { gl.render = original; };
  }, [gl]);

  useEffect(() => {
    const r = gl as THREE.WebGLRenderer & { __v2Active?: boolean };
    const cam = camera as THREE.PerspectiveCamera;
    const u = res.mat.uniforms;
    u.uNear.value = cam.near; u.uFar.value = cam.far;
    u.uDof.value = dof ? 1 : 0;
    if (dof) { u.uFocus.value = dof.focus; u.uRange.value = dof.range; u.uBokeh.value = dof.bokeh; }
    u.uExposure.value = exposure; u.uGrain.value = grain; u.uVig.value = vignette;
    u.uSeed.value = grainStatic ? 0 : Math.floor(frame / 2) % 997;
    u.uTransparent.value = transparent ? 1 : 0;
    res.mat.transparent = transparent;
    res.mat.blending = transparent ? THREE.NoBlending : THREE.NormalBlending;
    gl.toneMapping = THREE.NoToneMapping;
    r.__v2Active = true;
    gl.setRenderTarget(res.rt);
    gl.setClearColor(0x000000, 0);
    gl.clear();
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    gl.setClearColor(0x000000, 0);
    gl.clear();
    gl.render(res.qScene, res.qCam);
    r.__v2Active = false;
  });
  return null;
};
