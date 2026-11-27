// Dump frames at 24 fps with headless Chromium, then encode.
//   node render.mjs [--from -12] [--to 54] [--fps 24] [--workers 4] [--out frames] [--mp4 sakuga_fight.mp4]
// Needs: npm i playwright   (and ffmpeg on PATH for the mp4 step)
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }
const root = resolve(dirname(fileURLToPath(import.meta.url)));
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const fps = +arg('fps', 24), from = +arg('from', -12), to = +arg('to', 54), workers = +arg('workers', 4);
const out = resolve(arg('out', join(root, 'frames'))), mp4 = arg('mp4', '');
mkdirSync(out, { recursive: true });
const total = Math.round((to - from) * fps);
const jobs = Array.from({ length: workers }, (_, w) => w);
const launch = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'];
const t0 = Date.now(); let done = 0;
await Promise.all(jobs.map(async (w) => {
  const browser = await chromium.launch({ args: launch });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(join(root, 'index.html')).href + '?noloop=1');
  await page.waitForFunction(() => window.AF && window.AF.ready);
  for (let i = w; i < total; i += workers) {
    const t = from + i / fps;
    const b64 = await page.evaluate((t) => { AF.render(t); return document.getElementById('out').toDataURL('image/png').split(',')[1]; }, t);
    writeFileSync(join(out, `f_${String(i + 1).padStart(5, '0')}.png`), Buffer.from(b64, 'base64'));
    if (++done % 48 === 0) console.log(`${done}/${total} frames  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  await browser.close();
}));
console.log(`done: ${total} frames -> ${out}`);
const cmd = ['ffmpeg', '-y', '-framerate', String(fps), '-i', join(out, 'f_%05d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '14', mp4 || join(root, 'sakuga_fight.mp4')];
console.log('encode: ' + cmd.join(' '));
if (mp4 !== 'skip') { const r = spawnSync(cmd[0], cmd.slice(1), { stdio: 'inherit' }); if (r.status !== 0) console.log('(ffmpeg not run/failed - run the command above manually)'); }
