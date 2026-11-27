// QA: render a frame every STEP seconds and flag blank / near-black / flat frames and page errors.   node tools/qa.mjs [--step 0.25] [--from -12] [--to 54]
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const step = +arg('step', .25), from = +arg('from', -12), to = +arg('to', 54);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = new Set(); page.on('console', (m) => { if (m.type() === 'error') errs.add(m.text().slice(0, 160)); }); page.on('pageerror', (e) => errs.add('PAGEERROR ' + e.message));
await page.goto(pathToFileURL(join(root, 'index.html')).href + '?noloop=1'); await page.waitForFunction(() => window.AF && window.AF.ready);
let n = 0, bad = [], slow = [], tot = 0;
for (let t = from; t < to - 1e-6; t += step) {
  const r = await page.evaluate((t) => { const a = performance.now(); AF.render(t); const ms = performance.now() - a; const c = document.getElementById('out'), g = document.createElement('canvas'); g.width = 160; g.height = 90; const x = g.getContext('2d'); x.drawImage(c, 0, 0, 160, 90); const d = x.getImageData(0, 0, 160, 90).data; let s = 0, s2 = 0, k = 0; for (let i = 0; i < d.length; i += 4) { const l = (d[i] * .3 + d[i + 1] * .55 + d[i + 2] * .15); s += l; s2 += l * l; k++; } const m = s / k; return { ms, mean: m, sd: Math.sqrt(Math.max(0, s2 / k - m * m)) }; }, t);
  n++; tot += r.ms; if (r.mean < 5 || r.sd < 3 || r.mean > 250) bad.push(`${t.toFixed(2)}s mean=${r.mean.toFixed(1)} sd=${r.sd.toFixed(1)}`); if (r.ms > 250) slow.push(`${t.toFixed(2)}s ${r.ms.toFixed(0)}ms`);
}
console.log(`checked ${n} frames, avg draw ${(tot / n).toFixed(0)} ms (software GL)`); console.log('suspect frames:', bad.length ? '\n  ' + bad.join('\n  ') : 'none'); console.log('slow (>250ms):', slow.length ? slow.join(', ') : 'none'); console.log('errors:', errs.size ? [...errs].join('\n  ') : 'none');
await browser.close();
