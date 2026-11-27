// Core: math, easing, deterministic RNG/noise, vectors, matrices, colour + palette system, 2D helpers.
const W = 1280, H = 720, TAU = Math.PI * 2, DEG = Math.PI / 180, FPS = 24, DUR = 54;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, x) => clamp((x - a) / (b - a));
const sstep = (a, b, x) => { const t = inv(a, b, x); return t * t * (3 - 2 * t); };
const fract = (x) => x - Math.floor(x);
const mod = (a, n) => ((a % n) + n) % n;
const sign = (x) => (x < 0 ? -1 : 1);

// ---------- easing: never move linearly; anticipation, snap, overshoot ----------
const ease = {
  lin: (t) => t,
  in2: (t) => t * t, out2: (t) => 1 - (1 - t) * (1 - t), io2: (t) => (t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)),
  in3: (t) => t * t * t, out3: (t) => 1 - Math.pow(1 - t, 3), io3: (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  in4: (t) => t * t * t * t, out4: (t) => 1 - Math.pow(1 - t, 4), out5: (t) => 1 - Math.pow(1 - t, 5),
  outBack: (t, s = 1.7) => { const u = t - 1; return 1 + u * u * ((s + 1) * u + s); },
  inBack: (t, s = 1.7) => t * t * ((s + 1) * t - s),
  // back-off (anticipation), fast strike, overshoot, settle
  snap: (t, back = .12, over = .1, t1 = .3, t2 = .65) => {
    if (t < t1) return -back * Math.sin((t / t1) * Math.PI / 2);
    if (t < t2) { const u = (t - t1) / (t2 - t1); return -back + (1 + over + back) * u * u * (3 - 2 * u); }
    const u = (t - t2) / (1 - t2); return 1 + over * (1 - Math.sin(u * Math.PI / 2));
  },
  // exponential spring settle (for hair / cloth / camera)
  spring: (t, k = 9, z = 5) => 1 - Math.exp(-z * t) * Math.cos(k * t),
};

// ---------- deterministic hash / rng / noise (every frame renders identically) ----------
function hash(x, y = 0, z = 0) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = (h + Math.imul(z | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function RNG(seed) { let s = seed >>> 0; const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.range = (a, b) => a + (b - a) * f(); f.int = (a, b) => Math.floor(a + (b - a + 1) * f()); f.pick = (arr) => arr[Math.floor(f() * arr.length)]; f.sym = (m = 1) => (f() * 2 - 1) * m; return f; }
function noise1(x, seed = 0) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i, seed), hash(i + 1, seed), u) * 2 - 1; }
function fbm1(x, seed = 0, o = 3) { let a = 1, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * noise1(x, seed + i * 17); n += a; a *= .5; x *= 2.03; } return s / n; }
function noise2(x, y, seed = 0) { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed), c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed); return lerp(lerp(a, b, ux), lerp(c, d, ux), uy) * 2 - 1; }

// ---------- vec3 / mat3 (row-major 9-array) ----------
const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const vmad = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vlen = (a) => Math.hypot(a[0], a[1], a[2]);
const vnorm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const vlerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const vdist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const M3I = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const m3v = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
const m3mul = (a, b) => [
  a[0] * b[0] + a[1] * b[3] + a[2] * b[6], a[0] * b[1] + a[1] * b[4] + a[2] * b[7], a[0] * b[2] + a[1] * b[5] + a[2] * b[8],
  a[3] * b[0] + a[4] * b[3] + a[5] * b[6], a[3] * b[1] + a[4] * b[4] + a[5] * b[7], a[3] * b[2] + a[4] * b[5] + a[5] * b[8],
  a[6] * b[0] + a[7] * b[3] + a[8] * b[6], a[6] * b[1] + a[7] * b[4] + a[8] * b[7], a[6] * b[2] + a[7] * b[5] + a[8] * b[8]];
const m3t = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
// +yaw turns forward(+z) toward +x ; +pitch tips forward(+z) downward ; +roll tips up(+y) toward -x
const mRX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c]; };
const mRY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
const mRZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, -s, c, 0, 0, 0, 1]; };
const mEuler = (yaw, pitch = 0, roll = 0) => m3mul(mRY(yaw), m3mul(mRX(pitch), mRZ(roll)));
function mAxis(ax, a) { // Rodrigues
  const [x, y, z] = vnorm(ax), c = Math.cos(a), s = Math.sin(a), t = 1 - c;
  return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
}

// ---------- colour ----------
function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
const cmix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const cmul = (c, k) => (typeof k === 'number' ? [c[0] * k, c[1] * k, c[2] * k] : [c[0] * k[0], c[1] * k[1], c[2] * k[2]]);
const cadd = (c, d, k = 1) => [c[0] + d[0] * k, c[1] + d[1] * k, c[2] + d[2] * k];
const css = (c, a = 1) => `rgba(${c[0] < 0 ? 0 : c[0] > 255 ? 255 : c[0] | 0},${c[1] < 0 ? 0 : c[1] > 255 ? 255 : c[1] | 0},${c[2] < 0 ? 0 : c[2] > 255 ? 255 : c[2] | 0},${a})`;
const lum = (c) => (c[0] * .299 + c[1] * .587 + c[2] * .114) / 255;

// ---------- palettes: warm day <-> cursed night (the switch is the story) ----------
const PAL_ROLES = {
  //        warm afternoon through paper screens (cream / honey wood / cool violet shadows)   indigo moonlight through shoji
  ceil: ['#3E2A24', '#090C1C'], ceilDark: ['#2A1C18', '#05070F'], beamLit: ['#7C5238', '#18204A'], beamMid: ['#5A3A28', '#10173A'], beamShade: ['#34242C', '#0A0F26'],
  wallFar: ['#8A7664', '#0A1030'], wallLit: ['#E8D8B2', '#2A3870'], wallMid: ['#C6B592', '#1C2754'], wallShade: ['#8C8096', '#101838'],
  pillLit: ['#8E5E3A', '#26327A'], pillMid: ['#5C3C28', '#161E4E'], pillShade: ['#33232C', '#0B1030'], pillDeep: ['#22150F', '#060A1C'],
  floorLit: ['#C98A50', '#202A66'], floorPatch: ['#F4C47C', '#3A4A9A'], floorMid: ['#8C5A34', '#141C48'], floorShade: ['#4A3640', '#0A0F2A'], floorFar: ['#A97444', '#121A44'],
  glow: ['#F4E2B8', '#3C4E9A'], glowEdge: ['#E0C28A', '#26367A'], glowCore: ['#FBEDCC', '#6A7EC8'],
  haze: ['#B89A84', '#0A1030'], hazeLit: ['#FFE9C4', '#3A4C9C'],
  line: ['#2A1A14', '#04061A'], lineSoft: ['#4A3024', '#0C1236'], deep: ['#1A100C', '#04061A'],
  rubble: ['#C8A070', '#1A2250'], rubbleTop: ['#E6C490', '#2E3C80'], wood: ['#B88A5A', '#1C2658'], woodDark: ['#6A4428', '#101840'], sky: ['#F7C795', '#16204A'], skyTop: ['#E8A08C', '#0A1030'], red: ['#B8362C', '#8A2438'], steel: ['#7C6A68', '#243060'],
  tatami: ['#B9B07A', '#2A3668'], tatamiShade: ['#8E8658', '#18204A'], tatamiEdge: ['#26261C', '#080C22'], paper: ['#F8EBCB', '#6C80C8'],
};
// character shading multipliers (albedo -> tone) per palette: [warm, night]
const TONE = {
  shadow: [[.55, .40, .42, 0, 0, 0], [.10, .15, .20, 0, 0, 2]],
  base: [[.86, .66, .58, 0, 0, 0], [.20, .29, .34, 0, 2, 4]],
  lit: [[1.0, .88, .72, 8, 4, 0], [.34, .48, .52, 0, 6, 8]],
  high: [[1.1, 1.0, .86, 22, 14, 4], [.58, .78, .80, 8, 28, 30]],
};
const PAL = { k: 0, dawn: 0, c: {}, s: {} };
const _palCache = {};
for (const r in PAL_ROLES) _palCache[r] = [hex(PAL_ROLES[r][0]), hex(PAL_ROLES[r][1])];
function setPalette(k, dawn = 0) {
  PAL.k = k; PAL.dawn = dawn;
  for (const r in _palCache) { let c = cmix(_palCache[r][0], _palCache[r][1], k); if (dawn > 0) c = cmix(c, [Math.min(255, c[0] * 1.08 + 38), c[1] * .86 + 26, c[2] * .86 + 40], dawn * .7); PAL.c[r] = c; PAL.s[r] = css(c); }
}
function tone(albedo, kind) { // kind: 'shadow'|'base'|'lit'|'high'
  const a = TONE[kind][0], b = TONE[kind][1], k = PAL.k;
  const m = [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)], o = [lerp(a[3], b[3], k), lerp(a[4], b[4], k), lerp(a[5], b[5], k)];
  return [albedo[0] * m[0] + o[0], albedo[1] * m[1] + o[1], albedo[2] * m[2] + o[2]];
}
setPalette(0);

// ---------- 2D helpers (flat point arrays [x0,y0,x1,y1,...]) ----------
function pathFlat(ctx, p, close = true) {
  ctx.beginPath(); ctx.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
  if (close) ctx.closePath();
}
function fillFlat(ctx, p, fill) { pathFlat(ctx, p); ctx.fillStyle = fill; ctx.fill(); }
function hull2(pts) { // pts: [[x,y],...] -> convex hull flat array (monotone chain)
  const a = pts.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  if (a.length < 3) return a.flat();
  const cr = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  const lo = []; for (const p of a) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  const up = []; for (let i = a.length - 1; i >= 0; i--) { const p = a[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  lo.pop(); up.pop(); return lo.concat(up).flat();
}
function clipConvex(subj, clip) { // Sutherland-Hodgman, both flat CCW/CW consistent convex polys
  let out = subj;
  const n = clip.length / 2;
  // determine clip winding
  let area = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += clip[i * 2] * clip[j * 2 + 1] - clip[j * 2] * clip[i * 2 + 1]; }
  const sgn = area >= 0 ? 1 : -1;
  for (let i = 0; i < n && out.length; i++) {
    const ax = clip[i * 2], ay = clip[i * 2 + 1], bx = clip[((i + 1) % n) * 2], by = clip[((i + 1) % n) * 2 + 1];
    const inp = out; out = [];
    const m = inp.length / 2;
    const side = (x, y) => sgn * ((bx - ax) * (y - ay) - (by - ay) * (x - ax));
    for (let k = 0; k < m; k++) {
      const px = inp[k * 2], py = inp[k * 2 + 1], qx = inp[((k + 1) % m) * 2], qy = inp[((k + 1) % m) * 2 + 1];
      const sp = side(px, py), sq = side(qx, qy);
      if (sp >= 0) { out.push(px, py); if (sq < 0) { const t = sp / (sp - sq); out.push(px + (qx - px) * t, py + (qy - py) * t); } }
      else if (sq >= 0) { const t = sp / (sp - sq); out.push(px + (qx - px) * t, py + (qy - py) * t); }
    }
  }
  return out;
}
function polyCentroid(p) { let x = 0, y = 0; const n = p.length / 2; for (let i = 0; i < n; i++) { x += p[i * 2]; y += p[i * 2 + 1]; } return [x / n, y / n]; }
function ellipsePts(cx, cy, rx, ry, rot = 0, n = 24) { const p = [], c = Math.cos(rot), s = Math.sin(rot); for (let i = 0; i < n; i++) { const a = (i / n) * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry; p.push(cx + x * c - y * s, cy + x * s + y * c); } return p; }
// tapered ink stroke along a polyline -> filled polygon (w0 at start, w1 at end)
function taperPoly(pts, w0, w1, bulge = 0) {
  const n = pts.length; if (n < 2) return [];
  const L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const u = i / (n - 1), w = (lerp(w0, w1, u) + bulge * Math.sin(u * Math.PI)) * .5;
    L.push(pts[i][0] - dy * w, pts[i][1] + dx * w); R.push(pts[i][0] + dy * w, pts[i][1] - dx * w);
  }
  const out = L.slice(); for (let i = n - 1; i >= 0; i--) out.push(R[i * 2], R[i * 2 + 1]);
  return out;
}
function bez2(a, b, c, t) { const u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; }
function bez3(a, b, c, d, t) { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; }
function distSeg(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1; const t = clamp(((px - ax) * dx + (py - ay) * dy) / l2); return Math.hypot(px - (ax + dx * t), py - (ay + dy * t)); }
