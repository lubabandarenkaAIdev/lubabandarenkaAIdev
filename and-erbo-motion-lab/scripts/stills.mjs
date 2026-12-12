// Render many stills with one bundle.
// usage: node scripts/stills.mjs <out-dir> Comp:frame[:name] Comp:frame ...
//        node scripts/stills.mjs --list file.json   ([{comp, frame, out}])
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition, openBrowser } from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
let jobs = [];
if (args[0] === '--list') {
  jobs = JSON.parse(fs.readFileSync(args[1], 'utf8'));
} else {
  const outDir = args[0];
  fs.mkdirSync(outDir, { recursive: true });
  jobs = args.slice(1).map((a) => {
    const [comp, frame, name] = a.split(':');
    return { comp, frame: Number(frame), out: path.join(outDir, `${name ?? comp + '-' + frame}.png`) };
  });
}
const browserExecutable = process.env.REMOTION_BROWSER ?? null;
const serveUrl = await bundle({ entryPoint: path.join(root, 'src/index.ts'), publicDir: path.join(root, 'public') });
const browser = await openBrowser('chrome', { browserExecutable, chromiumOptions: { gl: 'swiftshader' } });
const cache = {};
const queue = [...jobs];
const worker = async () => {
  while (queue.length) {
    const j = queue.shift();
    cache[j.comp] ??= selectComposition({ serveUrl, id: j.comp, puppeteerInstance: browser, inputProps: j.props ?? {} });
    const composition = await cache[j.comp];
    fs.mkdirSync(path.dirname(j.out), { recursive: true });
    await renderStill({ composition, serveUrl, output: j.out, frame: j.frame, puppeteerInstance: browser,
      inputProps: j.props ?? {}, ...(j.out.endsWith('.jpg') ? { imageFormat: 'jpeg', jpegQuality: 92 } : { imageFormat: 'png' }) });
    console.log('still', j.comp, j.frame, '->', path.relative(root, j.out));
  }
};
await Promise.all([worker(), worker(), worker()]);
await browser.close({ silent: true });
