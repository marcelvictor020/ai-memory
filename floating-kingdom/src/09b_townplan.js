// ============================================================================
// Castle-town planner: 2-voxel occupancy grid, street network, plazas, lot packer, bridges, street furniture, town trees
// ============================================================================
const TOWN = { cell: 2, gx0: -440, gz0: -340, nx: 440, nz: 400, grid: null, buildings: [], roads: [], plazas: [], bridges: [], counts: {} };
const tgi = (x, z) => ((z - TOWN.gz0) >> 1) * TOWN.nx + ((x - TOWN.gx0) >> 1);
const tgOK = (x, z) => x >= TOWN.gx0 && z >= TOWN.gz0 && x < TOWN.gx0 + TOWN.nx * 2 && z < TOWN.gz0 + TOWN.nz * 2;
const cellRange = (a0, a1, base) => [(Math.floor(a0) - base) >> 1, (Math.ceil(a1) - base) >> 1];
function tgMarkRect(x0, z0, x1, z1, v, onlyFree = false) { const [i0, i1] = cellRange(x0, x1, TOWN.gx0), [j0, j1] = cellRange(z0, z1, TOWN.gz0); for (let j = Math.max(0, j0); j <= Math.min(TOWN.nz - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(TOWN.nx - 1, i1); i++) { const k = j * TOWN.nx + i; if (!onlyFree || TOWN.grid[k] === 0) TOWN.grid[k] = v; } }
function tgMarkDisc(cx, cz, r, v) { for (let z = Math.floor(cz - r); z <= cz + r; z += 2) for (let x = Math.floor(cx - r); x <= cx + r; x += 2) if (tgOK(x, z) && Math.hypot(x - cx, z - cz) <= r) TOWN.grid[tgi(x, z)] = v; }
function tgFree(x0, z0, x1, z1) { const [i0, i1] = cellRange(x0, x1, TOWN.gx0), [j0, j1] = cellRange(z0, z1, TOWN.gz0); if (i0 < 0 || j0 < 0 || i1 >= TOWN.nx || j1 >= TOWN.nz) return false; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (TOWN.grid[j * TOWN.nx + i] !== 0) return false; return true; }
const segDist = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = clamp(((px - ax) * dx + (pz - az) * dz) / l2); return Math.hypot(px - (ax + dx * t), pz - (az + dz * t)); };

// street definitions: [x0,z0,x1,z1,width,kind]
const STREETS = [
  [0, -30, 0, 6, 16, 'avenue'],
  [-14, 76, -14, 320, 9, 'lane'], [14, 76, 14, 320, 9, 'lane'],
  [-340, 112, 340, 112, 14, 'main'], [-340, 164, 340, 164, 9, 'street'], [-330, 216, 330, 216, 9, 'street'], [-300, 268, 300, 268, 9, 'street'], [-220, 320, 220, 320, 9, 'street'],
  [-142, -20, 130, -20, 9, 'street'],
  [-64, 100, -64, 330, 9, 'street'], [64, 100, 64, 330, 9, 'street'],
  [-166, 100, -166, 300, 9, 'street'], [166, 100, 166, 300, 9, 'street'], [-244, 100, -244, 260, 9, 'street'], [244, 100, 244, 260, 9, 'street'], [-316, 120, -316, 220, 9, 'street'], [316, 120, 316, 220, 9, 'street'],
  [-60, -60, -60, 100, 9, 'lane'], [60, -60, 60, 100, 9, 'lane'], [-60, 52, 60, 52, 9, 'lane'], [-60, -60, 60, -60, 9, 'lane'],
];
const PLAZAS = [{ x: -39, z: 190, w: 46, d: 38, name: 'West Market' }, { x: 39, z: 190, w: 46, d: 38, name: 'East Market' }];

function planTown() {
  const M = MAIN_ISLE; TOWN.grid = new Uint8Array(TOWN.nx * TOWN.nz);
  for (let z = TOWN.gz0; z < TOWN.gz0 + TOWN.nz * 2; z += 2) for (let x = TOWN.gx0; x < TOWN.gx0 + TOWN.nx * 2; x += 2) {
    let v = 0; if (!M.has(x, z) || M.dn[M.idx(x, z)] > 0.9) v = 2; else if (M.wm[M.idx(x, z)] || M.nw2[M.idx(x, z)]) v = 2; else if (M.topAt(x, z) > 3 || M.topAt(x, z) < -2) v = 2; TOWN.grid[tgi(x, z)] = v;
  }
  // castles, pond, forecourts
  tgMarkRect(-112, -212, 112, -24, 2); tgMarkRect(-330, -64, -124, 108, 2); tgMarkRect(156, -66, 300, 98, 2); tgMarkDisc(0, 40, 44, 2);
  // streets
  for (const [x0, z0, x1, z1, w, kind] of STREETS) {
    const pad = Math.ceil(w / 2) + 3; const xa = Math.min(x0, x1) - pad, xb = Math.max(x0, x1) + pad, za = Math.min(z0, z1) - pad, zb = Math.max(z0, z1) + pad;
    for (let z = za; z <= zb; z++) for (let x = xa; x <= xb; x++) { if (!M.has(x, z) || M.wm[M.idx(x, z)]) continue; const d = segDist(x, z, x0, z0, x1, z1); if (d <= w / 2) { const i = M.idx(x, z); if (M.dn[i] < 0.86) { M.sm[i] = (hash2(x, z) < 0.12) ? K.cobbleD : (hash2(x + 5, z) < 0.18 ? K.cobbleL : K.cobble); if (((x - TOWN.gx0) & 1) === 0 && ((z - TOWN.gz0) & 1) === 0 && tgOK(x, z)) TOWN.grid[tgi(x, z)] = 1; } } }
    TOWN.roads.push({ x0, z0, x1, z1, w, kind });
  }
  // plazas
  for (const P of PLAZAS) { for (let z = P.z - (P.d >> 1); z <= P.z + (P.d >> 1); z++) for (let x = P.x - (P.w >> 1); x <= P.x + (P.w >> 1); x++) if (M.has(x, z) && !M.wm[M.idx(x, z)]) { const i = M.idx(x, z), ch = (((x >> 2) + (z >> 2)) & 1); M.sm[i] = ch ? K.stoneL : K.cobbleL; } tgMarkRect(P.x - (P.w >> 1) - 1, P.z - (P.d >> 1) - 1, P.x + (P.w >> 1) + 1, P.z + (P.d >> 1) + 1, 4); TOWN.plazas.push(P); }
  // the avenue gets a stone-flagged centre strip, the lotus pond gets a sandy rim
  for (let z = -30; z <= 6; z++) for (let x = -3; x <= 3; x++) if (M.has(x, z)) M.sm[M.idx(x, z)] = ((z >> 1) & 1) ? K.stoneL : K.ivoryStone;
  // garden lawns paths between the castles
  for (let z = -46; z <= 98; z++) for (let x = -200 >> 0; x <= 200; x++) { if (!M.has(x, z)) continue; const i = M.idx(x, z); if (M.wm[i]) continue; const n = fbm2(x * 0.03, z * 0.03, 2, 5); if (!M.sm[i] && n > 0.62) M.sm[i] = K.grass3; }
}

// ---- lot packer ----
const TYPE_PLAN = [['house', 0.42], ['shop', 0.2], ['inn', 0.05], ['workshop', 0.06], ['kura', 0.08], ['bath', 0.025], ['library', 0.025], ['shrine', 0.025], ['temple', 0.015], ['zen', 0.03], ['pagoda', 0.012], ['bell', 0.012]];
const TYPE_CAP = { inn: 9, bath: 4, library: 3, shrine: 4, temple: 3, zen: 4, pagoda: 3, bell: 3, workshop: 8, kura: 12 };
function pickType(rr, nearPlaza, heavy) {
  let tot = 0; const w = TYPE_PLAN.map(([t, p]) => { let q = p; if (nearPlaza && (t === 'shop' || t === 'inn')) q *= 2.2; if ((TOWN.counts[t] || 0) >= (TYPE_CAP[t] || 999)) q = 0; if (heavy && (t === 'house')) q *= 1.3; tot += q; return q; });
  let r = rr() * tot; for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return TYPE_PLAN[i][0]; } return 'house';
}
function placeBuilding(type, rect, rot, rr, fl) { // rect = world footprint [x0,z0,x1,z1] -> TF origin by rotation
  const [x0, z0, x1, z1] = rect; let ox, oz, w, d; const rw = x1 - x0 + 1, rd = z1 - z0 + 1;
  if (rot === 0) { ox = x0; oz = z0; w = rw; d = rd; } else if (rot === 2) { ox = x1; oz = z1; w = rw; d = rd; } else if (rot === 1) { ox = x1; oz = z0; w = rd; d = rw; } else { ox = x0; oz = z1; w = rd; d = rw; }
  const gy = Math.max(topY(x0, z0), topY(x1, z1), topY(x0, z1), topY(x1, z0)) + 1, cx = (x0 + x1) >> 1;
  const b = { type, ox, oz, rot, w, d, y: gy, floors: fl, dist: districtAt(cx), rr, seed: Math.abs(ox * 7 + oz * 13) }; BUILDERS[type](b); TOWN.buildings.push(Object.assign({ cx, cz: (z0 + z1) >> 1 }, b)); TOWN.counts[type] = (TOWN.counts[type] || 0) + 1;
}
function tryLot(cx, cz, side, axis, rr, nearPlaza) {
  // side: +1/-1 which side of the street the lot is on; axis 'x' (street runs along x) or 'z'. (cx,cz) is the lot's anchor on the street edge.
  const first = pickType(rr, nearPlaza, false); const order = [first]; for (const f of ['house', 'kura', 'house']) if (!order.includes(f) || f === 'house') order.push(f);
  for (let k = 0; k < order.length; k++) {
    const type = order[k], sizes = SIZES[type], sz = sizes[rr.int(0, sizes.length - 1)]; let [lw, ld, fl] = sz; if (type === 'house' && rr() < 0.5) lw += rr.int(0, 3);
    let rect, rot;
    if (axis === 'x') { const zA = side > 0 ? cz : cz - ld + 1, zB = side > 0 ? cz + ld - 1 : cz; rect = [cx, zA, cx + lw - 1, zB]; rot = side > 0 ? 2 : 0; }
    else { const xA = side > 0 ? cx : cx - ld + 1, xB = side > 0 ? cx + ld - 1 : cx; rect = [xA, cz, xB, cz + lw - 1]; rot = side > 0 ? 1 : 3; }
    const m = 2; if (!tgFree(rect[0] - m, rect[1] - m, rect[2] + m, rect[3] + m)) continue;
    placeBuilding(type, rect, rot, rr, fl); tgMarkRect(rect[0], rect[1], rect[2], rect[3], 3); return { ok: true, w: lw + 1 };
  }
  return { ok: false, w: 3 };
}
function packStreet(r, rr) {
  const horiz = Math.abs(r.x1 - r.x0) >= Math.abs(r.z1 - r.z0), half = Math.ceil(r.w / 2) + 3;
  const len = horiz ? Math.abs(r.x1 - r.x0) : Math.abs(r.z1 - r.z0), a0 = horiz ? Math.min(r.x0, r.x1) : Math.min(r.z0, r.z1);
  for (const side of [1, -1]) {
    let t = 0; while (t < len - 6) {
      const a = a0 + t, near = TOWN.plazas.some((P) => Math.abs((horiz ? a : r.x0) - P.x) < 50 && Math.abs((horiz ? r.z0 : a) - P.z) < 42);
      const cx = horiz ? a : r.x0 + side * half, cz = horiz ? r.z0 + side * half : a;
      const res = tryLot(cx, cz, side, horiz ? 'x' : 'z', rr, near);
      t += res.ok ? res.w : 3;
    }
  }
}
// ---- bridges over water where a street crosses a canal/river ----
function stoneBridge(ax, az, bx, bz, w, name) { // arched stone bridge along the line (ax,az)->(bx,bz), deck on the bank level
  const L = Math.round(Math.hypot(bx - ax, bz - az)), dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz, nz = dx, hm = Math.min(5, 2 + L / 8), gy = 0;
  for (let i = 0; i <= L; i++) {
    const t = i / L, h = Math.round(hm * (1 - Math.pow(2 * t - 1, 2))), px = ax + dx * i, pz = az + dz * i;
    for (let k = -(w >> 1); k <= (w >> 1); k++) {
      const x = Math.round(px + nx * k), z = Math.round(pz + nz * k), edge = Math.abs(k) === (w >> 1);
      const deck = gy + h + 0; W.col(x, z, deck - 2, deck + 1, edge ? K.stoneL : (((i >> 1) + k) & 1 ? K.cobble : K.cobbleL));
      if (edge) { W.col(x, z, deck + 1, deck + 3, K.stone); W.set(x, deck + 3, z, K.stoneL); if (i % 8 === 0) { W.col(x, z, deck + 3, deck + 6, K.stoneL); W.set(x, deck + 6, z, K.lantern); } }
      if (i < 3 || i > L - 3) W.col(x, z, -6, deck - 2, K.stone);          // abutments
    }
  }
  TOWN.bridges.push({ x: (ax + bx) / 2, z: (az + bz) / 2, w, L, name });
}
function planBridges() {
  const M = MAIN_ISLE; const seen = [];
  for (const r of TOWN.roads) {
    const L = Math.hypot(r.x1 - r.x0, r.z1 - r.z0), dx = (r.x1 - r.x0) / L, dz = (r.z1 - r.z0) / L; let inW = false, s0 = 0;
    for (let i = 0; i <= L; i++) {
      const x = Math.round(r.x0 + dx * i), z = Math.round(r.z0 + dz * i), wat = M.isWater(x, z) && !(Math.hypot(x, z - 40) < 36);
      if (wat && !inW) { inW = true; s0 = i; } if ((!wat || i === L) && inW) { inW = false; const a = Math.max(0, s0 - 5), b = Math.min(L, i + 5); const key = Math.round((r.x0 + dx * s0) / 6) + ',' + Math.round((r.z0 + dz * s0) / 6) + ',' + (dx ? 'h' : 'v'); if (b - a >= 6 && !seen.includes(key)) { seen.push(key); stoneBridge(r.x0 + dx * a, r.z0 + dz * a, r.x0 + dx * b, r.z0 + dz * b, r.w - 1, 'bridge'); } }
    }
  }
}
// the red arched bridge across the lotus pond (avenue continues over it)
function redBridge() {
  const z0 = 4, z1 = 76, w = 10;
  for (let z = z0; z <= z1; z++) {
    const t = (z - z0) / (z1 - z0), h = Math.round(7 * Math.sin(t * PI) ** 0.9), deck = h + 0;
    for (let x = -(w >> 1); x <= (w >> 1); x++) {
      const edge = Math.abs(x) === (w >> 1);
      W.col(x, z, deck - 1, deck + 1, edge ? K.lacquerD : (((z >> 1) + x) & 1 ? K.plank : K.plankD));
      if (edge) { W.col(x, z, deck + 1, deck + 4, K.lacquer); W.set(x, deck + 4, z, K.gold); }
      if (!edge && z % 3 === 0 && Math.abs(x) <= 1) W.set(x, deck + 1, z, K.plankD);
    }
    if ((z - z0) % 9 === 0) for (const sx of [-(w >> 1), (w >> 1)]) { W.col(sx, z, deck + 1, deck + 8, K.lacquer); W.set(sx, deck + 8, z, K.goldL); W.set(sx, deck + 9, z, K.lantern); W.col(sx, z, deck - 3, deck - 1, K.lacquerD); }
    if (z % 6 === 0) for (const sx of [-(w >> 1) + 2, (w >> 1) - 2]) { W.col(sx, z, deck - 5, deck - 1, K.timberD); }
  }
  for (const [z, s] of [[z0 - 1, -1], [z1 + 1, 1]]) for (const sx of [-5, 5]) { W.box(sx - 1, 0, z - 1, 3, 3, 3, K.stoneL); W.box(sx, 3, z, 1, 6, 1, K.lacquer); W.set(sx, 9, z, K.lantern); }
}

// ---- street furniture + town planting ----
function lampLine(x0, z0, x1, z1, step, offset, rr) {
  const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L, nx = -dz, nz = dx;
  for (let s = 6; s < L - 4; s += step) for (const sd of [-1, 1]) { if (((s / step) | 0) % 2 === (sd > 0 ? 0 : 1)) continue; const x = Math.round(x0 + dx * s + nx * offset * sd), z = Math.round(z0 + dz * s + nz * offset * sd), M = MAIN_ISLE; if (!M.has(x, z) || M.isWater(x, z) || !tgOK(x, z) || TOWN.grid[tgi(x, z)] === 3 || TOWN.grid[tgi(x, z)] === 2) continue; lampPost(x, topY(x, z) + 1, z, { h: 9 }); }
}
function buildTownNature() {
  const rr = makeRng(5150), M = MAIN_ISLE;
  // avenues: cypress rows + lamp posts
  for (const sd of [-1, 1]) for (let z = -28; z < 4; z += 9) cypressTree(sd * 12, 1, z, 0.9);
  for (const sd of [-1, 1]) for (let z = 82; z < 250; z += 14) { cypressTree(sd * 22, 1, z, 0.85); }
  for (const r of TOWN.roads) if (r.kind !== 'lane') lampLine(r.x0, r.z0, r.x1, r.z1, r.kind === 'main' || r.kind === 'avenue' ? 30 : 44, r.w / 2 + 1, rr);
  // plaza dressing
  for (const P of TOWN.plazas) {
    fountain(P.x, 1, P.z, 8); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; bench(Math.round(P.x + Math.cos(a) * 13), 1, Math.round(P.z + Math.sin(a) * 13), k); }
    for (let i = -2; i <= 2; i++) { stall(P.x + i * 14 - 6, 1, P.z - (P.d >> 1) + 2, 0, rr.pick(['awnR', 'awnB', 'awnG', 'awnY']), rr); stall(P.x + i * 14 - 6, 1, P.z + (P.d >> 1) - 12, 2, rr.pick(['awnR', 'awnB', 'awnG', 'awnY']), rr); }
    for (const [dx, dz] of [[-22, -8], [22, -8], [-22, 8], [22, 8]]) sakuraTree(P.x + dx, 1, P.z + dz, 0.85);
    for (let k = 0; k < 6; k++) { barrelStack(P.x - 20 + k * 8, 1, P.z + 1, 2); }
    // string of lanterns criss-crossing the square
    for (const dz of [-6, 6]) { const y0 = 13; for (let x = P.x - 24; x <= P.x + 24; x++) { const sag = Math.round(2.5 * Math.pow((x - P.x) / 24, 2)); W.set(x, y0 + 2 - Math.round(2.5 - sag), P.z + dz, K.rope); if ((x - P.x) % 6 === 0) { W.set(x, y0 - Math.round(2.5 - sag), P.z + dz, K.lantern); W.set(x, y0 - 1 - Math.round(2.5 - sag), P.z + dz, K.lantern2 || K.lantern); } } for (const x of [P.x - 24, P.x + 24]) W.col(x, P.z + dz, 1, 15, K.timberD); }
  }
  // flowering street trees + hedges between lots
  for (const b of TOWN.buildings) { if (rr() < 0.34) { const a = rr() < 0.5 ? -1 : 1; const x = b.cx + a * (6 + rr.int(0, 6)), z = b.cz + rr.int(-6, 6); if (M.has(x, z) && !M.isWater(x, z) && TOWN.grid[tgi(x, z)] === 0) { if (rr() < 0.55) sakuraTree(x, topY(x, z) + 1, z, 0.7 + rr() * 0.4); else if (rr() < 0.5) mapleTree(x, topY(x, z) + 1, z, 0.8, rr() < 0.3); else pineTree(x, topY(x, z) + 1, z, 0.8); TOWN.grid[tgi(x, z)] = 5; } } }
  // flower beds + planters on empty street-side cells
  for (let z = TOWN.gz0; z < TOWN.gz0 + TOWN.nz * 2; z += 6) for (let x = TOWN.gx0; x < TOWN.gx0 + TOWN.nx * 2; x += 6) { if (!M.has(x, z) || M.isWater(x, z) || M.dn[M.idx(x, z)] > 0.8) continue; const g = TOWN.grid[tgi(x, z)]; if (g !== 0) continue; const r = rr(); if (r < 0.06) flowerBed(x, z, 3, 3, topY(x, z) + 1, rr); else if (r < 0.1) W.blob(x, topY(x, z) + 2, z, 2.2, K.hedge, x + z, 0.4, 0.7); }
}
// find a free rectangle for `type` near (px,pz), oriented towards the nearest street; returns true if placed
function nearestRoadDir(x, z, R = 24) { let best = null, bd = 1e9; for (let dz = -R; dz <= R; dz += 2) for (let dx = -R; dx <= R; dx += 2) { const px = x + dx, pz = z + dz; if (tgOK(px, pz) && TOWN.grid[tgi(px, pz)] === 1) { const d = Math.hypot(dx, dz); if (d < bd) { bd = d; best = [dx, dz]; } } } return best; }
function placeSite(type, px, pz, rr, radius = 70, m = 4) {
  const sizes = SIZES[type]; const sz = sizes[rr.int(0, sizes.length - 1)];
  for (let rad = 0; rad <= radius; rad += 4) for (let k = 0; k < Math.max(1, rad / 2); k++) {
    const a = rad === 0 ? 0 : (k / Math.max(1, rad / 2)) * TAU + rad * 0.7, x = Math.round(px + Math.cos(a) * rad), z = Math.round(pz + Math.sin(a) * rad); if (!tgOK(x, z) || TOWN.grid[tgi(x, z)] !== 0) continue;
    const best = nearestRoadDir(x, z, 30) || [0, 1]; const horiz = Math.abs(best[1]) >= Math.abs(best[0]); const rot = horiz ? (best[1] > 0 ? 0 : 2) : (best[0] > 0 ? 3 : 1); const rw = horiz ? sz[0] : sz[1], rd = horiz ? sz[1] : sz[0];
    const rect = [x - (rw >> 1), z - (rd >> 1), x - (rw >> 1) + rw - 1, z - (rd >> 1) + rd - 1]; if (!tgFree(rect[0] - m, rect[1] - m, rect[2] + m, rect[3] + m)) continue;
    placeBuilding(type, rect, rot, rr, sz[2]); tgMarkRect(rect[0], rect[1], rect[2], rect[3], 3); return true;
  }
  return false;
}
const CIVIC = [
  ['temple', -205, 140], ['temple', 205, 140], ['shrine', -250, 196], ['shrine', 250, 196], ['shrine', -110, 70], ['zen', -190, 240], ['zen', 190, 240], ['zen', 110, 84],
  ['bath', -105, 150], ['bath', 105, 150], ['bath', 0, 290], ['library', -112, 100], ['library', 116, 100], ['pagoda', -150, 185], ['pagoda', 150, 185], ['pagoda', -92, 20],
  ['bell', -34, 135], ['bell', 34, 135], ['bell', 0, 300], ['inn', -50, 232], ['inn', 50, 232], ['inn', -140, 236], ['inn', 140, 236],
  ['workshop', -200, 190], ['workshop', 200, 190], ['workshop', -100, 300], ['workshop', 100, 300], ['workshop', -130, 150], ['workshop', 130, 150],
];
async function buildTown(P) {
  const rr = makeRng(8128);
  redBridge(); planBridges(); await P(0.54);
  let civ = 0; for (const [t, x, z] of CIVIC) if (placeSite(t, x, z, rr, 140)) civ++;
  // streets in order of importance so the best lots go to the main street
  const order = TOWN.roads.filter((r) => r.kind !== 'avenue').sort((a, b) => b.w - a.w);
  let n = 0; for (const r of order) { packStreet(r, rr); n++; if (n % 3 === 0) await P(0.54 + 0.12 * n / order.length); }
  for (let pass = 0; pass < 2; pass++) for (const r of order) packStreet(r, rr);
  for (const r of TOWN.roads) if (r.kind === 'lane' && r.z0 < 90) packStreet(r, rr);
  // infill: slim 3-storey machiya, kura and small shops in leftover pockets next to a street
  let placedInfill = 0; const small = ['house', 'house', 'house', 'shop', 'kura', 'house'];
  for (let tries = 0; tries < 9000 && TOWN.buildings.length < 200; tries++) {
    const x = rr.int(-340, 340), z = rr.int(-30, 330); if (!tgOK(x, z) || TOWN.grid[tgi(x, z)] !== 0) continue;
    const best = nearestRoadDir(x, z, 20); if (!best) continue; const t = rr.pick(small); let sz = SIZES[t][rr.int(0, SIZES[t].length - 1)].slice(); if (t === 'house' && rr() < 0.6) sz = [rr.int(10, 12), rr.int(10, 12), 3];
    const horiz = Math.abs(best[1]) >= Math.abs(best[0]); const rot = horiz ? (best[1] > 0 ? 0 : 2) : (best[0] > 0 ? 3 : 1); const rw = horiz ? sz[0] : sz[1], rd = horiz ? sz[1] : sz[0];
    const rect = [x - (rw >> 1), z - (rd >> 1), x - (rw >> 1) + rw - 1, z - (rd >> 1) + rd - 1]; if (!tgFree(rect[0] - 2, rect[1] - 2, rect[2] + 2, rect[3] + 2)) continue;
    placeBuilding(t, rect, rot, rr, sz[2]); tgMarkRect(rect[0], rect[1], rect[2], rect[3], 3); placedInfill++;
  }
  console.log('FK town buildings', TOWN.buildings.length, 'civic', civ, 'infill', placedInfill, JSON.stringify(TOWN.counts));
  LANDMARKS.town = { x: 0, y: 8, z: 160 };
}
