import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from 'remotion';
import { QUAD_VERT, SURFACE_FRAG } from '../shaders/surface.frag';
import { SurfaceParams } from './presets';
import { fontsReady } from '../brand/fonts';

/**
 * Relief = a mask painted on a 2D canvas and uploaded to the shader.
 * R channel: blurred mask (height for embossing / letters in cloth)
 * G channel: sharp mask (tint)
 */
export type ReliefSpec = {
  key: string; // cache key
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  blur: number; // px at render resolution
};

const UNIFORMS = [
  'uRes', 'uPhase', 'uFold', 'uScale', 'uFlatten', 'uCrease', 'uBump', 'uLightDir', 'uExposure',
  'uSheen', 'uGloss', 'uAniso', 'uShadow', 'uBase', 'uHigh', 'uSpec', 'uRelief', 'uReliefAmt',
  'uReliefTint', 'uReliefColor', 'uPaper', 'uGrain', 'uFrame', 'uSweep', 'uSweepAmt', 'uVignette',
  'uOffset', 'uZoom', 'uRot', 'uSeed', 'uDrift', 'uDarkSide', 'uDarkTop', 'uEnv',
] as const;

type GLState = {
  gl: WebGLRenderingContext;
  loc: Record<string, WebGLUniformLocation | null>;
  tex: WebGLTexture;
  reliefKey: string | null;
};

export const buildReliefCanvas = (spec: ReliefSpec | undefined, w: number, h: number) => {
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const o = out.getContext('2d')!;
  o.fillStyle = '#000';
  o.fillRect(0, 0, w, h);
  if (!spec) return out;
  // sharp mask
  const sharp = document.createElement('canvas');
  sharp.width = w;
  sharp.height = h;
  const s = sharp.getContext('2d')!;
  s.fillStyle = '#000';
  s.fillRect(0, 0, w, h);
  s.fillStyle = '#fff';
  s.strokeStyle = '#fff';
  spec.draw(s, w, h);
  // blurred mask
  const soft = document.createElement('canvas');
  soft.width = w;
  soft.height = h;
  const b = soft.getContext('2d')!;
  b.filter = `blur(${spec.blur}px)`;
  b.drawImage(sharp, 0, 0);
  // combine: R = soft, G = sharp
  const sd = s.getImageData(0, 0, w, h).data;
  const bd = b.getImageData(0, 0, w, h);
  const od = o.getImageData(0, 0, w, h);
  for (let i = 0; i < od.data.length; i += 4) {
    od.data[i] = bd.data[i];
    od.data[i + 1] = sd[i];
    od.data[i + 2] = 0;
    od.data[i + 3] = 255;
  }
  o.putImageData(od, 0, 0);
  return out;
};

export const Surface: React.FC<{
  params: SurfaceParams;
  relief?: ReliefSpec;
  width?: number;
  height?: number;
  style?: React.CSSProperties;
}> = ({ params, relief, width, height, style }) => {
  const frame = useCurrentFrame();
  const cfg = useVideoConfig();
  const W = width ?? cfg.width;
  const H = height ?? cfg.height;
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef<GLState | null>(null);
  const [ready, setReady] = useState(!relief);
  const [handle] = useState(() => (relief ? delayRender('relief fonts') : null));

  useEffect(() => {
    if (!relief) return;
    fontsReady().then(() => {
      setReady(true);
      if (handle !== null) continueRender(handle);
    });
  }, [relief, handle]);

  const reliefCanvas = useMemo(
    () => (ready && typeof document !== 'undefined' ? buildReliefCanvas(relief, W, H) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, relief?.key, W, H],
  );

  useLayoutEffect(() => {
    const c = canvas.current!;
    if (!state.current) {
      const gl = c.getContext('webgl', { preserveDrawingBuffer: true, antialias: false })!;
      const sh = (type: number, src: string) => {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
        return s;
      };
      const prog = gl.createProgram()!;
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, QUAD_VERT));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, SURFACE_FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'link');
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const aPos = gl.getAttribLocation(prog, 'aPos');
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
      const loc: Record<string, WebGLUniformLocation | null> = {};
      UNIFORMS.forEach((u) => (loc[u] = gl.getUniformLocation(prog, u)));
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      state.current = { gl, loc, tex, reliefKey: null };
    }
    const { gl, loc, tex } = state.current;
    const key = reliefCanvas ? (relief?.key ?? 'none') + W + 'x' + H : null;
    if (reliefCanvas && state.current.reliefKey !== key) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, reliefCanvas);
      state.current.reliefKey = key;
    }
    const p = params;
    gl.viewport(0, 0, W, H);
    gl.uniform2f(loc.uRes, W, H);
    gl.uniform1f(loc.uPhase, p.phase);
    gl.uniform1f(loc.uFold, p.fold);
    gl.uniform1f(loc.uScale, p.scale);
    gl.uniform1f(loc.uFlatten, p.flatten);
    gl.uniform1f(loc.uCrease, p.crease);
    gl.uniform1f(loc.uBump, p.bump);
    gl.uniform2f(loc.uLightDir, p.lightDir[0], p.lightDir[1]);
    gl.uniform1f(loc.uExposure, p.exposure);
    gl.uniform1f(loc.uSheen, p.sheen);
    gl.uniform1f(loc.uGloss, p.gloss);
    gl.uniform1f(loc.uAniso, p.aniso);
    gl.uniform3fv(loc.uShadow, p.shadow);
    gl.uniform3fv(loc.uBase, p.base);
    gl.uniform3fv(loc.uHigh, p.high);
    gl.uniform3fv(loc.uSpec, p.spec);
    gl.uniform1i(loc.uRelief, 0);
    gl.uniform1f(loc.uReliefAmt, p.reliefAmt);
    gl.uniform1f(loc.uReliefTint, p.reliefTint);
    gl.uniform3fv(loc.uReliefColor, p.reliefColor);
    gl.uniform1f(loc.uPaper, p.paper);
    gl.uniform1f(loc.uGrain, p.grain);
    gl.uniform1f(loc.uFrame, p.grainHold > 0 ? Math.floor(frame / p.grainHold) % 997 : 0);
    gl.uniform1f(loc.uSweep, p.sweep);
    gl.uniform1f(loc.uSweepAmt, p.sweepAmt);
    gl.uniform1f(loc.uVignette, p.vignette);
    gl.uniform2f(loc.uOffset, p.offset[0], p.offset[1]);
    gl.uniform1f(loc.uZoom, p.zoom);
    gl.uniform1f(loc.uRot, p.rot);
    gl.uniform1f(loc.uSeed, p.seed);
    gl.uniform1f(loc.uDrift, p.drift);
    gl.uniform1f(loc.uDarkSide, p.darkSide);
    gl.uniform1f(loc.uDarkTop, p.darkTop);
    gl.uniform1f(loc.uEnv, p.env);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.finish();
  });

  return (
    <canvas
      ref={canvas}
      width={W}
      height={H}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', ...style }}
    />
  );
};
