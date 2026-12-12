/**
 * and.erbo MATERIAL SURFACE — one fragment shader, three materials.
 *
 *  silk     : anisotropic sheen over a domain-warped fold height field
 *  paper    : near-flat ivory field with fibre grain; relief map = embossing
 *  lacquer  : sharp specular (high gloss) over slow, viscous folds
 *
 * Determinism: every animated term is a function of `uPhase` (radians).
 * Integer wave multipliers make the surface exactly periodic over 2π,
 * which is what the seamless website loop relies on.
 */
export const SURFACE_FRAG = /* glsl */ `
precision highp float;

uniform vec2  uRes;
uniform float uPhase;      // radians; periodic over 2π
uniform float uFold;       // fold amplitude
uniform float uScale;      // fold spatial frequency
uniform float uFlatten;    // 0 = folds, 1 = flat plane
uniform float uCrease;     // sharpness of creases
uniform vec2  uLightDir;
uniform float uExposure;
uniform float uSheen;
uniform float uGloss;
uniform float uAniso;      // 1 = silk anisotropic, 0 = isotropic (lacquer/paper)
uniform vec3  uShadow;
uniform vec3  uBase;
uniform vec3  uHigh;
uniform vec3  uSpec;
uniform sampler2D uRelief; // R: blurred mask (height), G: sharp mask
uniform float uReliefAmt;  // >0 raised, <0 debossed
uniform float uReliefTint; // colour shift inside the mask
uniform vec3  uReliefColor;
uniform float uPaper;      // fibre grain amount
uniform float uGrain;      // film grain amount
uniform float uFrame;      // grain seed
uniform float uSweep;      // light sweep position (-1..2), <-5 disables
uniform float uSweepAmt;
uniform float uVignette;
uniform vec2  uOffset;
uniform float uZoom;
uniform float uRot;
uniform float uSeed;
uniform float uDrift;      // slow non-periodic drift (0 in loops)
uniform float uDarkSide;   // darkens one side for UI copy (-1 left, 1 right, 0 off)
uniform float uDarkTop;
uniform float uEnv;       // studio strip-light reflection (gloss materials)
uniform float uBump;      // slope gain    // darkens top/bottom (for vertical UI), 0 off

varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

// Fold height field. Periodic in uPhase.
float folds(vec2 p) {
  float w = uPhase;
  float s = uSeed;
  // slow domain warp (integer phase multipliers -> periodic)
  vec2 q = p;
  q += 0.42 * vec2(sin(1.3 * p.y + 1.0 * w + s), cos(1.1 * p.x - 1.0 * w + 2.0 * s));
  q += 0.18 * vec2(sin(2.7 * q.y - 2.0 * w + 0.7), sin(2.3 * q.x + 1.0 * w + 1.9));
  q.x += uDrift;
  float h = 0.0;
  h += 1.00 * sin(1.15 * q.x + 0.35 * q.y + 1.0 * w + s);
  h += 0.55 * sin(1.90 * q.x - 0.60 * q.y - 1.0 * w + 1.7 + s);
  h += 0.30 * sin(3.10 * q.x + 0.90 * q.y + 2.0 * w + 4.1);
  h += 0.16 * sin(5.30 * q.x - 1.40 * q.y - 2.0 * w + 2.3);
  // creases: folded-over cloth produces sharp valleys
  float c = abs(sin(0.85 * q.x + 0.25 * q.y + 1.0 * w + 0.4 + s));
  h -= uCrease * 0.9 * (1.0 - c);
  return h * 0.5;
}

float paperFibre(vec2 px) {
  float n = 0.0;
  n += vnoise(px * vec2(0.9, 0.25)) * 0.5;
  n += vnoise(px * vec2(2.3, 0.6) + 7.0) * 0.3;
  n += vnoise(px * 6.0 + 3.0) * 0.2;
  return n - 0.5;
}

vec2 toSurface(vec2 uv) {
  vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  float cr = cos(uRot), sr = sin(uRot);
  p = mat2(cr, -sr, sr, cr) * p;
  p = p / uZoom + uOffset;
  return p;
}

float height(vec2 uv) {
  vec2 p = toSurface(uv) * uScale;
  float h = folds(p) * uFold * (1.0 - uFlatten);
  // relief (embossing / letters rising from the cloth)
  vec4 r = texture2D(uRelief, vec2(uv.x, 1.0 - uv.y));
  h += r.r * uReliefAmt;
  // paper fibres
  vec2 px = uv * uRes / 3.0;
  h += paperFibre(px) * uPaper * 0.004;
  return h;
}

void main() {
  vec2 uv = vUv;
  float e = 1.0 / uRes.y;
  float h  = height(uv);
  float hx = height(uv + vec2(e, 0.0));
  float hy = height(uv + vec2(0.0, e));
  vec3 n = normalize(vec3(-(hx - h) / e * uBump, -(hy - h) / e * uBump, 1.0));

  vec3 L = normalize(vec3(uLightDir, 0.55));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 H = normalize(L + V);

  float ndl = dot(n, L);
  float diff = clamp(ndl * 0.5 + 0.5, 0.0, 1.0);
  diff = pow(diff, 2.0);

  // anisotropic sheen: tangent runs along the folds
  vec3 T = normalize(vec3(-0.35, 1.0, 0.0));
  T = normalize(T - n * dot(n, T));
  float th = dot(T, H);
  float aniso = pow(sqrt(max(1.0 - th * th, 0.0)), uGloss);
  float iso = pow(max(dot(n, H), 0.0), uGloss);
  float spec = mix(iso, aniso, uAniso);

  // cavity: valleys hold shadow
  float cav = smoothstep(-0.9, 0.7, h / max(uFold * (1.0 - uFlatten) * 0.9 + 0.12, 0.05));

  vec3 col = mix(uShadow, uBase, smoothstep(0.04, 0.55, diff));
  col = mix(col, uHigh, smoothstep(0.55, 1.0, diff) * 0.9);
  col *= mix(0.55, 1.0, cav);

  // relief tint (letters / emboss tone)
  vec4 r = texture2D(uRelief, vec2(uv.x, 1.0 - uv.y));
  col = mix(col, uReliefColor * (0.6 + 0.6 * diff), r.g * uReliefTint);

  col += uSpec * spec * uSheen;

  // studio strip lights reflected in glossy surfaces (lacquer)
  if (uEnv > 0.0) {
    vec3 R = reflect(-V, n);
    float s1 = exp(-pow((R.x + 0.18) / 0.028, 2.0)) * smoothstep(-0.6, 0.4, R.y);
    float s2 = exp(-pow((R.y - 0.22) / 0.02, 2.0)) * 0.5;
    float fres = 0.25 + 0.75 * pow(1.0 - max(n.z, 0.0), 2.0);
    col += uSpec * (s1 + s2) * uEnv * (0.6 + fres);
  }

  // light sweep
  if (uSweep > -5.0) {
    float d = dot(uv - 0.5, normalize(vec2(1.0, 0.35))) + 0.5;
    float band = exp(-pow((d - uSweep) / 0.22, 2.0));
    col += uSpec * band * uSweepAmt * (0.35 + 0.65 * spec + 0.25 * diff);
  }

  // composition darkening for UI copy
  if (uDarkSide != 0.0) {
    float sx = uDarkSide < 0.0 ? uv.x : 1.0 - uv.x;
    col *= mix(0.42, 1.0, smoothstep(0.05, 0.62, sx));
  }
  if (uDarkTop > 0.0) {
    float m = smoothstep(0.0, 0.32, uv.y) * smoothstep(1.0, 0.68, uv.y);
    col *= mix(1.0 - uDarkTop, 1.0, m);
  }

  // vignette
  vec2 vc = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  col *= mix(1.0, smoothstep(1.25, 0.25, length(vc)), uVignette);

  col *= uExposure;

  // linear -> sRGB
  col = pow(max(col, 0.0), vec3(1.0 / 2.2));

  // deterministic film grain + dither (prevents banding in dark gradients)
  float g = hash(uv * uRes + vec2(uFrame * 17.13, uFrame * 3.71)) - 0.5;
  col += g * (uGrain + 1.5 / 255.0);

  gl_FragColor = vec4(col, 1.0);
}
`;

export const QUAD_VERT = /* glsl */ `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;
