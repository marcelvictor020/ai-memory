// FX library: every effect is a pure function of (time, seed) so frames are deterministic and scrub-safe.
const LIGHT = (p, c, i = 1, r = 3, k = .55) => RS.lights.push({ p, c, i, r, k }); // k: how strongly this light tints albedo (1 = a key light that floods the face, .55 default, .28 = ambient glow of an energy ring)
const GREEN = [60, 255, 176], GREEN_HI = [184, 255, 228], CYAN = [127, 245, 224], RED = [255, 42, 58], ORANGE = [255, 138, 54], WHITEHOT = [255, 244, 222];
function glow2D(ctx, x, y, r, col, a = 1, comp = 'lighter') {
  if (r < 1) return; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(.35, css(col, a * .45)); g.addColorStop(1, css(col, 0));
  ctx.save(); ctx.globalCompositeOperation = comp; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function glowAt(ctx, p3, rm, col, a = 1) { const q = RS.cam.project(p3); if (q) glow2D(ctx, q[0], q[1], rm * q[3], col, a); }
function starburst(ctx, x, y, r0, r1, n, rot, seed, fill, stroke, lw = 0) {
  const r = RNG(seed), p = []; for (let i = 0; i < n * 2; i++) { const a = rot + i / (n * 2) * TAU, rr = i % 2 ? r0 * r.range(.8, 1.25) : r1 * r.range(.55, 1.15); p.push(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  pathFlat(ctx, p); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.lineJoin = 'miter'; ctx.stroke(); }
}
function speedLines(ctx, cx, cy, seed, n, r0, r1, wMax, col, a = 1) {
  const r = RNG(seed); ctx.save(); ctx.fillStyle = css(col, a);
  for (let i = 0; i < n; i++) { const ang = r() * TAU, a0 = r.range(r0, r0 * 1.6), a1 = r.range(r1 * .55, r1), w = r.range(.0015, wMax) * (r() < .3 ? 2.5 : 1); const c = Math.cos(ang), s = Math.sin(ang), px = -s, py = c; ctx.beginPath(); ctx.moveTo(cx + c * a0 + px * w * a0, cy + s * a0 + py * w * a0); ctx.lineTo(cx + c * a1, cy + s * a1); ctx.lineTo(cx + c * a0 - px * w * a0, cy + s * a0 - py * w * a0); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
function ring3(ctx, center, R, age, dur, col, w = 8, plane = 'y', a = 1) {
  if (age < 0 || age > dur) return; const u = age / dur, rr = R * ease.out4(u), cam = RS.cam; const pts = [];
  for (let i = 0; i < 56; i++) { const t = i / 56 * TAU; const p = plane === 'y' ? [center[0] + Math.cos(t) * rr, center[1], center[2] + Math.sin(t) * rr] : [center[0] + Math.cos(t) * rr, center[1] + Math.sin(t) * rr, center[2]]; const q = cam.project(p); if (!q) return; pts.push(q[0], q[1]); }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round'; const al = (1 - u) * a;
  ctx.strokeStyle = css(col, al * .35); ctx.lineWidth = w * 3 * (1 - u * .6); pathFlat(ctx, pts); ctx.stroke();
  ctx.strokeStyle = css(cmix(col, [255, 255, 255], .6), al); ctx.lineWidth = Math.max(1.5, w * (1 - u)); pathFlat(ctx, pts); ctx.stroke(); ctx.restore();
}
// sparks: streaks flying with gravity; flat white "negative silhouette" variant draws solid shards
function sparks(ctx, origin, t0, t, o = {}) {
  const age = t - t0; if (age < 0 || age > (o.dur || 1)) return; const cam = RS.cam, r = RNG(o.seed || 1), n = o.n || 40; ctx.save(); ctx.globalCompositeOperation = o.comp || 'lighter'; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const dir = vnorm([r.sym(1) + (o.dir ? o.dir[0] * 1.4 : 0), r.range(-.2, 1) + (o.dir ? o.dir[1] : 0), r.sym(1) + (o.dir ? o.dir[2] * 1.4 : 0)]); const sp = r.range(.4, 1) * (o.speed || 9);
    const life = r.range(.4, 1) * (o.dur || 1); if (age > life) continue; const g = o.grav === undefined ? 9 : o.grav;
    const pos = (a) => [origin[0] + dir[0] * sp * a, origin[1] + dir[1] * sp * a - .5 * g * a * a, origin[2] + dir[2] * sp * a];
    const p1 = cam.project(pos(age)), p0 = cam.project(pos(Math.max(0, age - .045))); if (!p1 || !p0) continue; const f = 1 - age / life;
    ctx.strokeStyle = css(o.hot && f > .5 ? o.hot : (o.col || ORANGE), clamp(f * 1.4)); ctx.lineWidth = Math.max(1, (o.w || 3) * f * p1[3] * .02 * 12 / Math.max(5, p1[2]));
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
  }
  ctx.restore();
}
// billowing cel-shaded smoke / dust plume
function puffs(ctx, origin, t0, t, o = {}) {
  const age = t - t0; if (age < 0 || age > (o.dur || 2.2)) return; const cam = RS.cam, r = RNG(o.seed || 3), n = o.n || 16, u = age / (o.dur || 2.2); const base = o.col || cmix(PAL.c.wallMid, PAL.c.haze, .45);
  const items = []; for (let i = 0; i < n; i++) { const a = r() * TAU, sp = r.range(.5, 1.5) * (o.spread || 2.2), up = r.range(.3, 1.2) * (o.rise || 1.6), sz = r.range(.5, 1) * (o.size || 1.1); const e = ease.out3(clamp(age / 1.2)); items.push([origin[0] + Math.cos(a) * sp * e, origin[1] + up * e + r.range(0, .3), origin[2] + Math.sin(a) * sp * e, sz * (.45 + .9 * ease.out2(u)), i]); }
  items.sort((a, b) => cam.depth(b) - cam.depth(a)); ctx.save();
  for (const [x, y, z, sz, i] of items) { const q = cam.project([x, y, z]); if (!q) continue; const rad = sz * q[3]; const al = (1 - u * u) * (o.a === undefined ? .8 : o.a); const lit = css(cadd(base, [16, 12, 8]), al), sh = css(cmul(base, .66), al);
    ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(q[0], q[1], rad, 0, TAU); ctx.fill(); ctx.fillStyle = lit; ctx.beginPath(); ctx.arc(q[0] + rad * .16, q[1] - rad * .2, rad * .82, 0, TAU); ctx.fill(); ctx.strokeStyle = css(PAL.c.lineSoft, al * .5); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(q[0], q[1], rad, 0, TAU); ctx.stroke(); }
  ctx.restore();
}
// flat lens-shaped crescent slash (energy), oriented along its path
function slash(ctx, p3, dir3, o = {}) {
  const cam = RS.cam, L = o.len || 3, Wd = o.wid || .35, a = cam.project(vmad(p3, dir3, -L / 2)), b = cam.project(vmad(p3, dir3, L / 2)), m = cam.project(p3); if (!a || !b || !m) return;
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, w = Wd * m[3], bend = (o.bend || 0) * l * .18; const col = o.col || GREEN, core = o.core || GREEN_HI;
  const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12, e = Math.sin(u * Math.PI); pts.push([a[0] + dx * u + nx * (w * e + bend * e), a[1] + dy * u + ny * (w * e + bend * e)]); }
  for (let i = 12; i >= 0; i--) { const u = i / 12, e = Math.sin(u * Math.PI); pts.push([a[0] + dx * u - nx * (w * e * .35 - bend * e), a[1] + dy * u - ny * (w * e * .35 - bend * e)]); }
  const fl = pts.flat(); ctx.save();
  glow2D(ctx, m[0], m[1], l * .55, col, (o.a === undefined ? 1 : o.a) * .5);
  pathFlat(ctx, fl); const g = ctx.createLinearGradient(m[0] - nx * w, m[1] - ny * w, m[0] + nx * w, m[1] + ny * w); g.addColorStop(0, css(col, o.a === undefined ? 1 : o.a)); g.addColorStop(.7, css(core, o.a === undefined ? 1 : o.a)); g.addColorStop(1, css(col, (o.a === undefined ? 1 : o.a) * .5));
  ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = Math.max(1.5, w * .1); ctx.strokeStyle = css(core, .95 * (o.a === undefined ? 1 : o.a)); ctx.stroke();
  // trailing streaks
  ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { const off = (i - 1) * w * .45, back = -(o.trail === undefined ? .7 : o.trail) * l; ctx.strokeStyle = css(col, .45 * (o.a === undefined ? 1 : o.a)); ctx.lineWidth = Math.max(1, w * .06); ctx.beginPath(); ctx.moveTo(m[0] + nx * off, m[1] + ny * off); ctx.lineTo(m[0] + dx / l * back + nx * off, m[1] + dy / l * back + ny * off); ctx.stroke(); }
  ctx.restore();
}
// glowing red thread / laser along 3D points with crackle
function thread(ctx, pts3, o = {}) {
  const cam = RS.cam, q = []; for (const p of pts3) { const v = cam.project(p); if (!v) return; q.push(v); } if (q.length < 2) return;
  const r = RNG(Math.floor((o.t || 0) * 24) * 7 + (o.seed || 1)); const w = o.w || 3, col = o.col || RED, jit = o.jit === undefined ? 1.5 : o.jit;
  const pl = q.map((v, i) => [v[0] + (i && i < q.length - 1 ? r.sym(jit) : 0), v[1] + (i && i < q.length - 1 ? r.sym(jit) : 0)]);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalCompositeOperation = 'lighter';
  for (const [k, al, cc] of [[7, .14, col], [3.2, .35, col], [1.4, .9, cmix(col, [255, 200, 200], .45)], [.5, 1, [255, 245, 240]]]) { ctx.strokeStyle = css(cc, al * (o.a === undefined ? 1 : o.a)); ctx.lineWidth = Math.max(.8, w * k * (q[0][3] / 60)); pathFlat(ctx, pl.flat(), false); ctx.stroke(); }
  ctx.restore();
}
// flat translucent energy disc / ring around a point (horizontal by default)
function disc3(ctx, c, R, o = {}) {
  const cam = RS.cam, pts = [], col = o.col || GREEN, core = o.core || GREEN_HI;
  for (let i = 0; i < 44; i++) { const t = i / 44 * TAU, ex = Math.cos(t) * R * (o.sx || 1), ez = Math.sin(t) * R; const p = vadd(c, vadd(vmul(o.ax || [1, 0, 0], ex), vmul(o.az || [0, 0, 1], ez))); const q = cam.project(p); if (!q) return; pts.push(q[0], q[1]); }
  ctx.save(); const al = o.a === undefined ? 1 : o.a; const qc = cam.project(c); if (qc) glow2D(ctx, qc[0], qc[1], R * qc[3] * 1.05, col, .22 * al);
  pathFlat(ctx, pts); ctx.fillStyle = css(col, (o.fill === undefined ? .28 : o.fill) * al); ctx.fill(); ctx.lineJoin = 'round';
  ctx.strokeStyle = css(core, .95 * al); ctx.lineWidth = o.w || 5; ctx.stroke(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = css(col, .5 * al); ctx.lineWidth = (o.w || 5) * 3; ctx.stroke(); ctx.restore();
}
function arcs(ctx, x, y, seed, n, len, col, w = 3) {
  const r = RNG(seed); ctx.save(); ctx.lineJoin = 'miter'; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) { let a = r() * TAU, px = x, py = y, L = len * r.range(.5, 1.2); const pts = [[px, py]]; for (let s = 0; s < 9; s++) { a += r.sym(.7); const st = L / 9; px += Math.cos(a) * st; py += Math.sin(a) * st; pts.push([px, py]); }
    for (const [k, c2] of [[w * 3, [20, 0, 8]], [w, col]]) { ctx.strokeStyle = css(c2); ctx.lineWidth = k * (1 - i / n * .4); pathFlat(ctx, pts.flat(), false); ctx.stroke(); } }
  ctx.restore();
}
function embers(ctx, t, o = {}) {
  const cam = RS.cam, r = RNG(o.seed || 5), n = o.n || 40, c0 = o.c || [0, 1.5, 20], rad = o.r || 5; ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) { const p = [c0[0] + r.sym(rad), c0[1] + r.sym(rad * .45) + Math.sin(t * .8 + i) * .3 + (t * .35 + r()) % 1.2, c0[2] + r.sym(rad)]; const q = cam.project(p); if (!q) continue; const s = (o.s || .09) * q[3] * r.range(.5, 1.2); glow2D(ctx, q[0], q[1], s * 2.6, ORANGE, .5 + .3 * Math.sin(t * 6 + i)); ctx.fillStyle = css([255, 232, 190], .95); ctx.beginPath(); ctx.ellipse(q[0], q[1], s * .8, s * 1.0, 0, 0, TAU); ctx.fill(); }
  ctx.restore();
}
// dry-brush smear wipe (white + red bristles) ; p in 0..1 sweeps across the frame
function brush(ctx, p, seed, bgA = [32, 40, 52], cols = [[236, 226, 212], [255, 42, 58]], diag = -.28) {
  const r = RNG(seed); ctx.save(); const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, css(cmul(bgA, 1.3))); g.addColorStop(1, css(bgA)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const reach = p * (W * 1.5);
  for (let i = 0; i < 70; i++) { const y0 = r.range(-60, H + 60), len = r.range(.5, 1.25) * W * .95, th = r.range(4, 26), x0 = -W * .55 + reach - r.range(0, W * .5) - len * .5 + (y0 / H) * 140; const x1 = x0 + len, sk = diag * len;
    const jag = []; const m = 10; for (let k = 0; k <= m; k++) { const u = k / m; jag.push([x0 + len * u, y0 + sk * u + r.sym(th * .25)]); }
    const poly = jag.map(([x, y]) => [x, y - th / 2]).concat(jag.slice().reverse().map(([x, y]) => [x, y + th / 2]));
    ctx.fillStyle = css(cols[0], r.range(.6, 1)); pathFlat(ctx, poly.flat()); ctx.fill();
    if (r() < .55) { ctx.fillStyle = css(cols[1], r.range(.7, 1)); const k0 = m - r.int(1, 3); const tip = jag.slice(k0).map(([x, y]) => [x, y - th / 2]).concat(jag.slice(k0).reverse().map(([x, y]) => [x, y + th / 2])); pathFlat(ctx, tip.flat()); ctx.fill(); } }
  ctx.restore();
}

// ================================================================== breakable partition walls (Voronoi) + cuboid debris
const PARTS = [
  { id: 0, c: [-3.6, 0, 21.6], U: [1, 0, 0], N: [0, 0, 1], len: 6.3, ht: 4.9, th: .36, seed: 3 },
  { id: 1, c: [3.6, 0, 21.6], U: [1, 0, 0], N: [0, 0, 1], len: 6.3, ht: 4.9, th: .36, seed: 4 },
  { id: 2, c: [-3.6, 0, 28.8], U: [1, 0, 0], N: [0, 0, 1], len: 6.3, ht: 4.9, th: .36, seed: 5 },
  { id: 3, c: [10.8, 0, 28.8], U: [1, 0, 0], N: [0, 0, 1], len: 6.3, ht: 4.9, th: .36, seed: 6 },
  { id: 4, c: [-7.2, 0, 17.8], U: [0, 0, 1], N: [1, 0, 0], len: 6.3, ht: 4.9, th: .36, seed: 7 },
  { id: 5, c: [0, 0, 50.4], U: [1, 0, 0], N: [0, 0, -1], len: 6.3, ht: 4.9, th: .36, seed: 8 },
];
const HITS = []; // {wall, t, hit:[u,v], r, dir:[x,y,z]}
function voronoi(len, ht, seed, cs = 1.05) {
  const r = RNG(seed), nx = Math.round(len / cs), ny = Math.round(ht / cs), seeds = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) seeds.push([(i + .5 + r.sym(.38)) * len / nx - len / 2, (j + .5 + r.sym(.38)) * ht / ny]);
  const cells = seeds.map((s, k) => {
    let poly = [-len / 2, 0, len / 2, 0, len / 2, ht, -len / 2, ht];
    for (let m = 0; m < seeds.length && poly.length >= 6; m++) { if (m === k) continue; const o = seeds[m]; if (Math.abs(o[0] - s[0]) > cs * 2.2 || Math.abs(o[1] - s[1]) > cs * 2.2) continue;
      const mx = (s[0] + o[0]) / 2, my = (s[1] + o[1]) / 2, nxn = s[0] - o[0], nyn = s[1] - o[1]; const out = [], n2 = poly.length / 2; const side = (x, y) => (x - mx) * nxn + (y - my) * nyn;
      for (let q = 0; q < n2; q++) { const px = poly[q * 2], py = poly[q * 2 + 1], qx = poly[((q + 1) % n2) * 2], qy = poly[((q + 1) % n2) * 2 + 1], sp = side(px, py), sq = side(qx, qy); if (sp >= 0) { out.push(px, py); if (sq < 0) { const t = sp / (sp - sq); out.push(px + (qx - px) * t, py + (qy - py) * t); } } else if (sq >= 0) { const t = sp / (sp - sq); out.push(px + (qx - px) * t, py + (qy - py) * t); } }
      poly = out; }
    const bb = bbox(poly); return { poly, c: s, id: k, bb, w: bb[2] - bb[0], h: bb[3] - bb[1] };
  });
  return cells;
}
function gridCells(len, ht, cw, ch) { const nx = Math.round(len / cw), ny = Math.round(ht / ch), out = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x0 = -len / 2 + i * len / nx, x1 = x0 + len / nx, y0 = j * ht / ny, y1 = y0 + ht / ny; out.push({ poly: [x0, y0, x1, y0, x1, y1, x0, y1], c: [(x0 + x1) / 2, (y0 + y1) / 2], id: j * nx + i, bb: [x0, y0, x1, y1], w: x1 - x0, h: y1 - y0, i, j, nx, ny }); } return out; }
for (const p of PARTS) { p.kind = 'shoji'; p.cells = gridCells(p.len, p.ht, .63, .72); p.chunks = null; }
function cellGone(p, cell, t) { let best = -1; for (let i = 0; i < HITS.length; i++) { const h = HITS[i]; if (h.wall !== p.id || t < h.t) continue; const d = Math.hypot(cell.c[0] - h.hit[0], cell.c[1] - h.hit[1]); if (d < h.r * (.72 + .5 * hash(cell.id, p.id, i))) { best = i; break; } } return best; }
function wallP(p, u, v, side = 1) { return [p.c[0] + p.U[0] * u + p.N[0] * p.th / 2 * side, v, p.c[2] + p.U[2] * u + p.N[2] * p.th / 2 * side]; }
// debris: precomputed ballistic trajectories (bounce, friction) -> read by interpolation
const _deb = new Map();
function debrisFor(p, hi) {
  const key = p.id * 100 + hi; if (_deb.has(key)) return _deb.get(key); const h = HITS[hi], r = RNG(p.id * 977 + hi * 131), out = [];
  for (const cell of p.cells) { if (cellGone(p, cell, 1e9) !== hi) continue;
    const o = wallP(p, cell.c[0], cell.c[1], 0), out3 = vnorm(vsub(o, [h.pos ? h.pos[0] : p.c[0] + p.U[0] * h.hit[0], h.pos ? h.pos[1] : h.hit[1], h.pos ? h.pos[2] : p.c[2] + p.U[2] * h.hit[0]]));
    const pieces = [{ half: [clamp(cell.w * .46, .1, .3), clamp(cell.h * .46, .1, .34), .005], paper: true }, { half: [.014, r.range(.18, .34), .014], paper: false }, { half: [.014, r.range(.12, .26), .014], paper: false }];
    for (const pc of pieces) { const sp = r.range(5, 12) * (h.power || 1); let vel = vadd(vmul(h.dir, sp), vadd(vmul(out3, r.range(1, 5)), [r.sym(1.5), r.range(0, 4), r.sym(1.5)])); const grav = pc.paper ? 3.4 : 9.8, drag = pc.paper ? .987 : .997, traj = []; let pos = vadd(o, [r.sym(.2), r.sym(.2), r.sym(.05)]), v = vel.slice(); const axis = vnorm([r.sym(1), r.sym(1), r.sym(1)]); let om = r.range(3, 12) * (r() < .5 ? -1 : 1) * (pc.paper ? 1.4 : 1), ang = 0;
      for (let st = 0; st <= 420; st++) { traj.push(pos[0], pos[1], pos[2], ang); const dt = 1 / 60; v[1] -= grav * dt; v[0] *= drag; v[2] *= drag; pos = vmad(pos, v, dt); ang += om * dt; if (pos[1] < pc.half[1] * .5 + .02) { pos[1] = pc.half[1] * .5 + .02; if (Math.abs(v[1]) > 1 && !pc.paper) v[1] = -v[1] * .32; else v[1] = 0; v[0] *= .7; v[2] *= .7; om *= .5; } }
      out.push({ cell, half: pc.half, paper: pc.paper, axis, R0: mEuler(r() * TAU, r() * TAU, r() * TAU), traj: new Float32Array(traj), id: cell.id }); }
  }
  _deb.set(key, out); return out;
}
function chunkAt(d, age) { const f = clamp(age, 0, 6.9) * 60, i = Math.floor(f), u = f - i, a = d.traj, b = i * 4, c = Math.min(i + 1, 420) * 4; return { pos: [lerp(a[b], a[c], u), lerp(a[b + 1], a[c + 1], u), lerp(a[b + 2], a[c + 2], u)], ang: lerp(a[b + 3], a[c + 3], u) }; }
const debrisShade = (n, dep, cc) => { const top = n[1] > .5, d = vdot(n, KEYL); const c = top ? PAL.c.rubbleTop : d > .3 ? PAL.c.rubble : d > -.1 ? cmul(PAL.c.rubble, .86) : cmul(PAL.c.rubble, .6); return litAdd(fogC(c, dep), cc, n); };
const paperShade = (n, dep, cc) => litAdd(fogC(PAL.c.paper, dep, .4), cc, n);
function queueParts(sc, t, o = {}) {
  const cam = sc.cam;
  for (const p of PARTS) {
    const mid = wallP(p, 0, 2.4, 0), z = cam.depth(mid); if (z < -5 || z > 120) continue;
    const idxs = HITS.map((h, i) => (h.wall === p.id && t >= h.t ? i : -1)).filter((i) => i >= 0);
    const front = vdot(p.N, vsub(cam.pos, mid)) > 0, side = front ? 1 : -1; const nrm = vmul(p.N, side);
    sc.add(z, (ctx, zz) => {
      const lw = lwAt(zz, 1.6);
      
      const live = new Set(); for (const cell of p.cells) if (cellGone(p, cell, t) < 0) live.add(cell.id);
      const paperC = litAdd(fogC(cmix(PAL.c.paper, PAL.c.glow, .3), zz, .3), mid, nrm), barC = css(fogC(PAL.c.pillMid, zz, .6));
      for (const cell of p.cells) {
        if (!live.has(cell.id)) continue;
        const pts = []; for (let i = 0; i < cell.poly.length; i += 2) pts.push(wallP(p, cell.poly[i], cell.poly[i + 1], side)); const q = cam.poly(pts); if (!q) continue;
        fillFlat(ctx, q, css(paperC)); ctx.lineWidth = Math.max(1.2, 4.2 - zz * .08); ctx.strokeStyle = barC; pathFlat(ctx, q); ctx.stroke();
        // torn paper shards on edges that face a hole
        const nb = [[cell.i, cell.j - 1, 0, 1], [cell.i + 1, cell.j, 1, 2], [cell.i, cell.j + 1, 2, 3], [cell.i - 1, cell.j, 3, 0]];
        for (const [ni, nj, e0, e1] of nb) { if (ni < 0 || nj < 0 || ni >= cell.nx || nj >= cell.ny) continue; if (live.has(nj * cell.nx + ni)) continue; const A = pts[e0], B = pts[e1], rr = RNG(cell.id * 13 + e0); for (let k = 0; k < 4; k++) { const u0 = k / 4 + rr.sym(.05), u1 = u0 + .2, mid2 = (u0 + u1) / 2, inw = rr.range(.08, .2); const Pu = (u, d) => vlerp(A, B, clamp(u)); const nrmE = vnorm(vsub(vlerp(pts[0], pts[2], .5), vlerp(A, B, .5))); const a = Pu(u0), b = Pu(u1), c2 = vadd(vlerp(A, B, mid2), vmul(nrmE, inw)); const sq = cam.poly([a, b, c2]); if (sq) { fillFlat(ctx, sq, css(paperC)); ctx.lineWidth = 1; ctx.strokeStyle = css(PAL.c.pillMid, .7); pathFlat(ctx, sq); ctx.stroke(); } } }
      }
      // timber frame: end posts + rails
      ctx.strokeStyle = css(fogC(PAL.c.pillShade, zz)); ctx.lineWidth = Math.max(2, 7 - zz * .12); ctx.beginPath(); for (const [a, b] of [[wallP(p, -p.len / 2, 0, side), wallP(p, -p.len / 2, p.ht, side)], [wallP(p, p.len / 2, 0, side), wallP(p, p.len / 2, p.ht, side)], [wallP(p, -p.len / 2, p.ht, side), wallP(p, p.len / 2, p.ht, side)], [wallP(p, -p.len / 2, 0, side), wallP(p, p.len / 2, 0, side)]]) { const A = cam.project(a), B = cam.project(b); if (A && B) { ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); } } ctx.stroke();
    });
    // flying debris for every impact on this wall
    for (const hi of idxs) { if (HITS[hi].silent) continue; const h = HITS[hi], age = t - h.t, list = debrisFor(p, hi);
      for (const d of list) { const { pos, ang } = chunkAt(d, age); const zc = cam.depth(pos); if (zc < -1 || zc > 120) continue; const R = m3mul(mAxis(d.axis, ang), d.R0);
        sc.add(zc, (ctx, zz) => cuboid(ctx, pos, d.half, R, d.paper ? paperShade : debrisShade, lwAt(zz, d.paper ? 1.1 : 1.3))); } }
  }
}
// flat white cutout frame of a wall burst (impact-frame look): removed cells drawn as white polygons pushed outward
function wallCutout(ctx, pi, hi, spread = 0, col = [255, 255, 255], line = [30, 14, 12]) {
  const p = PARTS[pi], h = HITS[hi], cam = RS.cam, side = vdot(p.N, vsub(cam.pos, p.c)) > 0 ? 1 : -1;
  for (const cell of p.cells) { if (cellGone(p, cell, 1e9) !== hi) continue; const pts = []; const ox = (cell.c[0] - h.hit[0]), oy = (cell.c[1] - h.hit[1]); const l = Math.hypot(ox, oy) || 1;
    for (let i = 0; i < cell.poly.length; i += 2) pts.push(wallP(p, cell.poly[i] + ox / l * spread, cell.poly[i + 1] + oy / l * spread, side)); const q = cam.poly(pts); if (!q) continue;
    pathFlat(ctx, q); ctx.fillStyle = css(col); ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = css(line); ctx.lineJoin = 'miter'; ctx.stroke(); }
}
