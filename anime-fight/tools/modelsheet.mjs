// Model sheets: per character a face/expression sheet, hand poses and full-body poses, rendered from the test cards and composed with PIL.
//   node tools/modelsheet.mjs --out review          (needs python3 + Pillow for the composition step)
import { createRequire } from 'node:module';
import { mkdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const out = resolve(arg('out', join(root, 'review'))), raw = join(out, '.raw'); mkdirSync(raw, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const jobs = [];
for (const w of ['A', 'B', 'C']) {
  const cy = ['yaw=0&roll=0', 'yaw=24&roll=-6', 'yaw=48&roll=-10', 'yaw=-26&roll=8', 'yaw=70&roll=-4', 'yaw=12&roll=-18'];
  ['calm', 'smirk', 'rage', 'scream', 'shock', 'cry'].forEach((e, i) => jobs.push([`face_${w}_${e}`, `face:${w}:${e}`, w === 'C' ? cy[i] : 'yaw=22&roll=-4']));
  const roll = { fist: 20, relaxed: -50, open: -90, claw: -80, point: 30, knife: -90 };
  for (const h of Object.keys(roll)) jobs.push([`hand_${w}_${h}`, `hand:${w}:${h}`, `hroll=${roll[h]}`]);
  const poses = { A: ['stand', 'guard', 'punchR', 'kickHi'], B: ['relax', 'fingerGun', 'hookR', 'lunge'], C: ['armsUp', 'slash', 'spin', 'crouch'] }[w];
  for (const p of poses) jobs.push([`body_${w}_${p}`, `body:${w}:${p}`, '']);
}
const byQuery = {};
for (const j of jobs) (byQuery[j[2]] ||= []).push(j);
for (const [q, list] of Object.entries(byQuery)) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.goto(pathToFileURL(join(root, 'index.html')).href + '?noloop=1' + (q ? '&' + q : ''));
  await page.waitForFunction(() => window.AF && window.AF.ready, null, { timeout: 30000 });
  for (const [name, kind] of list) { await page.evaluate((k) => AF.render(0, { test: k }), kind); await page.locator('#out').screenshot({ path: join(raw, name + '.png') }); }
  await page.close();
}
await browser.close();
const r = spawnSync('python3', ['-I', join(root, 'tools', 'modelsheet.py'), raw, out], { stdio: 'inherit' });
if (r.status !== 0) console.log('(composition step failed: run python3 tools/modelsheet.py <raw> <out>)'); else rmSync(raw, { recursive: true, force: true });
