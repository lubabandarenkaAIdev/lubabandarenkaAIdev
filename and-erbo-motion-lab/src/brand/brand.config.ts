/**
 * BRAND CONFIG — the single file to swap for a new client.
 *
 * Every composition reads colours, type, logo and copy from here.
 * Values for and.erbo are documented in docs/CREATIVE_DIRECTION.md
 * (section "Palette reconciliation").
 */

export type Rgb = [number, number, number];

export const hexToRgb = (hex: string): Rgb => {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as Rgb;
};

export const brand = {
  name: 'and.erbo',
  monogram: 'a.e',
  descriptor: 'Independent Creative & Digital Studio',
  campaign: 'The Art of Becoming',

  colors: {
    // Dominant
    burgundy: '#610C0D', // Deep Burgundy — campaign working value (brief)
    wine: '#360409', // Dark Wine — shadow tone (≈ studio doc "Bordeaux" #390B0E)
    ivory: '#F1EEE5', // Warm Ivory (studio doc: #F2EEE5 — ΔE < 1)
    // Supporting
    black: '#030303',
    charcoal: '#5C5955',
    taupe: '#9C9891',
    // Derived material tones (not brand colours; lighting ramps only)
    silkHighlight: '#A1302B',
    paperShadow: '#CFC8BA',
  },

  fonts: {
    display: 'Cormorant Garamond', // OFL 1.1
    sans: 'Inter', // OFL 1.1
  },

  /**
   * LOGO SLOT.
   * The original and.erbo monogram file was not available in the production
   * environment. Until `assets/brand/logo/monogram.svg` (original) is supplied,
   * compositions render a PROVISIONAL typeset mark (see components/BrandMark.tsx).
   * Set `logoFile` to the original SVG in /public to switch every film to it.
   */
  logoFile: null as string | null, // e.g. 'brand/monogram.svg'
  logoIsProvisional: true,

  copy: {
    lines: ['Material.', 'Form.', 'Expression.'],
    alt: 'Where ideas take form.',
    disciplines: [
      'Creative Direction',
      'Brand Identity',
      'Visual Content',
      'Motion Design',
      'Digital Experiences',
      'Web Design',
      'Creative Technology',
    ],
  },
} as const;

export const C = brand.colors;
export const rgb = (k: keyof typeof C): Rgb => hexToRgb(C[k]);
