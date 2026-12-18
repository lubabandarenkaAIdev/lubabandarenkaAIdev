// Converts an OFL webfont (WOFF) into Three.js "typeface" JSON for extruded 3D type.
// usage: node scripts/font-to-three.mjs <in.woff> <out.json>
// Only printable Latin is kept (the campaign copy is English); the licence travels with the font (assets/fonts/licenses).
import fs from 'node:fs';
import opentype from 'opentype.js';

const [, , inFile, outFile] = process.argv;
const buf = fs.readFileSync(inFile);
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length));
const scale = 1000 / font.unitsPerEm;
const r = (v) => Math.round(v * scale);

const glyphs = {};
for (let c = 32; c < 127; c++) {
  const ch = String.fromCharCode(c);
  const g = font.charToGlyph(ch);
  if (!g) continue;
  const o = [];
  // opentype paths are y-down at size=unitsPerEm with y flipped; use raw glyph path (y-up font units)
  for (const cmd of g.path.commands) {
    switch (cmd.type) {
      case 'M': o.push('m', r(cmd.x), r(cmd.y)); break;
      case 'L': o.push('l', r(cmd.x), r(cmd.y)); break;
      // three's Font: 'q' = end point, then control point
      case 'Q': o.push('q', r(cmd.x), r(cmd.y), r(cmd.x1), r(cmd.y1)); break;
      // 'b' = end point, control 1, control 2
      case 'C': o.push('b', r(cmd.x), r(cmd.y), r(cmd.x1), r(cmd.y1), r(cmd.x2), r(cmd.y2)); break;
      case 'Z': o.push('z'); break;
    }
  }
  const bb = g.getBoundingBox();
  glyphs[ch] = { ha: r(g.advanceWidth), x_min: r(bb.x1), x_max: r(bb.x2), o: o.join(' ') };
}

const head = font.tables.head;
const out = {
  glyphs,
  familyName: font.names.fontFamily?.en ?? 'font',
  ascender: r(font.ascender),
  descender: r(font.descender),
  underlinePosition: r(font.tables.post.underlinePosition),
  underlineThickness: r(font.tables.post.underlineThickness),
  boundingBox: { xMin: r(head.xMin), yMin: r(head.yMin), xMax: r(head.xMax), yMax: r(head.yMax) },
  resolution: 1000,
  original_font_information: { format: 0, license: 'SIL Open Font License 1.1' },
};
fs.writeFileSync(outFile, JSON.stringify(out));
console.log(`${outFile}: ${Object.keys(glyphs).length} glyphs`);
