// FX kit 2: floor shadows for actors, negative-silhouette sparks, backdrops (sky window, exterior sunset), cubes, hit bursts.
function queueShadow(sc, sk) {
  if (PAL.k > .55) return; const cam = sc.cam, d = vnorm([RS.sunDir[0], -.42, RS.sunDir[2]]), S = sk.S;
  const Pf = (p) => { if (p[1] < -.2) return null; const t = Math.max(0, p[1]) / -d[1]; return [p[0] + d[0] * t, .007, p[2] + d[2] * t]; };
  const segs = [[sk.hipJL, sk.knL, .09], [sk.knL, sk.anL, .065], [sk.hipJR, sk.knR, .09], [sk.knR, sk.anR, .065], [sk.pelvis, sk.chest, .15], [sk.chest, sk.neck, .16], [sk.neck, sk.head, .1], [sk.shL, sk.elL, .055], [sk.elL, sk.wrL, .045], [sk.shR, sk.elR, .055], [sk.elR, sk.wrR, .045]];
  sc.add(8.95e5, (ctx) => {
    const path = new Path2D();
    for (const [a, b, r] of segs) { const pa = Pf(a), pb = Pf(b); if (!pa || !pb) continue; const A = cam.project(pa), B = cam.project(pb); if (!A || !B) continue; const poly = capPoly(A[0], A[1], r * S * A[3] * .9, B[0], B[1], r * S * B[3] * .9, 6); path.moveTo(poly[0], poly[1]); for (let i = 2; i < poly.length; i += 2) path.lineTo(poly[i], poly[i + 1]); path.closePath(); }
    ctx.fillStyle = css(PAL.c.deep, .36); ctx.fill(path, 'nonzero');
  });
}
// flat white "negative silhouette" hit sparks: jagged block cluster (Mob/JJK impact language)
function glyphBurst(ctx, x, y, size, seed, a = 1, col = [255, 255, 255], ink = [28, 12, 10]) {
  const r = RNG(seed); ctx.save(); ctx.lineJoin = 'miter';
  for (let i = 0; i < 16; i++) { const ang = r() * TAU, d = r.range(.1, 1) * size, w = r.range(.12, .45) * size, h = r.range(.08, .3) * size, cx = x + Math.cos(ang) * d, cy = y + Math.sin(ang) * d * .7, rot = r.sym(.9); ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.beginPath(); if (r() < .4) { ctx.moveTo(-w / 2, h / 2); ctx.lineTo(0, -h / 2); ctx.lineTo(w / 2, h / 2); } else { ctx.rect(-w / 2, -h / 2, w, h); } ctx.closePath(); ctx.fillStyle = css(col, a); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = css(ink, a); ctx.stroke(); ctx.restore(); }
  ctx.restore();
}
function cloud(ctx, x, y, s, lit, shade) { const blobs = [[0, 0, 1], [.9, .1, .8], [-.9, .15, .75], [.4, -.35, .7], [-.4, -.3, .6]]; ctx.fillStyle = shade; for (const [dx, dy, r] of blobs) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s + s * .12, r * s * .62, 0, TAU); ctx.fill(); } ctx.fillStyle = lit; for (const [dx, dy, r] of blobs) { ctx.beginPath(); ctx.arc(x + dx * s - s * .04, y + dy * s - s * .06, r * s * .56, 0, TAU); ctx.fill(); } }
function skyBackdrop(ctx, x0 = 0, y0 = 0, w = W, h = H, t = 0, o = {}) {
  const g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, o.top || '#E79BA0'); g.addColorStop(.5, o.mid || '#F4B79F'); g.addColorStop(1, o.bot || '#FFD9A6'); ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
  const r = RNG(o.seed || 4); for (let i = 0; i < 9; i++) cloud(ctx, x0 + r() * w + Math.sin(t * .2 + i) * 6, y0 + r.range(.1, .85) * h, r.range(.07, .2) * w, css([255, 222, 206]), css([236, 150, 150]));
}
// interior backdrop with a big sky window (used for 16.5-18.0 two-shots)
function backdropWindow(ctx, t, o = {}) {
  const sx = o.sx || 0; ctx.fillStyle = css(PAL.c.wallFar); ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, css(PAL.c.deep, .7)); g.addColorStop(.35, css(PAL.c.deep, .05)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const wx = 330 + sx, wy = 90, ww = 760, wh = 360;
  ctx.fillStyle = css(PAL.c.wallLit, .5); ctx.fillRect(wx - 30, wy - 30, ww + 60, wh + 60); skyBackdrop(ctx, wx, wy, ww, wh, t); ctx.lineWidth = 5; ctx.strokeStyle = PAL.s.line; ctx.strokeRect(wx, wy, ww, wh);
  ctx.fillStyle = css(PAL.c.floorMid); ctx.fillRect(0, H * .72, W, H * .28); const fg = ctx.createLinearGradient(0, H * .72, 0, H); fg.addColorStop(0, css(PAL.c.floorLit)); fg.addColorStop(1, css(PAL.c.floorMid)); ctx.fillStyle = fg; ctx.fillRect(0, H * .72, W, H * .28);
  ctx.strokeStyle = PAL.s.line; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, H * .72); ctx.lineTo(W, H * .72); ctx.stroke();
  ctx.fillStyle = css(PAL.c.pillMid); ctx.fillRect(0, 0, 150, H * .72); ctx.fillRect(W - 140, 0, 140, H * .72); ctx.strokeRect(0, -4, 150, H * .72 + 4); ctx.strokeRect(W - 140, -4, 150, H * .72 + 4);
}
// floating cuboid blocks (night explosions)
function cubeField(sc, center, t, t0, o = {}) {
  const r = RNG(o.seed || 9), n = o.n || 26, age = t - t0; if (age < 0) return;
  for (let i = 0; i < n; i++) { const dir = vnorm([r.sym(1), r.range(-.2, 1), r.sym(1)]), sp = r.range(.8, 3.6) * (o.speed || 1), sz = r.range(.07, .3) * (o.size || 1); const R0 = mEuler(r() * TAU, r() * TAU, r() * TAU), ax = vnorm([r.sym(1), r.sym(1), r.sym(1)]), om = r.range(-3, 3);
    const e = 1 - Math.exp(-age * 2.2), pos = vmad(center, dir, sp * e * 2.2); pos[1] += o.rise ? age * o.rise : 0; const R = m3mul(mAxis(ax, om * age), R0); const z = sc.cam.depth(pos); if (z < .3) continue;
    sc.add(z, (ctx, zz) => cuboid(ctx, pos, [sz, sz * r.range(.6, 1), sz * r.range(.6, 1)], R, (n2, dep, cc) => { const l = vdot(n2, KEYL), c = PAL.k > .5 ? (l > .2 ? cmix([86, 190, 170], [180, 255, 230], .35) : [30, 70, 66]) : (l > .2 ? PAL.c.wallLit : PAL.c.wallShade); return litAdd(fogC(c, dep, .4), cc, n2); }, lwAt(zz, 1.6))); }
}
// generic hit burst in screen space at a world point: flat white frames -> colour burst, ring, speed lines, sparks
function hitBurst(sc, t, t0, p3, o = {}) {
  const age = t - t0; if (age < 0 || age > (o.dur || .6)) return; const col = o.col || (PAL.k > .5 ? GREEN : ORANGE), hot = o.hot || (PAL.k > .5 ? GREEN_HI : [255, 232, 170]);
  sc.add(.02, (ctx) => { const q = RS.cam.project(p3); if (!q) return; const k = q[3] * (o.size || 1), u = age / (o.dur || .6);
    if (age < 2 / FPS) { starburst(ctx, q[0], q[1], .5 * k, 1.3 * k, 14, age * 4, 11, css([255, 255, 255]), css([20, 8, 8]), 3); }
    else { glow2D(ctx, q[0], q[1], k * 2.4 * (1 - u * .5), col, .7 * (1 - u)); starburst(ctx, q[0], q[1], .3 * k * (1 + u), .9 * k * (1 + u * 1.4), 12, 0, 12, css(hot, 1 - u), null); speedLines(ctx, q[0], q[1], 17, 34, .5 * k, 3.4 * k, .006, hot, (1 - u) * .85); }
  });
  sc.add(3, (ctx) => { ring3(ctx, [p3[0], Math.max(.05, p3[1] * 0), p3[2]], (o.ring || 3) * (o.size || 1), age, .5, col, 10, 'y'); });
  sc.add(4, (ctx) => sparks(ctx, p3, t0, t, { n: 38, speed: 7 * (o.size || 1), dur: .7, col, hot, seed: 5, grav: 8 }));
}
// a drifting green dart / pin with gold tip (B's prop)
function dart(ctx, p0, p1, a = 1) { const A = RS.cam.project(p0), B = RS.cam.project(p1); if (!A || !B) return; const w = Math.max(1.4, .012 * A[3]); ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = css([60, 190, 110], a); ctx.lineWidth = w * 1.6; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke(); ctx.strokeStyle = css([240, 200, 90], a); ctx.lineWidth = w * 1.3; ctx.beginPath(); ctx.moveTo(B[0], B[1]); ctx.lineTo(B[0] + (B[0] - A[0]) * .28, B[1] + (B[1] - A[1]) * .28); ctx.stroke(); ctx.restore(); }
// exterior sunset: pagoda + temple roofs silhouette + heavy wooden gate door (40.0s)
function exteriorSunset(ctx, t, o = {}) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2B2038'); g.addColorStop(.35, '#8E4A5A'); g.addColorStop(.62, '#E88B58'); g.addColorStop(1, '#F6C27A'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  glow2D(ctx, W * .62, H * .78, 420, [255, 200, 120], .55); ctx.fillStyle = '#1B1220'; ctx.fillRect(0, H * .86, W, H * .14);
  ctx.fillStyle = '#1A1220'; const px = 860, py = H * .86; for (let i = 0; i < 5; i++) { const w = 230 - i * 34, y = py - 64 - i * 78; ctx.beginPath(); ctx.moveTo(px - w * .6, y); ctx.quadraticCurveTo(px - w * .3, y - 16, px, y - 36); ctx.quadraticCurveTo(px + w * .3, y - 16, px + w * .6, y); ctx.closePath(); ctx.fill(); ctx.fillRect(px - w * .3, y, w * .6, 56); } ctx.fillRect(px - 5, py - 64 - 5 * 78 - 60, 10, 70);
  for (let i = 0; i < 9; i++) { const x = 40 + i * 130 + (i % 2) * 20, h = 50 + (i * 37) % 70; ctx.beginPath(); ctx.moveTo(x, py); ctx.lineTo(x + 28, py - h); ctx.lineTo(x + 56, py); ctx.fill(); }
  const dx = 60, dw = 360; ctx.fillStyle = '#2A1A14'; ctx.fillRect(dx, 0, dw, H * .86); ctx.fillStyle = '#4A3024'; ctx.fillRect(dx + 16, 36, dw / 2 - 22, H * .86 - 60); ctx.fillRect(dx + dw / 2 + 6, 36, dw / 2 - 22, H * .86 - 60);
  ctx.strokeStyle = '#120A08'; ctx.lineWidth = 4; ctx.strokeRect(dx + 16, 36, dw / 2 - 22, H * .86 - 60); ctx.strokeRect(dx + dw / 2 + 6, 36, dw / 2 - 22, H * .86 - 60);
  for (let i = 0; i < 14; i++) for (const sx of [dx + 40, dx + dw / 2 + 30]) { ctx.fillStyle = '#7A6A5A'; ctx.beginPath(); ctx.arc(sx + (i % 2) * 40, 90 + i * 34, 6, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = 'rgba(10,6,4,.6)'; ctx.lineWidth = 2; for (let x = dx + 30; x < dx + dw - 10; x += 38) { ctx.beginPath(); ctx.moveTo(x, 36); ctx.lineTo(x, H * .86 - 24); ctx.stroke(); }
}
