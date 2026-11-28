// ============================================================================
// Trees, plants and street props (world voxel coordinates; y = first voxel above ground)
// ============================================================================
const treeRng = (x, z) => makeRng(Math.abs(Math.round(x * 73 + z * 131 + 17)));
function sakuraTree(x, y, z, s = 1) {
  const r = treeRng(x, z), h = Math.round((9 + r() * 3) * s), seed = Math.round(x * 3 + z);
  let px = x, pz = z; for (let k = 0; k < h; k++) { const rad = 1.7 * s * (1 - k / h * 0.45); W.blobSolid(px, y + k, pz, Math.max(1, rad), (k < 3 && r() < 0.3) ? K.barkCherry : K.barkCherry); if (k > 2) { px += (r() - 0.5) * 0.9; pz += (r() - 0.5) * 0.9; } }
  const col = (xx, yy, zz) => { const n = vnoise3(xx * 0.33, yy * 0.33, zz * 0.33, seed); return n > 0.68 ? K.sakura3 : n > 0.36 ? K.sakura1 : n > 0.18 ? K.sakura2 : K.sakuraD; };
  const nb = 3 + Math.round(2 * s); const ends = [[px, y + h, pz, 6.2 * s]];
  for (let b = 0; b < nb; b++) { const a = r() * TAU + b, len = (6 + r() * 4) * s, ex = px + Math.cos(a) * len, ey = y + h - 2 + r() * 4 * s, ez = pz + Math.sin(a) * len; W.limb(px, y + h * 0.7, pz, ex, ey, ez, 1.1 * s, 0.6, K.barkCherry); ends.push([ex, ey + 2, ez, (4.4 + r() * 2.2) * s]); }
  for (const [ex, ey, ez, rad] of ends) { W.blob(ex, ey, ez, rad, col, seed + 1, 0.4, 0.78); if (r() < 0.8) W.blob(ex + (r() - 0.5) * rad, ey - rad * 0.5, ez + (r() - 0.5) * rad, rad * 0.55, col, seed + 5, 0.45, 0.8); }
}
function pineTree(x, y, z, s = 1) {
  const r = treeRng(x, z), h = Math.round((11 + r() * 3) * s); let px = x, pz = z, lean = (r() - 0.5) * 0.5, lean2 = (r() - 0.5) * 0.5;
  for (let k = 0; k < h; k++) { W.blobSolid(px, y + k, pz, Math.max(0.9, 1.5 * s * (1 - k / h * 0.5)), K.barkPine); px += lean * 0.4; pz += lean2 * 0.4; if (k % 4 === 0) { lean += (r() - 0.5) * 0.7; lean2 += (r() - 0.5) * 0.7; } }
  const pads = 4 + (s > 0.9 ? 1 : 0);
  for (let i = 0; i < pads; i++) { const t = i / (pads - 1), py = y + h * (0.42 + 0.58 * t), a = r() * TAU, off = (1 - t) * 4.5 * s + 1, cx = px + Math.cos(a) * off, cz = pz + Math.sin(a) * off, rad = (7.2 - t * 3.4) * s;
    W.limb(px, py - 2, pz, cx, py, cz, 0.8, 0.6, K.barkPine);
    W.blob(cx, py + 1, cz, rad, (xx, yy, zz) => { const n = vnoise3(xx * 0.4, yy * 0.4, zz * 0.4, 7); return yy > py + 1.5 ? (n > 0.55 ? K.pine2 : K.pine1) : (n > 0.5 ? K.pine1 : K.pine3); }, i + 3, 0.34, 0.36); }
  W.blob(px, y + h + 1, pz, 3.4 * s, (xx, yy, zz) => (vnoise3(xx * 0.5, yy * 0.5, zz * 0.5, 9) > 0.5 ? K.pine2 : K.pine1), 2, 0.3, 0.7);
}
function cypressTree(x, y, z, s = 1) {
  const r = treeRng(x, z), h = Math.round((24 + r() * 5) * s), R = 3.5 * s; W.blobSolid(x, y, z, 1.1, K.barkPine); W.col(x, z, y, y + 3, K.barkPine);
  for (let k = 3; k < h; k++) { const t = (k - 3) / (h - 3), rad = R * Math.pow(Math.sin(Math.min(1, t * 1.06 + 0.05) * PI * 0.92 + 0.12), 0.8) * (1 - t * 0.35) + 0.3; const n = vnoise3(x * 0.3, (y + k) * 0.5, z * 0.3, 3); W.cyl(x, z, rad + (n - 0.5) * 0.7, y + k, y + k + 1, (xx, yy, zz) => (vnoise3(xx * 0.5, yy * 0.45, zz * 0.5, 8) > 0.5 ? K.cyp1 : K.cyp2)); }
  W.set(x, y + h, z, K.cyp1);
}
function mapleTree(x, y, z, s = 1, gingko = false) {
  const r = treeRng(x, z), h = Math.round((9 + r() * 3) * s), seed = Math.round(x + z * 5); let px = x, pz = z;
  for (let k = 0; k < h; k++) { W.blobSolid(px, y + k, pz, Math.max(1, 1.6 * s * (1 - k / h * 0.4)), K.bark2 || K.bark1); px += (r() - 0.5) * 0.7; pz += (r() - 0.5) * 0.7; }
  const A = gingko ? [K.gink1, K.gink2, K.gink1] : [K.maple1, K.maple2, K.maple3];
  const col = (xx, yy, zz) => { const n = vnoise3(xx * 0.3, yy * 0.3, zz * 0.3, seed); return n > 0.62 ? A[1] : n > 0.3 ? A[0] : A[2]; };
  const ends = [[px, y + h + 2, pz, 7 * s]]; for (let b = 0; b < 3; b++) { const a = r() * TAU + b * 2, len = 6 * s, ex = px + Math.cos(a) * len, ez = pz + Math.sin(a) * len, ey = y + h; W.limb(px, y + h * 0.65, pz, ex, ey, ez, 1, 0.6, K.bark1); ends.push([ex, ey + 2, ez, 4.6 * s]); }
  for (const [ex, ey, ez, rad] of ends) W.blob(ex, ey, ez, rad, col, seed, 0.38, 0.85);
}
function bambooCluster(x, y, z, n = 6, h = 20, spread = 3) {
  const r = treeRng(x, z);
  for (let i = 0; i < n; i++) { const bx = Math.round(x + (r() - 0.5) * spread * 2), bz = Math.round(z + (r() - 0.5) * spread * 2), hh = Math.round(h * (0.75 + r() * 0.5)); for (let k = 0; k < hh; k++) { W.set(bx, y + k, bz, k % 5 === 4 ? K.bambooD : K.bamboo); if (k % 5 === 4 && k > 6 && r() < 0.8) { const dx = r() < 0.5 ? -1 : 1; W.set(bx + dx, y + k, bz, K.bleaf); W.set(bx + dx * 2, y + k - 1, bz, K.bleaf); } } W.blob(bx, y + hh, bz, 2.4, K.bleaf, i, 0.5, 0.7); }
}
function hedge(x0, z0, x1, z1, y, h = 3, c = K.hedge) { W.box(Math.min(x0, x1), y, Math.min(z0, z1), Math.abs(x1 - x0) + 1, h, Math.abs(z1 - z0) + 1, (xx, yy, zz) => (hash3i(xx, yy, zz) < 0.12 ? K.leaf2 : c)); }
function flowerBed(x0, z0, w, d, y, rr) { W.box(x0, y, z0, w, 1, d, K.soil); for (let x = x0; x < x0 + w; x++) for (let z = z0; z < z0 + d; z++) if (rr() < 0.55) { W.set(x, y + 1, z, rr.pick([K.flowerR, K.flowerY, K.flowerW, K.flowerP, K.leaf3])); if (rr() < 0.25) W.set(x, y + 2, z, K.leaf2); } }
// ---------- street props ----------
function stall(x, y, z, rot = 0, color = 'awnR', rr = makeRng(x + z)) { // market stall: 4 posts, striped awning (swaying cloth), counter with goods
  setTF(x, y, z, rot); const w = 12, d = 8;
  for (const [px, pz] of [[0, 0], [w - 1, 0], [0, d - 1], [w - 1, d - 1]]) lbox(px, 0, pz, 1, 7, 1, K.timber);
  lbox(1, 0, d - 3, w - 2, 3, 2, K.plankD); lbox(1, 3, d - 3, w - 2, 1, 2, K.plank);
  for (let i = 0; i < w + 2; i++) for (let k = 0; k < d + 2; k++) lset(i - 1, 7 + (k < 2 ? 0 : 0), k - 1, clothVar((i >> 1) & 1 ? color : 'awnW', 0.25 + 0.2 * (k / d)));
  for (let i = 0; i < w + 2; i++) lset(i - 1, 6, d, clothVar((i >> 1) & 1 ? color : 'awnW', 0.9));
  const goods = [K.maple2, K.leaf3, K.sakura2, K.gold, K.flowerR, K.crop2]; for (let i = 0; i < 5; i++) lblob(2 + i * 2, 4, d - 2, 1.4, rr.pick(goods), i, 0.2, 0.8);
  lbox(2, 0, 1, 3, 2, 3, K.plankD); lbox(w - 5, 0, 1, 3, 3, 3, K.plank); lset(1, 8, 1, K.lantern);
}
function fountain(x, y, z, r = 9) {
  W.cyl(x, z, r, y, y + 2, K.stoneL); W.tube(x, z, r, y + 2, y + 4, K.stone, 1); W.cyl(x, z, r - 1, y + 2, y + 3, K.turquoise); W.cyl(x, z, 2.4, y + 2, y + 6, K.stoneL); W.cyl(x, z, 1.2, y + 6, y + 9, K.stone); W.cyl(x, z, 3.4, y + 9, y + 10, K.stoneL); W.cyl(x, z, 2.6, y + 10, y + 11, K.turquoise); W.cyl(x, z, 0.8, y + 11, y + 14, K.crystalW);
  LANDMARKS.fountains = LANDMARKS.fountains || []; LANDMARKS.fountains.push([x, y + 14, z]);
}
function wellProp(x, y, z) { W.tube(x, z, 3.5, y, y + 4, K.stone, 1); W.cyl(x, z, 2.5, y + 2, y + 3, K.turquoise); W.box(x - 3, y + 4, z, 1, 6, 1, K.timber); W.box(x + 3, y + 4, z, 1, 6, 1, K.timber); W.box(x - 3, y + 10, z, 7, 1, 1, K.timberL); W.box(x - 4, y + 11, z - 2, 9, 1, 5, K.burg); W.box(x - 2, y + 12, z - 1, 5, 1, 3, K.burgL); }
function barrelStack(x, y, z, n = 3) { for (let i = 0; i < n; i++) { const bx = x + (i % 2) * 3 - 1, bz = z + (i >> 1) * 3; W.cyl(bx, bz, 1.5, y, y + 3, (xx, yy, zz) => (yy === y + 1 ? K.iron : K.plank)); W.set(bx, y + 3, bz, K.plankD); } }
function crateStack(x, y, z, n = 3) { const r = makeRng(x * 3 + z); for (let i = 0; i < n; i++) W.box(x + (i % 2) * 3, y + (i > 1 ? 3 : 0), z + (r() < 0.5 ? 0 : 1), 3, 3, 3, (xx, yy, zz) => ((xx + yy + zz) % 3 === 0 ? K.plankD : K.plank)); }
function haystack(x, y, z, r = 4) { W.ellipsoid(x, y + r * 0.55, z, r, r * 0.72, r, K.thatchL, y); W.blob(x, y + r * 0.9, z, r * 0.6, K.thatch, x + z, 0.3, 0.8); }
function bench(x, y, z, rot = 0) { setTF(x, y, z, rot); lbox(0, 0, 0, 1, 2, 3, K.timberD); lbox(5, 0, 0, 1, 2, 3, K.timberD); lbox(0, 2, 0, 6, 1, 3, K.plank); }
function signpost(x, y, z, c = K.lacquer) { W.box(x, y, z, 1, 8, 1, K.timberD); W.box(x - 3, y + 6, z, 7, 3, 1, c); W.box(x - 2, y + 7, z, 5, 1, 1, K.gold); }
function planter(x, y, z, w, d, rr) { W.box(x, y, z, w, 2, d, K.stoneD); W.box(x, y + 2, z, w, 1, d, K.soil); for (let i = x; i < x + w; i++) for (let j = z; j < z + d; j++) if (rr() < 0.7) W.set(i, y + 3, j, rr.pick([K.flowerR, K.flowerY, K.flowerP, K.leaf3, K.flowerW])); }
function rock(x, y, z, r, c = K.stoneD) { W.blob(x, y + r * 0.4, z, r, (xx, yy, zz) => (hash3i(xx, yy, zz) < 0.2 ? K.stone : c), x + z, 0.35, 0.65); }
function petalGround(x, z, r, y, rr) { for (let i = 0; i < r * r * 0.6; i++) { const a = rr() * TAU, d = Math.sqrt(rr()) * r; W.setAir(Math.round(x + Math.cos(a) * d), y, Math.round(z + Math.sin(a) * d), rr() < 0.5 ? K.sakura3 : K.sakura1); } }
async function buildNature(P) { if (typeof buildTownNature === 'function') buildTownNature(); if (typeof buildRealmNature === 'function') buildRealmNature(); }
