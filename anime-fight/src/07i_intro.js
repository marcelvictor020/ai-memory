// Exterior opening: painted multiplane scenes (sky / mountains / tree lines / dojo complex / flower field / leaves) with parallax camera moves.
// Pre-roll at negative time so every fight timestamp stays on the storyboard grid.
const INTRO = 12;
const rr_ = (a, b, k) => a + (b - a) * k;
function skyPaint(ctx, t, o = {}) {
  const g = ctx.createLinearGradient(0, 0, 0, H * .62); g.addColorStop(0, o.top || '#3F6FAE'); g.addColorStop(.5, o.mid || '#D89C8C'); g.addColorStop(1, o.hor || '#F0BE84'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  glow2D(ctx, W * (o.sx || .72), H * .5, 460, [255, 200, 130], .26); const r = RNG(12);
  for (let i = 0; i < 7; i++) { const x = ((r() * 1.4 + t * .004 * (i % 3 + 1)) % 1.4 - .2) * W, y = H * r.range(.06, .4), w = W * r.range(.14, .3); ctx.fillStyle = 'rgba(255,226,214,.4)'; ctx.beginPath(); ctx.ellipse(x, y, w, w * .1, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(226,150,140,.3)'; ctx.beginPath(); ctx.ellipse(x + w * .1, y + w * .05, w * .8, w * .06, 0, 0, TAU); ctx.fill(); }
}
function mountainLayer(ctx, y, h, col, seed, px, amp = 1) { const r = RNG(seed); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-50, H); let yy = y; for (let x = -50; x <= W + 50; x += 40) { yy = y - h * (.5 + .5 * Math.sin((x + px) * .004 * amp + seed) * .7 + .3 * Math.sin((x + px) * .011 + seed * 2)); ctx.lineTo(x, yy); } ctx.lineTo(W + 50, H); ctx.closePath(); ctx.fill(); }
function treeMass(ctx, cx, cy, rad, cols, seed, trunk = true) {
  const r = RNG(seed); if (trunk) { ctx.fillStyle = '#3A2A24'; ctx.beginPath(); ctx.moveTo(cx - rad * .08, cy + rad * 1.2); ctx.lineTo(cx - rad * .05, cy); ctx.lineTo(cx + rad * .05, cy); ctx.lineTo(cx + rad * .1, cy + rad * 1.2); ctx.fill(); }
  for (let i = 0; i < 46; i++) { const a = r() * TAU, d = Math.sqrt(r()) * rad, x = cx + Math.cos(a) * d * 1.25, y = cy - Math.abs(Math.sin(a)) * d * .7 + Math.sin(a) * d * .25, s = rad * r.range(.12, .26); ctx.fillStyle = cols[Math.floor(r() * cols.length)]; ctx.beginPath(); ctx.ellipse(x, y, s * 1.2, s, r.sym(.5), 0, TAU); ctx.fill(); }
  ctx.fillStyle = 'rgba(40,20,20,.18)'; ctx.beginPath(); ctx.ellipse(cx + rad * .25, cy + rad * .1, rad * .8, rad * .35, 0, 0, TAU); ctx.fill();
}
const MAPLE = ['#C8321E', '#E0502A', '#A81E1E', '#F08A32'], GINKGO = ['#F2C230', '#E8A818', '#FFD84A', '#D89A10'];
function roofPaint(ctx, cx, y, w, h, over, col = '#2A2F3A', rim = '#4A5262') { // hip roof with curved eaves + tile rows
  const hw = w / 2, o = over; ctx.save(); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(cx - hw - o, y + h); ctx.quadraticCurveTo(cx - hw * .6, y + h * .78, cx - hw * .42, y + h * .12); ctx.lineTo(cx - hw * .3, y); ctx.lineTo(cx + hw * .3, y); ctx.lineTo(cx + hw * .42, y + h * .12); ctx.quadraticCurveTo(cx + hw * .6, y + h * .78, cx + hw + o, y + h); ctx.quadraticCurveTo(cx, y + h * 1.12, cx - hw - o, y + h); ctx.closePath(); ctx.fill();
  ctx.clip(); ctx.strokeStyle = rim; ctx.lineWidth = Math.max(1, h * .012); for (let i = 1; i < 14; i++) { const f = i / 14, yy = y + h * f * 1.0; ctx.beginPath(); ctx.moveTo(cx - hw * (.3 + f * .85), yy); ctx.quadraticCurveTo(cx, yy + h * .04, cx + hw * (.3 + f * .85), yy); ctx.stroke(); } ctx.restore();
  ctx.fillStyle = rim; ctx.fillRect(cx - hw * .3, y - h * .04, hw * .6, h * .05); ctx.strokeStyle = '#14161C'; ctx.lineWidth = Math.max(1.5, h * .014); ctx.beginPath(); ctx.moveTo(cx - hw - o, y + h); ctx.quadraticCurveTo(cx - hw * .6, y + h * .78, cx - hw * .42, y + h * .12); ctx.lineTo(cx - hw * .3, y); ctx.lineTo(cx + hw * .3, y); ctx.lineTo(cx + hw * .42, y + h * .12); ctx.quadraticCurveTo(cx + hw * .6, y + h * .78, cx + hw + o, y + h); ctx.stroke();
}
function dojoFacade(ctx, cx, gy, w, h, glowOpen) { // two-tier hall: stone base, white plaster, dark timber, shoji doors, engawa, curved roofs
  const x0 = cx - w / 2; ctx.fillStyle = '#7A7C80'; ctx.fillRect(x0 - w * .02, gy - h * .06, w * 1.04, h * .06);
  ctx.fillStyle = '#EFE6D2'; ctx.fillRect(x0, gy - h * .5, w, h * .44); ctx.fillStyle = 'rgba(120,100,120,.2)'; ctx.fillRect(x0, gy - h * .5, w, h * .06);
  ctx.fillStyle = '#4A3226'; ctx.fillRect(x0, gy - h * .56, w, h * .06); for (let i = 0; i <= 8; i++) ctx.fillRect(x0 + i * w / 8 - w * .007, gy - h * .56, w * .014, h * .5);
  for (let i = 0; i < 8; i++) { const sx = x0 + i * w / 8 + w * .012, sw = w / 8 - w * .024, open = glowOpen && i > 2 && i < 5; ctx.fillStyle = open ? '#FFE8B8' : '#F7EDD4'; ctx.fillRect(sx, gy - h * .46, sw, h * .36); ctx.strokeStyle = '#5A3E2E'; ctx.lineWidth = Math.max(1, w * .0016); for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(sx + sw * k / 4, gy - h * .46); ctx.lineTo(sx + sw * k / 4, gy - h * .1); ctx.stroke(); } for (let k = 1; k < 6; k++) { ctx.beginPath(); ctx.moveTo(sx, gy - h * .46 + h * .36 * k / 6); ctx.lineTo(sx + sw, gy - h * .46 + h * .36 * k / 6); ctx.stroke(); } ctx.strokeRect(sx, gy - h * .46, sw, h * .36); }
  ctx.fillStyle = '#5A4030'; ctx.fillRect(x0 - w * .02, gy - h * .075, w * 1.04, h * .02);
  roofPaint(ctx, cx, gy - h * 1.05, w * 1.12, h * .5, w * .09); roofPaint(ctx, cx, gy - h * .66, w * 1.28, h * .22, w * .1, '#262B34', '#444C5A');
}
function gatePaint(ctx, cx, gy, w, h) { ctx.fillStyle = '#4A3226'; ctx.fillRect(cx - w * .46, gy - h * .8, w * .07, h * .8); ctx.fillRect(cx + w * .39, gy - h * .8, w * .07, h * .8); ctx.fillStyle = '#5A3E2E'; ctx.fillRect(cx - w * .5, gy - h * .8, w, h * .07); roofPaint(ctx, cx, gy - h * 1.18, w * 1.2, h * .36, w * .1); ctx.fillStyle = '#EFE6D2'; ctx.fillRect(cx - w * .39, gy - h * .5, w * .78, h * .5); ctx.fillStyle = '#2A1C14'; ctx.fillRect(cx - w * .16, gy - h * .5, w * .32, h * .5); }
function stoneLantern(ctx, x, y, s) { ctx.fillStyle = '#9C9A94'; ctx.fillRect(x - s * .09, y - s * .5, s * .18, s * .5); ctx.fillRect(x - s * .22, y - s * .56, s * .44, s * .08); ctx.fillStyle = '#B4B0A6'; ctx.fillRect(x - s * .18, y - s * .8, s * .36, s * .24); ctx.fillStyle = '#FFE0A0'; ctx.fillRect(x - s * .08, y - s * .74, s * .16, s * .12); ctx.fillStyle = '#7E7C76'; ctx.beginPath(); ctx.moveTo(x - s * .3, y - s * .8); ctx.lineTo(x, y - s * 1.02); ctx.lineTo(x + s * .3, y - s * .8); ctx.fill(); }
function lilyPaint(ctx, x, y, s, rot, t) { // red spider lily: radial curved petals + long stamens
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.strokeStyle = '#C8202A'; ctx.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = -Math.PI * .5 + (i - 3) * .42 + Math.sin(t * 1.4 + i + x) * .03; ctx.lineWidth = Math.max(1, s * .09); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(Math.cos(a) * s * .6, Math.sin(a) * s * .7 - s * .2, Math.cos(a) * s * 1.1, Math.sin(a) * s * 1.0 - s * .3); ctx.stroke(); ctx.lineWidth = Math.max(.8, s * .035); ctx.strokeStyle = '#FFD0A0'; ctx.beginPath(); ctx.moveTo(0, -s * .05); ctx.quadraticCurveTo(Math.cos(a) * s * .8, Math.sin(a) * s * .8 - s * .5, Math.cos(a) * s * 1.4, Math.sin(a) * s * 1.2 - s * .6); ctx.stroke(); ctx.strokeStyle = '#C8202A'; } ctx.strokeStyle = '#4A7A3A'; ctx.lineWidth = Math.max(1.2, s * .06); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, s * 1.6); ctx.stroke(); ctx.restore();
}
function leafStorm(ctx, t, n, layer = 1, dir = [1, .32]) { // wind-blown maple + ginkgo leaves; larger layers drift faster
  const r = RNG(60 + layer); ctx.save(); for (let i = 0; i < n; i++) { const sp = rr_(.08, .2, r()) * layer, ph = r(), x = (((ph + t * sp * dir[0]) % 1.3) - .15) * W, y = (r() * 1.1 - .05 + (t * sp * dir[1]) * (.4 + r() * .6)) % 1.1 * H - H * .05, s = (9 + r() * 16) * layer, rot = t * (1 + r() * 3) + i, gold = r() < .5; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, .55 + .45 * Math.cos(t * 3 + i)); ctx.fillStyle = gold ? (r() < .5 ? '#F2C230' : '#E8A818') : (r() < .5 ? '#C8321E' : '#E0502A'); ctx.beginPath(); if (gold) { ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * 1.1, -s * .2, 0, s); ctx.quadraticCurveTo(-s * 1.1, -s * .2, 0, -s); } else { for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, rad = k % 2 ? s * .45 : s; ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); } } ctx.closePath(); ctx.fill(); ctx.restore(); } ctx.restore();
}
function exteriorPaint(ctx, kind, t, u) {
  skyPaint(ctx, t);
  if (kind === 'wide') { const px = -u * 70, zoom = 1 + u * .06; ctx.save(); ctx.translate(W / 2, H * .6); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -H * .6);
    mountainLayer(ctx, H * .56, 90, '#8FA6C4', 3, px * .2, .8); mountainLayer(ctx, H * .6, 70, '#7690B0', 5, px * .35); treeMass(ctx, W * .15 + px * .4, H * .58, 130, MAPLE, 7, false); treeMass(ctx, W * .88 + px * .4, H * .6, 150, GINKGO, 8, false);
    const gy = H * .68; ctx.fillStyle = '#D8B260'; ctx.fillRect(-50, gy - 6, W + 100, H); const g = ctx.createLinearGradient(0, gy, 0, H); g.addColorStop(0, '#D8B260'); g.addColorStop(1, '#8A6A2A'); ctx.fillStyle = g; ctx.fillRect(-50, gy, W + 100, H);
    dojoFacade(ctx, W * .56 + px * .8, gy, 560, 250, true); gatePaint(ctx, W * .26 + px * .9, gy + 4, 220, 160); ctx.fillStyle = '#EFE6D2'; ctx.fillRect(W * .26 + px * .9 + 120, gy - 54, 330, 54); ctx.fillStyle = '#4A3226'; ctx.fillRect(W * .26 + px * .9 + 120, gy - 60, 330, 8);
    ctx.fillStyle = '#A8A08C'; ctx.beginPath(); ctx.moveTo(W * .46 + px, gy + 2); ctx.lineTo(W * .66 + px, gy + 2); ctx.lineTo(W * .98, H); ctx.lineTo(W * .1, H); ctx.closePath(); ctx.fill(); stoneLantern(ctx, W * .43 + px, gy + 40, 70); stoneLantern(ctx, W * .72 + px, gy + 44, 76);
    const r = RNG(14); for (let i = 0; i < 160; i++) { const y = gy + 8 + Math.pow(r(), 1.6) * (H - gy), x = r() * W * 1.2 - W * .1 + px * (y / H), s = 5 + (y - gy) * .12; if ((x > W * .3 && x < W * .86 && y > gy + 30) && r() < .8) continue; lilyPaint(ctx, x, y, s, r.sym(.2), t); }
    treeMass(ctx, W * .06 + px * 1.3, H * .55, 210, GINKGO, 9); ctx.restore();
  } else if (kind === 'path') { const adv = u * 280; mountainLayer(ctx, H * .5, 60, '#8FA6C4', 4, 0); const gy = H * .5; const g = ctx.createLinearGradient(0, gy, 0, H); g.addColorStop(0, '#E0C070'); g.addColorStop(1, '#7A5A20'); ctx.fillStyle = g; ctx.fillRect(0, gy, W, H);
    treeMass(ctx, W * .1, H * .46, 170, MAPLE, 17, false); treeMass(ctx, W * .92, H * .44, 190, GINKGO, 18, false); dojoFacade(ctx, W * .5, gy + 6, 360 + u * 140, 190 + u * 80, true);
    // stone path in perspective with slabs
    ctx.fillStyle = '#AEA690'; ctx.beginPath(); ctx.moveTo(W * .47, gy + 6); ctx.lineTo(W * .53, gy + 6); ctx.lineTo(W * .98, H); ctx.lineTo(W * .02, H); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(90,80,70,.7)'; ctx.lineWidth = 2; for (let i = 0; i < 14; i++) { const f = (((i + u * 3) % 14) / 14), y = gy + 6 + Math.pow(f, 1.9) * (H - gy); const hw = lerp(W * .03, W * .48, Math.pow(f, 1.9)); ctx.beginPath(); ctx.moveTo(W / 2 - hw, y); ctx.lineTo(W / 2 + hw, y); ctx.stroke(); }
    stoneLantern(ctx, W * .3, gy + 70, 110 + u * 40); stoneLantern(ctx, W * .7, gy + 74, 120 + u * 40);
    const r = RNG(21); for (let i = 0; i < 90; i++) { const f = Math.pow(r(), 1.5), y = gy + 14 + f * (H - gy), side = r() < .5 ? -1 : 1, x = W / 2 + side * (lerp(W * .06, W * .62, f * f) + r() * W * .1 * f), s = 8 + f * 56; lilyPaint(ctx, x, y, s, r.sym(.18), t); }
  } else if (kind === 'door') { // push through the open doors into the hall
    const k = ease.io2(u); ctx.fillStyle = '#EFE6D2'; ctx.fillRect(0, 0, W, H); const sc = 1 + k * 2.4;
    ctx.save(); ctx.translate(W / 2, H * .55); ctx.scale(sc, sc); ctx.translate(-W / 2, -H * .55);
    ctx.fillStyle = '#3A2A22'; ctx.fillRect(0, 0, W, H); const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#6A4A38'); g.addColorStop(.5, '#C89860'); g.addColorStop(1, '#E8BE80'); ctx.fillStyle = g; ctx.fillRect(W * .3, H * .16, W * .4, H * .64); for (let i = 0; i < 7; i++) { const f = i / 7, hw = lerp(W * .19, W * .035, f), top = lerp(H * .16, H * .36, f), bot = lerp(H * .8, H * .56, f); ctx.fillStyle = `rgba(40,26,20,${.5 + f * .3})`; ctx.fillRect(W / 2 - hw - 6, top, 12, bot - top); ctx.fillRect(W / 2 + hw - 6, top, 12, bot - top); } glow2D(ctx, W / 2, H * .48, 160, [255, 226, 160], .9);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = `rgba(70,46,34,${.2 + i * .12})`; const pw = W * (.3 - i * .035); ctx.fillRect(W / 2 - pw, H * .16 + i * 10, W * .026, H * .64 - i * 20); ctx.fillRect(W / 2 + pw - W * .026, H * .16 + i * 10, W * .026, H * .64 - i * 20); }
    ctx.fillStyle = '#4A3226'; ctx.fillRect(W * .26, H * .12, W * .48, H * .06); ctx.fillRect(W * .24, H * .1, W * .52, H * .03); ctx.fillStyle = '#F7EDD4'; ctx.fillRect(0, 0, W * .26, H); ctx.fillRect(W * .74, 0, W * .26, H);
    ctx.strokeStyle = '#5A3E2E'; ctx.lineWidth = 3; for (let i = 0; i < 6; i++) { ctx.strokeRect(i * W * .04 + 8, 30, W * .035, H - 60); ctx.strokeRect(W - (i + 1) * W * .04 - 8, 30, W * .035, H - 60); }
    ctx.restore(); }
  leafStorm(ctx, t, 38, 1.2); leafStorm(ctx, t, 10, 3.6);
}
// shots (pre-roll): fight timestamps stay on the storyboard grid, intro lives at t < 0
{
  const mk = (t0, t1, kind, post) => SHOT(t0, t1, { id: 'ext-' + kind + t0, world: false, hold: 1, cam: () => ({ pos: [0, 1, 0], tgt: [0, 1, 1], fov: 50, roll: 0 }), pal: 0,
    pre: (R, sc, ta, t) => { exteriorPaint(R.bg, kind, t, clamp((t - t0) / (t1 - t0))); },
    post: (p, t, u) => { warmPost(p); p.bloom = .3; p.bloomTh = .82; p.vig = .5; p.contrast = 1.12; if (post) post(p, t, u); } });
  mk(-INTRO, -8.6, 'wide'); mk(-8.6, -5.6, 'path'); mk(-5.6, -3.2, 'door', (p, t) => { p.flash = [1, .96, .86, clamp((t + 3.45) * 4) * .7]; });
}
