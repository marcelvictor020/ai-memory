// World v2: traditional Japanese dojo complex. Rooms (hall, tatami, storage, engawa, shrine) share one coordinate frame so shot cameras stay valid.
// Everything is projected polygons painted like anime background art: timber grain, shoji lattice glow, polished-floor reflections, cool shadows.
const HALL = { x0: -25.2, x1: 25.2, z0: -7.2, z1: 61.2, H: 7.2, G: 7.2, WT: .5, PX: [], PZ: [] };
const LEDGE = { x0: -25.2, x1: -9.0, z0: -7.2, z1: 16.2, top: 3.2 };   // raised kamiza gallery with an open edge (0.0 s leap)
const KEYL = vnorm([0.80, 0.36, -0.22]);        // toward the key light (face tones)
const SUN = { dir: vnorm([-0.78, -0.14, -0.34]) }; // direction sunlight travels (floor patches)
const ROOMS = {
  hall: { H: 7.2, G: 7.2, x0: -25.2, x1: 25.2, z0: -7.2, z1: 61.2, floor: 'wood', post: .5, ledge: true, R: 'shoji', F: 'shoji', L: 'racks', N: 'shoji', props: ['racks', 'scrolls', 'lanterns', 'dais'] },
  tatami: { H: 3.6, G: 3.6, x0: -14.4, x1: 14.4, z0: 3.6, z1: 39.6, floor: 'tatami', post: .3, R: 'shoji', F: 'shoji', L: 'shoji', N: 'shoji', props: ['tokonoma', 'lanterns'] },
  storage: { H: 4.8, G: 3.6, x0: -14.4, x1: 14.4, z0: 3.6, z1: 39.6, floor: 'wood', post: .34, R: 'small', F: 'shoji', L: 'racks', N: 'racks', props: ['racks', 'drums', 'crates', 'lanterns'] },
  engawa: { H: 3.8, G: 3.6, x0: -14.4, x1: 14.4, z0: 3.6, z1: 39.6, floor: 'veranda', post: .32, R: 'open', F: 'shoji', L: 'shoji', N: 'shoji', props: ['lanterns'] },
  shrine: { H: 5.2, G: 3.6, x0: -14.4, x1: 14.4, z0: 3.6, z1: 39.6, floor: 'wood', post: .36, R: 'small', F: 'altar', L: 'shoji', N: 'shoji', props: ['candles', 'altar'] },
};
const SETS = {}; let WORLD = null, ROOM = 'hall', _patchKey = '', _patches = [];
function buildSet(name) {
  const cf = ROOMS[name], { H, G } = cf, S = { cf, pillars: [], beams: [], joists: [], windows: [], rubble: [], stains: [], pallets: [], planks: [], walls: [], props: [], PX: [], PZ: [] };
  for (let x = cf.x0 + (name === 'hall' ? 3.6 : 0); x <= cf.x1 + .01; x += G) S.PX.push(+x.toFixed(2)); for (let z = cf.z0 + (name === 'hall' ? 0 : 0); z <= cf.z1 + .01; z += G) S.PZ.push(+z.toFixed(2));
  const inLedge = (x, z) => cf.ledge && x < LEDGE.x1 + .5 && z < LEDGE.z1 + .5;
  for (const x of S.PX) for (const z of S.PZ) { const base = inLedge(x, z) ? LEDGE.top : 0; S.pillars.push({ c: [x, (base + H) / 2, z], h: [cf.post / 2, (H - base) / 2, cf.post / 2], key: 'pill', base }); }
  for (let i = 0; i < S.PX.length - 1; i++) for (const z of S.PZ) S.beams.push({ c: [(S.PX[i] + S.PX[i + 1]) / 2, H - .36, z], h: [G / 2, .36, .26], key: 'beam', dir: 'x' });
  for (const x of S.PX) for (let j = 0; j < S.PZ.length - 1; j++) S.beams.push({ c: [x, H - .36, (S.PZ[j] + S.PZ[j + 1]) / 2], h: [.26, .36, G / 2], key: 'beam', dir: 'z' });
  const nj = name === 'hall' ? 4 : 2; for (let i = 0; i < S.PX.length - 1; i++) for (let j = 0; j < S.PZ.length - 1; j++) for (let k = 1; k <= nj; k++) S.joists.push({ c: [(S.PX[i] + S.PX[i + 1]) / 2, H - .22, S.PZ[j] + G * k / (nj + 1)], h: [G / 2, .22, .09], key: 'beam', dir: 'x' });
  // tie beams (nuki) between posts at 2/3 height: the horizontal lines every dojo photo has
  for (let i = 0; i < S.PX.length - 1; i++) for (const z of S.PZ) if (name !== 'hall' || (i + Math.round(z / G)) % 2 === 0) S.beams.push({ c: [(S.PX[i] + S.PX[i + 1]) / 2, H * .72, z], h: [G / 2, .12, cf.post * .3], key: 'beam', dir: 'x', tie: true });
  // windows
  const win = (w, a0, a1, y0, y1, kind, extra = {}) => S.windows.push(Object.assign({ w, a0, a1, y0, y1, kind }, extra));
  if (cf.R === 'shoji' || cf.R === 'small' || cf.R === 'open') for (let j = 0; j < S.PZ.length - 1; j++) { const zc = (S.PZ[j] + S.PZ[j + 1]) / 2, ww = cf.R === 'small' ? G * .3 : G * .66; win('R', zc - ww / 2, zc + ww / 2, cf.R === 'small' ? H * .5 : .7, H - (cf.R === 'small' ? 1.3 : 1.15), cf.R === 'open' ? 'open' : 'shoji', { nu: Math.max(3, Math.round(ww / .6)), nv: Math.max(4, Math.round(H / .6)) }); }
  if (cf.F === 'shoji') for (let i = 0; i < S.PX.length - 1; i++) { const xc = (S.PX[i] + S.PX[i + 1]) / 2, ww = G * .66; win('F', xc - ww / 2, xc + ww / 2, .7, H - 1.15, 'shoji', { nu: Math.round(ww / .6), nv: Math.round(H / .6) }); }
  if (cf.L === 'shoji') for (let j = 0; j < S.PZ.length - 1; j++) { const zc = (S.PZ[j] + S.PZ[j + 1]) / 2, ww = G * .66; win('L', zc - ww / 2, zc + ww / 2, .7, H - 1.15, 'shoji', { nu: Math.round(ww / .6), nv: Math.round(H / .6) }); }
  if (cf.N === 'shoji') for (let i = 0; i < S.PX.length - 1; i++) { const xc = (S.PX[i] + S.PX[i + 1]) / 2, ww = G * .66; win('N', xc - ww / 2, xc + ww / 2, .7, H - 1.15, 'shoji', { nu: Math.round(ww / .6), nv: Math.round(H / .6) }); }
  if (name === 'hall') win('L', 18.6, 22.4, 0, 4.6, 'door');   // the sunlit open doorway beside the gallery
  // rubble: splintered boards, tatami chips, beams
  const rg = RNG(7);
  for (let i = 0; i < 90; i++) { const clus = rg() < .55, x = clus ? rg.range(-12, 14) : rg.range(-22, 22), z = clus ? rg.range(10, 38) : rg.range(-4, 56); if (cf.ledge && x < LEDGE.x1 + 1 && z < LEDGE.z1 + 1) continue; if (x < cf.x0 + 1 || x > cf.x1 - 1 || z < cf.z0 + 1 || z > cf.z1 - 1) continue; const s = rg.range(.1, .4), big = rg() < .1 ? 1.8 : 1; S.rubble.push({ c: [x, s * .2 * big, z], h: [s * big * 1.4, s * .2 * big, s * .3 * big], yaw: rg() * TAU }); }
  for (let k = 0; k < 4; k++) S.pallets.push({ c: [-4.6 + (k % 2) * .25, .08 + Math.floor(k / 2) * .17 + (k === 3 ? .17 : 0), 17.6 + (k % 2) * .1], h: [.6, .07, .5], yaw: (k - 1.5) * .12 });
  for (let k = 0; k < 16; k++) S.planks.push({ c: [-6.2 + rg.range(-3, 3), .05 + (k > 9 ? .1 : 0), 19.5 + rg.range(-2.5, 3)], h: [rg.range(.8, 1.5), .03, .1], yaw: rg.range(-.7, .7) });
  for (let i = 0; i < 70; i++) S.stains.push({ x: rg.range(-24, 24), z: rg.range(-6, 60), rx: rg.range(.6, 3), rz: rg.range(.4, 2), a: rg() * TAU, v: rg.range(-1, 1) });
  // props
  const pr = cf.props, P_ = S.props, wr = RNG(21);
  if (pr.includes('racks')) for (const z of [8, 16, 24, 32, 40, 48].filter((z) => z > cf.z0 && z < cf.z1)) P_.push({ t: 'rack', x: cf.x0 + .5, z, yaw: Math.PI / 2 });
  if (pr.includes('scrolls')) for (const z of [11.5, 22, 33, 44]) P_.push({ t: 'scroll', x: cf.x0 + .12, y: 3.2, z, yaw: Math.PI / 2 });
  if (pr.includes('lanterns')) for (let i = 0; i < S.PX.length; i += 3) for (let j = 1; j < S.PZ.length; j += 3) P_.push({ t: 'lantern', x: S.PX[i] + (name === 'hall' ? 1.2 : .8), y: H - 1.4 - wr() * .3, z: S.PZ[j] + (name === 'hall' ? 1.2 : .8) });
  if (pr.includes('dais') && name === 'hall') P_.push({ t: 'dais', x: 0, z: 56.4 });
  if (pr.includes('drums')) for (const [x, z] of [[-9, 9], [-5.4, 30], [8.5, 35]]) P_.push({ t: 'drum', x, z, r: .62 });
  if (pr.includes('crates')) for (let i = 0; i < 9; i++) S.rubble.push({ c: [wr.range(-12, 12), .3, wr.range(8, 36)], h: [.4, .3, .35], yaw: wr() * TAU });
  if (pr.includes('tokonoma')) P_.push({ t: 'scroll', x: cf.x0 + .12, y: 1.9, z: 21.6, yaw: Math.PI / 2, big: true });
  if (pr.includes('candles')) for (let i = 0; i < 7; i++) P_.push({ t: 'candle', x: -3.6 + i * 1.2, z: 36 + (i % 2) * .5, y: .0 });
  if (pr.includes('altar')) P_.push({ t: 'altar', x: 0, z: 39 });
  return S;
}
for (const n in ROOMS) SETS[n] = buildSet(n);
function useRoom(name) { if (!SETS[name]) name = 'hall'; if (ROOM !== name || !WORLD) { ROOM = name; WORLD = SETS[name]; Object.assign(HALL, ROOMS[name]); HALL.PX = WORLD.PX; HALL.PZ = WORLD.PZ; HALL.WT = .5; _patchKey = ''; } }
useRoom('hall');

// ------------------------------------------------------------- render state + helpers
const RS = { cam: null, scene: null, t: 0, fog: 0.013, lights: [], rays: 1, dust: 1, sunDir: SUN.dir, skip: {}, room: 'hall', q: 2 }; // q: render quality 2 full / 1 no reflections+dust / 0 also no rays + thin outlines (adaptive in the player)
const fogC = (c, depth, k = 1) => cmix(c, PAL.c.haze, 1 - Math.exp(-Math.max(0, depth) * RS.fog * k));
const lwAt = (depth, base = 2.2) => clamp(base - depth * 0.035, 0.7, base + 0.6);
function faceTone(role, n, depth, bias = 0) {
  const d = vdot(n, KEYL) + bias, c = d > 0.5 ? PAL.c[role + 'Lit'] : d > 0.02 ? PAL.c[role + 'Mid'] : PAL.c[role + 'Shade'];
  return fogC(c, depth);
}
function litAdd(col, p, n) {
  const L = RS.lights; if (!L.length) return col; let r = col[0], g = col[1], b = col[2];
  for (let i = 0; i < L.length; i++) { const l = L[i], dx = l.p[0] - p[0], dy = l.p[1] - p[1], dz = l.p[2] - p[2], d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || 1; const ndl = n ? Math.max(0, (n[0] * dx + n[1] * dy + n[2] * dz) / d) * .8 + .2 : 1; const f = l.i * ndl / (1 + d2 / (l.r * l.r)) * (1 - clamp(d / (l.r * 6))); r += l.c[0] * f * .2; g += l.c[1] * f * .2; b += l.c[2] * f * .2; }
  return [r, g, b];
}
const CUBE_F = [[[0, 1, 3, 2], [0, 0, -1]], [[4, 5, 7, 6], [0, 0, 1]], [[0, 2, 6, 4], [-1, 0, 0]], [[1, 5, 7, 3], [1, 0, 0]], [[0, 1, 5, 4], [0, -1, 0]], [[2, 6, 7, 3], [0, 1, 0]]];
function cuboid(ctx, c, h, R, colorFn, lw, opts = {}) {
  const cam = RS.cam, P = new Array(8);
  for (let i = 0; i < 8; i++) { const l = [(i & 1 ? 1 : -1) * h[0], (i & 2 ? 1 : -1) * h[1], (i & 4 ? 1 : -1) * h[2]], w = R ? m3v(R, l) : l; P[i] = [c[0] + w[0], c[1] + w[1], c[2] + w[2]]; }
  ctx.lineJoin = 'round'; const faces = [];
  for (let f = 0; f < 6; f++) { const [idx, nl] = CUBE_F[f], n = R ? m3v(R, nl) : nl, lc = [nl[0] * h[0], nl[1] * h[1], nl[2] * h[2]], w = R ? m3v(R, lc) : lc, cc = [c[0] + w[0], c[1] + w[1], c[2] + w[2]]; if (vdot(n, vsub(cam.pos, cc)) <= 0) continue; faces.push([idx, n, cc, cam.depth(cc)]); }
  for (const [idx, n, cc, dep] of faces) { const q = cam.poly(idx.map((i) => P[i])); if (!q) continue; pathFlat(ctx, q); ctx.fillStyle = css(colorFn(n, dep, cc)); ctx.fill(); if (lw > 0) { ctx.lineWidth = lw; ctx.strokeStyle = PAL.s.line; ctx.stroke(); } }
  return P;
}
const rubShade = (n, dep, cc) => { const top = n[1] > .5, d = vdot(n, KEYL), c = top ? PAL.c.rubbleTop : d > .35 ? cmix(PAL.c.rubble, PAL.c.rubbleTop, .45) : d > -.1 ? PAL.c.rubble : cmul(PAL.c.rubble, .62); return litAdd(fogC(c, dep), cc, n); };

// ------------------------------------------------------------- scene queue (painter sort + bg/fg split for post blur)
class Scene {
  constructor(cam, bg, fg) { this.cam = cam; this.bg = bg; this.fg = fg || bg; this.items = []; this.split = null; }
  add(z, fn) { this.items.push({ z, fn }); }
  addAt(p, fn) { const z = this.cam.depth(p); if (z > -2) this.items.push({ z, fn }); }
  flush() { const it = this.items; it.sort((a, b) => b.z - a.z); for (const o of it) { const ctx = this.split !== null && o.z <= this.split ? this.fg : this.bg; ctx.save(); o.fn(ctx, o.z); ctx.restore(); } this.items.length = 0; }
}
const ellipsePts3 = (cx, y, cz, rx, rz, a, n) => { const out = [], c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < n; i++) { const t = i / n * TAU, x = Math.cos(t) * rx, z = Math.sin(t) * rz; out.push([cx + x * c - z * s, y, cz + x * s + z * c]); } return out; };
const bbox = (p) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { if (p[i] < a) a = p[i]; if (p[i] > c) c = p[i]; if (p[i + 1] < b) b = p[i + 1]; if (p[i + 1] > d) d = p[i + 1]; } return [a, b, c, d]; };
function shrinkQuad(q, k) { const c = polyCentroid(q), o = []; for (let i = 0; i < q.length; i += 2) o.push(c[0] + (q[i] - c[0]) * k, c[1] + (q[i + 1] - c[1]) * k); return o; }

// ------------------------------------------------------------- floors (wood: planks + sheen + reflections ; tatami ; veranda)
function floorTile(ctx, x0, z0, x1, z1, y, col) { const q = RS.cam.poly([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]); if (q) fillFlat(ctx, q, css(col)); }
function drawFloor(ctx) {
  const cam = RS.cam, cf = HALL, st = 6.0, kind = ROOMS[ROOM].floor, lit = kind === 'tatami' ? PAL.c.tatami : PAL.c.floorMid, far = kind === 'tatami' ? PAL.c.tatamiShade : PAL.c.floorFar;
  for (let x = cf.x0; x < cf.x1 - .01; x += st) for (let z = cf.z0; z < cf.z1 - .01; z += st) {
    if (ROOMS[ROOM].ledge && x + st <= LEDGE.x1 + .01 && z + st <= LEDGE.z1 + .01) continue; const cx = x + st / 2, cz = z + st / 2, dep = Math.max(1, cam.depth([cx, 0, cz]));
    let col = cmix(lit, far, clamp(dep / 70)); col = fogC(col, dep, .85); col = litAdd(cmul(col, 1 + .03 * noise2(cx * .3, cz * .3, 3)), [cx, 0, cz], [0, 1, 0]);
    floorTile(ctx, Math.max(cf.x0, x - .02), Math.max(cf.z0, z - .02), Math.min(cf.x1, x + st + .02), Math.min(cf.z1, z + st + .02), 0, col);
  }
  if (kind !== 'tatami') plankLines(ctx); else tatamiLines(ctx);
  for (const s of WORLD.stains) { const q = cam.poly(ellipsePts3(s.x, 0.002, s.z, s.rx, s.rz, s.a, 10)); if (!q) continue; const dep = cam.depth([s.x, 0, s.z]); fillFlat(ctx, q, css(s.v > 0 ? PAL.c.floorLit : PAL.c.floorShade, .06 * (1 - clamp(dep / 80)))); }
  if (kind === 'wood' && ROOM === 'hall' && RS.q >= 2) floorReflections(ctx);
  drawSunPatches(ctx);
  ctx.fillStyle = css(PAL.c.deep, .26); for (const p of WORLD.pillars) { if (p.base > .1) continue; const q = cam.poly(ellipsePts3(p.c[0], .004, p.c[2], .55 + HALL.G * .03, .55 + HALL.G * .03, 0, 10)); if (q) fillFlat(ctx, q, ctx.fillStyle); }
}
function plankLines(ctx) { // long boards along z: batched strokes per depth band
  const cam = RS.cam, cf = HALL, step = ROOM === 'hall' ? .45 : .3, bands = 7, zs = [cf.z0]; for (let i = 1; i <= bands; i++) zs.push(lerp(cf.z0, cf.z1, i / bands));
  for (let b = 0; b < bands; b++) { const za = zs[b], zb = zs[b + 1], dep = Math.max(1, cam.depth([0, 0, (za + zb) / 2])); const al = .34 * (1 - clamp(dep / 60)); if (al < .03) continue; ctx.beginPath(); for (let x = cf.x0; x <= cf.x1; x += step) { if (ROOMS[ROOM].ledge && x < LEDGE.x1 && za < LEDGE.z1) continue; const a = cam.project([x, .003, za]), c2 = cam.project([x, .003, zb]); if (!a || !c2) continue; ctx.moveTo(a[0], a[1]); ctx.lineTo(c2[0], c2[1]); } ctx.strokeStyle = css(PAL.c.floorShade, al); ctx.lineWidth = Math.max(.6, 1.4 - dep * .012); ctx.stroke(); }
  // staggered butt joints
  ctx.beginPath(); for (let z = cf.z0; z <= cf.z1; z += 2.7) for (let x = cf.x0 + ((Math.round(z / 2.7) % 2) * step * 3); x <= cf.x1; x += step * 6) { const dep = cam.depth([x, 0, z]); if (dep < 1 || dep > 28) continue; const a = cam.project([x, .003, z]), c2 = cam.project([x + step, .003, z]); if (a && c2) { ctx.moveTo(a[0], a[1]); ctx.lineTo(c2[0], c2[1]); } } ctx.strokeStyle = css(PAL.c.floorShade, .3); ctx.lineWidth = 1; ctx.stroke();
}
function ledgePlanks(ctx) { // boards + butt joints on the raised gallery top
  const cam = RS.cam, L = LEDGE, y = L.top + .004; ctx.save(); ctx.beginPath();
  for (let x = L.x0; x <= L.x1 + .01; x += .45) for (let z = L.z0; z < L.z1; z += 2) { const a = cam.project([x, y, z]), b = cam.project([x, y, Math.min(L.z1, z + 2)]); if (a && b && a[2] > .5) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); } }
  ctx.strokeStyle = css(PAL.c.floorShade, .34); ctx.lineWidth = 1.3; ctx.stroke(); ctx.beginPath();
  for (let z = L.z0 + 1; z < L.z1; z += 2.7) for (let x = L.x0 + ((Math.round(z / 2.7) % 2) * 1.35); x < L.x1; x += 2.7) { const a = cam.project([x, y, z]), b = cam.project([x + .45, y, z]); if (a && b && a[2] > .5) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); } }
  ctx.strokeStyle = css(PAL.c.floorShade, .3); ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
}
function tatamiLines(ctx) {
  const cam = RS.cam, cf = HALL; ctx.beginPath();
  for (let x = cf.x0; x <= cf.x1 + .01; x += .9) { const a = cam.project([x, .004, cf.z0]), b = cam.project([x, .004, cf.z1]); if (a && b) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); } }
  for (let z = cf.z0; z <= cf.z1 + .01; z += 1.8) { const a = cam.project([cf.x0, .004, z]), b = cam.project([cf.x1, .004, z]); if (a && b) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); } }
  ctx.strokeStyle = css(PAL.c.tatamiEdge, .62); ctx.lineWidth = 1.5; ctx.stroke();
}
function floorReflections(ctx) { // polished wood: mirrored posts + window glows fade away from the contact line
  const cam = RS.cam, vis = [];
  for (const p of WORLD.pillars) { if (p.base > .1) continue; const z = cam.depth(p.c); if (z < 1 || z > 55) continue; vis.push([z, p]); }
  vis.sort((a, b) => b[0] - a[0]);
  ctx.save(); ctx.globalAlpha = .16 * (1 - PAL.k * .5);
  for (const [z, p] of vis) cuboid(ctx, [p.c[0], -p.c[1], p.c[2]], p.h, null, (n, dep, cc) => fogC(PAL.c.pillLit, dep), 0);
  ctx.restore();
  for (const w of WORLD.windows) { if (w.w !== 'R' || w.kind === 'open') continue; const c = windowCorners(w).map((p) => [p[0], -p[1], p[2]]), q = cam.poly(c); if (!q) continue; const bb = bbox(q), g = ctx.createLinearGradient(0, bb[1], 0, bb[3]); g.addColorStop(0, css(PAL.c.glowCore, .0)); g.addColorStop(1, css(PAL.c.glowCore, .2)); pathFlat(ctx, q); ctx.fillStyle = g; ctx.fill(); }
}
function windowCorners(w) {
  const { x1, z1, x0, z0 } = HALL, { a0, a1, y0, y1 } = w;
  if (w.w === 'R') return [[x1, y0, a0], [x1, y0, a1], [x1, y1, a1], [x1, y1, a0]]; if (w.w === 'L') return [[x0, y0, a0], [x0, y0, a1], [x0, y1, a1], [x0, y1, a0]];
  if (w.w === 'F') return [[a0, y0, z1], [a1, y0, z1], [a1, y1, z1], [a0, y1, z1]]; return [[a0, y0, z0], [a1, y0, z0], [a1, y1, z0], [a0, y1, z0]];
}
function sunPatches() {
  const d = RS.sunDir, key = d.join(',') + ROOM; if (key === _patchKey) return _patches; _patchKey = key; _patches = [];
  const floor = [HALL.x0, HALL.z0, HALL.x1, HALL.z0, HALL.x1, HALL.z1, HALL.x0, HALL.z1];
  for (const w of WORLD.windows) {
    if (w.kind === 'door' || (w.w !== 'R' && w.w !== 'F')) continue; if (w.w === 'R' && d[0] >= 0) continue; if (w.w === 'F' && d[2] >= 0) continue;
    const c = windowCorners(w), pr = c.map((p) => { const t = -p[1] / d[1]; return [p[0] + d[0] * t, p[2] + d[2] * t]; }), quad = [pr[0][0], pr[0][1], pr[1][0], pr[1][1], pr[2][0], pr[2][1], pr[3][0], pr[3][1]], cl = clipConvex(quad, floor);
    if (cl.length >= 6) _patches.push({ poly: cl, w, quad, c });
  }
  return _patches;
}
function drawSunPatches(ctx) {
  const cam = RS.cam, P = sunPatches(), k = 1 - PAL.k * .85, d = RS.sunDir; if (k < .03) return;
  for (const pt of P) {
    const poly = pt.poly, cen = polyCentroid(poly), dep0 = Math.max(1, cam.depth([cen[0], 0, cen[1]])), lift = (x, z, y = .004) => [x, y, z];
    const q = cam.poly(poly.reduce((a, v, i) => { if (i % 2 === 0) a.push(lift(v, poly[i + 1])); return a; }, [])); if (!q) continue;
    const base = fogC(cmix(PAL.c.floorLit, PAL.c.floorPatch, .4), dep0, .8); fillFlat(ctx, q, css(litAdd(base, [cen[0], 0, cen[1]], [0, 1, 0]), .9 * k));
    const core = clipConvex(poly, shrinkQuad(pt.quad, .6)); if (core.length >= 6) { const qc = cam.poly(core.reduce((a, v, i) => { if (i % 2 === 0) a.push(lift(v, core[i + 1], .006)); return a; }, [])); if (qc) fillFlat(ctx, qc, css(fogC(PAL.c.hazeLit, dep0, .8), .14 * k)); }
    // shoji lattice shadows inside the patch: bars projected along the sun
    if (pt.w.kind === 'shoji') { ctx.save(); pathFlat(ctx, q); ctx.clip(); ctx.beginPath(); const c = pt.c, nu = pt.w.nu || 6, nv = pt.w.nv || 8, A = c[0], B = c[1], C = c[3];
      const wp = (u, v) => { const p = [A[0] + (B[0] - A[0]) * u + (C[0] - A[0]) * v, A[1] + (B[1] - A[1]) * u + (C[1] - A[1]) * v, A[2] + (B[2] - A[2]) * u + (C[2] - A[2]) * v], t = -p[1] / d[1]; return cam.project([p[0] + d[0] * t, .006, p[2] + d[2] * t]); };
      for (let i = 0; i <= nu; i++) { const a = wp(i / nu, 0), b = wp(i / nu, 1); if (a && b) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); } } for (let j = 0; j <= nv; j++) { const a = wp(0, j / nv), b = wp(1, j / nv); if (a && b) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); } }
      ctx.strokeStyle = css(PAL.c.deep, .2 * k); ctx.lineWidth = Math.max(1, 3.2 - dep0 * .05); ctx.stroke(); ctx.restore(); }
    // post shadows inside the patch
    for (const p of WORLD.pillars) { if (p.base > .1) continue; const px = p.c[0], pz = p.c[2], hw = p.h[0], off = [RS.sunDir[0] / -RS.sunDir[1] * HALL.H * .5, RS.sunDir[2] / -RS.sunDir[1] * HALL.H * .5], foot = [[px - hw, pz - hw], [px + hw, pz - hw], [px + hw, pz + hw], [px - hw, pz + hw]], sh = hull2(foot.concat(foot.map((f) => [f[0] + off[0], f[1] + off[1]]))), bb = bbox(sh), pb = bbox(poly); if (bb[2] < pb[0] || bb[0] > pb[2] || bb[3] < pb[1] || bb[1] > pb[3]) continue; const cl = clipConvex(sh, poly); if (cl.length < 6) continue; const qs = cam.poly(cl.reduce((a, v, i) => { if (i % 2 === 0) a.push(lift(v, cl[i + 1], .008)); return a; }, [])); if (qs) fillFlat(ctx, qs, css(fogC(cmix(PAL.c.floorMid, PAL.c.floorShade, .3), Math.max(1, cam.depth([px, 0, pz])), .9))); }
  }
}

// ------------------------------------------------------------- walls: wainscot + plaster panels + timber rails + shoji lattices / racks / courtyard
function wallFrame(id) {
  const { x0, x1, z0, z1 } = HALL;
  if (id === 'R') return { o: [x1, 0, z0], U: [0, 0, 1], N: [-1, 0, 0], len: z1 - z0 }; if (id === 'L') return { o: [x0, 0, z0], U: [0, 0, 1], N: [1, 0, 0], len: z1 - z0 };
  if (id === 'F') return { o: [x0, 0, z1], U: [1, 0, 0], N: [0, 0, -1], len: x1 - x0 }; return { o: [x0, 0, z0], U: [1, 0, 0], N: [0, 0, 1], len: x1 - x0 };
}
function drawCourtyard(ctx, q, dep, t) { // exterior glimpse: sky, maple + ginkgo, stone lantern, gravel, drifting leaves
  const bb = bbox(q); ctx.save(); pathFlat(ctx, q); ctx.clip(); const w = bb[2] - bb[0], h = bb[3] - bb[1];
  const g = ctx.createLinearGradient(0, bb[1], 0, bb[3]); g.addColorStop(0, css(PAL.c.skyTop)); g.addColorStop(.55, css(PAL.c.sky)); g.addColorStop(.62, css(cmix(PAL.c.floorFar, PAL.c.glow, .3))); g.addColorStop(1, css(cmix(PAL.c.floorMid, PAL.c.glow, .3))); ctx.fillStyle = g; ctx.fillRect(bb[0], bb[1], w, h);
  const r = RNG(33); for (let i = 0; i < 16; i++) { const x = bb[0] + r() * w, y = bb[1] + h * r.range(.18, .55), rr = h * r.range(.1, .22), gold = r() < .45, c = gold ? [232, 184, 70] : [200, 62, 44]; ctx.fillStyle = css(PAL.k > .5 ? cmul(c, .12) : c, .92); ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.fill(); }
  ctx.fillStyle = css(PAL.k > .5 ? [10, 14, 30] : [70, 52, 44]); ctx.fillRect(bb[0] + w * .62, bb[1] + h * .56, w * .05, h * .18); ctx.fillRect(bb[0] + w * .6, bb[1] + h * .54, w * .09, h * .04);
  ctx.fillStyle = css([200, 40, 50], PAL.k > .5 ? .2 : .8); for (let i = 0; i < 30; i++) { ctx.beginPath(); ctx.arc(bb[0] + r() * w, bb[1] + h * r.range(.68, .98), Math.max(1, w * .006), 0, TAU); ctx.fill(); }
  ctx.fillStyle = css([210, 70, 40], .9); for (let i = 0; i < 8; i++) { const x = bb[0] + ((r() + t * .1 * (i % 3 + 1)) % 1) * w, y = bb[1] + ((r() * .6 + t * .12 + i * .1) % 1) * h * .8; ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2 + i); ctx.fillRect(-w * .008, -w * .004, w * .016, w * .008); ctx.restore(); }
  ctx.restore();
}
function drawShoji(ctx, w, Pw, dep, a, b, wa, wb) {
  const cam = RS.cam, y0 = w.y0, y1 = w.y1, q = cam.poly([Pw(wa, y0, .0), Pw(wb, y0, .0), Pw(wb, y1, .0), Pw(wa, y1, .0)]); if (!q) return;
  const bb = bbox(q), g = ctx.createLinearGradient(0, bb[1], 0, bb[3]); const c0 = fogC(PAL.c.glowCore, dep, .25), c1 = fogC(PAL.c.glow, dep, .25), c2 = fogC(PAL.c.glowEdge, dep, .25);
  g.addColorStop(0, css(c2)); g.addColorStop(.35, css(c1)); g.addColorStop(.7, css(c0)); g.addColorStop(1, css(c1)); pathFlat(ctx, q); ctx.fillStyle = g; ctx.fill();
  if (w.kind === 'open') { drawCourtyard(ctx, q, dep, RS.t); }
  const nu = w.nu || 6, nv = w.nv || 8, du = (wb - wa) / nu, lw = Math.max(.7, 2.6 - dep * .05); ctx.beginPath();
  for (let i = 0; i <= nu; i++) { const A = cam.project(Pw(wa + du * i, y0, .0)), B = cam.project(Pw(wa + du * i, y1, .0)); if (A && B) { ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); } }
  for (let j = 0; j <= nv; j++) { const yy = y0 + (y1 - y0) * j / nv, A = cam.project(Pw(wa, yy, .0)), B = cam.project(Pw(wb, yy, .0)); if (A && B) { ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); } }
  ctx.strokeStyle = css(fogC(PAL.c.pillMid, dep, .4), .95); ctx.lineWidth = lw; ctx.stroke();
  ctx.strokeStyle = css(PAL.c.line); ctx.lineWidth = lw * 1.8; pathFlat(ctx, q); ctx.stroke();
}
function drawWall(ctx, id) {
  const cam = RS.cam, F = wallFrame(id), bay = HALL.G, style = ROOMS[ROOM][id], H = HALL.H; const wins = WORLD.windows.filter((w) => w.w === id);
  for (let a = 0; a < F.len - .01; a += bay) {
    const a1 = Math.min(F.len, a + bay), Pw = (u, y, d = 0) => [F.o[0] + F.U[0] * u + F.N[0] * -d, y, F.o[2] + F.U[2] * u + F.N[2] * -d], mid = Pw((a + a1) / 2, H * .4), dep = cam.depth(mid);
    const q = cam.poly([Pw(a, 0), Pw(a1, 0), Pw(a1, H), Pw(a, H)]); if (!q) continue;
    const plaster = faceTone('wall', F.N, Math.max(1, dep), -.05); fillFlat(ctx, q, css(litAdd(plaster, mid, F.N)));
    const bbq = bbox(q), gg = ctx.createLinearGradient(0, bbq[1], 0, bbq[3]); gg.addColorStop(0, css(PAL.c.deep, .55)); gg.addColorStop(.5, css(PAL.c.deep, .08)); gg.addColorStop(1, css(PAL.c.deep, 0)); pathFlat(ctx, q); ctx.fillStyle = gg; ctx.fill();
    // dark timber wainscot (lower 1.15 m) + rails
    const wq = cam.poly([Pw(a, 0), Pw(a1, 0), Pw(a1, 1.15), Pw(a, 1.15)]); if (wq) { fillFlat(ctx, wq, css(litAdd(fogC(PAL.c.pillMid, dep), mid, F.N))); ctx.beginPath(); for (let u = a; u <= a1 + .01; u += .24) { const A = cam.project(Pw(u, 0)), B = cam.project(Pw(u, 1.15)); if (A && B) { ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); } } ctx.strokeStyle = css(PAL.c.pillShade, .55); ctx.lineWidth = 1; ctx.stroke(); }
    ctx.beginPath(); for (const y of [1.15, H * .72, H - .35]) { const A = cam.project(Pw(a, y)), B = cam.project(Pw(a1, y)); if (A && B) { ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); } } ctx.strokeStyle = css(fogC(PAL.c.pillShade, dep), .95); ctx.lineWidth = Math.max(1.5, 5 - dep * .09); ctx.stroke();
    for (const w of wins) {
      if (w.a1 < a || w.a0 > a1) continue; const wa = Math.max(w.a0, a), wb = Math.min(w.a1, a1);
      if (w.kind === 'door') { const qd = cam.poly([Pw(wa, w.y0), Pw(wb, w.y0), Pw(wb, w.y1), Pw(wa, w.y1)]); if (qd) { const bb = bbox(qd), g = ctx.createLinearGradient(0, bb[1], 0, bb[3]); g.addColorStop(0, css(PAL.c.glowEdge)); g.addColorStop(.5, css(PAL.c.glowCore)); g.addColorStop(1, css(PAL.c.glow)); pathFlat(ctx, qd); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = lwAt(dep, 2.4); ctx.strokeStyle = PAL.s.line; ctx.stroke(); } continue; }
      drawShoji(ctx, w, Pw, dep, a, a1, wa, wb);
    }
    if (style === 'racks' || style === 'small') { /* dressing items drawn as props */ }
    ctx.lineWidth = lwAt(dep, 1.4); ctx.strokeStyle = PAL.s.line; pathFlat(ctx, q); ctx.stroke();
  }
}
function drawCeiling(ctx) {
  const cam = RS.cam, H = HALL.H, st = 9.0;
  for (let x = HALL.x0; x < HALL.x1 - .01; x += st) for (let z = HALL.z0; z < HALL.z1 - .01; z += st) { const cx = x + st / 2, cz = z + st / 2, dep = Math.max(1, cam.depth([cx, H, cz])), q = cam.poly([[x - .02, H, z - .02], [Math.min(HALL.x1, x + st + .02), H, z - .02], [Math.min(HALL.x1, x + st + .02), H, Math.min(HALL.z1, z + st + .02)], [x - .02, H, Math.min(HALL.z1, z + st + .02)]]); if (q) fillFlat(ctx, q, css(litAdd(fogC(PAL.c.ceil, dep, .8), [cx, H, cz], [0, -1, 0]))); }
}

// ------------------------------------------------------------- props
function lantern(ctx, p, dep) { const cam = RS.cam, c = cam.project(p), t = cam.project([p[0], p[1] + .3, p[2]]); if (!c) return; const r = .17 * c[3], hh = r * 1.35; if (r < 2) return;
  if (t) { ctx.strokeStyle = PAL.s.line; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(t[0], t[1]); ctx.lineTo(t[0], Math.max(0, t[1] - 400)); ctx.stroke(); }
  const g = ctx.createRadialGradient(c[0], c[1], r * .1, c[0], c[1], r * 1.2); g.addColorStop(0, css(PAL.k > .5 ? [150, 170, 240] : [255, 250, 226])); g.addColorStop(.6, css(PAL.k > .5 ? [70, 90, 170] : [255, 214, 140])); g.addColorStop(1, css(PAL.k > .5 ? [30, 40, 100] : [232, 150, 80]));
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(c[0], c[1], r, hh, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = PAL.s.line; ctx.lineWidth = Math.max(1, r * .08); ctx.stroke(); for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.ellipse(c[0], c[1], r * Math.abs(i * .55 + .001), hh, 0, -Math.PI / 2, Math.PI / 2); ctx.globalAlpha = .45; ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.fillStyle = css(PAL.c.pillShade); ctx.fillRect(c[0] - r * .55, c[1] - hh - r * .14, r * 1.1, r * .22); ctx.fillRect(c[0] - r * .55, c[1] + hh - r * .08, r * 1.1, r * .22); glow2D(ctx, c[0], c[1], r * 4.2, PAL.k > .5 ? [100, 130, 240] : [255, 190, 110], PAL.k > .5 ? .18 : .32); }
function scrollProp(ctx, o, dep) {
  const cam = RS.cam, w = o.big ? .9 : .55, h = o.big ? 1.5 : 1.9, N = [1, 0, 0], at = (u, v) => [o.x + .05, o.y + v, o.z + u]; const q = cam.poly([at(-w / 2 - .06, h + .1), at(w / 2 + .06, h + .1), at(w / 2 + .06, -.1), at(-w / 2 - .06, -.1)]); if (!q) return;
  fillFlat(ctx, q, css(fogC(PAL.c.red, dep, .6), .92)); const q2 = cam.poly([at(-w / 2, h), at(w / 2, h), at(w / 2, 0), at(-w / 2, 0)]); if (!q2) return; fillFlat(ctx, q2, css(fogC(PAL.c.paper, dep, .5))); pathFlat(ctx, q2); ctx.strokeStyle = PAL.s.line; ctx.lineWidth = lwAt(dep, 1.4); ctx.stroke();
  const r = RNG(Math.floor(o.z * 7)); for (let i = 0; i < 3; i++) { const pts = []; for (let k = 0; k < 6; k++) { const u = r.range(-w * .3, w * .3), v = h * (.8 - i * .27) + r.sym(.12) - k * .03, q3 = cam.project(at(u, v)); if (q3) pts.push([q3[0], q3[1]]); } if (pts.length > 3) inkLine(ctx, pts, Math.max(2, 5 - dep * .05), 1, PAL.s.line, 1.5, 1); }
  for (const s of [-1, 1]) { const k = cam.project(at(s * (w / 2 + .1), -.1)); if (k) { ctx.fillStyle = css(PAL.c.pillShade); ctx.beginPath(); ctx.arc(k[0], k[1], Math.max(1.5, .05 * k[3]), 0, TAU); ctx.fill(); } }
}
function rackProp(sc, o) {
  const cam = sc.cam, R = mRY(o.yaw || 0), cx = o.x, cz = o.z; const W_ = (l) => { const w = m3v(R, l); return [cx + w[0], w[1], cz + w[2]]; };
  const z = cam.depth([cx, 1, cz]); if (z < 0 || z > 70) return;
  sc.add(z, (ctx, zz) => { const ws = (n, dep, cc) => litAdd(fogC(n[1] > .5 ? PAL.c.pillLit : PAL.c.pillMid, dep), cc, n);
    for (const s of [-1.1, 1.1]) cuboid(ctx, W_([0, 1.2, s]), [.06, 1.2, .06], R, ws, lwAt(zz, 1.4)); cuboid(ctx, W_([0, 1.6, 0]), [.07, .04, 1.2], R, ws, lwAt(zz, 1.2)); cuboid(ctx, W_([0, .8, 0]), [.07, .04, 1.2], R, ws, lwAt(zz, 1.2));
    for (let i = 0; i < 7; i++) { const u = -.95 + i * .32, tilt = .16 + (i % 3) * .05; const Rb = m3mul(R, mRX(tilt)); cuboid(ctx, vadd(W_([0, 1.0, u]), [0, .25, 0]), [.025, .62, .025], Rb, (n, dep, cc) => litAdd(fogC(n[1] > .5 ? PAL.c.rubbleTop : PAL.c.wood, dep), cc, n), lwAt(zz, 1)); } });
}
function drumProp(sc, o) { const cam = sc.cam, z = cam.depth([o.x, .6, o.z]); if (z < 0 || z > 60) return; sc.add(z, (ctx, zz) => { const ring = (y, r) => ellipsePts3(o.x, y, o.z, r, r, 0, 16), top = ring(1.05, o.r), bot = ring(.25, o.r * 1.0), qt = cam.poly(top), qb = cam.poly(bot); if (!qt || !qb) return; const bq = hull2([...qt.reduce((a, v, i) => { if (i % 2 === 0) a.push([v, qt[i + 1]]); return a; }, []), ...qb.reduce((a, v, i) => { if (i % 2 === 0) a.push([v, qb[i + 1]]); return a; }, [])]); fillFlat(ctx, bq, css(fogC(PAL.c.pillLit, zz))); pathFlat(ctx, bq); ctx.strokeStyle = PAL.s.line; ctx.lineWidth = lwAt(zz, 1.8); ctx.stroke(); fillFlat(ctx, qt, css(fogC(PAL.c.paper, zz, .5))); pathFlat(ctx, qt); ctx.stroke(); for (const y of [.45, .85]) { const rq = cam.poly(ring(y, o.r * 1.02)); if (rq) { pathFlat(ctx, rq); ctx.strokeStyle = css(PAL.c.red, .9); ctx.lineWidth = lwAt(zz, 2.4); ctx.stroke(); } } cuboid(ctx, [o.x, .12, o.z], [o.r * 1.1, .12, o.r * 1.1], null, (n, d, cc) => fogC(PAL.c.pillShade, d), lwAt(zz, 1.2)); }); }
function daisProp(sc, o) { const cam = sc.cam, z = cam.depth([o.x, .4, o.z]); if (z < 0 || z > 100) return; sc.add(z + 2, (ctx, zz) => { cuboid(ctx, [o.x, .35, o.z], [7.2, .35, 2.6], null, (n, d, cc) => litAdd(fogC(n[1] > .5 ? PAL.c.tatami : PAL.c.pillMid, d), cc, n), lwAt(zz, 2)); cuboid(ctx, [o.x, 1.3, o.z + 2.1], [.9, .6, .5], null, (n, d, cc) => litAdd(fogC(n[1] > .5 ? PAL.c.pillLit : PAL.c.pillShade, d), cc, n), lwAt(zz, 1.6)); }); }
function candleProp(ctx, o, dep) { const c = RS.cam.project([o.x, o.y + .3, o.z]); if (!c) return; ctx.fillStyle = css([240, 228, 200]); ctx.fillRect(c[0] - c[3] * .02, c[1], c[3] * .04, c[3] * .24); glow2D(ctx, c[0], c[1] - 2, c[3] * .6, [255, 180, 90], .55 + .15 * Math.sin(RS.t * 17 + o.x)); ctx.fillStyle = css([255, 240, 190]); ctx.beginPath(); ctx.ellipse(c[0], c[1] - c[3] * .03, c[3] * .018, c[3] * .045, 0, 0, TAU); ctx.fill(); }

// ------------------------------------------------------------- scene population
function queueWorld(sc, opts = {}) {
  useRoom(opts.room || RS.room || 'hall'); const cam = sc.cam; RS.cam = cam; RS.scene = sc;
  sc.add(1e6, (ctx) => { drawFloor(ctx); for (const id of ['R', 'L', 'F', 'N']) drawWall(ctx, id); drawCeiling(ctx); });
  const near = opts.maxDist || 90, cull = (p) => { const z = cam.depth(p); return z < -3 || z > near ? -1 : z; };
  const onscreen = (c, h) => { const pr = cam.project(c); if (!pr) return Math.hypot(c[0] - cam.pos[0], c[1] - cam.pos[1], c[2] - cam.pos[2]) < 8; const r = Math.max(h[0], h[1], h[2]) * pr[3] * 1.2 + 40; return pr[0] > -r && pr[0] < W + r && pr[1] > -r && pr[1] < H + r; };
  const addBox = (o, colorFn, lwBase = 1.8, extra) => { const z = cull(o.c); if (z < 0 || !onscreen(o.c, o.h)) return; const R = o.yaw ? mRY(o.yaw) : null; sc.add(z, (ctx, zz) => { const P = cuboid(ctx, o.c, o.h, R, colorFn, lwAt(zz, lwBase)); if (extra) extra(ctx, zz, P, o); }); };
  const timber = (n, dep, cc) => litAdd(n[1] < -.5 ? fogC(PAL.c.beamLit, dep, .9) : faceTone('pill', n, dep), cc, n);
  const grain = (ctx, zz, P, o) => { if (zz > 34) return; const cam2 = RS.cam; for (const [a0, a1, b0, b1] of [[0, 1, 2, 3], [4, 5, 6, 7], [0, 4, 2, 6], [1, 5, 3, 7]]) { const mid = vlerp(vlerp(P[a0], P[a1], .5), vlerp(P[b0], P[b1], .5), .5), n = vnorm(vsub(mid, o.c)); if (vdot(n, vsub(cam2.pos, mid)) <= 0) continue; ctx.beginPath(); for (const f of [.22, .5, .78]) { const A = cam2.project(vlerp(P[a0], P[a1], f)), B = cam2.project(vlerp(P[b0], P[b1], f)); if (A && B) { ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); } } ctx.strokeStyle = css(PAL.c.pillLit, .22); ctx.lineWidth = Math.max(.8, 2.4 - zz * .05); ctx.stroke(); } };
  for (const p of WORLD.pillars) { addBox(p, timber, 2.2, grain); const z = cull(p.c); if (z > 0 && z < 40 && p.base < .1 && onscreen(p.c, p.h)) { const foot = { c: [p.c[0], .09, p.c[2]], h: [p.h[0] * 1.35, .09, p.h[2] * 1.35] }; sc.add(z - .02, (ctx, zz) => cuboid(ctx, foot.c, foot.h, null, (n, d, cc) => litAdd(fogC(cmix(PAL.c.rubble, PAL.c.pillMid, .5), d), cc, n), lwAt(zz, 1.4))); } }
  const beamCol = (n, dep, cc) => { const c = n[1] < -.5 ? fogC(cmix(PAL.c.beamLit, PAL.c.floorLit, .3), dep, .8) : faceTone('beam', n, dep); return litAdd(c, cc, n); };
  for (const b of WORLD.beams) addBox(b, beamCol, b.tie ? 1.2 : 1.6); for (const b of WORLD.joists) addBox(b, beamCol, 1.0);
  const wallBox = (n, dep, cc) => litAdd(faceTone('wall', n, dep, n[1] > .5 ? .5 : 0), cc, n); for (const w of WORLD.walls) addBox(w, wallBox, 1.6);
  for (const r of WORLD.rubble) addBox(r, rubShade, 1.4);
  const woodShade = (n, dep, cc) => litAdd(fogC(n[1] > .5 ? PAL.c.wood : vdot(n, KEYL) > .2 ? cmix(PAL.c.wood, PAL.c.woodDark, .35) : PAL.c.woodDark, dep), cc, n); for (const r of WORLD.pallets) addBox(r, woodShade, 1.3); for (const r of WORLD.planks) addBox(r, woodShade, 1.1);
  if (ROOMS[ROOM].ledge) { const L = LEDGE, c = [(L.x0 + L.x1) / 2, L.top / 2, (L.z0 + L.z1) / 2], h = [(L.x1 - L.x0) / 2, L.top / 2, (L.z1 - L.z0) / 2], z = cam.depth(c); sc.add(Math.min(z, 1e5) + 6, (ctx, zz) => { cuboid(ctx, c, h, null, (n, dep, cc) => { const top = n[1] > .5; return litAdd(fogC(top ? cmix(PAL.c.tatami, PAL.c.floorLit, .4) : cmix(PAL.c.pillMid, PAL.c.pillLit, .3), dep, top ? .7 : 1), cc, n); }, 2.6); ledgePlanks(ctx); }); }
  for (const o of WORLD.props) { const p = [o.x, o.y || 1.2, o.z], z = cam.depth(p); if (z < -1 || z > 90) continue; if (o.t === 'lantern') sc.add(z, (ctx, zz) => lantern(ctx, [o.x, o.y, o.z], zz)); else if (o.t === 'scroll') sc.add(z + .2, (ctx, zz) => scrollProp(ctx, o, zz)); else if (o.t === 'rack') rackProp(sc, o); else if (o.t === 'drum') drumProp(sc, o); else if (o.t === 'dais') daisProp(sc, o); else if (o.t === 'candle') sc.add(z, (ctx, zz) => candleProp(ctx, o, zz)); }
  if (RS.rays > 0 && PAL.k < .6 && RS.q >= 1) queueRays(sc); if (RS.dust > 0 && RS.q >= 2) queueDust(sc);
}

// ------------------------------------------------------------- god rays + dust motes
function queueRays(sc) {
  const cam = sc.cam, P = sunPatches(), k = (1 - PAL.k) * RS.rays;
  for (const pt of P) {
    const win = windowCorners(pt.w), d = RS.sunDir, top = win, far = win.map((p) => { const t = -p[1] / d[1]; return [p[0] + d[0] * t, .01, p[2] + d[2] * t]; });
    const mid = vlerp(vlerp(top[0], top[2], .5), vlerp(far[0], far[2], .5), .5), z = cam.depth(mid); if (z < -5 || z > 120) continue;
    const pts = []; for (const p of top.concat(far)) { const q = cam.project(p); if (q) pts.push([q[0], q[1]]); } if (pts.length < 3) continue;
    sc.add(z, (ctx) => { const h = hull2(pts), a = cam.project(vlerp(top[0], top[2], .5)), b = cam.project(vlerp(far[0], far[2], .5)); if (!a || !b) return; const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]); g.addColorStop(0, css(PAL.c.hazeLit, .26 * k)); g.addColorStop(.6, css(PAL.c.hazeLit, .1 * k)); g.addColorStop(1, css(PAL.c.hazeLit, .02)); ctx.globalCompositeOperation = 'lighter'; pathFlat(ctx, h); ctx.fillStyle = g; ctx.fill(); });
  }
}
function queueDust(sc) {
  const cam = sc.cam, t = RS.t, N = 150, d = RS.sunDir, P = sunPatches(), motes = [];
  for (let i = 0; i < N; i++) { const r1 = hash(i, 1), r2 = hash(i, 2), r3 = hash(i, 3), r4 = hash(i, 4), r5 = hash(i, 5); let p;
    if (P.length && PAL.k < .6 && r5 < .75) { const pt = P[Math.floor(r1 * P.length)], win = windowCorners(pt.w), top = vlerp(win[0], win[2], r2), t2 = -top[1] / d[1] * r3; p = vmad(top, d, t2); p = vadd(p, [Math.sin(t * .35 + i) * .35, Math.sin(t * .27 + i * 2) * .3, Math.cos(t * .31 + i * 3) * .35]); } else p = [lerp(cam.pos[0] - 14, cam.pos[0] + 14, r1) + Math.sin(t * .2 + i) * .6, lerp(.2, HALL.H - .6, r2), lerp(cam.pos[2] - 4, cam.pos[2] + 32, r3) + Math.cos(t * .17 + i) * .6];
    motes.push({ p, s: lerp(.012, .05, r4), tw: .6 + .4 * Math.sin(t * 2 + i * 7) }); }
  motes.sort((a, b) => cam.depth(b.p) - cam.depth(a.p));
  const batch = (ctx, lo, hi) => { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = css(PAL.c.hazeLit, .55 * RS.dust); for (const m of motes) { const q = cam.project(m.p); if (!q || q[2] < lo || q[2] > hi) continue; const r = Math.max(.7, m.s * q[3]) * m.tw; ctx.globalAlpha = clamp(.35 + m.tw * .5) * (1 - clamp(q[2] / 90)); ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; };
  sc.add(1e5, (ctx) => batch(ctx, 14, 1e9)); sc.add(0.5, (ctx) => batch(ctx, 0, 14));
}
