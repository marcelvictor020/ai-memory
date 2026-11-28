// ============================================================================
// Bootstrap: staged loading, world generation, meshing, main loop, test hooks
// ============================================================================
const QS = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const tick = () => new Promise((r) => setTimeout(r, 0));
function setProgress(p, text) { const b = $('lbar'); if (b) b.style.width = (clamp(p) * 100).toFixed(1) + '%'; if (text && $('lstage')) $('lstage').textContent = text; }
function autoQuality() { const small = Math.min(innerWidth, innerHeight) < 700 || (navigator.maxTouchPoints > 0 && innerWidth < 1000); const cores = navigator.hardwareConcurrency || 4; return small ? 'medium' : cores >= 8 ? 'high' : 'medium'; }

function genTestWorld() {
  const R = 70;
  for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) {
    const d = Math.hypot(x, z); if (d > R) continue;
    const top = Math.round(2 * fbm2(x * 0.05, z * 0.05, 3, 1)), depth = Math.round((1 - (d / R) ** 2) * 36 + 4 + 5 * fbm2(x * 0.1, z * 0.1, 3, 2));
    W.col(x, z, top - 3, top + 1, K.grass1); W.col(x, z, top - 9, top - 3, K.dirt);
    for (let y = top - depth; y < top - 9; y++) W.set(x, y, z, y > top - 20 ? K.rock2 : K.rock5);
    W.col(x, z, top - depth - 1, top - depth, K.rock3);
  }
  // little keep
  W.box(-12, 1, -12, 24, 3, 24, K.stone); W.box(-10, 4, -10, 20, 14, 20, K.plaster);
  for (let i = 0; i < 4; i++) { W.box(-10 + i * 6, 6, -10, 3, 4, 1, K.win1); W.box(-10 + i * 6, 6, 9, 3, 4, 1, K.win1); }
  W.box(-11, 4, -11, 2, 14, 2, K.timber); W.box(9, 4, -11, 2, 14, 2, K.timber); W.box(-11, 4, 9, 2, 14, 2, K.timber); W.box(9, 4, 9, 2, 14, 2, K.timber);
  for (let y = 0; y < 8; y++) W.box(-13 + y, 18 + y, -13 + y, 26 - 2 * y, 1, 26 - 2 * y, y % 2 ? K.sapph : K.sapphL);
  W.box(-1, 26, -1, 2, 6, 2, K.gold); W.sphere(0, 33, 0, 2, K.gold);
  W.box(-30, 1, 8, 6, 6, 6, K.rose); W.box(-31, 7, 7, 8, 1, 8, K.burg); W.box(-30, 8, 8, 6, 1, 6, K.burgL); W.box(-29, 9, 9, 4, 1, 4, K.burg);
  W.box(26, 1, -6, 8, 8, 8, K.stone); W.sphere(30, 11, -2, 3, K.copper); W.sphere(30, 11, -2, 2, K.patina);
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, x = Math.round(Math.cos(a) * 40), z = Math.round(Math.sin(a) * 40); W.box(x, 1, z, 2, 6, 2, K.bark1); W.blob(x + 1, 9, z + 1, 5, i % 2 ? K.sakura1 : K.leaf1, i, 0.35); }
  W.box(8, 1, 14, 1, 3, 1, K.timber); W.box(8, 4, 14, 1, 1, 1, K.lantern); W.box(10, 1, 14, 1, 3, 1, K.timber); W.box(10, 4, 14, 1, 1, 1, K.crystalB);
  W.box(-4, 5, 11, 8, 1, 1, K.crimson); for (let i = 0; i < 8; i++) W.box(-4 + i, 4, 11, 1, 1, 1, clothVar('crimson', i / 7));
}

function genGalleryWorld(which) {   // ?gallery=town : one of each town building on a flat plate (dev / QA)
  for (let z = -40; z <= 140; z++) for (let x = -40; x <= 380; x++) { W.col(x, z, -6, 1, K.grass1); W.col(x, z, -14, -6, K.dirt); }
  const types = Object.keys(BUILDERS); let i = 0;
  for (const t of types) { const [w, d, fl] = SIZES[t][0], col = i % 7, row = (i / 7) | 0, rr = makeRng(i * 7 + 3); BUILDERS[t]({ ox: col * 54, oz: row * 60, rot: 0, y: 1, w, d, floors: fl, dist: ['W', 'C', 'E'][i % 3], rr, seed: i }); i++; }
}
async function boot() {
  setProgress(0.02, 'Preparing the sky…'); await tick();
  const canvas = $('c'); initRender(canvas);
  RT.quality = QS.get('quality') || autoQuality(); RT.q = QUALITY[RT.quality];
  resizeRender(); setQuality(RT.quality);
  applyTimeOfDay(parseFloat(QS.get('hour') || '13.5')); updateEnvironment();
  setProgress(0.06, 'Sculpting the islands…'); await tick();
  const t0 = performance.now();
  if (QS.get('gallery')) genGalleryWorld(QS.get('gallery'));
  else if (typeof generateWorld === 'function' && !QS.has('test')) await generateWorld((p, s) => setProgress(0.06 + p * 0.5, s));
  else genTestWorld();
  console.log('generated in', (performance.now() - t0) | 0, 'ms; chunks', MAIN.chunks.size);
  setProgress(0.58, 'Meshing the voxels…'); await tick();
  const pool = new MesherPool(Math.min(8, Math.max(2, (navigator.hardwareConcurrency || 4) - 1)));
  const t1 = performance.now();
  await meshWorld(MAIN, pool, (p) => setProgress(0.58 + p * 0.3));
  console.log('meshed in', (performance.now() - t1) | 0, 'ms; regions', REGION_MESHES.size);
  if (typeof buildAtmosphere === 'function') { setProgress(0.9, 'Weaving clouds and water…'); await tick(); await buildAtmosphere(); }
  if (typeof buildLife === 'function') { setProgress(0.95, 'Waking the creatures…'); await tick(); await buildLife(); }
  if (typeof initUI === 'function') initUI();
  setProgress(1, 'Welcome'); await tick();
  RT.focus.set(0, 5, 0); positionSunShadow(true);
  $('loading').classList.add('done');
  window.FK.ready = true; startLoop();
}
let LAST_T = 0, GTIME = 0;
function startLoop() {
  const loop = (ms) => {
    const dt = Math.min(0.1, (ms - LAST_T) / 1000 || 0.016); LAST_T = ms; GTIME += dt;
    if (typeof updateWorld === 'function') updateWorld(dt, GTIME);
    renderFrame(dt, GTIME);
    if (!window.FK.manual) requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
window.FK = { ready: false, manual: false, RT, U, THREE, MAIN, K, get TOWN() { return typeof TOWN !== 'undefined' ? TOWN : null; }, get ISL() { return typeof ISLANDS !== 'undefined' ? ISLANDS : null; }, dbg: (n) => (typeof window.__dbg === 'function' ? window.__dbg(n) : null),
  cam(px, py, pz, tx, ty, tz, fov) { RT.camera.position.set(px, py, pz); RT.camera.lookAt(tx, ty, tz); if (fov) { RT.camera.fov = fov; } RT.camera.updateProjectionMatrix(); RT.camera.updateMatrixWorld(); RT.focus.set(tx, ty, tz); positionSunShadow(true); },
  hour(h) { applyTimeOfDay(h); RT.envDirty = true; },
  renderNow(n = 1) { for (let i = 0; i < n; i++) { GTIME += 0.016; if (typeof updateWorld === 'function') updateWorld(0.016, GTIME); renderFrame(0.016, GTIME); } },
};
boot().catch((e) => { console.error(e); const s = $('lstage'); if (s) s.textContent = 'Error: ' + e.message; });
