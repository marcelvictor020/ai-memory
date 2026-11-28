// ============================================================================
// Floating islands: height maps, stratified undersides (sandstone -> slate), rivers / ponds, caves, vines, roots, crystals
// An island is generated from two height maps (top / bottom). Interior voxels that cannot be seen are written as INSIDE
// (invisible solid), so memory and mesh cost scale with the visible shell, not the volume.
// ============================================================================
const ISLANDS = [], WATERS = [], FALLS = [], LANDMARKS = {}, PADS = [], ROADS = [];
const NEG = -30000, POS = 30000;
const ROCK_IDS = ['rock1', 'rock2', 'rock3', 'rock4', 'rock5', 'rock6', 'rock7', 'rock8', 'rock9'];

class WaterBody {
  constructor(island, level, name) { this.island = island; this.level = level; this.name = name || ''; this.cells = new Map(); this.group = 'main'; this.mat = null; }
  add(x, z, fx = 0, fz = 0) { this.cells.set(x + ',' + z, [x, z, fx, fz]); }
  has(x, z) { return this.cells.has(x + ',' + z); }
}

class Island {
  constructor(o) {
    Object.assign(this, { id: 'isl', name: 'Island', cx: 0, cy: 0, cz: 0, rx: 100, rz: 100, rot: 0, depth: 80, amp: 3, shape: 0.2, seed: 1, rim: 8, stal: 1, hills: 1, grass: 'grass', cap: null, rockBias: 0, water: 0, vineDensity: 1, rootDensity: 1, crystalDensity: 1 }, o);
    this.pad = 14; this.x0 = Math.floor(this.cx - this.rx * 1.3) - this.pad; this.x1 = Math.ceil(this.cx + this.rx * 1.3) + this.pad; this.z0 = Math.floor(this.cz - this.rz * 1.3) - this.pad; this.z1 = Math.ceil(this.cz + this.rz * 1.3) + this.pad;
    this.nx = this.x1 - this.x0 + 1; this.nz = this.z1 - this.z0 + 1; const n = this.nx * this.nz;
    this.top = new Int16Array(n).fill(NEG); this.bot = new Int16Array(n).fill(POS); this.dn = new Float32Array(n).fill(9); this.sm = new Uint8Array(n); this.wm = new Uint8Array(n); this.wl = new Int16Array(n);
    this.nw1 = new Uint8Array(n); this.nw2 = new Uint8Array(n); this.rivers = []; this.ponds = []; this.plateaus = []; this.caves = []; this.falls = []; this.tierFalls = []; this.keepClear = [];
    this.waterBodies = []; ISLANDS.push(this);
  }
  idx(x, z) { return (z - this.z0) * this.nx + (x - this.x0); }
  inb(x, z) { return x >= this.x0 && x <= this.x1 && z >= this.z0 && z <= this.z1; }
  topAt(x, z) { if (!this.inb(x, z)) return NEG; return this.top[this.idx(x, z)]; }
  botAt(x, z) { if (!this.inb(x, z)) return POS; return this.bot[this.idx(x, z)]; }
  has(x, z) { return this.inb(x, z) && this.top[this.idx(x, z)] > NEG; }
  isWater(x, z) { return this.inb(x, z) && this.wm[this.idx(x, z)] > 0; }
  addRiver(pts, hw, o = {}) { this.rivers.push(Object.assign({ pts, hw, wl: this.cy - 3, speed: 0.7, bed: 3 }, o)); return this; }
  addPond(cx, cz, r, o = {}) { this.ponds.push(Object.assign({ cx, cz, r, wl: this.cy - 3, bed: 3, rough: 0.12 }, o)); return this; }
  addPlateau(cx, cz, rx, rz, h, o = {}) { this.plateaus.push(Object.assign({ cx, cz, rx, rz, h, blend: 14, rect: true }, o)); return this; }
  addCave(x, z, rx, ry, rz) { this.caves.push({ x, z, rx, ry, rz }); return this; }
  paint(x, z, id) { if (this.has(x, z)) this.sm[this.idx(x, z)] = id; }
  paintRect(x0, z0, x1, z1, id) { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.paint(x, z, id); }
  paintDisc(cx, cz, r, id) { const R = Math.ceil(r); for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) if (x * x + z * z <= r * r) this.paint(Math.round(cx + x), Math.round(cz + z), id); }
  newWater(level, name, group) { const w = new WaterBody(this, level, name); if (group) w.group = group; this.waterBodies.push(w); WATERS.push(w); return w; }

  // ---------- height maps ----------
  shapeIsland() {
    const { cx, cz, rx, rz, seed } = this, cr = Math.cos(this.rot), sr = Math.sin(this.rot);
    for (let z = this.z0; z <= this.z1; z++) for (let x = this.x0; x <= this.x1; x++) {
      const dx = x - cx, dz = z - cz, u = (dx * cr + dz * sr) / rx, v = (-dx * sr + dz * cr) / rz, d = Math.hypot(u, v); if (d > 1.35) continue;
      const ang = Math.atan2(v, u), lobe = (fbm2(Math.cos(ang) * 1.6 + seed * 3.1, Math.sin(ang) * 1.6 + seed * 1.7, 3, seed) - 0.5) * 2 * this.shape;
      const dE = d / (1 + lobe); if (dE > 1) continue;
      const i = this.idx(x, z); this.dn[i] = dE;
      let t = this.cy + ((fbm2(x * 0.012, z * 0.012, 3, seed + 3) - 0.5) * 2 * this.amp + (fbm2(x * 0.045, z * 0.045, 2, seed + 5) - 0.5) * this.amp * 0.5) * this.hills;
      t -= smooth(0.87, 1.0, dE) * 4.5;                        // rounded grassy lip
      this.top[i] = Math.round(t);
    }
    // plateaus (castle plots, squares): flatten terrain to a given height with a soft skirt
    for (const p of this.plateaus) {
      for (let z = Math.floor(p.cz - p.rz - p.blend); z <= Math.ceil(p.cz + p.rz + p.blend); z++) for (let x = Math.floor(p.cx - p.rx - p.blend); x <= Math.ceil(p.cx + p.rx + p.blend); x++) {
        if (!this.has(x, z)) continue; const i = this.idx(x, z); let dd;
        if (p.rect) { const ex = Math.max(Math.abs(x - p.cx) - p.rx, 0), ez = Math.max(Math.abs(z - p.cz) - p.rz, 0); dd = Math.hypot(ex, ez); }
        else { dd = Math.max(0, Math.hypot((x - p.cx) / p.rx, (z - p.cz) / p.rz) - 1) * Math.min(p.rx, p.rz); }
        if (dd > p.blend) continue; const k = smooth(0, p.blend, dd); this.top[i] = Math.round(lerp(p.h, this.top[i], k));
      }
    }
    // rivers: channel + stone banks; water mask with flow
    for (const r of this.rivers) this.carveRiver(r);
    for (const p of this.ponds) this.carvePond(p);
    this.computeNear();
    // bottom
    for (let z = this.z0; z <= this.z1; z++) for (let x = this.x0; x <= this.x1; x++) {
      const i = this.idx(x, z), top = this.top[i]; if (top === NEG) continue; const dE = this.dn[i];
      const cone = this.depth * Math.pow(Math.max(0, 1 - dE * dE), 0.85);
      const ridge = (1 - Math.abs(2 * vnoise2(x * 0.05, z * 0.05, this.seed + 21) - 1)) * this.depth * 0.14 * (1 - dE);
      const lumpy = (fbm2(x * 0.09, z * 0.09, 3, this.seed + 8) - 0.5) * this.depth * 0.22 * (0.4 + (1 - dE));
      const sv = vnoise2(x * 0.13, z * 0.13, this.seed + 9), stal = sv > 0.66 ? (sv - 0.66) / 0.34 * 30 * this.stal * smooth(0.02, 0.55, 1 - dE) : 0;
      let thick = this.rim + cone + ridge + lumpy + stal; thick = Math.max(this.rim * 0.8, Math.round(thick / 2) * 2);
      this.bot[i] = top - thick;
    }
  }
  computeNear() {
    const nx = this.nx, n = this.wm.length;
    for (let i = nx * 3; i < n - nx * 3; i++) if (this.wm[i]) for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const j = i + dz * nx + dx; this.nw2[j] = 1; if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) this.nw1[j] = 1; }
  }
  sampleRiver(r) {
    const P = r.pts, out = []; const cm = (p0, p1, p2, p3, t) => { const t2 = t * t, t3 = t2 * t; return [0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]; };
    for (let i = 0; i < P.length - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)], n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 0.8)); for (let k = 0; k < n; k++) out.push(cm(p0, p1, p2, p3, k / n)); }
    out.push(P[P.length - 1].slice()); return out;
  }
  carveRiver(r) {
    const S = this.sampleRiver(r), R = r.hw + 3, hw = r.hw; r.samples = S;
    const best = new Map();
    for (let k = 0; k < S.length; k++) {
      const a = S[Math.max(0, k - 1)], b = S[Math.min(S.length - 1, k + 1)]; let tx = b[0] - a[0], tz = b[1] - a[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      const [sx, sz] = S[k]; const hwk = r.widen ? hw * (1 + r.widen * k / S.length) : hw;
      for (let z = Math.floor(sz - R); z <= Math.ceil(sz + R); z++) for (let x = Math.floor(sx - R); x <= Math.ceil(sx + R); x++) {
        if (!this.has(x, z)) continue; const d = Math.hypot(x - sx, z - sz) - (hwk - hw), key = x + ',' + z, o = best.get(key); if (!o || d < o.d) best.set(key, { d, tx, tz, hwk });
      }
    }
    const wb = this.newWater(r.wl, r.name || 'river', r.group || 'main'); r.body = wb;
    if (r.fall !== false) r.pendingFall = true;
    for (const [key, o] of best) {
      const [x, z] = key.split(',').map(Number), i = this.idx(x, z);
      if (o.d <= hw) { this.top[i] = Math.min(this.top[i], r.wl - r.bed); if (this.wl[i] === 0 || true) { this.wm[i] = 1; this.wl[i] = r.wl; } wb.add(x, z, o.tx * r.speed, o.tz * r.speed); }
      else if (o.d <= hw + 3) { this.top[i] = Math.max(this.top[i], r.wl + 3); this.sm[i] = this.sm[i] || (r.bankSurf || 0); }
    }
    if (r.pendingFall) { // lip = last water sample inside the island; the river leaves over the rim as a waterfall
      for (let k = S.length - 1; k >= 1; k--) { const [sx, sz] = S[k]; if (wb.has(Math.round(sx), Math.round(sz))) { const a = S[Math.max(0, k - 3)]; let dx = sx - a[0], dz = sz - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; if (k < S.length - 2) { FALLS.push({ x: sx, z: sz, y: r.wl, dx, dz, w: Math.round(hw * 2 * (1 + (r.widen || 0))) + 2, drop: r.wl + 375, bulge: 0.5, island: this.id, name: r.name }); } break; } }
    }
  }
  carvePond(p) {
    const wb = this.newWater(p.wl, p.name || 'pond', p.group || 'main'); p.body = wb; const R = Math.ceil(p.r * 1.3) + 4;
    for (let z = Math.round(p.cz) - R; z <= Math.round(p.cz) + R; z++) for (let x = Math.round(p.cx) - R; x <= Math.round(p.cx) + R; x++) {
      if (!this.has(x, z)) continue; const ang = Math.atan2(z - p.cz, x - p.cx), rr = p.r * (1 + (fbm2(Math.cos(ang) * 1.3 + p.cx, Math.sin(ang) * 1.3 + p.cz, 3, this.seed + 55) - 0.5) * 2 * p.rough), d = Math.hypot(x - p.cx, (z - p.cz) * (p.sq || 1)), i = this.idx(x, z);
      if (d <= rr) { this.top[i] = Math.min(this.top[i], p.wl - p.bed); this.wm[i] = 1; this.wl[i] = p.wl; wb.add(x, z, 0, 0); } else if (d <= rr + 3) this.top[i] = Math.max(this.top[i], p.wl + (p.bank === undefined ? 2 : p.bank));
    }
  }

  // ---------- voxel writing ----------
  surfaceId(x, z, i) {
    if (this.sm[i]) return this.sm[i];
    const dE = this.dn[i], n = fbm2(x * 0.07, z * 0.07, 2, this.seed + 12), q = vnoise2(x * 0.3, z * 0.3, this.seed + 14);
    const g = this.grass; if (g === 'sand') return n > 0.55 ? K.beach : K.beach;
    if (g === 'dry') return n > 0.55 ? K.grassDry : n > 0.4 ? K.grass3 : K.grass2;
    if (g === 'dark') return n > 0.5 ? K.grassD : K.grass2;
    if (dE > 0.9 && q > 0.6) return K.grassD;
    return n > 0.62 ? K.grass3 : n > 0.4 ? K.grass1 : q > 0.8 ? K.grassD : K.grass2;
  }
  nearWater(i, r) { const nx = this.nx; for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { const j = i + dz * nx + dx; if (j >= 0 && j < this.wm.length && this.wm[j]) return true; } return false; }
  writeVoxels() {
    const { nx, seed } = this, W_ = W;
    const cave = (x, z) => { for (const c of this.caves) if (Math.abs(x - c.x) < c.rx + 5 && Math.abs(z - c.z) < c.rz + 5) return true; return false; };
    for (let z = this.z0; z <= this.z1; z++) for (let x = this.x0; x <= this.x1; x++) {
      const i = this.idx(x, z), top = this.top[i]; if (top === NEG) continue; const bot = this.bot[i];
      let lo = bot, hi = top;                       // interior bounds (exclusive of visible shell)
      const nb = [i - 1, i + 1, i - nx, i + nx];
      for (const j of nb) { const tj = this.top[j], bj = this.bot[j]; if (tj === NEG) { lo = POS; break; } if (bj > lo) lo = bj; if (tj < hi) hi = tj; }
      let ilo = lo + 1, ihi = hi - 1; if (cave(x, z)) { ilo = POS; ihi = NEG; }
      const col = (xx, y, zz) => this.colorAt(x, y, z, i, top, bot);
      if (ihi < ilo) { W_.col(x, z, bot, top + 1, col); continue; }
      W_.col(x, z, bot, ilo, col); W_.col(x, z, ihi + 1, top + 1, col);
      W_.set(x, ilo, z, INSIDE); W_.set(x, ihi, z, INSIDE);       // vertical skin
      for (const j of nb) {                                       // interior voxels touched by a neighbour's visible shell
        const tj = this.top[j], bj = this.bot[j]; let jlo = bj, jhi = tj; let ok = true; const nn = [j - 1, j + 1, j - nx, j + nx];
        for (const k of nn) { const tk = this.top[k], bk = this.bot[k]; if (tk === NEG) { ok = false; break; } if (bk > jlo) jlo = bk; if (tk < jhi) jhi = tk; }
        if (!ok) { const a0 = Math.max(ilo, bj), a1 = Math.min(ihi, tj); if (a1 >= a0) W_.col(x, z, a0, a1 + 1, INSIDE); continue; }
        const a0 = Math.max(ilo, bj), a1 = Math.min(ihi, jlo); if (a1 >= a0) W_.col(x, z, a0, a1 + 1, INSIDE);
        const b0 = Math.max(ilo, jhi), b1 = Math.min(ihi, tj); if (b1 >= b0) W_.col(x, z, b0, b1 + 1, INSIDE);
      }
    }
    for (const c of this.caves) this.carveCave(c);
  }
  colorAt(x, y, z, i, top, bot) {
    const dTop = top - y;
    if (dTop === 0) { if (this.wm[i]) return (hash2(x, z) < 0.5 ? K.cobbleD : K.cobble); return this.nw2[i] && !this.sm[i] ? K.beach : this.surfaceId(x, z, i); }
    if (this.wm[i]) return hash2(x + 7, z) < 0.5 ? K.cobbleD : K.cobble;
    if (this.nw1[i] && dTop < 12) return hash3i(x, y, z) < 0.3 ? K.cobbleD : K.cobble;
    if (dTop <= 2) return this.grass === 'sand' ? K.beach : (this.dirtId || K.dirt);
    if (dTop <= 4 && this.grass !== 'rock') return hash3i(x, y, z) < 0.5 ? K.dirtD : K.dirt;
    const t = (this.cy - y) / (this.depth + 26) + (fbm3(x * 0.05, y * 0.1, z * 0.05, 2, this.seed + 31) - 0.5) * 0.22 + this.rockBias;
    const band = Math.max(0, Math.min(8, Math.floor(t * 9.4)));
    return K[ROCK_IDS[band]];
  }
  carveCave(c) {
    const y = this.botAt(c.x, c.z) + c.ry * 0.6;
    W.ellipsoid(c.x, y, c.z, c.rx, c.ry, c.rz, 0);
    // floor + lanterns + crystals inside
    const fy = Math.round(y - c.ry * 0.55);
    for (let z = c.z - c.rz; z <= c.z + c.rz; z++) for (let x = c.x - c.rx; x <= c.x + c.rx; x++) { const d = Math.hypot((x - c.x) / c.rx, (z - c.z) / c.rz); if (d < 0.8 && W.get(x, fy + 1, z) === 0 && W.get(x, fy, z) !== 0) W.set(x, fy, z, hash2(x, z) < 0.4 ? K.plankD : K.plank); }
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + 0.3, px = Math.round(c.x + Math.cos(a) * c.rx * 0.6), pz = Math.round(c.z + Math.sin(a) * c.rz * 0.6); if (W.get(px, fy + 1, pz) === 0) { W.col(px, pz, fy + 1, fy + 3, K.timber); W.set(px, fy + 3, pz, K.lantern); } }
    for (let k = 0; k < 5; k++) { const a = hash2(k, c.x) * TAU, px = c.x + Math.cos(a) * c.rx * 0.5, pz = c.z + Math.sin(a) * c.rz * 0.5; crystalCluster(px, fy + 1, pz, 0.8, [K.crystalB, K.crystalG, K.crystalW][k % 3], 1 + k % 2); }
  }
  // ---------- underside decoration ----------
  decorate() {
    const rr = makeRng(this.seed * 977 + 13), cells = [];
    for (let z = this.z0; z <= this.z1; z += 2) for (let x = this.x0; x <= this.x1; x += 2) { const i = this.idx(x, z); if (this.top[i] === NEG) continue; cells.push([x, z, i]); }
    const nVines = Math.round(cells.length * 0.012 * this.vineDensity), nRoots = Math.round(cells.length * 0.004 * (this.rootDensity === undefined ? 1 : this.rootDensity)), nCry = Math.round(cells.length * 0.0035 * (this.crystalDensity === undefined ? 1 : this.crystalDensity));
    for (let k = 0; k < nVines; k++) { const [x, z, i] = rr.pick(cells); const dE = this.dn[i]; if (dE < 0.55) continue; const b = this.bot[i], len = rr.int(5, 26); const vine = rr() < 0.5 ? K.vine : K.leaf2; for (let y = 0; y < len; y++) { const sway = Math.round(Math.sin(y * 0.4 + k) * 0.6); const c = y > len - 3 && rr() < 0.5 ? K.leaf3 : vine; W.setAir(x + sway, b - 1 - y, z, c); if (rr() < 0.18) W.setAir(x + sway + (rr() < 0.5 ? 1 : -1), b - 1 - y, z, K.leaf3); } }
    for (let k = 0; k < nRoots; k++) { const [x, z, i] = rr.pick(cells); const dE = this.dn[i]; if (dE > 0.8) continue; this.hangRoot(x, this.bot[i] - 1, z, rr); }
    for (let k = 0; k < nCry; k++) { const [x, z, i] = rr.pick(cells); const dE = this.dn[i]; if (dE < 0.15 || dE > 0.82) continue; crystalCluster(x, this.bot[i] - 1, z, rr.range(0.6, 1.4), rr.pick([K.crystalB, K.crystalG, K.crystalP, K.crystalW]), 1, true); }
  }
  hangRoot(x, y, z, rr) {
    let px = x, py = y, pz = z, r = rr.range(1.2, 2.2); const len = rr.int(12, 34);
    for (let k = 0; k < len; k++) { W.blobSolid(px, py, pz, r, K.barkGiantD); py -= 1; px += Math.round((rr() - 0.5) * 1.4); pz += Math.round((rr() - 0.5) * 1.4); r = Math.max(0.6, r - 0.06); if (k % 7 === 5 && rr() < 0.7) { const dx = rr() < 0.5 ? -1 : 1; for (let j = 1; j < 6; j++) W.set(px + dx * j, py - (j >> 1), pz, K.barkGiantD); } }
  }
}
const hash2 = (x, z) => rnd3(x, 0, z, 77), hash3i = (x, y, z) => rnd3(x, y, z, 91);
// glowing crystal cluster; dir 1 = pointing up, hanging = pointing down/out
function crystalCluster(x, y, z, scale, id, n = 1, hanging = false) {
  const rr = makeRng(Math.abs(Math.round(x * 31 + y * 17 + z * 7)));
  for (let c = 0; c < n + 2; c++) {
    const len = Math.round((5 + rr() * 8) * scale), a = rr() * TAU, tilt = 0.25 + rr() * 0.4, dy = hanging ? -1 : 1;
    const ex = Math.cos(a) * tilt, ez = Math.sin(a) * tilt;
    for (let s = 0; s <= len; s++) { const f = s / len, rad = Math.max(0, (1 - f) * (1.1 + scale * 0.9)); const px = x + ex * s, py = y + dy * s * 0.95, pz = z + ez * s; if (rad < 0.45) { W.set(Math.round(px), Math.round(py), Math.round(pz), id); } else W.blobSolid(px, py, pz, rad, id); }
  }
}
// terrain helpers used by the structure generators
function topY(x, z) { for (const isl of ISLANDS) { const t = isl.topAt(x, z); if (t > NEG) return t; } return NEG; }
function islandAt(x, z) { for (const isl of ISLANDS) if (isl.has(x, z)) return isl; return null; }
