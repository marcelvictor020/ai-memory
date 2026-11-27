// Shot-authoring helpers + the "mad visuals" kit: painted fire, flame/brush wipes, glass-shard shatter, sphere clash, floating debris, domain world.
function DUO(t0, t1, o) {
  const acts = []; for (const k of ['B', 'A', 'C']) if (o[k]) acts.push({ actor: ACT(k, t0, t1, o[k]), opts: Object.assign({}, o[k + 'o'] || {}) });
  const night = (o.pal || 0) > .5;
  const acts2 = {}; for (const a of acts) acts2[a.actor.id] = a.actor;
  const sh = SHOT(t0, t1, { id: o.id || ('d' + t0), room: o.room || 'hall', pal: o.pal || 0, dawn: o.dawn || 0, hold: o.hold || 2, hand: o.hand, actors: acts, cam: o.camf || CAMS(...o.cam), fx: o.fx, over: o.over, pre: o.pre, post: o.post || (night ? nightPost : warmPost), keyL2: o.keyL2, rays: o.rays, dust: o.dust, fog: o.fog, split: o.split, world: o.world, parts: o.parts, up: o.up, sun: o.sun }); sh.acts = acts2; return sh;
}
function paintFire(ctx, cx, cy, w, h, t, seed = 3, cols) {
  const C = cols || [['#7A1208', 1, 1], ['#C8280C', .9, 1], ['#F2641C', .74, 1], ['#FFAA2C', .55, 1], ['#FFE680', .34, 1]], r = RNG(seed); ctx.save();
  for (const [col, sc] of C) for (let i = 0; i < 11; i++) { const f = i / 10 - .5, x = cx + f * w * sc + Math.sin(t * 5 + i * 1.7 + seed) * w * .025, hh = h * sc * (.5 + .5 * Math.pow(Math.sin(t * 5.5 + i * 2.3 + seed), 2)) * (1 - Math.abs(f) * 1.1) * r.range(.8, 1.1), sw = w * .075 * sc, lean = Math.sin(t * 3 + i * 1.3) * w * .05;
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - sw, cy); ctx.bezierCurveTo(x - sw * 1.2, cy - hh * .35, x + lean * .5, cy - hh * .7, x + lean, cy - hh); ctx.bezierCurveTo(x + sw * 1.1, cy - hh * .55, x + sw * 1.3, cy - hh * .25, x + sw, cy); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(40,6,4,.55)'; ctx.lineWidth = 1.5; ctx.stroke(); }
  ctx.restore();
}
// Fire Force style flame smear wipe between rooms: p 0..1 sweeps left->right
function flameWipe(ctx, p, seed = 2) {
  const x0 = lerp(-W * .5, W * 1.25, p), r = RNG(seed); ctx.save();
  for (const [col, k] of [['#7A1208', 1], ['#D8300C', .86], ['#FF8A24', .7], ['#FFE070', .5]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x0 - W * .7 * k, -20); for (let y = -20; y <= H + 20; y += 40) { const xx = x0 - W * .12 * k + Math.sin(y * .02 + p * 9 + seed) * W * .05 * k + r.sym(W * .015); ctx.lineTo(xx + W * .04, y); } ctx.lineTo(x0 - W * .7 * k, H + 20); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
let _shTmp = null;
function shatterOver(R, t, t0, dur, seed = 4, imp = [W * .5, H * .5]) { // the frame breaks into glass shards, each showing its piece of the image
  const age = t - t0; if (age < 0 || age > dur) return; if (!_shTmp) { _shTmp = document.createElement('canvas'); _shTmp.width = W; _shTmp.height = H; }
  const c = _shTmp.getContext('2d'); c.clearRect(0, 0, W, H); c.drawImage(R.bg.canvas, 0, 0); c.drawImage(R.fg.canvas, 0, 0);
  const bg = R.bg, fg = R.fg; bg.setTransform(1, 0, 0, 1, 0, 0); bg.globalCompositeOperation = 'source-over'; bg.fillStyle = '#05070C'; bg.fillRect(0, 0, W, H); fg.clearRect(0, 0, W, H);
  const cells = voronoi(W, H, seed, 150), u = age / dur;
  for (const cell of cells) { const poly = []; for (let i = 0; i < cell.poly.length; i += 2) poly.push(cell.poly[i] + W / 2, cell.poly[i + 1]); const cx = cell.c[0] + W / 2, cy = cell.c[1], dx = cx - imp[0], dy = cy - imp[1], d = Math.hypot(dx, dy) || 1, h = hash(cell.id, seed);
    const off = ease.out3(u) * (30 + 220 * (1 - d / 900)) * (.6 + h * .8), rot = (h - .5) * u * .5, ox = dx / d * off, oy = dy / d * off;
    bg.save(); bg.translate(cx + ox, cy + oy); bg.rotate(rot); bg.translate(-cx, -cy); pathFlat(bg, poly); bg.clip(); bg.globalAlpha = 1 - u * .3; bg.drawImage(_shTmp, 0, 0); bg.restore();
    bg.save(); bg.translate(cx + ox, cy + oy); bg.rotate(rot); bg.translate(-cx, -cy); pathFlat(bg, poly); bg.lineJoin = 'round'; bg.strokeStyle = `rgba(4,8,14,${.55 * (1 - u * .3)})`; bg.lineWidth = 3.2; bg.stroke(); bg.strokeStyle = `rgba(214,244,252,${(.38 + .3 * h) * (1 - u * .5)})`; bg.lineWidth = 1.1; bg.stroke(); bg.restore(); }
}
function sphereClash(ctx, x, y, r, u, c1 = [60, 255, 176], c2 = [255, 42, 58]) { // two energy spheres colliding into a purple-white core (hollow-purple language)
  const gap = (1 - ease.out3(clamp(u * 1.4))) * r * 2.4; ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [sx, c] of [[-1, c1], [1, c2]]) { const cx = x + sx * gap, g = ctx.createRadialGradient(cx, y, r * .1, cx, y, r); g.addColorStop(0, css(cmix(c, [255, 255, 255], .7), .95)); g.addColorStop(.6, css(c, .8)); g.addColorStop(1, css(c, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, y, r, 0, TAU); ctx.fill(); }
  if (u > .55) { const k = ease.out3(inv(.55, 1, u)), g = ctx.createRadialGradient(x, y, 0, x, y, r * (1.2 + k * 2.2)); g.addColorStop(0, `rgba(255,255,255,${.95})`); g.addColorStop(.25, `rgba(200,120,255,${.85})`); g.addColorStop(1, 'rgba(120,40,200,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * (1.2 + k * 2.2), 0, TAU); ctx.fill(); }
  ctx.restore(); const r2 = RNG(9); ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; for (let i = 0; i < 6; i++) { ctx.beginPath(); const a0 = r2() * TAU + u * 6, rr = r * (.6 + i * .22); ctx.arc(x, y, rr, a0, a0 + 1.2); ctx.stroke(); } ctx.restore();
}
// floorboards / tatami / stones that lift, hang, then launch (telekinetic)
function floatBoards(sc, t, t0, tl, o = {}) {
  const r = RNG(o.seed || 12), n = o.n || 22, c0 = o.c || [0, 0, 20], cam = sc.cam; if (t < t0) return;
  for (let i = 0; i < n; i++) { const kind = r(), half = kind < .5 ? [r.range(.5, 1.1), .03, r.range(.07, .12)] : kind < .75 ? [.42, .03, .85] : [r.range(.12, .24), r.range(.1, .2), r.range(.12, .24)], a = r() * TAU, rad = r.range(.6, 3.6) * (o.spread || 1), base = [c0[0] + Math.cos(a) * rad, .05, c0[2] + Math.sin(a) * rad * .8], hover = r.range(.6, 2.8) * (o.rise || 1), e = ease.out3(clamp((t - t0 - i * .012) / .55)), sw = ease.in3(clamp((t - tl) / .6)), dir = vnorm([Math.cos(a), .25, Math.sin(a) + (o.fwd || 0)]);
    let pos = [base[0], base[1] + hover * e, base[2]]; if (t > tl) pos = vmad(pos, dir, (t - tl) * 9 * (.5 + r()) * (.3 + sw));
    const R = m3mul(mAxis(vnorm([r.sym(1), r.sym(1), r.sym(1)]), (t - t0) * r.range(.4, 1.6) * (1 + sw * 6)), mEuler(r() * TAU, r() * TAU, 0)), z = cam.depth(pos); if (z < .3) continue;
    sc.add(z, (ctx, zz) => cuboid(ctx, pos, half, R, debrisShade, lwAt(zz, 1.6))); }
}
function fistSmear(ctx, u, col = [236, 200, 170]) { // big motion-blurred fist whipping past the lens
  const x = lerp(-200, W + 300, ease.in2(u)), y = lerp(H * .75, H * .25, u); ctx.save(); ctx.translate(x, y); ctx.rotate(-.5); for (let k = 0; k < 6; k++) { ctx.fillStyle = css(col, .16 + k * .06); ctx.beginPath(); ctx.ellipse(-k * 70, 0, 160 - k * 8, 110 - k * 6, 0, 0, TAU); ctx.fill(); } ctx.fillStyle = css(cmul(col, .85)); ctx.beginPath(); ctx.ellipse(0, 0, 150, 105, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = PAL.s.line; ctx.lineWidth = 9; ctx.stroke(); for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-40 + i * 34, -90); ctx.lineTo(-40 + i * 34, -20); ctx.stroke(); } ctx.restore();
}
// whole world collapses into a flat graphic colour field with silhouette + radial lines (domain beat)
function flatWorld(ctx, col, ink, seed, t) { ctx.fillStyle = css(col); ctx.fillRect(0, 0, W, H); const g = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * .7); g.addColorStop(0, css(cmix(col, [255, 255, 255], .35), .9)); g.addColorStop(1, css(col, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); speedLines(ctx, W / 2, H / 2, seed, 90, 160, 1100, .006, ink, .85); }
function crackWorld(ctx, col, seed, p) { // one-colour world with white cracks spreading from the hit
  ctx.fillStyle = css(col); ctx.fillRect(0, 0, W, H); const r = RNG(seed); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineCap = 'round'; for (let i = 0; i < 26; i++) { let a = r() * TAU, x = W * .55, y = H * .5; const L = 900 * p * r.range(.4, 1); ctx.lineWidth = r.range(1.5, 5) * (1 - i / 40); ctx.beginPath(); ctx.moveTo(x, y); for (let s = 0; s < 14; s++) { a += r.sym(.55); x += Math.cos(a) * L / 14; y += Math.sin(a) * L / 14; ctx.lineTo(x, y); } ctx.stroke(); }
}

// a mound of broken boards / tatami chunks (static debris pile)
function rubblePile(sc, cx, cz, rad, n, seed = 3) {
  const r = RNG(seed), cam = sc.cam;
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * rad, h = (1 - d / rad) * rad * .5, half = [r.range(.18, .6), r.range(.035, .09), r.range(.1, .3)], pos = [cx + Math.cos(a) * d, .06 + h * r.range(.45, 1), cz + Math.sin(a) * d * .8];
    const R = m3mul(mAxis(vnorm([r.sym(1), 1, r.sym(1)]), r() * TAU), mEuler(r.sym(.55), 0, r.sym(.45))), z = cam.depth(pos); if (z < .3) continue;
    sc.add(z, (ctx, zz) => cuboid(ctx, pos, half, R, debrisShade, lwAt(zz, 1.6)));
  }
}
