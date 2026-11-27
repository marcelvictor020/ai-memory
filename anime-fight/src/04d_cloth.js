// Garments: non-convex torso silhouette, jacket / shirt / haori details, procedural folds from torso twist & bend, hem flow (delay line).
function torsoSil(c, rings) {
  const proj = rings.map((r) => ringPts(c, r.c, r.R, r.a * c.S, r.b * c.S, 12, r.y || 0));
  if (proj.some((p) => p.length < 6)) return null;
  const cen = (p) => { let x = 0, y = 0; for (const q of p) { x += q[0]; y += q[1]; } return [x / p.length, y / p.length]; };
  const c0 = cen(proj[0]), c1 = cen(proj[proj.length - 1]); let ux = c1[0] - c0[0], uy = c1[1] - c0[1]; const l = Math.hypot(ux, uy); if (l < 3) return null; ux /= l; uy /= l; const nx = -uy, ny = ux;
  const left = [], right = [];
  for (const p of proj) { const cc = cen(p); let mn = 1e9, mx = -1e9, pl = null, pr = null; for (const q of p) { const d = (q[0] - cc[0]) * nx + (q[1] - cc[1]) * ny; if (d < mn) { mn = d; pl = q; } if (d > mx) { mx = d; pr = q; } } left.push(pl); right.push(pr); }
  const arc = (p, sgn) => { const cc = cen(p); return p.filter((q) => sgn * ((q[0] - cc[0]) * ux + (q[1] - cc[1]) * uy) <= 0).sort((a, b) => ((a[0] - cc[0]) * nx + (a[1] - cc[1]) * ny) - ((b[0] - cc[0]) * nx + (b[1] - cc[1]) * ny)); };
  const top = arc(proj[0], 1), bot = arc(proj[proj.length - 1], -1).reverse();
  const poly = []; for (const q of top) poly.push(q[0], q[1]); for (const q of right) poly.push(q[0], q[1]); for (const q of bot) poly.push(q[0], q[1]); for (let i = left.length - 1; i >= 0; i--) poly.push(left[i][0], left[i][1]);
  return poly.length >= 8 ? smoothClosed(poly, 2) : null;
}
function foldLines(c, FP_, y0, n, amt, col, w) {
  for (let i = 0; i < n; i++) { const y = y0 - i * .055, pts = []; for (let j = 0; j < 5; j++) { const x = -.14 + j * .07; const q = FP_(x, y + Math.sin(j * 1.3 + i * 1.7) * .013 * amt - Math.abs(x) * .03 * amt, .118); if (q) pts.push([q[0], q[1]]); } if (pts.length > 2) inkLine(c.ctx, pts, w, w * .2, col, w * .35, 1); }
}
function drawTorso(c) {
  const { sk, who, M, ctx, S } = c, pose = sk.pose;
  const lag = c.prev ? vsub(c.prev.pelvis, sk.pelvis) : [0, 0, 0], ll = vlen(lag), lagv = ll > .3 ? vmul(lag, .3 / ll) : lag;
  const hemC = vadd(vadd(sk.pelvis, m3v(sk.Rpw, [0, -.085 * S, 0])), vmul(lagv, 1.1));
  const jk = who === 'A' ? 1.05 : who === 'B' ? .98 : 1.12, depth = who === 'C' ? 1.2 : 1;
  const alb = who === 'A' ? M.jacket : who === 'B' ? M.shirt : M.haoriRed;
  const rings = [
    { c: sk.shLine, R: sk.Rcw, a: .205 * jk * (who === 'B' ? .93 : 1), b: .092 * depth }, { c: sk.chest, R: sk.Rcw, a: .19 * jk * (who === 'B' ? .93 : 1), b: .118 * depth },
    { c: sk.waist, R: sk.Rcw, a: .152 * jk * (who === 'B' ? .96 : 1), b: .105 * depth }, { c: sk.pelvis, R: sk.Rpw, a: .172 * jk, b: .115 * depth }, { c: hemC, R: sk.Rpw, a: (who === 'C' ? .22 : .19) * jk, b: .125 * depth },
  ];
  const poly = torsoSil(c, rings) || hullRings(c, rings); if (!poly) return;
  const cp = P3(c, sk.chest) || [0, 0, 0, 100], m = .21 * S * cp[3];
  shade(c, poly, alb, { m, hatch: m > 14, lw: c.lw * 1.05 });
  const fwd = m3v(sk.Rcw, [0, 0, 1]), fr = frontness(c, sk.chest, fwd), zs = fr >= 0 ? 1 : -1;
  const FP_ = (x, y, z) => P3(c, vadd(sk.chest, m3v(sk.Rcw, [x * S, y * S, z * S * zs])));
  const amt = clamp(Math.abs(pose.sp[0]) * 1.4 + Math.abs(pose.sp[1]) * 1.2 + Math.abs(pose.sp[2]) * 1.3 + .15), foldCol = css(coreTone(alb, c.LC), .85);
  ctx.save(); clipPoly(ctx, poly);
  if (who === 'A') {
    if (fr > .04) {
      const q = [FP_(-.04, .17, .1), FP_(.04, .17, .1), FP_(.074, .02, .118), FP_(.06, -.2, .118), FP_(-.06, -.2, .118), FP_(-.074, .02, .118)];
      if (q.every(Boolean)) { const tp = smoothClosed(q.flatMap((v) => [v[0], v[1]]), 1); shade(c, tp, M.tee, { m: m * .5, lw: c.lw * .9 }); const ls = (a, b, cc) => [a, b, cc].map((v) => [v[0], v[1]]); inkLine(ctx, ls(q[0], q[5], q[4]), c.lw * 1.5, c.lw * .5, c.line, 0, 1); inkLine(ctx, ls(q[1], q[2], q[3]), c.lw * 1.5, c.lw * .5, c.line, 0, 1); }
    } else if (fr < -.04) { const a = FP_(0, .17, -.11), b = FP_(0, -.2, -.12); if (a && b) inkLine(ctx, [[a[0], a[1]], [b[0], b[1]]], c.lw * 1.2, c.lw * .5, foldCol, 0, 0); const y1 = FP_(-.15, .1, -.1), y2 = FP_(0, .06, -.115), y3 = FP_(.15, .1, -.1); if (y1 && y2 && y3) inkLine(ctx, [y1, y2, y3].map((v) => [v[0], v[1]]), c.lw * 1.1, c.lw * .4, foldCol, 0, 1); }
    foldLines(c, FP_, -.04, 2, amt, css(coreTone(alb, c.LC), .55), c.lw * .9);
    const band = hullRings(c, [{ c: hemC, R: sk.Rpw, a: .19 * jk, b: .126, y: 0 }, { c: vadd(hemC, m3v(sk.Rpw, [0, .05 * S, 0])), R: sk.Rpw, a: .186 * jk, b: .124, y: 0 }]); if (band) shade(c, smoothClosed(band, 1), M.collar, { m: m * .3, lw: c.lw * .8 });
  } else if (who === 'B') {
    if (fr > .04) { const q = [FP_(-.048, .19, .1), FP_(.048, .19, .1), FP_(0, .085, .118)]; if (q.every(Boolean)) shade(c, q.flatMap((v) => [v[0], v[1]]), M.skin, { m: m * .3, lw: c.lw * .9 }); const pd = FP_(0, .06, .125); if (pd) { const r = .011 * S * pd[3]; ctx.fillStyle = css(T(M.pendant, 'high', c.LC)); pathFlat(ctx, [pd[0], pd[1] - r * 1.5, pd[0] + r * .8, pd[1], pd[0], pd[1] + r * 1.8, pd[0] - r * .8, pd[1]]); ctx.fill(); inkRing(ctx, [pd[0], pd[1] - r * 1.5, pd[0] + r * .8, pd[1], pd[0], pd[1] + r * 1.8, pd[0] - r * .8, pd[1]], c.lw * .6, c.LC.L, { k: .5 }); const ch = FP_(0, .17, .108); if (ch) inkLine(ctx, [[pd[0], pd[1] - r * 1.5], [(pd[0] + ch[0]) / 2 - r * 2, (pd[1] + ch[1]) / 2], [ch[0], ch[1]]], Math.max(.6, c.lw * .5), .3, css(T(M.pendant, 'base', c.LC), .9), 0, 1); } }
    foldLines(c, FP_, .08, 3, amt * 1.2, css(coreTone(alb, c.LC), .6), c.lw * 1.0);
    for (let i = 0; i < 2; i++) { const a = FP_(-.16 + i * .06, .17, .112), b = FP_(.06 + i * .08, -.08, .12); if (a && b) inkLine(ctx, [[a[0], a[1]], [(a[0] + b[0]) / 2 + 4, (a[1] + b[1]) / 2 - 2], [b[0], b[1]]], c.lw * 1.3, c.lw * .3, foldCol, 0, 1); }
  } else { // C haori: white lapel + sash
    if (fr > .04) for (const sx of [-1, 1]) { const q = [FP_(sx * .075, .2, .12), FP_(sx * .02, .2, .125), FP_(-sx * .05, -.1, .14), FP_(sx * .02, -.1, .14)]; if (q.every(Boolean)) shade(c, smoothClosed(q.flatMap((v) => [v[0], v[1]]), 1), M.white, { m: m * .35, lw: c.lw * .8 }); }
    const obi = hullRings(c, [{ c: vadd(sk.waist, m3v(sk.Rcw, [0, -.03 * S, 0])), R: sk.Rcw, a: .187, b: .15, y: 0 }, { c: vadd(sk.waist, m3v(sk.Rcw, [0, -.1 * S, 0])), R: sk.Rpw, a: .193, b: .156, y: 0 }]); if (obi) shade(c, smoothClosed(obi, 1), M.sash, { m: m * .35, lw: c.lw * .9 });
    foldLines(c, FP_, .1, 3, amt, foldCol, c.lw * 1.3);
  }
  { // drape shadows: hard-edged wedges of core shadow on the side of the cloth facing away from the light (front: armpit-to-waist fold + belly crease; back: shoulder-blade diagonal)
    const a0 = P3(c, sk.chest), b0 = P3(c, vadd(sk.chest, m3v(sk.Rcw, [.2 * S, 0, 0]))), litX = a0 && b0 ? (Math.sign((b0[0] - a0[0]) * c.LC.L[0] + (b0[1] - a0[1]) * c.LC.L[1]) || 1) : 1, sx = -litX, ca = who === 'B' ? .3 : .38;
    const wedge = (pts, al) => { const q = pts.map(([x, y, z]) => FP_(x, y, z)); if (q.every(Boolean)) fillFlat(ctx, q.flatMap((v) => [v[0], v[1]]), css(coreTone(alb, c.LC), al)); };
    if (fr > .04) { wedge([[sx * .23, .14, .1], [sx * .1, -.02, .118], [sx * .13, -.24, .118], [sx * .25, -.24, .1]], ca); wedge([[sx * .04, -.04, .12], [sx * .02, -.24, .12], [sx * .1, -.24, .12]], ca * .7); }
    else if (fr < -.04) { wedge([[sx * .24, .16, -.1], [sx * .0, .02, -.118], [sx * .08, -.24, -.118], [sx * .24, -.24, -.1]], ca); wedge([[-sx * .16, .12, -.1], [-sx * .05, -.06, -.118], [-sx * .18, -.24, -.1]], ca * .55); }
  }
  ctx.restore();
  // collar with thickness
  const cc = vadd(sk.shLine, m3v(sk.Rcw, [0, .035 * S, 0]));
  const col = hullRings(c, [{ c: cc, R: sk.Rcw, a: who === 'A' ? .088 : .072, b: who === 'A' ? .08 : .064, y: 0 }, { c: vadd(cc, m3v(sk.Rcw, [0, .05 * S, 0])), R: sk.Rcw, a: who === 'A' ? .078 : .052, b: who === 'A' ? .07 : .052, y: 0 }]);
  if (col && who !== 'C') shade(c, smoothClosed(col, 1), who === 'A' ? M.collar : M.shirt, { m: m * .3, lw: c.lw * 1.0 });
  if (who === 'C' && col) shade(c, smoothClosed(col, 1), M.white, { m: m * .3, lw: c.lw });
  if (who === 'C') { // long haori skirt: flares and trails with the motion (delay-line hem), white hem band; tumbling/prone figures keep the short hem (a ring hull reads as a drum from above)
    const upr = m3v(sk.Rpw, [0, 1, 0])[1], lenK = clamp((upr - .45) / .35), lo = vadd(vadd(hemC, m3v(sk.Rpw, [0, -.34 * S * lenK, 0])), vmul(lagv, 1.6 * lenK)), hem = hullRings(c, [{ c: vadd(hemC, m3v(sk.Rpw, [0, .09 * S, 0])), R: sk.Rpw, a: .225, b: .155, y: 0 }, { c: hemC, R: sk.Rpw, a: .27, b: .18, y: 0 }, { c: lo, R: sk.Rpw, a: .27 + .06 * lenK, b: .18 + .04 * lenK, y: 0 }]);
    if (hem) shade(c, smoothClosed(hem, 1), M.haoriRed, { m: m * .45, lw: c.lw });
    const band = lenK > .3 && hullRings(c, [{ c: vadd(lo, m3v(sk.Rpw, [0, .05 * S, 0])), R: sk.Rpw, a: .325, b: .216, y: 0 }, { c: lo, R: sk.Rpw, a: .33, b: .22, y: 0 }]); if (band) shade(c, smoothClosed(band, 1), M.white, { m: m * .2, lw: c.lw * .9 }); }
}
// hakama pleats: long soft lines down the wide trouser legs
function pleats(c, a3, b3, r0, r1) {
  const A = P3(c, a3), B = P3(c, b3); if (!A || !B) return; const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, col = css(coreTone(c.M.hakama, c.LC), .7);
  for (let k = -1; k <= 1; k++) { const wa = r0 * c.S * A[3] * k * .55, wb = r1 * c.S * B[3] * k * .6; inkLine(c.ctx, [[A[0] + nx * wa, A[1] + ny * wa], [(A[0] + B[0]) / 2 + nx * (wa + wb) / 2 + 3, (A[1] + B[1]) / 2 + ny * (wa + wb) / 2], [B[0] + nx * wb, B[1] + ny * wb]], Math.max(.8, c.lw * 1.1), Math.max(.5, c.lw * .3), col, 0, 1); }
}
