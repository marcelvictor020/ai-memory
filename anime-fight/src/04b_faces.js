// Heads v2: 3D head cage (correct from any angle) with anime-construction features drawn as tapered ink; expression system; hair clumps; C's oni mask.
const HA = .088, HB = .106, HZ = .099;
const surfZ = (x, y) => { const v = (y - .01) / HB, tap = v < 0 ? 1 - .46 * Math.min(1, -v) : 1, ax = HA * tap, q = 1 - (x / ax) * (x / ax) - v * v; return HZ * Math.sqrt(Math.max(.04, q)); };
const FPl = (x, y, dz = .0015) => [x, y, surfZ(x, y) + dz];
const HEAD_CAGE = (() => {
  const p = []; for (let la = -70; la <= 90; la += 16) for (let lo = 0; lo < 360; lo += 20) { const phi = la * DEG, th = lo * DEG; let x = HA * Math.cos(phi) * Math.sin(th), y = HB * Math.sin(phi) + .01, z = HZ * Math.cos(phi) * Math.cos(th); if (phi < 0) x *= 1 - .44 * Math.min(1, -phi / (Math.PI / 2.1)); p.push([x, y, z]); }
  p.push([0, -.114, .062], [.016, -.108, .06], [-.016, -.108, .06], [.036, -.094, .05], [-.036, -.094, .05], [.058, -.066, .026], [-.058, -.066, .026], [.082, -.03, .012], [-.082, -.03, .012], [0, -.03, .119]); return p;
})();
function headFrame(c) {
  const sk = c.sk, hs = c.S * sk.spec.headS, hc = sk.head, Rh = sk.Rhw, cam = c.cam, H = { hs, hc, Rh, c };
  H.W = (l) => vadd(hc, m3v(Rh, [l[0] * hs, l[1] * hs, l[2] * hs]));
  H.P = (l) => cam.project(H.W(l));
  H.vis = (l) => { const n = vnorm(m3v(Rh, [l[0] / (HA * HA), (l[1] - .01) / (HB * HB), l[2] / (HZ * HZ)])); return vdot(n, vnorm(vsub(cam.pos, H.W(l)))); };
  const cp = cam.project(hc); H.k = cp ? cp[3] : 0; H.px = H.k * hs * .112;
  // which local side is toward the light (+1: local +x lit)
  const a = cam.project(hc), b = cam.project(vadd(hc, m3v(Rh, [1, 0, 0]))); H.ls = a && b ? (Math.sign((b[0] - a[0]) * c.LC.L[0] + (b[1] - a[1]) * c.LC.L[1]) || 1) : 1;
  return H;
}
const flatP = (pts) => { const o = []; for (const p of pts) { if (!p) return null; o.push(p[0], p[1]); } return o; };
function skullPoly(H) { const pts = []; for (const p of HEAD_CAGE) { const q = H.P(p); if (q) pts.push([q[0], q[1]]); } return pts.length > 3 ? smoothClosed(hull2(pts), 2) : null; }
const sc2 = (a) => a.filter(Boolean).map((q) => [q[0], q[1]]);

// ------------------------------------------------------------------ hair
const A_SPIKES = (() => {
  const r = RNG(31), L = [];
  const add = (th, ph, kind, len, wid, tips, bend = 0) => { const t = th * DEG, p = ph * DEG; const u = [Math.cos(p) * Math.sin(t), Math.sin(p), Math.cos(p) * Math.cos(t)]; let d;
    if (kind === 'crown') d = vnorm([u[0] * .9 + r.sym(.3), u[1] * .8 + .35, u[2] * .5 - .55 + r.sym(.25)]); else if (kind === 'fringe') d = vnorm([u[0] * .6 + r.sym(.15) + Math.sign(th || 1) * .22, -.55, .4 + r.sym(.1)]); else if (kind === 'side') d = vnorm([u[0] * 1.0, u[1] * .2 - .2, u[2] * .2 - .5]); else d = vnorm([u[0] * .5 + r.sym(.2), -.6, -.5 + u[2] * .3]);
    L.push({ root: [HA * Math.cos(p) * Math.sin(t) * .99, HB * Math.sin(p) + .01, HZ * Math.cos(p) * Math.cos(t) * .99], d, len, wid, tips, bend: bend || r.sym(.9), kind, fly: r() < .6 }); };
  for (let i = 0; i < 7; i++) add(i * 51 + r.sym(10), 62 + r.sym(10), 'crown', .082 + r.range(0, .035), .075 + r.range(0, .02), 2 + (r() < .5 ? 1 : 0));
  for (let i = 0; i < 5; i++) add(-52 + i * 26 + r.sym(5), 54 + r.sym(5), 'fringe', .075 + r.range(0, .04), .05 + r.range(0, .014), 1 + (r() < .4 ? 1 : 0));
  for (let i = 0; i < 3; i++) add(80 + r.sym(8), 26 + i * 16 + r.sym(5), 'side', .068 + r.range(0, .02), .06, 2); for (let i = 0; i < 3; i++) add(-80 + r.sym(8), 26 + i * 16 + r.sym(5), 'side', .068 + r.range(0, .02), .06, 2);
  for (let i = 0; i < 4; i++) add(150 + i * 20 + r.sym(5), 14 + r.sym(12), 'nape', .07 + r.range(0, .03), .07, 2);
  return L;
})();
const C_SPIKES = (() => {
  const r = RNG(77), L = [];
  for (let i = 0; i < 9; i++) { const t = (-80 + i * 20 + r.sym(5)) * DEG, p = (58 + r.sym(14)) * DEG; const u = [Math.cos(p) * Math.sin(t), Math.sin(p), Math.cos(p) * Math.cos(t)]; const d = vnorm([u[0] * 1.2, u[1] * 1.0 + .9, u[2] * .8 + .45]); L.push({ root: [HA * Math.cos(p) * Math.sin(t), HB * Math.sin(p) + .01, HZ * Math.cos(p) * Math.cos(t)], d, len: .15 + r.range(0, .1), wid: .09 + r.range(0, .02), tips: 2, bend: r.sym(.8), kind: 'crest', fly: true }); }
  for (let i = 0; i < 6; i++) { const t = (-60 + i * 24 + r.sym(5)) * DEG, p = (50 + r.sym(6)) * DEG; const u = [Math.cos(p) * Math.sin(t), Math.sin(p), Math.cos(p) * Math.cos(t)]; const d = vnorm([u[0] * .8, -.2, .9]); L.push({ root: [HA * Math.cos(p) * Math.sin(t), HB * Math.sin(p) + .01, HZ * Math.cos(p) * Math.cos(t)], d, len: .1 + r.range(0, .05), wid: .07, tips: 1, bend: r.sym(.8), kind: 'fringe', fly: false }); }
  return L;
})();
// a hair clump = a fan of curved spike blades sharing a root; each blade is ONE flat shape split into a lit half and a shadow half (cel toon shading),
// all blades share a single union outline, with thin sheen streaks on the lit half and a few short whiskers
function clumpBlades(c, H, s, sway, scl = 1) {
  const R = H.P(s.root); if (!R) return null;
  const tipW = vadd(H.W(vadd(s.root, vmul(s.d, s.len * scl))), vmul(sway, s.len * 4.5)), T_ = c.cam.project(tipW); if (!T_) return null;
  const dx = T_[0] - R[0], dy = T_[1] - R[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, nx = -uy, ny = ux;
  const w = s.wid * H.hs * R[3] * .5 * scl, bend = (s.bend || 0) * l * .24, nt = s.tips || 1, blades = [];
  for (let j = 0; j < nt; j++) {
    const cj = nt === 1 ? 0 : (j / (nt - 1) - .5) * 2, lf = 1 - .22 * Math.abs(cj) - (j % 2) * .06, bj = bend * (1 + cj * .45), off0 = cj * w * .62, ww = w * (nt === 1 ? 1 : .66);
    const Pj = (f, off) => { const lat = off0 * (.35 + .95 * f) + off + bj * f * f * lf; return [R[0] + dx * lf * f + nx * lat, R[1] + dy * lf * f + ny * lat]; };
    const N = 7, left = [], right = [];
    for (let i = 0; i <= N; i++) { const f = i / N, hw = ww * Math.pow(1 - f, .8) * (1 + .32 * Math.sin(Math.PI * Math.min(1, f * 1.25))); left.push(Pj(f, hw)); right.push(Pj(f, -hw)); }
    const poly = []; for (const q of left) poly.push(q[0], q[1]); for (let i = N - 1; i >= 0; i--) poly.push(right[i][0], right[i][1]);
    blades.push({ poly, left, right, Pj, l: l * lf, w: ww, nx, ny, ux, uy, z: T_[2] - j * .0005, N });
  }
  return { blades, R, T_, l, w, s, ux, uy, nx, ny };
}
function drawClumps(c, H, list, alb, sway, scl = 1) {
  const ctx = c.ctx, L = c.LC.L, groups = list.map((s) => clumpBlades(c, H, s, sway, scl)).filter(Boolean).sort((a, b) => b.T_[2] - a.T_[2]); if (!groups.length) return;
  const lw = Math.max(1, c.lw * 1.05), base = css(T(alb, 'base', c.LC)), shd = css(T(alb, 'shadow', c.LC)), hi = css(cmix(T(alb, 'base', c.LC), cadd(T(alb, 'high', c.LC), c.LC.rim, .35), .7));
  const blades = []; for (const g of groups) for (const b of g.blades) { b.litLeft = (b.nx * L[0] + b.ny * L[1]) >= 0; blades.push(b); }
  ctx.save(); ctx.lineJoin = 'round'; ctx.strokeStyle = c.line; ctx.lineWidth = lw * 2.2; for (const b of blades) { pathFlat(ctx, b.poly); ctx.stroke(); } ctx.restore();
  for (const b of blades) {
    pathFlat(ctx, b.poly); ctx.fillStyle = base; ctx.fill();
    const sd = b.litLeft ? b.right : b.left, half = []; for (const q of sd) half.push(q[0], q[1]); for (let i = b.N; i >= 0; i--) { const q = b.Pj(i / b.N, 0); half.push(q[0], q[1]); }
    pathFlat(ctx, half); ctx.fillStyle = shd; ctx.fill();
  }
  // thin inner separation lines where a blade overlaps another (shadow-side edge, tapered) + sheen streaks on the lit half
  for (const b of blades) {
    const sd = (b.litLeft ? b.right : b.left).slice(0, 6).map((q) => [q[0], q[1]]); if (b.l > 10) inkLine(ctx, sd, lw * .9, lw * .1, css(cmul(T(alb, 'shadow', c.LC), .55)), 0, 1);
    if (b.l > 16) { const ls = []; for (let i = 1; i <= 5; i++) ls.push(b.Pj(.1 + i * .1, (b.litLeft ? 1 : -1) * b.w * (1 - (.1 + i * .1)) * .5)); inkLine(ctx, ls, Math.max(1, b.w * .22), Math.max(.4, b.w * .04), hi, 0, 1); }
  }
  for (const g of groups) if (g.s.fly && g.l > 16) { const b = g.blades[0], e = b.Pj(.96, 0), sgn = (g.s.bend || 1) > 0 ? 1 : -1; inkLine(ctx, [e, [e[0] + g.ux * g.l * .2 + g.nx * g.l * .05 * sgn, e[1] + g.uy * g.l * .2 + g.ny * g.l * .05 * sgn], [e[0] + g.ux * g.l * .38 + g.nx * g.l * .14 * sgn + sway[0] * 6, e[1] + g.uy * g.l * .38 + g.ny * g.l * .14 * sgn]], Math.max(.9, b.w * .16), .2, css(T(alb, 'shadow', c.LC)), 0, 1); }
}
const hairlineLat = (th, front, temple) => { const a = Math.abs(th); return a < 28 ? front : a < 75 ? lerp(front, temple, sstep(0, 1, (a - 28) / 47)) : temple; };
function hairRear(c, H, alb, lowBack = -38, k = 1.05) {
  const pts = [];
  for (let la = lowBack; la <= 88; la += 14) for (let lo = 0; lo < 360; lo += 20) { const th = lo > 180 ? lo - 360 : lo, a = Math.abs(th); if (a < 70 && la < 55) continue; const phi = la * DEG, t = lo * DEG; const q = H.P([HA * k * Math.cos(phi) * Math.sin(t), HB * k * Math.sin(phi) + .01, HZ * k * Math.cos(phi) * Math.cos(t)]); if (q) pts.push([q[0], q[1]]); }
  if (pts.length < 4) return null; const poly = smoothClosed(hull2(pts), 2); shade(c, poly, alb, { m: H.px * .5, lw: c.lw * .9 }); return poly;
}
// hair shell: tessellate the head mesh; every camera-facing quad inside the hair region is filled -> exact union at ANY view angle
function hairShell(c, H, alb, front = 42, temple = 10, backLow = -40, k = 1.045, dark = .78) {
  const ctx = c.ctx, fine = H.px > 38, dphi = fine ? 9 : 15, dth = fine ? 12 : 20, quads = new Path2D();
  const Pt = (th, ph) => { const t = th * DEG, p = ph * DEG; return [HA * k * Math.cos(p) * Math.sin(t), HB * k * Math.sin(p) + .01, HZ * k * Math.cos(p) * Math.cos(t)]; }; let n = 0;
  for (let th = -180; th < 180; th += dth) for (let ph = backLow - 4; ph < 90; ph += dphi) {
    const tc = th + dth / 2, pc = ph + dphi / 2, a = Math.abs(tc), lim = a <= 100 ? hairlineLat(tc, front, temple) : backLow; if (pc < lim) continue;
    const m = Pt(tc, pc); if (H.vis([m[0] / k, (m[1] - .01) / k + .01, m[2] / k]) < -.02) continue;
    const q = [H.P(Pt(th, ph)), H.P(Pt(th + dth, ph)), H.P(Pt(th + dth, ph + dphi)), H.P(Pt(th, ph + dphi))]; if (q.some((v) => !v)) continue;
    quads.moveTo(q[0][0], q[0][1]); for (let i = 1; i < 4; i++) quads.lineTo(q[i][0], q[i][1]); quads.closePath(); n++;
  }
  if (!n) return;
  ctx.save(); ctx.fillStyle = css(cmul(T(alb, 'shadow', c.LC), dark + .22)); ctx.fill(quads, 'nonzero'); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1.2; ctx.stroke(quads); ctx.clip(quads);
  const sp = skullPoly(H); if (sp) { crescent(ctx, sp, c.LC.L[0] * H.px * .42, c.LC.L[1] * H.px * .42, css(T(alb, 'shadow', c.LC))); crescent(ctx, sp, c.LC.L[0] * H.px * .17, c.LC.L[1] * H.px * .17, css(coreTone(alb, c.LC), .75)); crescent(ctx, sp, -c.LC.L[0] * H.px * .1, -c.LC.L[1] * H.px * .1, css(cadd(T(alb, 'high', c.LC), c.LC.rim, .3), c.LC.rimA)); }
  ctx.restore();
  const hl = []; for (let th = -100; th <= 100; th += 10) { const q = H.P(Pt(th, hairlineLat(th, front, temple))); if (q && H.vis([Pt(th, 0)[0] / k, 0, Pt(th, 0)[2] / k]) > .02) hl.push([q[0], q[1]]); else if (hl.length > 1) break; }
  if (hl.length > 2) inkLine(ctx, hl, Math.max(1.2, c.lw * 1.2), Math.max(.8, c.lw * .5), c.line, c.lw * .5, 1);
}
// long hair: locks trail the head with a delay line (follow-the-leader keeps lengths constant) over a solid sheet; highlight bands + flyaways
function hairStrands(c, H, defs, alb, lagStep, groupFilter, opt = {}) {
  const sk = c.sk, act = c.actor, cam = c.cam, t0 = sk.t; const lags = [0, 1, 2, 3, 4, 5].map((i) => (i === 0 ? sk : act.skel(Math.max(0, t0 - i * lagStep)))), down = [0, -1, 0], chains = [];
  for (const d of defs) {
    if (groupFilter && !groupFilter(d, H)) continue;
    const root = H.W(d.root), nodes = [root]; let p = root;
    for (let j = 1; j <= 5; j++) { const sj = lags[j], restDir = vnorm(vadd(vmul(m3v(sj.Rhw, d.rest), 1 - d.g), vmul(down, d.g))), wave = m3v(sj.Rhw, [Math.sin(j * 1.3 + d.seed) * d.wave * j / 5, 0, 0]); const target = vadd(vadd(root, vmul(vsub(sj.head, sk.head), d.lag)), vadd(vmul(restDir, d.len * H.hs * (j / 5)), vmul(wave, H.hs))); p = vmad(p, vnorm(vsub(target, p)), d.len * H.hs / 5); nodes.push(p); }
    const q = nodes.map((n) => cam.project(n)); if (q.some((v) => !v)) continue;
    chains.push({ d, q, pts: q.map((v) => [v[0], v[1]]), w0: d.wid * H.hs * q[0][3], z: q[2][2] });
  }
  if (!chains.length) return;
  const ctx = c.ctx, Lh = c.LC.L, lw = Math.max(1, c.lw * 1.05), items = [];
  if (opt.sheet && chains.length > 2) { const srt = chains.slice().sort((a, b) => a.pts[0][0] - b.pts[0][0]), Lc = srt[0], Rc = srt[srt.length - 1], poly = []; for (const p of Lc.pts) poly.push(p[0] - Lc.w0 * .35, p[1]); for (let i = Rc.pts.length - 1; i >= 0; i--) poly.push(Rc.pts[i][0] + Rc.w0 * .35, Rc.pts[i][1]); items.push({ poly: smoothClosed(poly, 1), sheet: true }); }
  chains.sort((a, b) => b.z - a.z);
  for (const o of chains) {
    const pts = smoothOpen(o.pts, 2), n = pts.length, poly = taperPoly(pts, o.w0, Math.max(.5, o.w0 * .05), o.w0 * .55), Lp = [], Rp = [];
    for (let i = 0; i < n; i++) Lp.push([poly[i * 2], poly[i * 2 + 1]]); for (let i = 0; i < n; i++) Rp.push([poly[(2 * n - 1 - i) * 2], poly[(2 * n - 1 - i) * 2 + 1]]);
    const m = Math.floor(n / 2), tx = pts[Math.min(n - 1, m + 1)][0] - pts[m - 1][0], ty = pts[Math.min(n - 1, m + 1)][1] - pts[m - 1][1], tl = Math.hypot(tx, ty) || 1, litL = ((-ty / tl) * Lh[0] + (tx / tl) * Lh[1]) >= 0;
    items.push({ poly, Lp, Rp, litL, o, pts });
  }
  ctx.save(); ctx.lineJoin = 'round'; ctx.strokeStyle = c.line; ctx.lineWidth = lw * 2.2; for (const it of items) { pathFlat(ctx, it.poly); ctx.stroke(); } ctx.restore();
  const base = css(T(alb, 'base', c.LC)), shd = css(T(alb, 'shadow', c.LC)), hi = css(cmix(T(alb, 'base', c.LC), cadd(T(alb, 'high', c.LC), c.LC.rim, .35), .65));
  for (const it of items) {
    if (it.sheet) { pathFlat(ctx, it.poly); ctx.fillStyle = shd; ctx.fill(); continue; }
    pathFlat(ctx, it.poly); ctx.fillStyle = base; ctx.fill();
    const sd = it.litL ? it.Rp : it.Lp, half = []; for (const q of sd) half.push(q[0], q[1]); for (let i = it.pts.length - 1; i >= 0; i--) half.push(it.pts[i][0], it.pts[i][1]);
    pathFlat(ctx, half); ctx.fillStyle = shd; ctx.fill();
  }
  for (const it of items) { if (it.sheet) continue; const o = it.o;
    if (o.w0 > 4) { const side = it.litL ? 1 : -1, hp = []; for (let i = 1; i < it.pts.length - 3; i++) { const a = it.pts[i], b = it.pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; hp.push([a[0] - dy / l * side * o.w0 * .22, a[1] + dx / l * side * o.w0 * .22]); } if (hp.length > 2) inkLine(ctx, hp, o.w0 * .2, o.w0 * .03, hi, 0, 1); }
    if (o.d.th !== undefined && Math.abs(o.d.th) > 80) { const e = o.pts[5], pe = o.pts[4], dx = e[0] - pe[0], dy = e[1] - pe[1]; inkLine(ctx, [[e[0], e[1]], [e[0] + dx * 1.6 + o.w0 * .4, e[1] + dy * 1.6], [e[0] + dx * 3 + o.w0 * .9, e[1] + dy * 3.2]], Math.max(.8, o.w0 * .09), .2, css(T(alb, 'shadow', c.LC)), 0, 1); }
  }
}
const B_STRANDS = (() => {
  const r = RNG(5), L = [];
  const add = (th, ph, len, wid, g, restv, lag, wave) => { const t = th * DEG, p = ph * DEG; L.push({ root: [HA * Math.cos(p) * Math.sin(t) * .99, HB * Math.sin(p) + .01, HZ * Math.cos(p) * Math.cos(t) * .99], rest: vnorm(restv), len, wid, g, lag, wave: wave || .02, seed: r() * 6, th }); };
  add(-82, 50, .38, .042, .9, [-.15, -1, .35], .95, .02); add(82, 50, .38, .042, .9, [.15, -1, .35], .95, .02);        // face-framing locks
  add(-100, 38, .44, .058, .9, [-.2, -1, -.1], 1.0, .03); add(100, 38, .44, .058, .9, [.2, -1, -.1], 1.0, .03);       // side-back locks
  for (let i = 0; i < 4; i++) { const sg = i < 2 ? -1 : 1; add(sg * (9 + (i % 2) * 15) + r.sym(2), 67 + r.sym(2), .1 + r.range(0, .035), .034, .3, [sg * .75, -.5, .25], 1, .012); } // swept bangs
  for (let i = 0; i < 8; i++) add(120 + i * (120 / 7) + r.sym(5) - (i > 3 ? 0 : 0), 28 + r.sym(18), .44 + r.range(0, .16), .07, .92, [Math.sin((100 + i * 23) * DEG) * .2, -1, -.2], 1.0 + r.range(0, .35), .045);
  for (let i = 0; i < 8; i++) add(-120 - i * (120 / 7) - r.sym(5), 28 + r.sym(18), .44 + r.range(0, .16), .07, .92, [Math.sin((-100 - i * 23) * DEG) * .2, -1, -.2], 1.0 + r.range(0, .35), .045);
  return L;
})();
const C_MANE = (() => { const r = RNG(9), L = []; for (let i = 0; i < 9; i++) { const th = 105 + i * (150 / 8) + r.sym(4), ph = 40 + r.sym(20), t = th * DEG, p = ph * DEG; L.push({ root: [HA * Math.cos(p) * Math.sin(t) * .99, HB * Math.sin(p) + .01, HZ * Math.cos(p) * Math.cos(t) * .99], rest: vnorm([Math.sin(t) * .5, -.9, -.5]), len: .26 + r.range(0, .1), wid: .085, g: .55, lag: 1.2 + r.range(0, .4), wave: .04, seed: r() * 6, th }); } return L; })();

// ------------------------------------------------------------------ face features (tapered ink, mapped on the head cage)
function eyeCurves(Wd, h, tilt, N = 10) {
  const up = [], lo = [];
  for (let i = 0; i <= N; i++) { const t = i / N, u = -Wd / 2 + Wd * t, pk = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, .82))), .85); up.push([u, h * pk * (1 + .18 * (t - .5)) + tilt * u]); lo.push([u, -h * .42 * Math.pow(Math.max(0, Math.sin(Math.PI * t)), 1.1) + tilt * u * .9]); }
  return { up, lo };
}
function drawEye(c, H, s, p, ex, ey, Wd, st) {
  const ctx = c.ctx, who = c.who, M = c.M, hs = H.hs, cen = [s * ex, ey]; if (H.vis(FPl(cen[0], cen[1])) < .1) return;
  const mapE = (u, v, dz = .002) => H.P(FPl(cen[0] + s * u, cen[1] + v, dz)); const q0 = mapE(0, 0), q1 = mapE(.01, 0); if (!q0 || !q1) return; const ks = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) / .01; // px per head-unit
  const eo = clamp(p.eyeO, 0, 1.35), sq = clamp(p.squint || 0), h = (who === 'B' ? .0205 : .031) * Math.max(.04, eo) * (1 - .3 * sq);
  const tilt = (who === 'B' ? .26 : .17) + (p.brw < 0 ? -p.brw * .14 : -p.brw * .06) + sq * .05;
  const { up, lo } = eyeCurves(Wd, h, tilt), upS = up.map(([u, v]) => mapE(u, v)), loS = lo.map(([u, v]) => mapE(u, v)); if (upS.some((v) => !v) || loS.some((v) => !v)) return;
  const lid = Math.max(1.2, ks * .0056), ink = c.line;
  if (eo < .2) { // closed: heavy downward arc with lash ticks
    const arc = up.map(([u, v], i) => mapE(u, -Math.sin(Math.PI * i / (up.length - 1)) * .0075 + tilt * u * .7)).filter(Boolean).map((q) => [q[0], q[1]]);
    inkLine(ctx, arc, lid * 1.3, lid * .6, ink, lid * 1.4, 1); for (let i = 0; i < 3; i++) { const a = arc[arc.length - 1 - i * 2], b = mapE(Wd / 2 - i * .006 + .002, -.011 - i * .0012); if (a && b) inkLine(ctx, [a, [b[0], b[1]]], lid * .8, .4, ink, 0, 0); } return;
  }
  const poly = [].concat(upS.flatMap((q) => [q[0], q[1]]), loS.slice().reverse().flatMap((q) => [q[0], q[1]]));
  ctx.save(); pathFlat(ctx, poly); ctx.fillStyle = css(T([250, 246, 240], 'lit', c.LC)); ctx.fill(); ctx.clip();
  // eye-white shading toward the lid + iris
  const sh = ctx.createLinearGradient(0, Math.min(...upS.map((q) => q[1])), 0, Math.max(...loS.map((q) => q[1]))); sh.addColorStop(0, 'rgba(60,40,60,.55)'); sh.addColorStop(.45, 'rgba(60,40,60,0)'); ctx.fillStyle = sh; ctx.fillRect(poly.reduce((m, v, i) => (i % 2 ? m : Math.min(m, v)), 1e9) - 4, 0, 400, H.k * 2);
  const gx = clamp(p.gx || 0, -1, 1) * .0052, gy = clamp(p.gy || 0, -1, 1) * .0036, ic = mapE(gx, gy);
  if (ic) { const shock = eo > 1.1, ri = (who === 'B' ? .0112 : .0132) * (shock ? .6 : 1) * (1 - .22 * sq), rx = ri * ks, ry = ri * ks * 1.18, glow = p.eyeGlow || 0;
    const g = ctx.createLinearGradient(0, ic[1] - ry, 0, ic[1] + ry); if (glow > .05) { g.addColorStop(0, css(cmix([20, 28, 26], [60, 220, 150], glow))); g.addColorStop(1, css(cmix([60, 50, 50], [200, 255, 220], glow))); } else if (who === 'B') { g.addColorStop(0, 'rgb(14,10,16)'); g.addColorStop(.55, 'rgb(52,40,56)'); g.addColorStop(1, 'rgb(112,98,118)'); } else { g.addColorStop(0, 'rgb(26,14,14)'); g.addColorStop(.5, 'rgb(86,44,34)'); g.addColorStop(1, 'rgb(168,96,64)'); }
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(ic[0], ic[1], rx, ry, 0, 0, TAU); ctx.fill(); ctx.lineWidth = Math.max(.8, lid * .5); ctx.strokeStyle = 'rgba(10,6,10,.9)'; ctx.stroke();
    if (glow < .05) { ctx.fillStyle = 'rgb(8,4,8)'; ctx.beginPath(); ctx.ellipse(ic[0], ic[1], rx * .5, ry * .52, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.96)'; ctx.beginPath(); ctx.ellipse(ic[0] - rx * .34, ic[1] - ry * .4, rx * .27, ry * .22, -.3, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(ic[0] + rx * .38, ic[1] + ry * .38, rx * .11, 0, TAU); ctx.fill(); } }
  ctx.restore();
  // heavy tapered upper lash with a flick, thin broken lower line, lid crease
  const flick = mapE(Wd / 2 + .009, tilt * Wd / 2 + .007), upL = upS.map((q) => [q[0], q[1]]).concat(flick ? [[flick[0], flick[1]]] : []);
  inkLine(ctx, upL, lid * 1.0, lid * .1, ink, lid * 2.8, 1);
  inkLine(ctx, loS.slice(1, 5).map((q) => [q[0], q[1]]), lid * .7, lid * .2, css(T(M.skin, 'shadow', c.LC), .95), 0, 1); inkLine(ctx, loS.slice(6, 10).map((q) => [q[0], q[1]]), lid * .55, lid * .15, css(T(M.skin, 'shadow', c.LC), .85), 0, 1);
  const cr = up.slice(1, -1).map(([u, v]) => mapE(u, v + .0078 * eo + .001)).filter(Boolean).map((q) => [q[0], q[1]]); inkLine(ctx, cr, lid * .5, lid * .15, css(coreTone(M.skin, c.LC), .85), 0, 1);
  if (st.hatch > .1) { const bag = lo.slice(2, 9).map(([u, v]) => mapE(u, v - .006)).filter(Boolean).map((q) => [q[0], q[1]]); inkLine(ctx, bag, lid * .5, lid * .15, css(coreTone(M.skin, c.LC), .7), 0, 1); }
  if (p.eyeGlow > .05) { const q = mapE(0, 0); if (q) glintStar(ctx, q[0], q[1], H.px * .22 * (1 + p.eyeGlow), p.eyeGlow); }
  // brow: tapered, thick at the inner end, expression slant
  const by = ey + Math.max(h, .014) * 1.0 + .0125 - sq * .006, inner = [-Wd / 2 + .002, by + .012 * p.brw - .004 - (who === 'B' ? 0 : .003)], outer = [Wd / 2 + .008, by - .009 * p.brw + (who === 'B' ? .004 : -.001)], mid = [0, (inner[1] + outer[1]) / 2 + .006];
  const bq = [inner, mid, outer].map(([u, v]) => mapE(u, v)); if (bq.every(Boolean)) inkLine(ctx, bq.map((q) => [q[0], q[1]]), lid * (who === 'B' ? 1.9 : 2.5), lid * .15, css(coreTone(M.hair, c.LC)), lid * (who === 'B' ? .15 : .6), 1);
}
function drawMouth(c, H, p, st) {
  const ctx = c.ctx, M = c.M, map = (x, y, dz = .004) => H.P(FPl(x, y, dz)); const lid = Math.max(1.2, H.px * .028);
  const gr = p.grin || 0, mt = p.mth || 0, sm = p.smile || 0, sk_ = p.smirk || 0, scr = clamp((mt - .5) * 2);
  const mw = .026 + .016 * gr + .013 * scr + .004 * mt, my = -.062, curve = sm * .012 + gr * .014 - .002, openH = .003 + .03 * mt + .02 * gr;
  if (H.vis(FPl(0, my)) < .05) return;
  const up = [], lo = [], N = 12;
  for (let i = 0; i <= N; i++) { const u = -mw + 2 * mw * i / N, k = u / mw, asym = sk_ * .009 * (k + 1) * .5; up.push(map(u, my + curve * k * k - curve * .2 + asym)); lo.push(map(u, my - openH * Math.pow(Math.max(0, 1 - k * k), .85) + curve * k * k - curve * .2 + asym)); }
  if (up.some((v) => !v) || lo.some((v) => !v)) return;
  if (openH > .007) {
    const mf = flatP(up.concat(lo.slice().reverse())); ctx.save(); pathFlat(ctx, mf); ctx.fillStyle = css([58, 18, 26]); ctx.fill(); ctx.clip();
    const tongue = map(0, my - openH * .75, .003), tr = Math.max(2, H.px * (.03 + .03 * scr)); if (tongue && openH > .02) { ctx.fillStyle = css([196, 92, 104]); ctx.beginPath(); ctx.ellipse(tongue[0], tongue[1], tr * 1.8, tr * .9, 0, 0, TAU); ctx.fill(); }
    const th = Math.min(openH * .55, .013), tw = th > .004;
    if (tw && (gr > .1 || mt > .3)) { const tUp = up.map((q, i) => { const u = -mw + 2 * mw * i / N, k = u / mw; return map(u, my + curve * k * k - curve * .2 + sk_ * .009 * (k + 1) * .5 - th * Math.pow(Math.max(0, 1 - k * k), .6), .005); }); const tf = flatP(up.concat(tUp.slice().reverse())); if (tf) { fillFlat(ctx, tf, css(T([252, 250, 246], 'lit', c.LC))); for (let i = 1; i < N; i += 1) { const a = up[i], b = tUp[i]; if (a && b) inkLine(ctx, [[a[0], a[1]], [b[0], b[1]]], lid * .55, lid * .2, 'rgba(70,40,46,.8)', 0, 0); } if (gr > .5) for (const sx of [-1, 1]) { const f = map(sx * mw * .5, my + curve * .25 - .003, .006), g = map(sx * mw * .5, my + curve * .25 - th * 1.7, .006); if (f && g) { pathFlat(ctx, [f[0] - H.px * .016, f[1], f[0] + H.px * .016, f[1], g[0], g[1]]); ctx.fillStyle = css([252, 250, 246]); ctx.fill(); inkLine(ctx, [[f[0] - H.px * .016, f[1]], [g[0], g[1]], [f[0] + H.px * .016, f[1]]], lid * .5, lid * .2, 'rgba(70,40,46,.9)', 0, 0); } } } }
    if (openH > .024) { const lUp = lo.map((q, i) => { const u = -mw + 2 * mw * i / N, k = u / mw; return map(u, my - openH * Math.pow(Math.max(0, 1 - k * k), .85) + curve * k * k - curve * .2 + .008 * Math.pow(Math.max(0, 1 - k * k), .6), .005); }); const lf = flatP(lo.concat(lUp.slice().reverse())); if (lf) fillFlat(ctx, lf, css(T([250, 246, 240], 'base', c.LC))); }
    ctx.restore(); inkLine(ctx, up.map((q) => [q[0], q[1]]), lid * 1.5, lid * .5, c.line, lid * .6, 1); inkLine(ctx, lo.map((q) => [q[0], q[1]]), lid * 1.5, lid * .5, c.line, lid * .6, 1);
  } else { inkLine(ctx, up.map((q) => [q[0], q[1]]), lid * .6, lid * .6, c.line, lid * 1.6, 1); const lp = [map(-mw * .35, my - .009), map(0, my - .0105), map(mw * .35, my - .009)]; if (lp.every(Boolean)) inkLine(ctx, lp.map((q) => [q[0], q[1]]), lid * .3, lid * .3, css(coreTone(M.skin, c.LC), .85), lid * .5, 1); }
  if (gr > .2 || sm > .3) for (const sx of [-1, 1]) { const a = map(sx * (mw + .002), my + curve * .8, .003), b = map(sx * (mw + .01), my + curve * 1.9 + .006, .002), d = map(sx * (mw + .016), my + curve * 2.4 + .012, .002); if (a && b && d) inkLine(ctx, [a, b, d].map((q) => [q[0], q[1]]), lid * .8, lid * .15, css(coreTone(M.skin, c.LC), .9), 0, 1); }
}
function drawFace(c, H, sk, o) {
  const { ctx } = c, p = sk.pose, who = c.who, M = c.M; if (who === 'C') return drawMask(c, H, sk, o);
  const st = { hatch: Math.max(p.hatch || 0, o.hatch || 0) }, lid = Math.max(1.2, H.px * .028), map = (x, y, dz) => H.P(FPl(x, y, dz)), sg = -H.ls; // sg: local side that is in shadow
  const shd = css(T(M.skin, 'shadow', c.LC)), core = coreTone(M.skin, c.LC), vis = (x, y, z) => H.vis([x, y, z]);
  // ---- hard cel shadows: fringe cast band, shadow-side cheek crescent (hugs the cheekbone and jaw), nose wedge, lip/chin shadow
  const fb = sc2([map(-.08, .07, 0), map(.08, .07, 0), map(.074, .04, 0), map(.02, .034, 0), map(-.02, .04, 0), map(-.074, .04, 0)]); if (fb.length === 6 && vis(0, .04, .1) > 0) fillFlat(ctx, smoothClosed(fb.flat(), 1), css(T(M.skin, 'shadow', c.LC), .55));
  const cs = sc2([map(sg * .092, .07, 0), map(sg * .07, .054, .01), map(sg * .056, .026, .026), map(sg * .05, -.006, .04), map(sg * .046, -.04, .05), map(sg * .03, -.084, .058), map(sg * .006, -.112, .06), map(sg * .05, -.108, .04), map(sg * .084, -.062, .012), map(sg * .094, -.02, 0)]);
  if (cs.length === 10 && vis(sg * .06, -.04, .06) > -.05) { const poly = smoothClosed(cs.flat(), 1); fillFlat(ctx, poly, css(T(M.skin, 'shadow', c.LC), .92)); inkLine(ctx, cs.slice(1, 8), lid * 1.1, lid * .15, css(core, .7), 0, 1); }
  const eyeX = who === 'B' ? .034 : .035, eyeY = .008, Wd = who === 'B' ? .058 : .064;
  for (const s of [-1, 1]) drawEye(c, H, s, p, eyeX, eyeY, Wd, st);
  // ---- nose: a short tapered bridge from the inner eye corner (shadow side), a wedge under the tip, a tip hook
  if (vis(0, -.03, .1) > -.1) {
    const n1 = map(sg * .013, -.006, .006), n2 = map(sg * .012, -.02, .014), n3 = map(sg * .015, -.03, .02); if (n1 && n2 && n3) inkLine(ctx, sc2([n1, n2, n3]), lid * 1.1, lid * .15, css(core, .95), 0, 1);
    const w = sc2([map(sg * .006, -.031, .022), map(sg * .02, -.035, .016), map(sg * .013, -.042, .016), map(-sg * .001, -.039, .018)]); if (w.length === 4) fillFlat(ctx, smoothClosed(w.flat(), 1), css(core, .3));
    const tip = sc2([map(-sg * .014, -.036, .016), map(-sg * .002, -.044, .02), map(sg * .01, -.04, .017)]); if (tip.length === 3) inkLine(ctx, tip, lid * 1.2, lid * .3, c.line, lid * .5, 1); }
  drawMouth(c, H, p, st);
  // chin / under-lip shadow
  { const q = sc2([map(-.026, -.078, .03), map(.026, -.078, .03), map(.02, -.092, .036), map(-.02, -.092, .036)]); if (q.length === 4 && vis(0, -.08, .06) > .05 && (p.mth || 0) < .5) fillFlat(ctx, smoothClosed(q.flat(), 1), css(T(M.skin, 'shadow', c.LC), .42)); }
  // cheekbone accent + jaw line on the shadow side (heavier ink)
  { const cb = sc2([map(sg * .08, .0, .02), map(sg * .07, -.022, .045), map(sg * .056, -.044, .07)]); if (cb.length === 3) inkLine(ctx, cb, lid * .8, lid * .15, css(core, .85), 0, 1);
    const jl = sc2([map(sg * .088, -.03, .008), map(sg * .074, -.066, .026), map(sg * .046, -.094, .05), map(0, -.112, .058)]); if (jl.length === 4) inkLine(ctx, jl, lid * 2.0, lid * .3, c.line, lid * .5, 1); }
  if (who === 'A' && o.scratch !== false) for (let i = 0; i < 2; i++) { const a = map(-.056 + i * .004, -.012 - i * .007, .003), b = map(-.04 + i * .004, -.026 - i * .007, .003); if (a && b && vis(-.05, -.02, .1) > .15) inkLine(ctx, [[a[0], a[1]], [b[0], b[1]]], lid * .9, lid * .2, css(core, .95), 0, 0); }
  // hatching: short curved stroke patches (under-eye bag, cheek by the ear, jaw, neck side) - not a mesh
  if (st.hatch > .05) { const n = Math.round(3 + st.hatch * 6), col = css(core, .72), w0 = Math.max(.8, H.px * .007), r = RNG(11);
    const patch = (x0, y0, x1, y1, cnt, len, dx, dy) => { for (let i = 0; i < cnt; i++) { const t = cnt > 1 ? i / (cnt - 1) : 0, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, l = len * r.range(.6, 1.2); const a = map(sg * x, y, .01), b = map(sg * (x + dx * l * .5), y + dy * l * .5 + .004, .01), d = map(sg * (x + dx * l), y + dy * l, .01); if (a && b && d) inkLine(ctx, sc2([a, b, d]), w0 * 1.1, w0 * .1, col, 0, 1); } };
    patch(.016, -.004, .06, -.006, n, .016, .35, -.9); patch(.07, .0, .08, -.045, n, .02, -.45, -.8); patch(.04, -.07, .066, -.096, Math.ceil(n * .7), .018, -.4, -.9); patch(.01, -.03, .01, -.06, 3, .014, .9, -.2); }
  // glossy tears / sweat / blood
  if (p.tear > .05 || (o.cry || 0) > .05) { const t = Math.max(p.tear || 0, o.cry || 0); for (const s of [-1, 1]) { const a = map(s * .046, .004, .004), b = map(s * .052, -.03, .02), d = map(s * .047, -.066, .03); if (a && b && d) { const w = Math.max(2, H.px * .028); inkLine(ctx, [[a[0], a[1]], [b[0], b[1]], [d[0], d[1]]], w * 1.1, w * .5, 'rgba(206,232,250,.85)', w * .5, 1); inkLine(ctx, [[a[0] - w * .2, a[1]], [b[0] - w * .25, b[1]], [d[0] - w * .1, d[1]]], w * .3, w * .1, 'rgba(255,255,255,.95)', 0, 1); droplet(ctx, d[0], d[1] + w * 1.2, w * .8, 'rgba(206,232,250,.9)'); } } }
  if (p.sweat > .05) { const a = map(.074, .05, .01); if (a) droplet(ctx, a[0], a[1] + H.px * .12 * p.sweat, Math.max(2.5, H.px * .045), 'rgba(214,236,248,.92)'); }
  if ((p.blood || 0) > .05 || o.blood) { const b = Math.max(p.blood || 0, o.blood ? 1 : 0), a = map(.016, -.062, .004), d = map(.02, -.09, .006); if (a && d) { const w = Math.max(2, H.px * .03); inkLine(ctx, [[a[0], a[1]], [d[0] + w * .2, (a[1] + d[1]) / 2], [d[0], d[1] + w * 3 * b]], w * 1.1, w * .6, css([170, 18, 34]), w * .5, 1); droplet(ctx, d[0], d[1] + w * 3.4 * b, w * .8, css([190, 20, 38]), 'rgba(255,200,210,.9)'); } }
}
function glintStar(ctx, x, y, r, a) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(150,255,210,${.9 * a})`; ctx.beginPath(); for (let i = 0; i < 8; i++) { const ang = i / 8 * TAU, rr = i % 2 ? r * .16 : r; ctx.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr); } ctx.closePath(); ctx.fill(); ctx.fillStyle = `rgba(220,255,240,${a})`; ctx.beginPath(); ctx.arc(x, y, r * .22, 0, TAU); ctx.fill(); ctx.restore(); }

// ------------------------------------------------------------------ C's oni mask
function drawMask(c, H, sk, o) {
  const { ctx } = c, M = c.M, p = sk.pose, map = (x, y, dz) => H.P(FPl(x, y, dz)), lid = Math.max(1.3, H.px * .03), ink = c.line, vf = H.vis([0, 0, .1]), ex = [-1, 1];
  for (const s of ex) { const a = H.P([s * .035, .092, .06]), b = H.P([s * .05, .17, .075]); if (a && b) { const w = .026 * H.hs * a[3]; shade(c, smoothClosed([a[0] - w, a[1], (a[0] + b[0]) / 2 - w * .5, (a[1] + b[1]) / 2, b[0], b[1], (a[0] + b[0]) / 2 + w * .6, (a[1] + b[1]) / 2, a[0] + w, a[1]], 1), M.mask, { m: w * .6, lw: c.lw * .8 }); } }
  if (vf > -.05) {
    const plate = []; for (let i = 0; i < 24; i++) { const t = i / 24 * TAU; const x = Math.cos(t) * .092, y = .01 + Math.sin(t) * .113; const q = H.P(FPl(x * (y < -.02 ? 1 - (-.02 - y) * 1.3 : 1), y, .006)); if (q) plate.push([q[0], q[1]]); }
    if (plate.length > 4) shade(c, smoothClosed(hull2(plate), 2), M.mask, { m: H.px * .3, lw: c.lw * 1.1, hatch: H.px > 60 });
    const L2 = (pts, w0, w1, col, b = 0) => { const q = sc2(pts); if (q.length > 1) inkLine(ctx, q, w0, w1, col, b, 1); };
    for (const s of ex) { const U = [], Lw = []; for (let i = 0; i <= 8; i++) { const u = -.021 + .042 * i / 8, k = u / .021; U.push(map(s * (.036 + u), .022 + .011 * (1 - k * k) + (s * u) * .27, .008)); Lw.push(map(s * (.036 + u), .02 + .002 * (1 - k * k) + (s * u) * .27, .008)); } const f = flatP(U.concat(Lw.reverse())); if (f && vf > .1) { fillFlat(ctx, f, css([26, 12, 18])); L2(U, lid * 2.4, lid * .6, ink, lid); L2([map(s * .056, -.002, .007), map(s * .046, -.018, .007), map(s * .03, -.027, .007)], lid * 1.8, lid * .5, css(T(M.red, 'base', c.LC))); } }
    if (vf > .1) { L2([map(0, .092, .007), map(0, .056, .008)], lid * 2.2, lid * .8, css(T(M.red, 'base', c.LC))); for (const s of ex) { L2([map(s * .05, .066, .006), map(s * .03, .052, .008)], lid * 1.6, lid * .5, css(T(M.red, 'base', c.LC))); L2([map(s * .066, -.01, .006), map(s * .058, -.05, .008)], lid * 1.5, lid * .4, css(T(M.red, 'base', c.LC))); const q = map(s * .012, -.034, .014); if (q) { ctx.fillStyle = css(T(M.mask, 'shadow', c.LC)); ctx.beginPath(); ctx.arc(q[0], q[1], .006 * H.hs * q[3], 0, TAU); ctx.fill(); } } }
    const gr = clamp((p.grin || 0) + .75), mw = .066, my = -.064, openH = .012 + .03 * gr + .02 * (p.mth || 0), up = [], lo = [];
    for (let i = 0; i <= 14; i++) { const u = -mw + 2 * mw * i / 14, k = u / mw; up.push(map(u, my + .028 * k * k - .004, .009)); lo.push(map(u, my - openH * Math.max(0, 1 - k * k * .85) + .022 * k * k - .004, .009)); }
    const mf = flatP(up.concat(lo.slice().reverse())); if (mf && vf > .08) { ctx.save(); pathFlat(ctx, mf); ctx.fillStyle = css([40, 14, 20]); ctx.fill(); ctx.clip();
      for (let i = 0; i < 13; i++) { const a = up[i], b = up[i + 1], a2 = lo[i], b2 = lo[i + 1]; if (!a || !b || !a2 || !b2) continue; const h1 = .38; fillFlat(ctx, [a[0], a[1], b[0], b[1], b[0] + (b2[0] - b[0]) * h1, b[1] + (b2[1] - b[1]) * h1, a[0] + (a2[0] - a[0]) * h1, a[1] + (a2[1] - a[1]) * h1], css([252, 250, 244])); fillFlat(ctx, [a2[0], a2[1], b2[0], b2[1], b2[0] + (b[0] - b2[0]) * h1, b2[1] + (b[1] - b2[1]) * h1, a2[0] + (a[0] - a2[0]) * h1, a2[1] + (a[1] - a2[1]) * h1], css([252, 250, 244])); inkLine(ctx, [[a[0], a[1]], [a[0] + (a2[0] - a[0]) * h1, a[1] + (a2[1] - a[1]) * h1]], lid * .6, lid * .2, 'rgba(60,40,44,.85)', 0, 0); }
      ctx.restore(); L2(up, lid * 1.8, lid * .6, ink, lid * .5); L2(lo, lid * 1.8, lid * .6, ink, lid * .5); }
  }
}

// ------------------------------------------------------------------ head group
const behindFn = (H) => (d) => H.vis(d.root) < .05;
function drawHairBehind(c, o) {
  const { sk, who, M } = c; if (who === 'A') return; const H = headFrame(c); if (!H.k || H.px < 6) return;
  const fr = frontness(c, sk.head, m3v(sk.Rhw, [0, 0, 1])), bh = behindFn(H);
  if (who === 'B') hairStrands(c, H, B_STRANDS, M.hair, .028, (d) => (bh(d) || (fr > 0 && Math.abs(d.th) > 90)), { sheet: fr > 0 });
  else hairStrands(c, H, C_MANE, M.mane, .03, (d) => bh(d) || fr > 0, { sheet: fr > 0 });
}
function drawHeadGroup(c, o) {
  const { ctx, sk, who, M } = c, H = headFrame(c); if (!H.k) return;
  const alb = who === 'A' ? M.hair : who === 'B' ? M.hair : M.crest;
  const sway = c.prev ? vsub(c.prev.head, sk.head) : [0, 0, 0], sl = vlen(sway), swv = sl > .25 ? vmul(sway, .25 / sl) : sway;
  if (H.px < 6) { const sp = skullPoly(H); if (sp) fillFlat(ctx, sp, css(T(M.skin, 'base', c.LC))); hairRear(c, H, alb); return; }
  const behind = (d) => H.vis(d.root) < .05, fr = frontness(c, sk.head, m3v(sk.Rhw, [0, 0, 1]));
  { const nb = vadd(sk.neck, m3v(sk.Rcw, [0, -.01 * c.S, 0])), nt = vadd(sk.head, m3v(sk.Rhw, [0, -.075 * H.hs, -.012 * H.hs])), A = P3(c, nb), B = P3(c, nt); if (A && B) { const poly = limbPoly(A[0], A[1], .043 * c.S * A[3], B[0], B[1], .037 * c.S * B[3], 1, .06, .5); shade(c, poly, M.skin, { m: .03 * c.S * A[3], lw: c.lw }); const sp0 = vadd(sk.head, m3v(sk.Rhw, [0, -.09 * H.hs, .0])), sq = P3(c, sp0); if (sq) { ctx.save(); clipPoly(ctx, poly); ctx.fillStyle = css(coreTone(M.skin, c.LC), .6); ctx.beginPath(); ctx.ellipse(sq[0], sq[1] + H.px * .05, H.px * .9, H.px * .34, 0, 0, TAU); ctx.fill(); ctx.restore(); } } }
  if (who === 'A') drawClumps(c, H, A_SPIKES.filter((s) => behind(s)), alb, swv);
  if (who === 'C') drawClumps(c, H, C_SPIKES.filter((s) => behind(s)), M.crest, swv, 1);
  if (who === 'A') hairRear(c, H, alb, -34, 1.0); else if (who === 'B') hairRear(c, H, alb, -52, 1.04); else hairRear(c, H, M.crest, -20, 1.08);
  const sp = skullPoly(H); if (!sp) return; const skin = who === 'C' ? M.mask : M.skin;
  // ears at eye level (near side only)
  for (const s of [-1, 1]) { const v = vdot(m3v(sk.Rhw, [s, 0, 0]), vnorm(vsub(c.cam.pos, sk.head))); if (v > .2 && who !== 'C') { const pts = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; const q = H.P([s * (.089 + .005 * Math.cos(a)), .004 + .026 * Math.sin(a), -.008 + .014 * Math.cos(a) * 1.05]); if (q) pts.push([q[0], q[1]]); } if (pts.length > 5) { const ep = smoothClosed(hull2(pts), 1); shade(c, ep, M.skin, { m: H.px * .12, lw: c.lw * .9 }); const in1 = H.P([s * .09, .012, -.004]), in2 = H.P([s * .09, -.006, -.012]), in3 = H.P([s * .09, -.016, -.002]); if (in1 && in2 && in3) inkLine(ctx, [in1, in2, in3].map((q) => [q[0], q[1]]), Math.max(.9, c.lw), .3, css(coreTone(M.skin, c.LC), .9), 0, 1); } } }
  shade(c, sp, skin, { m: H.px * .52, base: css(T(skin, who === 'C' ? 'lit' : 'base', c.LC)), lw: c.lw * 1.15, rim: .4 });
  ctx.save(); clipPoly(ctx, sp); drawFace(c, H, sk, o); ctx.restore();
    if (who === 'A') { hairShell(c, H, alb, 44, 14, -34, 1.03, .7); drawClumps(c, H, A_SPIKES.filter((s) => !behind(s)), alb, swv); }
  if (who === 'B') { hairShell(c, H, alb, 40, 4, -56, 1.055); hairStrands(c, H, B_STRANDS, alb, .028, (d) => !(behind(d) || (fr > 0 && Math.abs(d.th) > 90)), { sheet: false }); }
  if (who === 'C') { hairShell(c, H, M.crest, 56, 24, -26, 1.06); hairStrands(c, H, C_MANE, M.mane, .03, (d) => !(behind(d) || fr > 0), { sheet: false }); drawClumps(c, H, C_SPIKES.filter((s) => !behind(s)), M.crest, swv, 1); }
}
