// Render stills from index.html with headless Chromium (SwiftShader WebGL).
//   node tools/shot.mjs --out DIR [--times 0,3,19] [--name pre] [--query "pal=0&cam=..."] [--cams "name=px,py,pz,tx,ty,tz,fov,roll;..."]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const out = resolve(arg('out', join(root, 'review')));
const times = arg('times', '') ? arg('times').split(',').map(Number) : [];
const cams = arg('cams', '') ? arg('cams').split(';').map((s) => { const [n, v] = s.split('='); return { n, v }; }) : [];
const name = arg('name', 's');
const query = arg('query', '');
const evalCode = arg('eval', '');
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const errs = [];
page.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
await page.goto(pathToFileURL(join(root, 'index.html')).href + '?noloop=1' + (query ? '&' + query : ''));
await page.waitForFunction(() => window.AF && window.AF.ready, null, { timeout: 15000 }).catch(() => {});
const files = [];
for (const t of times) {
  const ms = await page.evaluate((t) => { const a = performance.now(); AF.render(t); return performance.now() - a; }, t);
  const f = join(out, `${name}_${String(t).replace('.', '_')}.png`);
  await page.locator('#out').screenshot({ path: f }); files.push(f); console.log('t=' + t, ms.toFixed(0) + 'ms', f);
}
for (const c of cams) {
  await page.evaluate((v) => AF.render(0, { cam: v }), c.v);
  const f = join(out, `${name}_${c.n}.png`); await page.locator('#out').screenshot({ path: f }); files.push(f); console.log('cam ' + c.n, f);
}
if (evalCode) { await page.evaluate(evalCode); const f = join(out, `${name}_eval.png`); await page.locator('#out').screenshot({ path: f }); console.log('eval', f); }
if (errs.length) console.log('--- browser messages ---\n' + [...new Set(errs)].slice(0, 12).join('\n'));
await browser.close();
