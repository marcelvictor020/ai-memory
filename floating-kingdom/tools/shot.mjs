// Headless screenshot harness. three.js is served from a local copy (route interception of the jsdelivr URLs).
//   node tools/shot.mjs --out DIR --name n --shots "name=px,py,pz,tx,ty,tz[,fov][;hour=13.5][;weather=clear]" [--query "quality=low&test=1"] [--w 1280 --h 720] [--frames 2]
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const out = resolve(arg('out', join(root, 'review'))); mkdirSync(out, { recursive: true });
const THREE_DIR = process.env.THREE_DIR || '/tmp/claude-0/-home-user-ai-memory/502e25ca-1ef7-5653-905d-de6e34089cdc/scratchpad/three-vendor/node_modules/three';
const W = +arg('w', 1280), H = +arg('h', 720), query = arg('query', ''), frames = +arg('frames', 2), name = arg('name', 's');
const shots = arg('shots', '') ? arg('shots').split('|').map((s) => { const [n, v] = s.split('='); return { n, v }; }) : [];
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files', '--enable-webgl', '--use-gl=angle'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await ctx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**', (route) => {
  const p = route.request().url().replace('https://cdn.jsdelivr.net/npm/three@0.160.0/', '');
  const f = join(THREE_DIR, p); if (existsSync(f)) route.fulfill({ status: 200, contentType: 'text/javascript', body: readFileSync(f), headers: { 'access-control-allow-origin': '*' } }); else route.fulfill({ status: 404, body: 'nf' });
});
const page = await ctx.newPage(); const msgs = [];
page.on('pageerror', (e) => msgs.push('PAGEERROR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 5).join('\n')));
page.on('console', (m) => { const t = m.type(); if (t === 'error' || t === 'warning' || m.text().startsWith('generated') || m.text().startsWith('meshed') || m.text().startsWith('FK')) msgs.push(t + ': ' + m.text().slice(0, 400)); });
const t0 = Date.now();
await page.goto(pathToFileURL(join(root, 'index.html')).href + '?' + query);
try { await page.waitForFunction(() => window.FK && window.FK.ready, null, { timeout: +arg('timeout', 240000), polling: 500 }); } catch (e) { msgs.push('TIMEOUT waiting for ready; stage=' + (await page.evaluate(() => document.getElementById('lstage')?.textContent))); }
console.log('ready in', ((Date.now() - t0) / 1000).toFixed(1), 's');
await page.addStyleTag({ content: '#loading{display:none!important} #veil{display:none!important}' + (arg('hud', '') ? '' : ' #hud,#labels{display:none!important}') });
await page.evaluate(() => { window.FK.manual = true; });
await page.waitForTimeout(400);
for (const s of shots) {
  const parts = s.v.split(';'); const cam = parts[0].split(',').map(Number);
  for (const p of parts.slice(1)) { const [k, v] = p.split(':'); await page.evaluate(([k, v]) => { if (k === 'hour') window.FK.hour(+v); else if (k === 'weather' && window.FK.weather) window.FK.weather(v); else if (k === 'eval') eval(v); }, [k, v]); }
  const ts = Date.now();
  await page.evaluate(([c, n]) => { window.FK.cam(c[0], c[1], c[2], c[3], c[4], c[5], c[6]); window.FK.renderNow(n); }, [cam, frames]);
  await page.waitForTimeout(150);
  const f = join(out, `${name}_${s.n}.png`); await page.locator('#c').screenshot({ path: f });
  console.log('shot', s.n, ((Date.now() - ts) / 1000).toFixed(1) + 's', f);
}
if (arg('eval', '')) console.log('EVAL', JSON.stringify(await page.evaluate(arg('eval'))));
if (arg('stats', '')) console.log(JSON.stringify(await page.evaluate(() => ({ calls: window.FK.RT.renderer.info.render.calls, tris: window.FK.RT.renderer.info.render.triangles, geos: window.FK.RT.renderer.info.memory.geometries, regions: window.FK.RT.scene.children.length }))));
if (msgs.length) console.log('--- browser messages ---\n' + [...new Set(msgs)].slice(0, 25).join('\n'));
await browser.close();
