import React from 'react';
import { Img, staticFile } from 'remotion';
import { brand, C } from '../brand/brand.config';
import { TextLine } from '../materials/relief';

/**
 * LOGO SLOT
 * ---------
 * When `brand.logoFile` is set, the ORIGINAL artwork is used everywhere.
 * Until then a PROVISIONAL typeset mark is rendered (Cormorant Garamond).
 * The provisional mark is a placeholder for review, not a new logo.
 */
export const BrandMark: React.FC<{
  variant: 'wordmark' | 'monogram';
  height: number; // cap-ish height in px
  color?: string;
  style?: React.CSSProperties;
}> = ({ variant, height, color = C.ivory, style }) => {
  if (brand.logoFile) {
    return <Img src={staticFile(brand.logoFile)} style={{ height: height * 1.4, ...style }} />;
  }
  const text = variant === 'wordmark' ? brand.name : brand.monogram;
  return (
    <div
      style={{
        fontFamily: `"${brand.fonts.display}", serif`,
        fontWeight: 400,
        fontSize: height * 1.55,
        lineHeight: 1,
        letterSpacing: variant === 'wordmark' ? '0.005em' : '0.02em',
        color,
        whiteSpace: 'pre',
        ...style,
      }}
    >
      {text}
    </div>
  );
};

/** Relief lines for the provisional mark (embossing / letters in cloth). */
export const markRelief = (
  variant: 'wordmark' | 'monogram',
  size: number,
  x = 0.5,
  y = 0.5,
): TextLine[] => [
  {
    text: variant === 'wordmark' ? brand.name : brand.monogram,
    size,
    x,
    y,
    weight: 400,
    tracking: variant === 'wordmark' ? 0.005 : 0.02,
  },
];
