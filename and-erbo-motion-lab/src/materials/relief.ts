import { ReliefSpec } from './Surface';
import { brand } from '../brand/brand.config';

export type TextLine = {
  text: string;
  /** size as a fraction of canvas height */
  size: number;
  /** centre position, fractions of canvas */
  x: number;
  y: number;
  italic?: boolean;
  weight?: number;
  family?: string;
  tracking?: number; // em
  align?: CanvasTextAlign;
};

/** Typography painted into a relief map (letters embossed into paper / rising from silk). */
export const textRelief = (key: string, lines: TextLine[], blurFrac = 0.006): ReliefSpec => ({
  key,
  blur: Math.max(1, Math.round(blurFrac * 1080)),
  draw: (ctx, w, h) => {
    ctx.textBaseline = 'middle';
    for (const l of lines) {
      const px = l.size * h;
      ctx.font = `${l.italic ? 'italic ' : ''}${l.weight ?? 400} ${px}px "${l.family ?? brand.fonts.display}"`;
      ctx.textAlign = l.align ?? 'center';
      // canvas letterSpacing (Chrome 99+)
      (ctx as unknown as { letterSpacing: string }).letterSpacing = `${(l.tracking ?? 0) * px}px`;
      ctx.fillText(l.text, l.x * w, l.y * h);
    }
  },
});

/** Arbitrary shape relief (arches, lines, frames) */
export const shapeRelief = (
  key: string,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  blur = 8,
): ReliefSpec => ({ key, draw, blur });

/**
 * The brand mark as a relief map. Uses the ORIGINAL logo artwork when `brand.logoFile`
 * is configured; otherwise the provisional typeset mark.
 */
import { logoImage } from '../brand/fonts';
export const brandRelief = (
  key: string,
  variant: 'wordmark' | 'monogram',
  size: number,
  x = 0.5,
  y = 0.5,
  blurFrac = 0.0035,
): ReliefSpec => {
  if (brand.logoFile) {
    return {
      key: `${key}-logo`,
      blur: Math.max(1, Math.round(blurFrac * 1080)),
      draw: (ctx, w, h) => {
        if (!logoImage) return;
        const hh = size * h * 1.2;
        const ww = (logoImage.width / logoImage.height) * hh;
        // paint artwork as white mask
        const tmp = document.createElement('canvas');
        tmp.width = Math.ceil(ww);
        tmp.height = Math.ceil(hh);
        const t = tmp.getContext('2d')!;
        t.drawImage(logoImage, 0, 0, ww, hh);
        t.globalCompositeOperation = 'source-in';
        t.fillStyle = '#fff';
        t.fillRect(0, 0, ww, hh);
        ctx.drawImage(tmp, x * w - ww / 2, y * h - hh / 2);
      },
    };
  }
  return textRelief(key, [{
    text: variant === 'wordmark' ? brand.name : brand.monogram,
    size, x, y, weight: 400, tracking: variant === 'wordmark' ? 0.005 : 0.02,
  }], blurFrac);
};
