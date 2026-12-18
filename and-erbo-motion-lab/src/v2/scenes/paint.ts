import { brand } from '../../brand/brand.config';
import { SURFACE_FRAG } from '../../shaders/surface.frag';

/**
 * 2D painters for cards in 3D space. They depict the studio's OWN materials only
 * (its homepage concept with this campaign's hero, its palette, its type, its shader source),
 * never client work.
 */
const C = brand.colors;
const serif = brand.fonts.display, sans = brand.fonts.sans;

const silkGradient = (x: CanvasRenderingContext2D, X: number, Y: number, W: number, H: number) => {
  x.fillStyle = C.wine;
  x.fillRect(X, Y, W, H);
  for (let i = 0; i < 7; i++) {
    const g = x.createLinearGradient(X + W * (i / 7), Y, X + W * (i / 7 + 0.25), Y + H);
    g.addColorStop(0, 'rgba(97,12,13,0)');
    g.addColorStop(0.5, i % 2 ? 'rgba(161,48,43,0.55)' : 'rgba(54,4,9,0.6)');
    g.addColorStop(1, 'rgba(97,12,13,0)');
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(X + W * (i / 7 - 0.2), Y);
    x.bezierCurveTo(X + W * (i / 7 + 0.2), Y + H * 0.3, X + W * (i / 7 - 0.1), Y + H * 0.7, X + W * (i / 7 + 0.15), Y + H);
    x.lineTo(X + W * (i / 7 + 0.35), Y + H);
    x.bezierCurveTo(X + W * (i / 7 + 0.1), Y + H * 0.6, X + W * (i / 7 + 0.4), Y + H * 0.3, X + W * (i / 7 + 0.05), Y);
    x.fill();
  }
};

/** the studio homepage concept (desktop) with this campaign's hero */
export const paintSite = (x: CanvasRenderingContext2D, w: number, h: number) => {
  x.fillStyle = C.ivory; x.fillRect(0, 0, w, h);
  const u = w / 100;
  x.fillStyle = C.burgundy; x.font = `500 ${u * 2.4}px "${serif}"`; x.textBaseline = 'middle';
  x.fillText(brand.name, u * 4, u * 3.4);
  x.font = `400 ${u * 0.95}px "${sans}"`; x.fillStyle = C.charcoal;
  ['WORK', 'STUDIO', 'JOURNAL', 'CONTACT'].forEach((s, i) => x.fillText(s, u * (62 + i * 9), u * 3.4));
  x.fillText('EN / PL', u * 92, u * 3.4);
  const hy = u * 6.5, hh = h * 0.62;
  silkGradient(x, 0, hy, w, hh);
  x.fillStyle = C.ivory; x.font = `italic 300 ${u * 6.4}px "${serif}"`;
  x.fillText('The Art of Becoming', u * 6, hy + hh * 0.55);
  x.font = `400 ${u * 0.9}px "${sans}"`;
  x.fillText('INDEPENDENT CREATIVE & DIGITAL STUDIO', u * 6.2, hy + hh * 0.72);
  x.strokeStyle = C.ivory; x.lineWidth = 1; x.strokeRect(u * 6.2, hy + hh * 0.8, u * 12, u * 3);
  x.fillText('VIEW WORK', u * 8.2, hy + hh * 0.8 + u * 1.5);
  const cy = hy + hh + u * 3;
  ['Creative Direction', 'Brand Identity', 'Motion Design'].forEach((s, i) => {
    const cx = u * (4 + i * 32);
    x.fillStyle = C.taupe; x.fillRect(cx, cy, u * 28, 1);
    x.fillStyle = C.black; x.font = `400 ${u * 2}px "${serif}"`; x.fillText(s, cx, cy + u * 2.6);
    x.fillStyle = C.charcoal; x.font = `400 ${u * 0.8}px "${sans}"`; x.fillText(`0${i + 1}`, cx + u * 25.5, cy + u * 2.6);
  });
};

/** the same page on a phone */
export const paintPhone = (x: CanvasRenderingContext2D, w: number, h: number) => {
  x.fillStyle = C.ivory; x.fillRect(0, 0, w, h);
  const u = w / 100;
  x.fillStyle = C.burgundy; x.font = `500 ${u * 7}px "${serif}"`; x.textBaseline = 'middle';
  x.fillText(brand.name, u * 7, u * 9);
  x.fillStyle = C.charcoal; x.fillRect(u * 82, u * 8, u * 10, 2); x.fillRect(u * 82, u * 11, u * 10, 2);
  silkGradient(x, 0, u * 18, w, h * 0.55);
  x.fillStyle = C.ivory; x.font = `italic 300 ${u * 11}px "${serif}"`;
  x.fillText('The Art', u * 8, u * 18 + h * 0.33);
  x.fillText('of Becoming', u * 8, u * 18 + h * 0.33 + u * 12);
  x.fillStyle = C.black; x.font = `400 ${u * 6}px "${serif}"`;
  x.fillText('Material. Form.', u * 8, h * 0.82);
  x.fillText('Expression.', u * 8, h * 0.82 + u * 8);
};

/** palette as printed colour chips with values */
export const paintPalette = (x: CanvasRenderingContext2D, w: number, h: number) => {
  x.fillStyle = C.ivory; x.fillRect(0, 0, w, h);
  const chips: Array<[string, string]> = [['Burgundy', C.burgundy], ['Wine', C.wine], ['Ivory', '#E9E5DA'], ['Black', C.black], ['Charcoal', C.charcoal], ['Taupe', C.taupe]];
  const cw = w / chips.length;
  chips.forEach(([n, c], i) => {
    x.fillStyle = c; x.fillRect(i * cw + cw * 0.08, h * 0.08, cw * 0.84, h * 0.6);
    x.fillStyle = C.black; x.font = `400 ${h * 0.07}px "${serif}"`; x.textBaseline = 'top';
    x.fillText(n, i * cw + cw * 0.08, h * 0.73);
    x.fillStyle = C.charcoal; x.font = `400 ${h * 0.04}px "${sans}"`;
    x.fillText(c === '#E9E5DA' ? C.ivory : c, i * cw + cw * 0.08, h * 0.86);
  });
};

/** type specimen card */
export const paintType = (x: CanvasRenderingContext2D, w: number, h: number) => {
  x.fillStyle = C.ivory; x.fillRect(0, 0, w, h);
  x.textBaseline = 'alphabetic';
  x.fillStyle = C.burgundy; x.font = `italic 300 ${h * 0.42}px "${serif}"`;
  x.fillText('Aa', w * 0.06, h * 0.58);
  x.fillStyle = C.black; x.font = `400 ${h * 0.07}px "${serif}"`;
  x.fillText('Cormorant Garamond — display', w * 0.48, h * 0.3);
  x.font = `400 ${h * 0.05}px "${sans}"`; x.fillStyle = C.charcoal;
  x.fillText('INTER — TEXT & CAPTIONS', w * 0.48, h * 0.42);
  x.fillStyle = C.taupe; x.fillRect(w * 0.48, h * 0.5, w * 0.46, 1);
  x.fillStyle = C.black; x.font = `300 ${h * 0.05}px "${serif}"`;
  x.fillText('abcdefghijklmnopqrstuvwxyz 0123456789', w * 0.06, h * 0.82);
};

/** real shader source of this project, as a code screen */
export const paintCode = (x: CanvasRenderingContext2D, w: number, h: number) => {
  x.fillStyle = '#0E0102'; x.fillRect(0, 0, w, h);
  const lines = SURFACE_FRAG.split('\n').filter((l) => l.trim()).slice(60, 96);
  const lh = h / (lines.length + 4);
  x.font = `400 ${lh * 0.62}px monospace`; x.textBaseline = 'middle';
  lines.forEach((l, i) => {
    x.fillStyle = '#5C5955'; x.fillText(String(i + 61).padStart(3, ' '), w * 0.03, lh * (i + 2));
    x.fillStyle = /float|vec|uniform/.test(l) ? '#C98E86' : '#E9E3D6';
    x.fillText(l.slice(0, 80), w * 0.09, lh * (i + 2));
  });
};
