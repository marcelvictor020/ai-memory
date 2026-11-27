// Exterior opening: painted multiplane scenes (sky / mountains / tree lines / dojo complex / flower field / leaves) with parallax camera moves.
// Pre-roll at negative time so every fight timestamp stays on the storyboard grid.
const INTRO = 12;
const rr_ = (a, b, k) => a + (b - a) * k;
function skyPaint(ctx, t, o = {}) {
  const g = ctx.createLinearGradient(0, 0, 0, H * .62); g.addColorStop(0, o.top || '#3F6FAE'); g.addColorStop(.5, o.mid || '#D89C8C'); g.addColorStop(1, o.hor || '#F0BE84'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  glow2D(ctx, W * (o.sx || .72), H * .5, 460, [255, 200, 130], .26); const r = RNG(12);
  for (let i = 0; i < 6; i++) { // cumulus banks: overlapping puffs, sunlit warm tops, violet underbellies, slow drift
    const x = ((r() * 1.4 + t * .004 * (i % 3 + 1)) % 1.4 - .2) * W, y = H * r.range(.07, .36), w = W * r.range(.1, .22), n = 7 + (r() * 4 | 0);
    for (let k = 0; k < n; k++) { const f = k / (n - 1) - .5, px = x + f * w * 2.2, py = y - Math.cos(f * 3) * w * .12 + r.sym(w * .05), rr = w * r.range(.22, .42) * (1 - Math.abs(f) * .6);
      const g = ctx.createRadialGradient(px + rr * .3, py - rr * .35, rr * .05, px, py, rr * 1.7); g.addColorStop(0, 'rgba(255,238,214,.46)'); g.addColorStop(.5, 'rgba(240,178,172,.26)'); g.addColorStop(1, 'rgba(150,110,160,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, py, rr * 1.7, rr * 1.15, 0, 0, TAU); ctx.fill(); } }
}
function mountainLayer(ctx, y, h, col, seed, px, amp = 1) { const r = RNG(seed); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-50, H); let yy = y; for (let x = -50; x <= W + 50; x += 40) { yy = y - h * (.5 + .5 * Math.sin((x + px) * .004 * amp + seed) * .7 + .3 * Math.sin((x + px) * .011 + seed * 2)); ctx.lineTo(x, yy); } ctx.lineTo(W + 50, H); ctx.closePath(); ctx.fill(); }
const hx_ = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function treeMass(ctx, cx, cy, rad, cols, seed, trunk = true) { // crown = soft dark volume blobs + hundreds of small leaf marks, lighter toward the sun (upper right)
  const r = RNG(seed), base = cols.map(hx_); if (trunk) { ctx.fillStyle = '#3A2A24'; ctx.beginPath(); ctx.moveTo(cx - rad * .08, cy + rad * 1.2); ctx.lineTo(cx - rad * .05, cy); ctx.lineTo(cx + rad * .05, cy); ctx.lineTo(cx + rad * .1, cy + rad * 1.2); ctx.fill(); }
  const pt = () => { const a = r() * TAU, d = Math.sqrt(r()) * rad; return [cx + Math.cos(a) * d * 1.25, cy - Math.abs(Math.sin(a)) * d * .7 + Math.sin(a) * d * .25]; };
  for (let i = 0; i < 24; i++) { const [x, y] = pt(), sz = rad * r.range(.2, .34), c0 = cmul(cmix(base[(r() * base.length) | 0], [110, 40, 60], .35), .62), g = ctx.createRadialGradient(x, y, sz * .1, x, y, sz * 1.4); g.addColorStop(0, css(c0, .95)); g.addColorStop(1, css(c0, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, sz * 1.5, sz * 1.1, 0, 0, TAU); ctx.fill(); }
  for (let i = 0; i < 300; i++) { const [x, y] = pt(), lit = clamp(.5 + (x - cx) / rad * .28 - (y - cy) / rad * .22 + r.sym(.28)), c0 = base[(r() * base.length) | 0], col = lit > .5 ? cmix(c0, [255, 240, 160], (lit - .5) * .9) : cmul(cmix(c0, [110, 40, 60], .3), .7 + lit * .6), sz = rad * r.range(.03, .06); ctx.fillStyle = css(col); ctx.beginPath(); ctx.ellipse(x, y, sz * 1.6, sz, r() * TAU, 0, TAU); ctx.fill(); }
  ctx.fillStyle = 'rgba(40,20,20,.18)'; ctx.beginPath(); ctx.ellipse(cx + rad * .25, cy + rad * .1, rad * .8, rad * .35, 0, 0, TAU); ctx.fill();
}
const MAPLE = ['#C8321E', '#E0502A', '#A81E1E', '#F08A32'], GINKGO = ['#F2C230', '#E8A818', '#FFD84A', '#D89A10'];
function roofPaint(ctx, cx, y, w, h, over, col = '#2A2F3A', rim = '#4A5262') { // hip roof with curved eaves, shaded tile courses, sunlit right rim and a dark eave underside
  const hw = w / 2, o = over, path = () => { ctx.beginPath(); ctx.moveTo(cx - hw - o, y + h); ctx.quadraticCurveTo(cx - hw * .6, y + h * .78, cx - hw * .42, y + h * .12); ctx.lineTo(cx - hw * .3, y); ctx.lineTo(cx + hw * .3, y); ctx.lineTo(cx + hw * .42, y + h * .12); ctx.quadraticCurveTo(cx + hw * .6, y + h * .78, cx + hw + o, y + h); ctx.quadraticCurveTo(cx, y + h * 1.12, cx - hw - o, y + h); ctx.closePath(); };
  ctx.save(); path(); const g = ctx.createLinearGradient(cx - hw, y, cx + hw, y + h * 1.1); g.addColorStop(0, '#12151E'); g.addColorStop(.5, col); g.addColorStop(1, '#46506A'); ctx.fillStyle = g; ctx.fill(); ctx.clip();
  for (let i = 1; i < 20; i++) { const f = i / 20, yy = y + h * f * 1.0, xx = hw * (.3 + f * .85); ctx.strokeStyle = i % 2 ? rim : 'rgba(8,10,16,.55)'; ctx.globalAlpha = i % 2 ? .55 : .8; ctx.lineWidth = Math.max(1, h * .011); ctx.beginPath(); ctx.moveTo(cx - xx, yy); ctx.quadraticCurveTo(cx, yy + h * .045, cx + xx, yy); ctx.stroke(); }
  ctx.globalAlpha = 1; const sg = ctx.createLinearGradient(cx + hw * .2, y, cx + hw * 1.1, y + h); sg.addColorStop(0, 'rgba(255,190,130,0)'); sg.addColorStop(1, 'rgba(255,190,130,.38)'); ctx.fillStyle = sg; ctx.fillRect(cx - hw - o, y - 4, w + o * 2, h * 1.2);
  const eg = ctx.createLinearGradient(0, y + h * .78, 0, y + h * 1.12); eg.addColorStop(0, 'rgba(0,0,0,0)'); eg.addColorStop(1, 'rgba(6,6,12,.6)'); ctx.fillStyle = eg; ctx.fillRect(cx - hw - o, y + h * .78, w + o * 2, h * .4); ctx.restore();
  ctx.fillStyle = rim; ctx.fillRect(cx - hw * .3, y - h * .04, hw * .6, h * .05); ctx.fillStyle = 'rgba(255,210,150,.55)'; ctx.fillRect(cx, y - h * .04, hw * .3, h * .012);
  ctx.strokeStyle = '#14161C'; ctx.lineWidth = Math.max(1.5, h * .014); path(); ctx.stroke();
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

let _mottle = null;
function mottleTex() { // low-frequency value noise + streaks: overlaid on the flat vector paint so it reads as a painted plate
  if (_mottle) return _mottle; const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d'), img = x.createImageData(512, 512);
  for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) { let v = 0, a = .5, f = 1 / 96; for (let o = 0; o < 4; o++) { v += a * (noise2(i * f + o * 7.3, j * f * 1.7 + o * 3.1) * .5 + .5); a *= .5; f *= 2; } const g = Math.max(0, Math.min(255, v * 255 * 1.1)), k = (j * 512 + i) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = g; img.data[k + 3] = 255; }
  x.putImageData(img, 0, 0); _mottle = c; return c;
}
function paintFinish(ctx, t, kind) {
  // atmospheric haze band + sun shafts
  const hz = ctx.createLinearGradient(0, H * .5, 0, H * .72); hz.addColorStop(0, 'rgba(255,214,176,0)'); hz.addColorStop(.5, 'rgba(255,214,176,.22)'); hz.addColorStop(1, 'rgba(255,214,176,0)'); ctx.fillStyle = hz; ctx.fillRect(0, H * .5, W, H * .22);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const r = RNG(33);
  for (let i = 0; i < 6; i++) { const x0 = W * (.55 + r() * .7), w0 = 40 + r() * 90, sway = Math.sin(t * .4 + i * 1.7) * 14; ctx.fillStyle = `rgba(255,214,150,${.035 + r() * .03})`; ctx.beginPath(); ctx.moveTo(x0 + sway, -20); ctx.lineTo(x0 + w0 + sway, -20); ctx.lineTo(x0 - W * .55 + w0 * 1.6, H); ctx.lineTo(x0 - W * .55, H); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  // painterly mottle (overlay) + hand-brush streaks
  const m = mottleTex(); ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .34; ctx.drawImage(m, 0, 0, 512, 512, 0, 0, W, H); ctx.globalAlpha = .18; ctx.drawImage(m, 0, 0, 512, 512, -90, -40, W * 1.3, H * 1.3); ctx.restore();
  ctx.save(); ctx.lineCap = 'round'; for (let i = 0; i < 150; i++) { const x = r() * W, y = r() * H, l = 30 + r() * 120, a = -.15 + r.sym(.25); ctx.strokeStyle = r() < .5 ? 'rgba(255,236,200,.05)' : 'rgba(60,30,50,.05)'; ctx.lineWidth = 2 + r() * 5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke(); } ctx.restore();
  // colour grade: cool shade up top, warm glow low
  const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(60,70,130,.14)'); gr.addColorStop(.6, 'rgba(255,170,90,.06)'); gr.addColorStop(1, 'rgba(90,40,30,.2)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  // dark foreground grass blades + blurred stems sway
  const rg = RNG(71); for (let i = 0; i < 70; i++) { const x = rg() * W * 1.1 - 40, h = 26 + rg() * 74 + (kind === 'path' ? 24 : 0), sw = Math.sin(t * 1.6 + i * .9) * 7 * (h / 100), wdt = 2.2 + rg() * 4.2; ctx.fillStyle = `rgba(${52 + (rg() * 26) | 0},${38 + (rg() * 18) | 0},${24},.82)`; ctx.beginPath(); ctx.moveTo(x - wdt, H + 4); ctx.quadraticCurveTo(x - wdt * .3 + sw * .4, H - h * .6, x + sw * 1.4, H - h); ctx.quadraticCurveTo(x + wdt * .5 + sw * .5, H - h * .5, x + wdt, H + 4); ctx.closePath(); ctx.fill(); }
}
function exteriorPaint(ctx, kind, t, u) {
  skyPaint(ctx, t);
  if (kind === 'wide') { const px = -u * 190, zoom = 1 + u * .13; ctx.save(); ctx.translate(W / 2, H * .6); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -H * .6);
    mountainLayer(ctx, H * .56, 90, '#8FA6C4', 3, px * .2, .8); mountainLayer(ctx, H * .6, 70, '#7690B0', 5, px * .35); treeMass(ctx, W * .15 + px * .4, H * .58, 130, MAPLE, 7, false); treeMass(ctx, W * .88 + px * .4, H * .6, 150, GINKGO, 8, false);
    const gy = H * .68; ctx.fillStyle = '#D8B260'; ctx.fillRect(-50, gy - 6, W + 100, H); const g = ctx.createLinearGradient(0, gy, 0, H); g.addColorStop(0, '#D8B260'); g.addColorStop(1, '#8A6A2A'); ctx.fillStyle = g; ctx.fillRect(-50, gy, W + 100, H);
    ctx.fillStyle = 'rgba(70,40,70,.2)'; ctx.beginPath(); ctx.moveTo(W * .56 + px * .8 - 280, gy + 2); ctx.lineTo(W * .56 + px * .8 + 290, gy + 2); ctx.lineTo(W * .56 + px * .8 - 40, gy + 160); ctx.lineTo(W * .56 + px * .8 - 690, gy + 160); ctx.closePath(); ctx.fill();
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
  paintFinish(ctx, t, kind); leafStorm(ctx, t, 46, 1.4); leafStorm(ctx, t, 14, 3.8);
}
// 2.5D door push: a painted timber gate (frame, lintel, plaster wall, two studded leaves) slides open and blows past the lens, revealing the real 3D hall behind it
function doorPush(ctx, u) {
  const cx = W / 2, cy = H * .56, zoomU = clamp((u - .3) / .7), s = 1 + .22 * u + 3.6 * Math.pow(zoomU, 1.9), open = ease.io2(clamp((u - .08) / .4));
  const ox = W * .2, oy = H * .13, ow = W * .6, oh = H * .74;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy);
  // plaster wall with timber battens around the opening
  ctx.save(); ctx.beginPath(); ctx.rect(-W * 3, -H * 3, W * 7, H * 7); ctx.rect(ox, oy, ow, oh); ctx.clip('evenodd');
  const wg = ctx.createLinearGradient(0, oy - H * .4, 0, oy + oh + H * .4); wg.addColorStop(0, '#CDBFA0'); wg.addColorStop(.35, '#EFE4C8'); wg.addColorStop(1, '#D9C9A6'); ctx.fillStyle = wg; ctx.fillRect(-W * 3, -H * 3, W * 7, H * 7);
  ctx.fillStyle = 'rgba(70,52,40,.9)'; for (let i = -9; i <= 9; i++) { const x = cx + i * W * .15; if (x > ox - 10 && x < ox + ow + 10) continue; ctx.fillRect(x - 9, -H * 3, 18, H * 7); }
  ctx.fillRect(-W * 3, oy - H * .12, W * 7, 16); ctx.fillRect(-W * 3, oy + oh + H * .05, W * 7, 16);
  const eg = ctx.createLinearGradient(0, oy - H * .4, 0, oy); eg.addColorStop(0, 'rgba(40,26,22,.55)'); eg.addColorStop(1, 'rgba(40,26,22,0)'); ctx.fillStyle = eg; ctx.fillRect(-W * 3, oy - H * .4, W * 7, H * .4);
  ctx.restore();
  // door leaves (clipped to the opening), sliding apart
  ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, ow, oh); ctx.clip();
  for (const sd of [-1, 1]) { const lx = sd < 0 ? ox - open * ow * .5 : ox + ow * .5 + open * ow * .5, lw = ow * .5 + 2;
    const g = ctx.createLinearGradient(lx, 0, lx + lw, 0); g.addColorStop(0, '#6E4A32'); g.addColorStop(.5, '#7A5438'); g.addColorStop(1, '#5E3E2A'); ctx.fillStyle = g; ctx.fillRect(lx, oy, lw, oh);
    ctx.strokeStyle = 'rgba(30,18,12,.55)'; ctx.lineWidth = 3; for (let i = 1; i < 8; i++) { ctx.beginPath(); ctx.moveTo(lx + i * lw / 8, oy); ctx.lineTo(lx + i * lw / 8, oy + oh); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,200,150,.14)'; ctx.lineWidth = 2; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(lx + i * lw / 8 + 5, oy + 6); ctx.lineTo(lx + i * lw / 8 + 5, oy + oh - 6); ctx.stroke(); }
    for (const fy of [.2, .52, .84]) { ctx.fillStyle = '#2A2422'; ctx.fillRect(lx, oy + oh * fy - 14, lw, 28); ctx.fillStyle = '#6A625A'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(lx + (i + .5) * lw / 6, oy + oh * fy, 5, 0, TAU); ctx.fill(); } }
    ctx.fillStyle = '#2A2422'; ctx.beginPath(); ctx.arc(sd < 0 ? lx + lw - 38 : lx + 38, oy + oh * .52, 26, 0, TAU); ctx.fill(); ctx.fillStyle = '#8A7A66'; ctx.beginPath(); ctx.arc(sd < 0 ? lx + lw - 38 : lx + 38, oy + oh * .52, 15, 0, TAU); ctx.fill(); }
  ctx.restore();
  // timber frame: posts, lintel with kamoi beam, threshold
  ctx.fillStyle = '#4A3226'; ctx.fillRect(ox - 48, oy - 70, 48, oh + 70 + 34); ctx.fillRect(ox + ow, oy - 70, 48, oh + 70 + 34); ctx.fillRect(ox - 70, oy - 112, ow + 140, 42); ctx.fillStyle = '#3A281E'; ctx.fillRect(ox - 48, oy - 70, ow + 96, 70); ctx.fillStyle = '#5A4030'; ctx.fillRect(ox - 48, oy + oh, ow + 96, 34);
  ctx.strokeStyle = 'rgba(20,12,8,.5)'; ctx.lineWidth = 2; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(ox - 40 + i * 9, oy - 60); ctx.lineTo(ox - 40 + i * 9, oy + oh); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ox + ow + 8 + i * 9, oy - 60); ctx.lineTo(ox + ow + 8 + i * 9, oy + oh); ctx.stroke(); }
  ctx.restore();
  if (open > .02) glow2D(ctx, cx, cy, 320 + 700 * open, [255, 232, 180], .22 * Math.min(1, open * 2) * (1 - zoomU));
}
// shots (pre-roll): fight timestamps stay on the storyboard grid, intro lives at t < 0
{
  const mk = (t0, t1, kind, post) => SHOT(t0, t1, { id: 'ext-' + kind + t0, world: false, hold: 1, cam: () => ({ pos: [0, 1, 0], tgt: [0, 1, 1], fov: 50, roll: 0 }), pal: 0,
    pre: (R, sc, ta, t) => { exteriorPaint(R.bg, kind, t, clamp((t - t0) / (t1 - t0))); },
    post: (p, t, u) => { warmPost(p); p.bloom = .3; p.bloomTh = .82; p.vig = .5; p.contrast = 1.12; if (post) post(p, t, u); } });
  mk(-INTRO, -8.6, 'wide'); mk(-8.6, -5.6, 'path'); SHOT(-5.6, -3.2, { id: 'ext-door', room: 'hall', pal: 0, hold: 2, rays: 1.3, cam: (t) => { const u = clamp((t + 5.6) / 2.4); return { pos: V(3.6, 1.65, lerp(-6.5, -2.4, ease.io2(u))), tgt: V(3.6, 1.95, 40), fov: lerp(58, 50, u), roll: 0 }; },
    fx: (R, sc, ta, t) => { fgOnTop(sc, (ctx) => doorPush(ctx, clamp((t + 5.6) / 2.4))); }, post: (p, t) => { warmPost(p); p.bloom = .55; p.flash = [1, .96, .86, Math.max(0, 1 - Math.abs(t + 4.7) * 3) * .45 + clamp((t + 3.45) * 4) * .55]; } });
}

// Act-1 wides get wind-blown leaves drifting through the hall (night / white-out shots do not)
for (const id of ['intro-hall', 'intro-b', 'stance-1', 'stance-2', 'ex-1', 'ex-2', 'ex-3', 'ex-4']) { const sh = SHOTS.find((x) => x.id === id); if (sh && !sh.leaves) sh.leaves = 10; }
