// Character renderer v2: bezier body shapes over the solved 3D skeleton, tapered variable-width ink, hard cel shadow + core shadow + rim,
// real hands (3-segment fingers, knuckles, nails, palm lines), and a dilated actor layer that gives the heavy outer silhouette.
const WHITE_TONES = { warm: { shadow: [150, 126, 134], base: [222, 200, 182], lit: [248, 236, 216], high: [255, 249, 236] }, night: { shadow: [26, 34, 52], base: [112, 128, 142], lit: [164, 184, 196], high: [214, 234, 240] } };
const wt = (c) => Object.assign(c, { tones: WHITE_TONES });
const MAT = {
  A: { skin: [242, 194, 166], hair: [74, 52, 42], jacket: wt([238, 232, 224]), jacketDk: [70, 64, 84], tee: [34, 30, 38], pants: [60, 56, 70], shoe: [64, 60, 76], sole: wt([232, 226, 214]), stripe: wt([240, 236, 230]), collar: [92, 88, 106] },
  B: { skin: [240, 200, 176], hair: [30, 25, 32], shirt: [58, 52, 62], pants: [50, 46, 56], shoe: [52, 48, 58], pendant: [226, 178, 92] },
  C: { skin: [238, 204, 180], crest: [244, 190, 78], mane: [176, 104, 52], mask: wt([242, 240, 232]), haoriRed: [196, 48, 48], white: wt([240, 234, 224]), hakama: [176, 170, 178], sash: wt([244, 240, 230]), sandal: [90, 62, 48], red: [214, 46, 48] },
};
for (const w of ['A', 'B', 'C']) MAT[w].skin.isSkin = true;
const SKIN = { warm: { shadow: [176, 124, 110], base: [234, 196, 160], lit: [246, 220, 186], high: [255, 238, 210] }, night: { shadow: [24, 28, 46], base: [98, 94, 112], lit: [150, 150, 168], high: [198, 212, 224] } };
const rawTone = (alb, kind) => {
  if (alb && alb.tones) return cmix(alb.tones.warm[kind], alb.tones.night[kind], PAL.k);
  if (alb && alb.isSkin) return cmix(SKIN.warm[kind], SKIN.night[kind], PAL.k);
  return tone(alb, kind);
};
// strong coloured energy light lifts the BASE tone toward the tinted lit tone (cyan-lit jacket reads against black)
const T = (alb, kind, LC) => {
  const t = rawTone(alb, kind);
  if (LC.best > .15 && (kind === 'base' || kind === 'lit' || kind === 'high')) { // coloured key light: push the albedo toward the light colour, scaled by how bright the albedo is (dark cloth/hair stay dark)
    const lt = rawTone(alb, 'lit'), lum = (lt[0] * .3 + lt[1] * .59 + lt[2] * .11) / 255, tint = cmul(LC.rim, clamp(.18 + lum * 1.05, 0, 1) * (kind === 'high' ? 1 : .9));
    const tk = LC.tintK === undefined ? 1 : LC.tintK, lit = cadd(kind === 'base' ? lt : t, LC.add, kind === 'base' ? 1 : .6);
    return kind === 'base' ? cmix(t, cmix(lit, tint, clamp(LC.best * .5 * tk, 0, .62)), clamp(LC.best * (.1 + .78 * tk))) : cmix(lit, tint, clamp(LC.best * .3 * tk, 0, .5));
  }
  return t;
};
const coreTone = (alb, LC) => cmul(rawTone(alb, 'shadow'), .62);
function charLight(cenWorld) {
  const cam = RS.cam; let L = RS.keyL2 || (PAL.k < .5 ? [.56, -.83] : [-.35, -.94]), add = [0, 0, 0], rim = PAL.k < .5 ? [255, 224, 176] : [110, 230, 214], rimA = PAL.k < .5 ? .55 : .35, best = 0, tintK = 1;
  for (const l of RS.lights) {
    const sp = cam.project(l.p), cp = cam.project(cenWorld); if (!sp || !cp) continue;
    const dx = sp[0] - cp[0], dy = sp[1] - cp[1], d = Math.hypot(dx, dy) || 1, w = l.i / (1 + Math.pow(vdist(l.p, cenWorld) / l.r, 2));
    if (w > best) { best = w; L = [dx / d, dy / d]; rim = l.c; tintK = l.k === undefined ? 1 : l.k; }
    add = cadd(add, l.c, Math.min(w, 2.2) * .26 * (.3 + .7 * (l.k === undefined ? 1 : l.k)));
  }
  if (best > 0) rimA = clamp(.25 + best * .7, .3, .95);
  return { L, add, rim, rimA, best, tintK };
}
function capPoly(ax, ay, ra, bx, by, rb, n = 9) { const p = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; p.push([ax + Math.cos(a) * ra, ay + Math.sin(a) * ra], [bx + Math.cos(a) * rb, by + Math.sin(a) * rb]); } return hull2(p); }
function circPoly(x, y, r, n = 14) { return ellipsePts(x, y, r, r, 0, n); }
function strokePoly(ctx, pts, w, col, closed = false) { if (pts.length < 4) return; pathFlat(ctx, pts, closed); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }

function mkCtx(ctx, sk, who, prev, actor) {
  const cam = RS.cam, S = sk.S, cp = cam.project(sk.chest) || cam.project(sk.pelvis), k = cp ? cp[3] : 100;
  return { ctx, cam, sk, who, prev, actor, S, k, LC: charLight(sk.chest), lw: clamp(k * .0085, .8, 2.8), line: PAL.s.line, M: MAT[who] };
}
const P3 = (c, p) => c.cam.project(p);
const frontness = (c, p, fwdW) => -vdot(fwdW, vnorm(vsub(p, c.cam.pos)));
function ringPts(c, center, R, a, b, n = 10, y = 0) { const out = []; for (let i = 0; i < n; i++) { const t = i / n * TAU; const q = P3(c, vadd(center, m3v(R, [Math.cos(t) * a, y, Math.sin(t) * b]))); if (q) out.push([q[0], q[1]]); } return out; }
function hullRings(c, rings) { const pts = []; for (const r of rings) for (const p of ringPts(c, r.c, r.R, r.a * c.S, r.b * c.S, r.n || 10, r.y || 0)) pts.push(p); return pts.length >= 3 ? hull2(pts) : null; }

// ---- one cel-shaded organic shape: fill, hard shadow crescent, darker core shadow, rim light, tapered ink ring ----
function shade(c, poly, alb, o = {}) {
  const ctx = c.ctx, L = c.LC.L, m = o.m || 8;
  pathFlat(ctx, poly); ctx.fillStyle = o.base || css(T(alb, 'base', c.LC)); ctx.fill();
  crescent(ctx, poly, L[0] * m * .62, L[1] * m * .62, o.shade || css(T(alb, 'shadow', c.LC)));
  crescent(ctx, poly, L[0] * m * .26, L[1] * m * .26, css(coreTone(alb, c.LC), .7));
  if (c.LC.best > 0 || PAL.k < .5) { const hb = T(alb, 'base', c.LC), lumB = (hb[0] * .3 + hb[1] * .59 + hb[2] * .11) / 255, rk = .3 + .42 * clamp(1 - lumB * 2.6); crescent(ctx, poly, -L[0] * Math.max(1, m * .17), -L[1] * Math.max(1, m * .17), css(cadd(T(alb, 'high', c.LC), c.LC.rim, rk), clamp(c.LC.rimA * (o.rim === undefined ? 1 : o.rim) * (1 + .35 * clamp(1 - lumB * 2.6)), 0, 1))); }
  if (o.hatch && m > 10) { ctx.save(); clipPoly(ctx, poly); ctx.beginPath(); const bb = bbox(poly); ctx.rect(bb[0] - 30, bb[1] - 30, bb[2] - bb[0] + 60, bb[3] - bb[1] + 60); ctx.moveTo(poly[0] + L[0] * m * .62, poly[1] + L[1] * m * .62); for (let i = 2; i < poly.length; i += 2) ctx.lineTo(poly[i] + L[0] * m * .62, poly[i + 1] + L[1] * m * .62); ctx.closePath(); ctx.clip('evenodd'); hatchBox(ctx, bb, Math.atan2(L[1], L[0]) + 1.1, Math.max(3, m * .28), Math.max(.7, m * .05), css(coreTone(alb, c.LC), .55), 1, 7); ctx.restore(); }
  if (o.lw !== 0) inkRing(ctx, poly, (o.lw || c.lw) * .85, L, { k: 1.15 });
}

// ---- bezier limb: asymmetric muscle bulge (calf/forearm/bicep), round caps ----
function limbPoly(ax, ay, ra, bx, by, rb, side, bulge, at) {
  const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy); if (l < Math.abs(ra - rb) + 1.5) return circPoly(ra > rb ? ax : bx, ra > rb ? ay : by, Math.max(ra, rb), 12);
  const ux = dx / l, uy = dy / l, nx = -uy, ny = ux, N = 8, left = [], right = [];
  for (let i = 0; i <= N; i++) { const s = i / N, base = lerp(ra, rb, s), bump = Math.exp(-Math.pow((s - at) / .26, 2)) * bulge, wl = base * (1 + (side > 0 ? bump : bump * .25)), wr = base * (1 + (side < 0 ? bump : bump * .25)); const px = ax + dx * s, py = ay + dy * s; left.push(px + nx * wl, py + ny * wl); right.push(px - nx * wr, py - ny * wr); }
  const poly = left.slice(); const ang0 = Math.atan2(ny, nx);
  for (let i = 1; i < 6; i++) { const a = ang0 - i / 6 * Math.PI; poly.push(bx + Math.cos(a) * rb, by + Math.sin(a) * rb); }
  for (let i = N; i >= 0; i--) poly.push(right[i * 2], right[i * 2 + 1]);
  for (let i = 1; i < 6; i++) { const a = ang0 + Math.PI - i / 6 * Math.PI; poly.push(ax + Math.cos(a) * ra, ay + Math.sin(a) * ra); }
  return smoothClosed(poly, 1);
}
function limb(c, a3, b3, r0, r1, albedo, o = {}) {
  const A = P3(c, a3), B = P3(c, b3); if (!A || !B) return null;
  const ra = r0 * c.S * A[3], rb = r1 * c.S * B[3]; let side = 1;
  if (o.bdir) { const q = P3(c, vadd(a3, vmul(o.bdir, .25))); if (q) { const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1; side = ((q[0] - A[0]) * (-dy / l) + (q[1] - A[1]) * (dx / l)) >= 0 ? 1 : -1; } }
  const poly = limbPoly(A[0], A[1], ra, B[0], B[1], rb, side, o.bulge === undefined ? .13 : o.bulge, o.bat === undefined ? .4 : o.bat), mean = (ra + rb) / 2;
  if (c.prev && o.prevA && o.prevB) { const pa = P3(c, o.prevA), pb = P3(c, o.prevB); if (pa && pb) { const dd = Math.hypot(pa[0] - A[0], pa[1] - A[1]) + Math.hypot(pb[0] - B[0], pb[1] - B[1]); if (dd > 36) { const pp = limbPoly(pa[0], pa[1], r0 * c.S * pa[3], pb[0], pb[1], r1 * c.S * pb[3], side, .1, .4), pts = []; for (const q of [poly, pp]) for (let i = 0; i < q.length; i += 2) pts.push([q[i], q[i + 1]]); const sm = hull2(pts); pathFlat(c.ctx, sm); c.ctx.fillStyle = css(T(albedo, 'lit', c.LC), .85); c.ctx.fill(); inkRing(c.ctx, sm, c.lw * .6, c.LC.L, { k: .8 }); } } }
  shade(c, poly, albedo, { m: mean * .95, base: o.base, shade: o.shade, hatch: o.hatch });
  // flexion folds (cloth wrinkles) across the limb near the joint
  if (o.fold) { const f = o.fold, dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, nx = -uy, ny = ux, s0 = f.at === undefined ? .86 : f.at; const col = css(coreTone(albedo, c.LC), .85);
    for (let i = 0; i < (f.n || 3); i++) { const s = s0 + (i - 1) * .07 * (s0 > .5 ? -1 : 1), px = A[0] + dx * s, py = A[1] + dy * s, w = lerp(ra, rb, s) * (.9 - i * .15), bow = (i % 2 ? -1 : 1) * w * .25 * f.amt; inkLine(c.ctx, [[px - nx * w, py - ny * w], [px + ux * bow, py + uy * bow], [px + nx * w * .8, py + ny * w * .8]], Math.max(.6, mean * .05), .3, col, 0, 1); } }
  return { poly, A, B, mean };
}
const bendAmt = (a, b, cc) => { const u = vnorm(vsub(b, a)), v = vnorm(vsub(cc, b)); return clamp(1 - vdot(u, v)); };

// ---------------------------------------------------------------- hands: 3-segment fingers with knuckle bumps, nails, palm lines
const HAND_PRESETS = [
  { c: [[1.25, 1.65, 1.1], [1.3, 1.7, 1.1], [1.35, 1.75, 1.15], [1.4, 1.8, 1.2]], sp: [0, 0, 0, 0], th: { ab: -.55, f1: .9, f2: .7 } },      // 0 fist
  { c: [[.3, .4, .25], [.38, .5, .3], [.46, .6, .35], [.55, .7, .4]], sp: [.05, 0, -.04, -.1], th: { ab: .25, f1: .3, f2: .25 } },          // 1 relaxed
  { c: [[.08, .12, .06], [.04, .08, .04], [.06, .1, .06], [.1, .14, .08]], sp: [.16, .04, -.06, -.2], th: { ab: .7, f1: .15, f2: .1 } },    // 2 open reach
  { c: [[.55, .95, .75], [.6, 1.0, .8], [.65, 1.05, .8], [.7, 1.1, .85]], sp: [.22, .07, -.09, -.26], th: { ab: .5, f1: .6, f2: .5 } },    // 3 claw
  { c: [[0, 0, 0], [1.3, 1.7, 1.1], [1.35, 1.75, 1.15], [1.4, 1.8, 1.2]], sp: [0, 0, 0, 0], th: { ab: .45, f1: .1, f2: .05 } },            // 4 point / finger-gun
  { c: [[0, .05, 0], [0, .04, 0], [0, .05, 0], [0, .06, 0]], sp: [0, 0, 0, 0], th: { ab: -.15, f1: .5, f2: .3 } },                         // 5 knife-hand / prayer
];
function handParams(g, hs) {
  const idx = hs >= 0 ? hs : clamp(g) * 2, i0 = Math.floor(clamp(idx, 0, 4.999)), i1 = Math.min(5, i0 + 1), u = clamp(idx - i0), A = HAND_PRESETS[i0], B = HAND_PRESETS[i1];
  return { c: A.c.map((f, i) => f.map((v, j) => lerp(v, B.c[i][j], u))), sp: A.sp.map((v, i) => lerp(v, B.sp[i], u)), th: { ab: lerp(A.th.ab, B.th.ab, u), f1: lerp(A.th.f1, B.th.f1, u), f2: lerp(A.th.f2, B.th.f2, u) } };
}
function chainPoly(q0, rr0) { // q: screen nodes, rr: px radii -> smooth polygon (nodes are upsampled with Catmull-Rom so fingers curve, not facet)
  const q = [], rr = [], n0 = q0.length;
  for (let i = 0; i < n0 - 1; i++) { const p0 = q0[Math.max(0, i - 1)], p1 = q0[i], p2 = q0[i + 1], p3 = q0[Math.min(n0 - 1, i + 2)]; for (let k = 0; k < 4; k++) { const t = k / 4, t2 = t * t, t3 = t2 * t; q.push([.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), .5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); rr.push(lerp(rr0[i], rr0[i + 1], t) * (1 + .09 * Math.sin(Math.PI * t) * (i < n0 - 2 ? 1 : 0))); } }
  q.push(q0[n0 - 1]); rr.push(rr0[n0 - 1]);
  const n = q.length, L = [], R = [];
  for (let i = 0; i < n; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; L.push(q[i][0] - dy * rr[i], q[i][1] + dx * rr[i]); R.push(q[i][0] + dy * rr[i], q[i][1] - dx * rr[i]); }
  const p = L.slice(), e = q[n - 1], pr = q[n - 2], ang = Math.atan2(e[1] - pr[1], e[0] - pr[0]);
  for (let i = 1; i < 8; i++) { const a = ang + Math.PI / 2 - i / 8 * Math.PI; p.push(e[0] + Math.cos(a) * rr[n - 1], e[1] + Math.sin(a) * rr[n - 1]); }
  for (let i = n - 1; i >= 0; i--) p.push(R[i * 2], R[i * 2 + 1]);
  return smoothClosed(p, 1);
}
function drawHand(c, side, scaleK = 1, tint) {
  const sk = c.sk, S = c.S * scaleK * (sk.spec.handS || 1) * 1.34, hf = side < 0 ? sk.handL : sk.handR, W0 = side < 0 ? sk.wrL : sk.wrR, pose = sk.pose;
  const g = side < 0 ? pose.gL : pose.gR, hs = side < 0 ? (pose.hsL === undefined ? -1 : pose.hsL) : (pose.hsR === undefined ? -1 : pose.hsR);
  const f = hf.dir, n = hf.n, t = hf.thumb, alb = tint || c.M.skin, hp = handParams(g, hs); if (c.cam.depth(W0) < .1) return;
  const Pw = (a, b, cn) => vadd(vadd(vmul(f, a * S), vmul(t, b * S)), vadd(vmul(n, cn * S), W0));
  const toCam = vnorm(vsub(c.cam.pos, W0)), facing = vdot(n, toCam); const shapes = [];
  const rpx = (r, q) => r * S * q[3];
  // palm (rounded) + thenar pad
  const pp = []; for (const [a, b, cn] of [[0, -.034, -.008], [.004, .036, -.008], [.092, .044, -.008], [.094, -.04, -.008], [0, -.034, .012], [.004, .036, .012], [.092, .044, .012], [.094, -.04, .012], [.026, .05, .006], [.05, .054, .004]]) { const q = P3(c, Pw(a, b, cn)); if (q) pp.push([q[0], q[1]]); }
  const palm = pp.length > 4 ? smoothClosed(hull2(pp), 1) : null; const palmZ = c.cam.depth(Pw(.05, 0, 0));
  if (palm) shapes.push({ poly: palm, z: palmZ + .003, palm: true });
  // fingers
  const FB = [.030, .011, -.009, -.030], FL = [[.047, .029, .023], [.052, .032, .024], [.047, .029, .022], [.037, .023, .02]], FR = [[.0112, .0097, .0085, .0073], [.0118, .0102, .0089, .0077], [.0112, .0097, .0085, .0073], [.0097, .0083, .0073, .0063]];
  const nails = [];
  for (let i = 0; i < 4; i++) {
    let p = Pw(.09, FB[i], .002), th = 0; const nodes = [p], dirs = [];
    for (let j = 0; j < 3; j++) { th += hp.c[i][j]; let d = vadd(vadd(vmul(f, Math.cos(th)), vmul(n, Math.sin(th))), vmul(t, hp.sp[i] * Math.cos(th) * (j === 0 ? 1 : .5))); d = vnorm(d); dirs.push(d); p = vmad(p, d, FL[i][j] * S); nodes.push(p); }
    const q = nodes.map((p3) => P3(c, p3)); if (q.some((v) => !v)) continue;
    const rr = FR[i].map((r, j) => r * S * q[j][3] * (j === 0 ? 1.1 : j === 1 ? 1.06 : 1));
    shapes.push({ poly: chainPoly(q.map((v) => [v[0], v[1]]), rr), z: c.cam.depth(nodes[2]) + i * .0004, finger: i });
    const dn = dirs[2], backN = vnorm(vsub(vmul(f, Math.sin(th)), vmul(n, Math.cos(th)))); // back-of-finger normal
    if (vdot(backN, toCam) > .05) nails.push({ q3: nodes[3], d: dn, i, back: backN });
  }
  // thumb
  { const base = Pw(.028, .032, .004), ph = .5 + hp.th.ab, d0 = vnorm(vadd(vmul(f, Math.cos(ph)), vmul(t, Math.sin(ph)))); const d1 = vnorm(vadd(vmul(d0, Math.cos(hp.th.f1)), vmul(n, Math.sin(hp.th.f1)))), d2 = vnorm(vadd(vmul(d1, Math.cos(hp.th.f2)), vmul(n, Math.sin(hp.th.f2))));
    const p1 = vmad(base, d0, .035 * S), p2 = vmad(p1, d1, .03 * S), p3 = vmad(p2, d2, .025 * S); const nodes = [base, p1, p2, p3], q = nodes.map((p) => P3(c, p));
    if (q.every(Boolean)) shapes.push({ poly: chainPoly(q.map((v) => [v[0], v[1]]), [.0128, .0113, .0098, .0086].map((r, j) => r * S * q[j][3])), z: c.cam.depth(p1) - .001, thumb: true }); }
  shapes.sort((a, b) => b.z - a.z);
  const lwH = Math.max(.7, c.lw * .75), m = Math.max(4, .014 * S * (P3(c, W0) || [0, 0, 0, 100])[3] * 1.6);
  for (const sh of shapes) { const lit = sh.palm && facing > 0 ? css(cmix(T(alb, 'base', c.LC), T(alb, 'lit', c.LC), .45)) : css(T(alb, 'base', c.LC)); shade(c, sh.poly, alb, { m: sh.palm ? m * 1.3 : m, base: lit, lw: lwH }); }
  // nails
  for (const nl of nails) { const a = P3(c, vmad(nl.q3, nl.back, .004 * S)), b = P3(c, vmad(vmad(nl.q3, nl.back, .004 * S), nl.d, -.011 * S)); if (!a || !b) continue; const w = .0072 * S * a[3]; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; const poly = [a[0] - dy / l * w, a[1] + dx / l * w, b[0] - dy / l * w * .9, b[1] + dx / l * w * .9, b[0] + dy / l * w * .9, b[1] - dx / l * w * .9, a[0] + dy / l * w, a[1] - dx / l * w]; pathFlat(c.ctx, smoothClosed(poly, 1)); c.ctx.fillStyle = css(cmix(T(alb, 'lit', c.LC), [255, 235, 230], .45)); c.ctx.fill(); inkRing(c.ctx, smoothClosed(poly, 1), Math.max(.5, lwH * .5), c.LC.L, { k: .6 }); }
  // palm lines / knuckle marks
  if (facing > .15) { for (const ln of [[[.03, .028, .012], [.0, .05, .012], [-.0, .02 + .03, .012]], [[.045, .012, .012], [.02, .0, .012], [.0, .018, .012]], [[.07, -.01, .012], [.05, -.02, .012], [.035, -.034, .012]]]) { const q = ln.map(([a, b, cn]) => P3(c, Pw(.09 - a * 1.6, b, cn))); if (q.every(Boolean)) inkLine(c.ctx, q.map((v) => [v[0], v[1]]), Math.max(.7, lwH * .8), .3, css(coreTone(alb, c.LC), .8), 0, 1); } }
  else if (facing < -.1 && (hs >= 0 ? hs < .6 : g < .3)) { for (const off of FB) { const q = P3(c, Pw(.097, off, .016)); if (q) { c.ctx.strokeStyle = css(coreTone(alb, c.LC), .8); c.ctx.lineWidth = Math.max(.8, lwH * .7); c.ctx.beginPath(); c.ctx.arc(q[0], q[1], .0062 * S * q[3], Math.PI * .1, Math.PI * .9); c.ctx.stroke(); } } }
}

// ---------------------------------------------------------------- shoes
function drawShoe(c, side, foot, an, albedo, solecol, high = true, big = 1) {
  const S = c.S * big, fw = foot.fwd, up = foot.up, lat = vnorm(vcross(up, fw));
  const pt = (a, b, h) => vadd(vadd(vmul(fw, a * S), vmul(lat, b * S)), vadd(vmul(up, h * S), an));
  const pts = [];
  for (const [a, h] of [[-.078, -.062], [-.074, .02], [.175, -.066], [.14, -.01], [.1, .02], [.02, .08 * (high ? 1 : .35)], [-.05, .07 * (high ? 1 : .5)]]) for (const b of [-.043, .043]) { const q = P3(c, pt(a, b, h)); if (q) pts.push([q[0], q[1]]); }
  if (pts.length < 4) return; const poly = smoothClosed(hull2(pts), 1), A = P3(c, an); const m = .05 * S * (A ? A[3] : 100);
  shade(c, poly, albedo, { m: m * 1.1 });
  if (solecol) { const q = [pt(-.078, 0, -.064), pt(.175, 0, -.068), pt(.165, 0, -.04), pt(-.074, 0, -.034)].map((p) => P3(c, p)); if (q.every(Boolean)) { const sp = smoothClosed(q.flatMap((v) => [v[0], v[1]]), 1); pathFlat(c.ctx, sp); c.ctx.fillStyle = css(T(solecol, 'lit', c.LC)); c.ctx.fill(); inkRing(c.ctx, sp, c.lw * .5, c.LC.L, { k: .6 }); } }
  if (high && solecol) for (let i = 0; i < 3; i++) { const a = P3(c, pt(.02 + i * .03, -.04, .062 - i * .004)), b = P3(c, pt(.02 + i * .03, .04, .062 - i * .004)); if (a && b) inkLine(c.ctx, [[a[0], a[1]], [b[0], b[1]]], Math.max(.7, c.lw * .8), .5, css(T(solecol, 'lit', c.LC), .9), 0, 0); }
}

// ---------------------------------------------------------------- actor drawing (queued into the painter scene)
function queueActor(sc, actor, t, o = {}) {
  const cam = sc.cam, sk = actor.skel(t), z = cam.depth(sk.pelvis); if (z < -1 || (z > 160 && !o.far)) return;
  const prev = o.smear === false ? null : actor.skel(Math.max(0, t - 1 / 24));
  if (o.shadow !== false) queueShadow(sc, sk);
  sc.add(z + (o.zBias || 0), (ctx) => drawActorNow(ctx, actor, sk, prev, o));
}
let _AL = null, _AS = null;
function actorLayers() { if (!_AL) { _AL = document.createElement('canvas'); _AL.width = W; _AL.height = H; _AS = document.createElement('canvas'); _AS.width = W; _AS.height = H; } return [_AL, _AS]; }
function drawActorNow(ctx, actor, sk, prev, o) {
  const who = actor.id, c0 = mkCtx(ctx, sk, who, prev, actor);
  if (c0.k < 14) return drawTiny(c0);
  const jp = [sk.head, sk.chest, sk.pelvis, sk.shL, sk.shR, sk.elL, sk.elR, sk.wrL, sk.wrR, sk.knL, sk.knR, sk.anL, sk.anR, sk.footL.toe, sk.footR.toe].map((p) => P3(c0, p)).filter(Boolean);
  let bx = 0, by = 0, bw = W, bh = H;
  if (jp.length >= 8) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of jp) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } const pad = .62 * c0.S * c0.k + 36; x0 = Math.max(0, Math.floor(x0 - pad)); y0 = Math.max(0, Math.floor(y0 - pad)); x1 = Math.min(W, Math.ceil(x1 + pad)); y1 = Math.min(H, Math.ceil(y1 + pad)); bx = x0; by = y0; bw = Math.max(2, x1 - x0); bh = Math.max(2, y1 - y0); }
  const [LY, SY] = actorLayers(), lc = LY.getContext('2d'); lc.setTransform(1, 0, 0, 1, 0, 0); lc.globalCompositeOperation = 'source-over'; lc.globalAlpha = 1; lc.clearRect(bx, by, bw, bh);
  lc.save(); lc.beginPath(); lc.rect(bx, by, bw, bh); lc.clip();
  const c = mkCtx(lc, sk, who, prev, actor), M = c.M, D = (p) => c.cam.depth(p), parts = [], add = (z, fn) => parts.push({ z, fn });
  const legCol = who === 'C' ? M.hakama : M.pants;
  for (const side of [-1, 1]) {
    const hip = side < 0 ? sk.hipJL : sk.hipJR, kn = side < 0 ? sk.knL : sk.knR, an = side < 0 ? sk.anL : sk.anR, ft = side < 0 ? sk.footL : sk.footR;
    const ph = prev && (side < 0 ? [prev.hipJL, prev.knL, prev.anL] : [prev.hipJR, prev.knR, prev.anR]); const wide = who === 'C' ? 1.55 : who === 'B' ? .88 : 1;
    const fwdW = m3v(sk.Rpw, [0, 0, 1]);
    add(D(kn) - .02, () => { if (who === 'C') pleats(c, hip, kn, .1 * wide, .072 * wide); limb(c, hip, kn, .1 * wide, .072 * wide, legCol, { prevA: ph && ph[0], prevB: ph && ph[1], bdir: fwdW, bulge: .1, bat: .35, fold: who === 'C' ? null : { at: .88, amt: bendAmt(hip, kn, an), n: 3 } }); });
    add(D(an) - .04, () => { limb(c, kn, an, .07 * wide, who === 'C' ? .09 : .05, legCol, { prevA: ph && ph[1], prevB: ph && ph[2], bdir: vmul(fwdW, -1), bulge: .2, bat: .3 }); if (who === 'C') drawShoe(c, side, ft, an, M.sandal, null, false, .9); else drawShoe(c, side, ft, an, M.shoe, who === 'A' ? M.sole : null, true, who === 'B' ? 1.16 : 1.12); });
  }
  add(D(sk.chest) + .1, () => drawTorso(c));
  for (const side of [-1, 1]) {
    const sh = side < 0 ? sk.shL : sk.shR, el = side < 0 ? sk.elL : sk.elR, wr = side < 0 ? sk.wrL : sk.wrR, ps = prev && (side < 0 ? [prev.shL, prev.elL, prev.wrL] : [prev.shR, prev.elR, prev.wrR]);
    const sleeve = who === 'A' ? M.jacketDk : who === 'B' ? M.shirt : M.haoriRed, sz = who === 'B' ? 1.0 : who === 'C' ? 1.45 : 1.02, out = m3v(sk.Rcw, [side, 0, 0]);
    add(D(el) - .02, () => { limb(c, sh, el, .065 * sz, .051 * sz, sleeve, { prevA: ps && ps[0], prevB: ps && ps[1], bdir: out, bulge: .12, bat: .35, fold: { at: .9, amt: bendAmt(sh, el, wr), n: 3 } }); if (who === 'A') stripes(c, sh, el, .065); });
    add(D(wr) - .03, () => { limb(c, el, wr, .051 * sz, who === 'C' ? .072 : .039 * sz, sleeve, { prevA: ps && ps[1], prevB: ps && ps[2], bdir: vmul(out, -1), bulge: .18, bat: .22 }); if (who === 'A') stripes(c, el, wr, .051); if (who === 'C') cuff(c, el, wr); if (who === 'B') cuffFlow(c, el, wr, prev && (side < 0 ? prev.wrL : prev.wrR)); drawHand(c, side, who === 'C' ? .95 : 1); });
  }
  if (who !== 'A') add(D(sk.chest) + .3, () => drawHairBehind(c, o));
  add(Math.min(D(sk.head), D(sk.chest)) - .15, () => drawHeadGroup(c, o));
  parts.sort((a, b) => b.z - a.z); for (const p of parts) p.fn();
  if (o.flat) { lc.globalCompositeOperation = 'source-in'; lc.fillStyle = css(o.flat); lc.fillRect(bx, by, bw, bh); lc.globalCompositeOperation = 'source-over'; }
  lc.restore();
  // heavy outer silhouette: dilate the whole actor's alpha (thicker on the shadow side), then the actor on top
  if (!o.noOutline) {
    const sc2 = SY.getContext('2d'); sc2.setTransform(1, 0, 0, 1, 0, 0); sc2.globalCompositeOperation = 'source-over'; sc2.clearRect(bx, by, bw, bh); sc2.drawImage(LY, bx, by, bw, bh, bx, by, bw, bh);
    sc2.globalCompositeOperation = 'source-in'; sc2.fillStyle = PAL.s.line; sc2.fillRect(bx, by, bw, bh); sc2.globalCompositeOperation = 'source-over';
    const R = clamp(c.k * .0155, 1.8, 8), L = c.LC.L, N = RS.q >= 2 ? 10 : RS.q >= 1 ? 6 : 4;
    for (let i = 0; i < N; i++) { const a = i / N * TAU, dx = Math.cos(a), dy = Math.sin(a), sh = Math.max(0, -(dx * L[0] + dy * L[1])), r = R * (.7 + .85 * sh); ctx.drawImage(SY, bx, by, bw, bh, bx + dx * r, by + dy * r, bw, bh); }
  }
  ctx.drawImage(LY, bx, by, bw, bh, bx, by, bw, bh);
}
function stripes(c, a, b, r) {
  const A = P3(c, a), B = P3(c, b); if (!A || !B) return; const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, rr = r * c.S * (A[3] + B[3]) / 2, col = css(T(c.M.stripe, 'lit', c.LC), .96);
  for (const o of [-.36, 0, .36]) inkLine(c.ctx, [[A[0] + nx * rr * o + dx * .1, A[1] + ny * rr * o + dy * .1], [(A[0] + B[0]) / 2 + nx * rr * o * .95, (A[1] + B[1]) / 2 + ny * rr * o * .95], [B[0] + nx * rr * o * .8 - dx * .08, B[1] + ny * rr * o * .8 - dy * .08]], Math.max(1, rr * .1), Math.max(.6, rr * .07), col, 0, 1);
}
function cuff(c, el, wr) { const A = P3(c, el), B = P3(c, wr); if (!A || !B) return; const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, r = .075 * c.S * B[3], ux = dx / l, uy = dy / l; inkLine(c.ctx, [[B[0] - ux * r * .2 - uy * r, B[1] - uy * r * .2 + ux * r], [B[0] - ux * r * .25, B[1] - uy * r * .25], [B[0] - ux * r * .2 + uy * r, B[1] - uy * r * .2 - ux * r]], Math.max(2, r * .34), Math.max(2, r * .3), css(T(c.M.white, 'lit', c.LC)), 0, 1); }
// loose black sleeve cuff that trails the wrist (flowing cloth)
function cuffFlow(c, el, wr, prevWr) {
  const A = P3(c, el), B = P3(c, wr); if (!A || !B || !prevWr) return; const P = P3(c, prevWr); if (!P) return; const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, r = .052 * c.S * B[3], tx = (P[0] - B[0]) * 1.4, ty = (P[1] - B[1]) * 1.4;
  const tl = Math.min(Math.hypot(tx, ty), r * 3.2), tl2 = Math.hypot(tx, ty) || 1, ex = B[0] + tx / tl2 * tl, ey = B[1] + ty / tl2 * tl;
  const poly = smoothClosed([B[0] + nx * r, B[1] + ny * r, ex + nx * r * .5, ey + ny * r * .5, ex - nx * r * .2, ey - ny * r * .2, B[0] - nx * r, B[1] - ny * r], 1); shade(c, poly, c.M.shirt, { m: r * .6, lw: c.lw * .8 });
}
function glowHands() { /* additive glow handled by FX layer */ }
function drawTiny(c) { // LOD: very small figures are a few flat shapes
  const { ctx, sk, who } = c; const pts = [sk.head, sk.chest, sk.pelvis, sk.anL, sk.anR, sk.wrL, sk.wrR, sk.shL, sk.shR].map((p) => P3(c, p)); if (pts.some((q) => !q)) return;
  const col = who === 'A' ? c.M.jacket : who === 'B' ? c.M.shirt : c.M.haoriRed, ink = PAL.s.line;
  const lim = (a, b, r, alb) => { const poly = capPoly(a[0], a[1], r * a[3], b[0], b[1], r * b[3], 5); fillFlat(ctx, poly, css(T(alb, 'base', c.LC))); };
  const alb2 = who === 'C' ? c.M.hakama : c.M.pants;
  lim(P3(c, sk.hipJL), pts[3], .07 * c.S, alb2); lim(P3(c, sk.hipJR), pts[4], .07 * c.S, alb2); lim(pts[7], pts[5], .05 * c.S, who === 'A' ? c.M.jacketDk : col); lim(pts[8], pts[6], .05 * c.S, who === 'A' ? c.M.jacketDk : col);
  const tor = capPoly(pts[1][0], pts[1][1], .14 * c.S * pts[1][3], pts[2][0], pts[2][1], .12 * c.S * pts[2][3], 6); fillFlat(ctx, tor, css(T(col, 'lit', c.LC)));
  const hd = circPoly(pts[0][0], pts[0][1], .11 * c.S * (sk.spec.headS || 1) * pts[0][3], 8); fillFlat(ctx, hd, css(T(c.M.skin, 'base', c.LC)));
  const hr = circPoly(pts[0][0], pts[0][1] - .02 * pts[0][3], .12 * c.S * (sk.spec.headS || 1) * pts[0][3], 8); fillFlat(ctx, hr, css(T(c.M.hair || c.M.crest, 'base', c.LC), .95));
  ctx.strokeStyle = ink; ctx.lineWidth = Math.max(.8, c.k * .012); for (const poly of [tor, hd]) { pathFlat(ctx, poly); ctx.stroke(); }
}
