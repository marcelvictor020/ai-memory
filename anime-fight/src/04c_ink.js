// Ink toolkit: every line is a filled tapered polygon (never a uniform stroke). Thick on the shadow side and at overlaps,
// thin in the light, tapering at both ends. Heavy outer silhouette comes from a dilated actor layer (see drawActorNow).
function smoothClosed(p, it = 2) {
  for (let k = 0; k < it; k++) { const n = p.length / 2, o = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n, x0 = p[i * 2], y0 = p[i * 2 + 1], x1 = p[j * 2], y1 = p[j * 2 + 1]; o.push(.75 * x0 + .25 * x1, .75 * y0 + .25 * y1, .25 * x0 + .75 * x1, .25 * y0 + .75 * y1); } p = o; }
  return p;
}
function smoothOpen(pts, it = 2) { // pts: [[x,y],...]
  for (let k = 0; k < it; k++) { const o = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; o.push([.75 * a[0] + .25 * b[0], .75 * a[1] + .25 * b[1]], [.25 * a[0] + .75 * b[0], .25 * a[1] + .75 * b[1]]); } o.push(pts[pts.length - 1]); pts = o; }
  return pts;
}
// outward unit normals of a closed flat polygon
function polyNormals(p) {
  const n = p.length / 2; let area = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; }
  const sg = area >= 0 ? 1 : -1, nx = new Float32Array(n), ny = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = (i + n - 1) % n, b = (i + 1) % n, dx = p[b * 2] - p[a * 2], dy = p[b * 2 + 1] - p[a * 2 + 1], l = Math.hypot(dx, dy) || 1;
    nx[i] = sg * dy / l; ny[i] = -sg * dx / l;
  }
  return { nx, ny, n };
}
// variable-width ink ring around a closed polygon: widest where the outline faces away from the light (L = direction TOWARD the light)
function inkRing(ctx, p, w, L, o = {}) {
  const n = p.length / 2; if (n < 3 || w < .15) return;
  const { nx, ny } = polyNormals(p), k = o.k === undefined ? 1.1 : o.k, mn = o.min === undefined ? .45 : o.min, inner = o.inner === undefined ? .28 : o.inner;
  const out = new Array(n * 2), inn = new Array(n * 2);
  for (let i = 0; i < n; i++) {
    const sh = Math.max(0, -(nx[i] * L[0] + ny[i] * L[1])); const wi = w * (mn + k * sh) * (o.jit ? 1 + .25 * Math.sin(i * 2.7) : 1);
    out[i * 2] = p[i * 2] + nx[i] * wi; out[i * 2 + 1] = p[i * 2 + 1] + ny[i] * wi; inn[i * 2] = p[i * 2] - nx[i] * wi * inner; inn[i * 2 + 1] = p[i * 2 + 1] - ny[i] * wi * inner;
  }
  ctx.beginPath(); ctx.moveTo(out[0], out[1]); for (let i = 1; i < n; i++) ctx.lineTo(out[i * 2], out[i * 2 + 1]); ctx.closePath();
  ctx.moveTo(inn[0], inn[1]); for (let i = 1; i < n; i++) ctx.lineTo(inn[i * 2], inn[i * 2 + 1]); ctx.closePath();
  ctx.fillStyle = o.col || PAL.s.line; ctx.fill('evenodd');
}
// tapered open line (brows, creases, folds): pts [[x,y],...]
function inkLine(ctx, pts, w0, w1, col, bulge = 0, sm = 1) {
  if (pts.length < 2) return; if (sm && pts.length > 2) pts = smoothOpen(pts, sm);
  const poly = taperPoly(pts, w0, w1, bulge); if (poly.length < 6) return; pathFlat(ctx, poly); ctx.fillStyle = col || PAL.s.line; ctx.fill();
}
// hatch lines clipped to the current clip path; ang in radians, gap in px; lines taper at both ends
function hatchBox(ctx, bb, ang, gap, w, col, a = 1, seed = 1, cross = false) {
  const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, R = Math.hypot(bb[2] - bb[0], bb[3] - bb[1]) / 2 + 4, r = RNG(seed);
  const dirs = cross ? [ang, ang + 1.25] : [ang];
  ctx.save(); ctx.fillStyle = css(col, a);
  for (const an of dirs) { const c = Math.cos(an), s = Math.sin(an), px = -s, py = c;
    for (let t = -R; t <= R; t += gap) { const off = t + r.sym(gap * .25), len = R * r.range(.55, 1), l0 = -len, l1 = len, ww = w * r.range(.7, 1.2); const x0 = cx + px * off + c * l0, y0 = cy + py * off + s * l0, x1 = cx + px * off + c * l1, y1 = cy + py * off + s * l1;
      ctx.beginPath(); ctx.moveTo(x0 + px * ww * .1, y0 + py * ww * .1); ctx.lineTo((x0 + x1) / 2 + px * ww, (y0 + y1) / 2 + py * ww); ctx.lineTo(x1 - px * ww * .1, y1 - py * ww * .1); ctx.lineTo((x0 + x1) / 2 - px * ww, (y0 + y1) / 2 - py * ww); ctx.closePath(); ctx.fill(); } }
  ctx.restore();
}
// clip to a flat polygon (caller must save/restore)
const clipPoly = (ctx, p) => { pathFlat(ctx, p); ctx.clip(); };
// region = polygon minus the same polygon shifted by (ox,oy): crescent on the side away from the shift direction; used for shadows / rims
function crescent(ctx, poly, ox, oy, fill) {
  const bb = bbox(poly); ctx.save(); pathFlat(ctx, poly); ctx.clip(); ctx.beginPath(); ctx.rect(bb[0] - 30, bb[1] - 30, bb[2] - bb[0] + 60, bb[3] - bb[1] + 60);
  ctx.moveTo(poly[0] + ox, poly[1] + oy); for (let i = 2; i < poly.length; i += 2) ctx.lineTo(poly[i] + ox, poly[i + 1] + oy); ctx.closePath(); ctx.fillStyle = fill; ctx.fill('evenodd'); ctx.restore();
}
// glossy droplet (tear / sweat / blood) with highlight
function droplet(ctx, x, y, r, col, hi = 'rgba(255,255,255,.9)', rot = 0, edge = 'rgba(20,20,30,.7)') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath(); ctx.moveTo(0, -r * 1.6); ctx.bezierCurveTo(r * .9, -r * .4, r * 1.05, r * .5, 0, r); ctx.bezierCurveTo(-r * 1.05, r * .5, -r * .9, -r * .4, 0, -r * 1.6); ctx.closePath();
  ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = Math.max(1, r * .14); ctx.strokeStyle = edge; ctx.stroke();
  ctx.fillStyle = hi; ctx.beginPath(); ctx.ellipse(-r * .32, -r * .05, r * .2, r * .38, .3, 0, TAU); ctx.fill(); ctx.restore();
}
