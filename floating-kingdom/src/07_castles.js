// ============================================================================
// The three castles. Each is built in its own local frame (front = +z towards the opening camera).
// ============================================================================
const masonry = (a, b, d, c2) => (x, y, z) => { const row = y >> 1, u = x + z + (row & 1) * 3, h = hash3i(x >> 1, y >> 1, z >> 1); return (u % 6 === 0) ? d : h < 0.16 ? b : (c2 && h > 0.88 ? c2 : a); };
const checker = (a, b, s = 4) => (x, y, z) => ((((x / s) | 0) + ((z / s) | 0)) & 1) ? a : b;
// roofed parapet along a straight segment (local frame): 5-wide tiled ridge on top of a 3-thick wall
function parapetRoof(lx0, lz0, lx1, lz1, ly, A, B, ridge) {
  const alongX = lz0 === lz1, n = alongX ? Math.abs(lx1 - lx0) : Math.abs(lz1 - lz0), sg = alongX ? Math.sign(lx1 - lx0) || 1 : Math.sign(lz1 - lz0) || 1;
  for (let i = 0; i <= n; i++) { const a = alongX ? lx0 + sg * i : lx0, b = alongX ? lz0 : lz0 + sg * i, c = i & 1 ? A : B; const off = [[-2, 2, 0], [-1, 1, 1], [0, 0, 2]]; for (const [s0, s1, dy] of off) for (let o = s0; o <= s1; o++) { const px = alongX ? a : a + o, pz = alongX ? b + o : b; lset(px, ly + dy, pz, dy === 2 ? ridge || A : c); } }
}
function hangingGarden(lx0, lz0, w, d, ly, h, o = {}) { // terrace ledge: masonry retaining volume, grass top, hedges, flowers, hanging vines
  lbox(lx0, ly, lz0, w, h, d, masonry(o.a || K.ivoryStone, o.b || K.ivoryStoneD, o.d || K.stoneD)); lbox(lx0, ly + h, lz0, w, 1, d, K.grass1);
  const rr = makeRng(lx0 * 13 + lz0 * 7 + 5);
  for (let x = lx0; x < lx0 + w; x++) for (let z = lz0; z < lz0 + d; z++) { const edge = x === lx0 || z === lz0 || x === lx0 + w - 1 || z === lz0 + d - 1; if (edge && (x + z) % 3 !== 0) { lset(x, ly + h + 1, z, K.hedge); if (rr() < 0.4) lset(x, ly + h + 2, z, K.hedge); } else if (rr() < 0.07) lset(x, ly + h + 1, z, rr.pick([K.flowerR, K.flowerY, K.flowerW, K.flowerP])); else if (rr() < 0.05) lset(x, ly + h + 1, z, K.leaf3); }
  // hanging vines over the front/outer edges
  for (let x = lx0; x < lx0 + w; x += 2) { const L = rr.int(5, 14); for (let k = 0; k < L; k++) lset(x, ly + h - 1 - k, lz0 + d, k > L - 3 ? K.leaf3 : (rr() < 0.7 ? K.vine : K.leaf2)); }
  for (const [tx, tz] of o.trees || []) lsakura(tx, ly + h + 1, tz, o.treeS || 0.9);
}
function lsakura(lx, ly, lz, s) { const [x, z] = wxz(lx, lz); sakuraTree(x, TF.y + ly, z, s); }
function lpine(lx, ly, lz, s) { const [x, z] = wxz(lx, lz); pineTree(x, TF.y + ly, z, s); }
function lcypress(lx, ly, lz, s) { const [x, z] = wxz(lx, lz); cypressTree(x, TF.y + ly, z, s); }

function gatehouse(cx, lz, ly, o = {}) { // arched gatehouse in a wall running along local x, centred at cx; passage along z
  const w = o.w || 34, d = o.d || 22, h = o.h || 26, x0 = cx - (w >> 1), pw = o.pw || 10, ph = o.ph || 14;
  const wallA = o.wall || K.ivoryStone, tim = o.timber || K.lacquer;
  lbox(x0, ly, lz, w, h, d, masonry(wallA, o.wallB || K.ivoryStoneD, K.stoneD));
  lbox(x0 - 1, ly + h - 3, lz - 1, w + 2, 1, d + 2, K.timberD); lbox(x0 - 1, ly + h - 2, lz - 1, w + 2, 2, d + 2, tim);
  // arched passage with dark vault and timber gates
  const px = cx - (pw >> 1);
  for (let x = 0; x < pw; x++) for (let y = 0; y < ph; y++) { const dx = x - (pw - 1) / 2, top = ph - 1 - Math.pow(Math.abs(dx) / (pw / 2), 2) * 5; if (y <= top) for (let z = 0; z < d; z++) lset(px + x, ly + y, lz + z, 0); }
  for (let x = 0; x < pw; x++) for (let y = 0; y < ph; y++) { const dx = x - (pw - 1) / 2, top = ph - 1 - Math.pow(Math.abs(dx) / (pw / 2), 2) * 5; if (y <= top) { lset(px + x, ly + y, lz + 4, (x % 3 === 0 || y === Math.floor(top)) ? K.timberD : K.timber); } }
  lbox(px - 1, ly, lz + d - 1, 1, ph, 1, K.stoneL); lbox(px + pw, ly, lz + d - 1, 1, ph, 1, K.stoneL);
  for (let x = -2; x < pw + 2; x++) lset(px + x, ly + ph + 1, lz + d - 1, K.gold);
  // windows band
  for (let i = 0; i < 4; i++) { const wx = x0 + 4 + i * ((w - 8) / 3 | 0); lbox(wx, ly + h - 12, lz + d - 1, 3, 5, 1, K.win1); lbox(wx - 1, ly + h - 12, lz + d - 1, 1, 5, 1, K.timberD); lbox(wx + 3, ly + h - 12, lz + d - 1, 1, 5, 1, K.timberD); lbox(wx - 1, ly + h - 8, lz + d - 1, 5, 1, 1, K.timberL); }
  roofHip(x0 + 2, lz + 2, w - 4, d - 4, ly + h, 8, { over: 4, a: o.rA || K.sapph, b: o.rB || K.sapphL, c: o.rC || K.gold, trim: K.gold, up: 2.4, thick: 2 });
  const top = ly + h + 8; lbox(x0 + 6, top, lz + 4, w - 12, 7, d - 8, K.plaster); wallPlane('x', lz + d - 5, x0 + 6, x0 + w - 7, top, top + 6, PAT.timber({ bay: 7, timber: tim, win: K.win1, winEvery: 1 }));
  roofHip(x0 + 6, lz + 4, w - 12, d - 8, top + 7, 9, { over: 4, a: o.rA || K.sapph, b: o.rB || K.sapphL, c: o.rC || K.gold, trim: K.gold, up: 2.8 }); shachi(x0 + 12, x0 + w - 13, lz + (d >> 1), top + 16, 5);
  lantern(px - 2, ly + ph + 4, lz + d, K.lantern); lantern(px + pw + 1, ly + ph + 4, lz + d, K.lantern);
}

// ------------------------------------------------------------------ SAPPHIRE PALACE (centre, set back)
function buildSapphirePalace() {
  setTF(-85, 1, -190, 0); const PW = 170, PD = 130, rr = makeRng(1001);
  const base = 12;
  // three-step ivory plinth
  for (let i = 0; i < 3; i++) lbox(i * 4, i * 4, i * 4, PW - 8 * i, 4, PD - 8 * i, masonry(i & 1 ? K.ivoryStoneD : K.ivoryStone, K.stoneL, K.stoneD, K.marble));
  // courtyard paving on the top step
  lbox(8, base - 1, 8, PW - 16, 1, PD - 16, checker(K.stoneL, K.ivoryStone, 4));
  // hanging-garden ledges flanking the plinth (two levels each side) + rear
  hangingGarden(-18, 24, 22, 84, 0, 6, { trees: [[-8, 36], [-8, 78]] }); hangingGarden(-12, 40, 16, 56, 6, 5, { trees: [[-4, 56]], treeS: 0.7 });
  hangingGarden(PW - 4, 24, 22, 84, 0, 6, { trees: [[PW + 6, 36], [PW + 6, 78]] }); hangingGarden(PW - 4, 40, 16, 56, 6, 5, { trees: [[PW + 8, 56]], treeS: 0.7 });
  hangingGarden(30, -14, 110, 14, 0, 7, { trees: [[50, -8], [120, -8]], treeS: 0.8 });
  // roofed parapet wall around the courtyard (front wall has the gatehouse)
  const wl = K.ivoryStone; const y0 = base, wh = 13;
  lbox(10, y0, 10, PW - 20, wh, 3, wl); lbox(10, y0, 10, 3, wh, PD - 28, wl); lbox(PW - 13, y0, 10, 3, wh, PD - 28, wl); lbox(10, y0, PD - 21, PW - 20, wh, 3, wl);
  for (const [a, b, c, d] of [[10, 11, PW - 11, 11], [11, 11, 11, PD - 21], [PW - 12, 11, PW - 12, PD - 21], [11, PD - 21, PW - 11, PD - 21]]) parapetRoof(a, b, c, d, y0 + wh, K.sapph, K.sapphL, K.sapphD);
  for (let x = 14; x < PW - 14; x += 9) { if (Math.abs(x - (PW >> 1)) < 24) continue; lbox(x, y0 + 4, PD - 21, 2, 5, 1, K.timberD); lset(x, y0 + 8, PD - 20, K.lantern); }
  // gatehouse + grand stair
  const FZ = PD - 8;   // front edge of the top plinth step
  gatehouse(PW >> 1, FZ - 26, y0, { w: 40, d: 26, h: 24 });
  for (let k = 0; k < 12; k++) lbox((PW >> 1) - 16, 0, FZ + k * 3, 32, 12 - k, 3, (x, y, z) => ((y - TF.y) & 1 ? K.marble : K.ivoryStone));
  for (const sx of [(PW >> 1) - 19, (PW >> 1) + 16]) { for (let k = 0; k < 12; k++) lbox(sx, 0, FZ + k * 3, 3, 12 - k + 4, 3, K.ivoryStone); lbox(sx, 0, FZ - 2, 3, 16, 2, K.ivoryStone); }
  for (const sx of [(PW >> 1) - 19, (PW >> 1) + 16]) { lbox(sx - 1, 0, FZ + 33, 5, 5, 5, K.stoneL); lbox(sx, 5, FZ + 34, 3, 5, 3, K.gold); lbox(sx, 10, FZ + 34, 3, 2, 2, K.goldL); lbox(sx - 1, 4, FZ + 33, 5, 1, 5, K.goldD); }
  // front towers (round, conical sapphire roofs)
  for (const tx of [16, PW - 17]) { const tz = PD - 26; lcyl(tx, tz, 10, y0, y0 + 40, (x, y, z) => ((y - TF.y - y0) % 9 === 0) ? K.ivoryStoneD : ((y - TF.y - y0) % 9 === 5 && (x + z) % 5 === 0 ? K.win1 : K.ivoryStone)); lcyl(tx, tz, 12, y0 + 40, y0 + 42, K.sapphD); pyramid(tx, tz, 12, y0 + 42, 22, 14, K.sapph, K.sapphL, { tip: K.gold, flare: 2, curve: 1.15, rot: 0 }); lsphere(tx, y0 + 66, tz, 1.8, K.gold); lbox(tx, y0 + 67, tz, 1, 6, 1, K.goldL); pennantFlag(tx, y0 + 73, tz); }
  // two tall flanking pillar towers
  for (const tx of [24, PW - 25]) { const tz = 44; tower(tx, tz, 11, y0, 116, { wall: K.ivoryStone, band: K.sapphL, every: 12, win: K.win1, tallWin: true }); lpoly(tx, tz, 13, 8, y0 + 116, y0 + 118, K.sapphD, 0); spire(tx, tz, 11, y0 + 118, { n: 8, a: K.sapph, b: K.sapphL, tiers: 3, rise: 8, tall: 14 }); }
  // audience hall (two storeys, crimson posts) with gold gable + gold balcony
  const hx = 46, hz = 62, hw = 78, hd = 42;
  shell(hx, hz, hw, hd, base, 26, { core: K.plaster, pat: PAT.timber({ bay: 8, plaster: K.plaster, timber: K.lacquer, win: K.win1, winW: 3, winH: 4, base: [K.ivoryStone, 3] }), postColor: K.lacquer });
  lbox(hx - 1, base + 13, hz - 1, hw + 2, 1, hd + 2, K.lacquerD); lbox(hx - 1, base + 25, hz - 1, hw + 2, 2, hd + 2, K.timberD);
  roofGable(hx, hz, hw, hd, base + 26, 15, { over: 6, endOver: 4, a: K.sapph, b: K.sapphL, c: K.gold, barge: K.gold, gable: K.gold, thick: 2, up: 2.2 }); shachi(hx - 3, hx + hw + 2, hz + (hd >> 1), base + 26 + 15, 6);
  for (let k = 0; k < 7; k++) { lbox(hx - 3 + 0, base + 26, hz + (hd >> 1) - 3 + k, 1, 8 - Math.abs(k - 3) * 2 - 1, 1, K.goldL); lbox(hx + hw + 2, base + 26, hz + (hd >> 1) - 3 + k, 1, 8 - Math.abs(k - 3) * 2 - 1, 1, K.goldL); }
  // gold balcony on the front of the upper storey
  const bx = hx + (hw >> 1) - 17, bz = hz + hd; lbox(bx, base + 12, bz, 34, 2, 9, K.goldD); lbox(bx - 1, base + 14, bz + 8, 36, 1, 1, K.gold); railingX(bx - 1, bx + 34, bz + 8, base + 14, { post: K.gold, rail: K.goldL, h: 4, sp: 3 }); railingZ(bx - 1, bz, bz + 8, base + 14, { post: K.gold, rail: K.goldL, h: 4, sp: 3 }); railingZ(bx + 34, bz, bz + 8, base + 14, { post: K.gold, rail: K.goldL, h: 4, sp: 3 });
  for (const px of [bx + 1, bx + 16, bx + 32]) lbox(px, base, bz + 6, 2, 12, 2, K.lacquer);
  doorway(hx + (hw >> 1) - 4, hz + hd - 1, base, 8, 11, K.win2, 'front', K.gold);
  // big banners on the hall front
  for (const bxx of [hx + 10, hx + hw - 16, hx + (hw >> 1) - 24, hx + (hw >> 1) + 20]) banner(bxx, base + 24, hz + hd, 15, 5, 'crimson', { tip: 'crimsonD' });
  // five-tier keep behind the hall
  const kx = (PW >> 1), kz = 40; let ky = base + 0;
  lbox(kx - 30, ky, kz - 22, 60, 5, 46, masonry(K.ivoryStone, K.stoneL, K.stoneD, K.ivoryStoneD)); lbox(kx - 28, ky + 5, kz - 20, 56, 5, 42, masonry(K.ivoryStoneD, K.ivoryStone, K.stoneD)); lbox(kx - 26, ky + 10, kz - 18, 52, 5, 38, masonry(K.ivoryStone, K.stoneL, K.stoneD)); ky += 15;
  let kw = 46, kd = 34;
  for (let t = 0; t < 5; t++) {
    const x0 = kx - (kw >> 1), z0 = kz - (kd >> 1), hh = t === 4 ? 12 : 11, last = t === 4, nextW = kw - 8, nextD = kd - 7;
    shell(x0, z0, kw, kd, ky, hh, { core: K.plaster, pat: PAT.timber({ bay: 7, plaster: K.plaster, timber: K.timberD, win: K.win1, winW: 3, winH: 4, sill: K.gold }), postColor: K.timberD });
    lbox(x0 - 1, ky + hh - 1, z0 - 1, kw + 2, 1, kd + 2, K.timberD);
    if (t === 1 || t === 3) { // gold karahafu gables on the front faces
      const gx = x0 + (kw >> 1); for (let k = 0; k < 9; k++) lbox(gx - 8 + k, ky + hh + 1 + Math.round(Math.sin(k / 8 * PI) * 5), z0 + kd, 1, 2, 2, k & 1 ? K.gold : K.goldL);
    }
    if (t === 2) { lbox(x0 + 6, ky + 1, z0 + kd, kw - 12, 1, 3, K.goldD); railingX(x0 + 6, x0 + kw - 7, z0 + kd + 2, ky + 1, { post: K.gold, rail: K.goldL, h: 3, sp: 3 }); }
    roofHip(x0, z0, kw, kd, ky + hh, last ? 12 : 9, { over: 5, a: K.sapph, b: K.sapphL, c: K.gold, trim: K.gold, up: 3, plateauE: last ? undefined : Math.floor(nextD / 2) + 2, edge: K.sapphD });
    ky += hh + (last ? 12 : 8); kw = nextW; kd = nextD;
  }
  shachi(kx - 6, kx + 6, kz, ky, 7); finial(kx, kz, ky - 1, 12);
  // courtyard planting
  for (const [x, z] of [[24, 100], [PW - 25, 100], [60, 92], [PW - 61, 92], [18, 74], [PW - 19, 74]]) lsakura(x, base, z, 1.0);
  for (const [x, z] of [[34, 84], [PW - 35, 84], [18, 54], [PW - 19, 54]]) lpine(x, base, z, 1.0);
  for (const sx of [-1, 1]) for (let z = 20; z <= 100; z += 20) lcypress((PW >> 1) + sx * 15, base, z + 6, 0.9);
  lbox(PW / 2 - 6, base, 100, 12, 0, 20, K.marble);
  for (let z = 70; z < 102; z++) lbox((PW >> 1) - 5, base - 1, z, 10, 1, 1, z & 1 ? K.marble : K.stoneL);
  for (const sx of [-1, 1]) for (let z = 66; z <= 98; z += 8) { const [wx, wz] = wxz((PW >> 1) + sx * 7, z); stoneLantern(wx, TF.y + base, wz); }
  LANDMARKS.sapphire = { x: 0, y: 40, z: -125, top: 150 };
}
function pennantFlag(lx, ly, lz) { pennant(lx + 1, ly, lz, 9, 'crimson'); }

async function buildCastles(P) {
  buildSapphirePalace(); await P(0.34);
  if (typeof buildRosewoodCitadel === 'function') { buildRosewoodCitadel(); await P(0.4); }
  if (typeof buildEmeraldCrown === 'function') { buildEmeraldCrown(); await P(0.46); }
}

// ------------------------------------------------------------------ small voxel statues / dressings
function lion(lx, ly, lz, rot = 0, big = 1) { // gilded seated lion on a carved plinth, facing local +z: haunches, chest, forelegs with paws, mane disc, muzzle, ears, curled tail
  const g = K.gold, gd = K.goldD, gl = K.goldL, s = Math.max(1, Math.round(big));
  const B = (x, y, z, w, h, d, c) => lbox(lx + x * s, ly + y * s, lz + z * s, Math.max(1, w * s), Math.max(1, h * s), Math.max(1, d * s), c);
  B(-4, 0, -5, 9, 2, 10, K.stoneL); B(-4, 2, -5, 9, 1, 10, K.stone); B(-3, 3, -4, 7, 1, 8, K.stoneL);               // plinth
  const y = 4;
  B(-2, y, -4, 5, 3, 4, g); B(-3, y, -3, 1, 3, 3, gd); B(3, y, -3, 1, 3, 3, gd);                                     // haunches
  B(-2, y + 2, -1, 5, 4, 3, g);                                                                                       // chest rising
  B(-2, y, 1, 1, 4, 2, gd); B(2, y, 1, 1, 4, 2, gd); B(-2, y, 3, 1, 1, 1, gl); B(2, y, 3, 1, 1, 1, gl);               // forelegs + paws
  B(-3, y + 5, -1, 7, 5, 3, gd); B(-2, y + 6, -2, 5, 3, 1, gd); B(-4, y + 6, -1, 1, 3, 3, gd); B(4, y + 6, -1, 1, 3, 3, gd);   // mane disc
  B(-2, y + 5, 2, 5, 4, 2, gl); B(-1, y + 4, 4, 3, 2, 1, g); B(-1, y + 5, 4, 3, 1, 1, gl);                           // face + muzzle
  B(-2, y + 9, 1, 1, 1, 1, g); B(2, y + 9, 1, 1, 1, 1, g);                                                            // ears
  B(-2, y + 7, 4, 1, 1, 1, K.crimsonD); B(2, y + 7, 4, 1, 1, 1, K.crimsonD);                                         // eyes
  B(0, y + 3, -5, 1, 1, 2, gd); B(0, y + 4, -6, 1, 3, 1, g); B(0, y + 7, -5, 1, 1, 2, gd);                           // tail curl
}
function roseVine(lx, ly, lz, h, seed = 0) { // climbing roses on the wall at local (lx, lz) (wall plane), rising from ly
  const rr = makeRng(seed * 31 + lx * 7 + lz * 3 + 5); let x = lx;
  for (let y = 0; y < h; y++) { if (rr() < 0.3) x += rr() < 0.5 ? -1 : 1; lset(x, ly + y, lz, rr() < 0.8 ? K.vine : K.leaf3); if (rr() < 0.4) lset(x + (rr() < 0.5 ? -1 : 1), ly + y, lz, K.leaf2); if (rr() < 0.26) lset(x, ly + y, lz, rr() < 0.7 ? K.flowerR : K.flowerP); if (y > 3 && rr() < 0.08) { lset(x + 1, ly + y, lz, K.flowerR); lset(x - 1, ly + y, lz, K.flowerP); } }
}
function arcade(lx0, lz, ly, nBays, bayW, h, pierW, c1, c2) { // arches carved in a thick wall: piers + semicircular arches, floor visible behind
  for (let b = 0; b <= nBays; b++) lbox(lx0 + b * bayW, ly, lz, pierW, h + 2, 4, b & 1 ? c2 : c1);
  for (let b = 0; b < nBays; b++) { const x0 = lx0 + b * bayW + pierW, w = bayW - pierW, r = w / 2; for (let i = 0; i < w; i++) { const dx = i + 0.5 - r, ty = Math.round(Math.sqrt(Math.max(0, r * r - dx * dx))); lbox(x0 + i, ly + h - r + ty, lz, 1, r - ty + 2 + 0, 4, c1); } }
}

// ------------------------------------------------------------------ ROSEWOOD CITADEL (left, wider and more horizontal)
function buildRosewoodCitadel() {
  setTF(-320, 1, -54, 0); const PW = 188, PD = 106, rr = makeRng(2002), y0 = 6;
  const rose = K.rose, roseL = K.roseL, roseD = K.roseD, sand = K.sand;
  const wallRose = (x, y, z) => { const row = y >> 1, u = x + z + (row & 1) * 3, h = hash3i(x >> 1, y >> 1, z >> 1); return (u % 6 === 0) ? roseD : h < 0.14 ? roseL : rose; };
  // two-step sandstone plinth
  lbox(0, 0, 0, PW, 3, PD, wallRose); lbox(4, 3, 4, PW - 8, 3, PD - 8, (x, y, z) => ((x + z) % 7 === 0 ? K.sandD : sand));
  // front arcade with five broad crimson gables
  const ax0 = 14, bays = 5, bayW = 32, az = PD - 22;
  lbox(ax0 - 4, y0, az - 2, bays * bayW + 8, 1, 14, K.stoneL);
  for (let b = 0; b <= bays; b++) { lbox(ax0 + b * bayW - 3, y0, az, 6, 18, 8, wallRose); lbox(ax0 + b * bayW - 4, y0 + 18, az - 1, 8, 2, 10, K.goldD); lbox(ax0 + b * bayW - 2, y0, az + 8, 4, 18, 1, roseL); }
  for (let b = 0; b < bays; b++) {
    const x0 = ax0 + b * bayW + 3, w = bayW - 6, rad = w / 2;
    for (let i = 0; i < w; i++) { const dx = i + 0.5 - rad, ty = Math.round(Math.sqrt(Math.max(0, rad * rad - dx * dx) )); lbox(x0 + i, y0 + 18 - rad + ty - 1, az, 1, rad - ty + 3, 8, (x, y, z) => (rr() < 0.1 ? roseL : rose)); }
    lbox(x0, y0 + 20, az - 1, w, 2, 10, K.goldD);
    lbox(x0 - 2, y0 + 22, az, w + 4, 7, 8, K.plasterRose); wallPlane('x', az + 7, x0 - 2, x0 + w + 1, y0 + 22, y0 + 28, PAT.timber({ bay: 7, plaster: K.plasterRose, timber: K.lacquer, win: K.win1, winW: 3, winH: 3, shutter: K.lacquer }));
    roofGable(x0 - 3, az - 1, w + 6, 10, y0 + 29, 14, { ridgeZ: true, over: 3, endOver: 3, a: K.burg, b: K.burgL, c: K.gold, barge: K.gold, gable: K.crimson, up: 2.4 });
    lbox(x0 + (w >> 1) - 1, y0 + 29 + 14, az + 11, 3, 3, 2, K.goldL); lsphere(x0 + (w >> 1), y0 + 29 + 18, az + 11, 1.8, K.gold);
    for (let k = 0; k < 6; k++) lset(x0 + (w >> 1) - 2 + k, y0 + 12 + (k & 1), az + 8, K.gold);   // gold arch band
  }
  // stepped palace levels with terrace gardens
  const lev = [{ x: 10, z: 12, w: 168, d: 66, h: 16, rise: 14 }, { x: 34, z: 20, w: 120, d: 46, h: 15, rise: 13 }, { x: 62, z: 28, w: 64, d: 30, h: 14, rise: 12 }];
  let ly = y0;
  for (let i = 0; i < lev.length; i++) {
    const L = lev[i];
    lbox(L.x - 3, ly, L.z - 3, L.w + 6, 3, L.d + 6, wallRose); const gy = ly + 3;      // terrace slab
    shell(L.x, L.z, L.w, L.d, gy, L.h, { core: K.plasterRose, pat: PAT.timber({ bay: 8, plaster: K.plasterRose, timber: K.lacquerD, win: K.win1, winW: 3, winH: 4, shutter: K.lacquer, base: [wallRose, 3] }), postColor: K.lacquerD });
    lbox(L.x - 1, gy + L.h - 1, L.z - 1, L.w + 2, 1, L.d + 2, K.timberD);
    roofHip(L.x, L.z, L.w, L.d, gy + L.h, L.rise, { over: 5, a: K.burg, b: K.burgL, c: K.gold, trim: K.gold, up: 3, plateauE: i < 2 ? Math.floor(lev[i + 1].d / 2) + 3 : undefined, edge: K.burgD });
    if (i === 2) shachi(L.x + 8, L.x + L.w - 9, L.z + (L.d >> 1), gy + L.h + L.rise + 1, 7);
    // terrace garden in front of this level (on the roof of the previous one)
    if (i > 0) { const P = lev[i - 1], tz = L.z + L.d + 5, tw = L.w + 30; }
    ly = gy + L.h + (i < 2 ? 5 : 0);
  }
  // terrace gardens on the broad eaves ledges in front of each level
  for (const [gx, gz, gw, gd, gh] of [[16, 80, 156, 8, 3], [38, 70, 112, 8, 3]]) { lbox(gx, y0 + 3, gz, gw, gh, gd, wallRose); lbox(gx, y0 + 3 + gh, gz, gw, 1, gd, K.grass1); for (let x = gx; x < gx + gw; x++) for (let z = gz; z < gz + gd; z++) if (x % 3 === 0 && (z === gz || z === gz + gd - 1)) lset(x, y0 + 4 + gh, z, K.hedge); else if (rr() < 0.12) lset(x, y0 + 4 + gh, z, rr.pick([K.flowerR, K.flowerP, K.flowerY])); for (let x = gx + 4; x < gx + gw; x += 12) lsakura(x, y0 + 4 + gh, gz + 4, 0.6); }
  // three massive square pillar towers
  for (const [tx, hgt] of [[26, 116], [(PW >> 1) - 11, 138], [PW - 48, 116]]) {
    const tz = 26, tw = 22; let ty = y0 + 3;
    lbox(tx - 3, ty, tz - 3, tw + 6, 5, tw + 6, wallRose); ty += 5;
    for (let k = 0; k < hgt; k += 1) {
      const m = k % 14; const inset = k > hgt - 22 ? 1 : 0;
      lbox(tx + inset, ty + k, tz + inset, tw - 2 * inset, 1, tw - 2 * inset, (m === 0 || m === 13) ? roseD : wallRose);
    }
    for (const side of ['f', 'b', 'l', 'r']) for (let band = 1; band < hgt / 14 - 1; band++) { const by = ty + band * 14 + 4; for (const o of [3, 12]) { if (side === 'f') lbox(tx + o, by, tz + tw, 3, 6, 1, K.win1); else if (side === 'b') lbox(tx + o, by, tz - 1, 3, 6, 1, K.win1); else if (side === 'l') lbox(tx - 1, by, tz + o, 1, 6, 3, K.win1); else lbox(tx + tw, by, tz + o, 1, 6, 3, K.win1); } }
    for (let band = 1; band < hgt / 14; band++) lbox(tx - 1, ty + band * 14 - 1, tz - 1, tw + 2, 2, tw + 2, K.sandD);
    const top = ty + hgt; lbox(tx - 2, top, tz - 2, tw + 4, 3, tw + 4, K.goldD); lbox(tx, top + 3, tz, tw, 7, tw, K.plasterRose); wallPlane('x', tz + tw - 1, tx, tx + tw - 1, top + 3, top + 9, PAT.timber({ bay: 7, plaster: K.plasterRose, timber: K.lacquerD, win: K.win1, winW: 3, winH: 3 }));
    roofHip(tx - 2, tz - 2, tw + 4, tw + 4, top + 10, 20, { over: 5, a: K.burg, b: K.burgL, c: K.gold, trim: K.gold, up: 3.4, curve: 1.2 });
    finial(tx + (tw >> 1), tz + (tw >> 1), top + 10 + 17, 14); pennant(tx + (tw >> 1) + 1, top + 10 + 25, tz + (tw >> 1), 10, 'crimson');
    // climbing roses up the front face
    for (let k = 0; k < 4; k++) roseVine(tx + 2 + k * 6, ty, tz + tw + 1, 30 + (k & 1) * 22, tx + k);
  }
  // monumental stairs with gilded lions
  const sx = (PW >> 1) - 22; for (let k = 0; k < 20; k++) lbox(sx, y0 - 6 + 0, PD - 6 + k * 3 - 6 + 6, 44, Math.max(1, 12 - Math.floor(k * 0.6)), 3, (x, y, z) => ((y - TF.y) & 1 ? K.sandD : sand));
  lbox(sx - 3, 0, PD + 36, 3, 10, 24, wallRose); lbox(sx + 44, 0, PD + 36, 3, 10, 24, wallRose);
  lion(sx - 1, 10, PD + 48, 0, 1.4); lion(sx + 44, 10, PD + 48, 0, 1.4); lion(sx + 6, 12, PD + 12, 0, 1.2); lion(sx + 34, 12, PD + 12, 0, 1.2);
  for (const rx0 of [8, 26, 80, 104, 148, 166]) roseVine(rx0, y0, az + 8, 16 + (rx0 % 5), rx0);
  for (const bx of [28, 62, 96, 130, 164]) banner(bx, y0 + 30, PD - 16, 14, 4, 'crimson', { tip: 'clothGold', axis: 'x' });
  for (const [x, z] of [[8, PD + 2], [PW - 9, PD + 2], [8, 6], [PW - 9, 6]]) { lsakura(x, 0, z, 1.0); }
  LANDMARKS.rosewood = { x: -228, y: 40, z: 6 };
}

// ------------------------------------------------------------------ EMERALD TRIPLE CROWN (right, taller and narrower)
function sideSkyBridge(x0, z0, x1, z1, y, w, A, B) { // covered gallery between two towers (straight in x or z)
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0), len = alongX ? Math.abs(x1 - x0) : Math.abs(z1 - z0), s = alongX ? Math.sign(x1 - x0) : Math.sign(z1 - z0);
  for (let i = 0; i <= len; i++) { const px = alongX ? x0 + s * i : x0, pz = alongX ? z0 : z0 + s * i; for (let k = -(w >> 1); k <= (w >> 1); k++) { const qx = alongX ? px : px + k, qz = alongX ? pz + k : pz; const edge = Math.abs(k) === (w >> 1); lbox(qx, y, qz, 1, 1, 1, K.goldD); if (edge) { lbox(qx, y + 1, qz, 1, 5, 1, (i % 5 === 2) ? K.win1 : K.ivoryStone); lset(qx, y + 6, qz, K.emerD); } else lset(qx, y + 6, qz, K.ivoryStoneD); } }
  for (let i = -2; i <= len + 2; i += 1) for (let k = -(w >> 1) - 2; k <= (w >> 1) + 2; k++) { const qx = alongX ? x0 + s * i : x0 + k, qz = alongX ? z0 + k : z0 + s * i, e = Math.abs(k), h = (w >> 1) + 2 - e; lset(qx, y + 7 + Math.round(h * 0.9), qz, (i & 1) ? B : A); if (e <= 1) lset(qx, y + 8 + Math.round(h * 0.9), qz, K.gold); }
  for (let i = 4; i < len - 3; i += 8) { const px = alongX ? x0 + s * i : x0, pz = alongX ? z0 : z0 + s * i; lbox(px - (alongX ? 0 : 0), y - 14, pz, 2, 14, 2, K.ivoryStoneD); lset(px, y - 15, pz, K.goldD); }
}
function buildEmeraldCrown() {
  setTF(168, 1, -58, 0); const PW = 122, PD = 122, rr = makeRng(3003), y0 = 4;
  const wallE = (x, y, z) => { const row = y >> 1, u = x + z + (row & 1) * 3, h = hash3i(x >> 1, y >> 1, z >> 1); return (u % 6 === 0) ? K.ivoryStoneD : h < 0.12 ? K.stoneL : K.ivoryStone; };
  lbox(0, 0, 0, PW, 4, PD, wallE); lbox(0, y0, 0, PW, 1, PD, K.stoneL);
  // curtain wall with four round corner towers; front wall carries two octagonal gate towers + the gate
  const wt = 5, wh = 20;
  const wallSeg = (x, z, w, d) => { lbox(x, y0, z, w, wh, d, wallE); lbox(x - 1, y0 + wh, z - 1, w + 2, 2, d + 2, K.goldD); };
  wallSeg(8, 8, PW - 16, wt); wallSeg(8, 8, wt, PD - 16); wallSeg(PW - 8 - wt, 8, wt, PD - 16); wallSeg(8, PD - 8 - wt, PW - 16, wt);
  for (const [x0, z0, x1, z1] of [[8, 8, PW - 8, 8], [8, 8, 8, PD - 8], [PW - 8, 8, PW - 8, PD - 8], [8, PD - 8, PW - 8, PD - 8]]) { for (let k = 0; k < 2; k++) { /* crenellated rim */ } }
  for (let x = 8; x < PW - 8; x += 3) { lbox(x, y0 + wh + 2, 8, 2, 2, 1, K.ivoryStone); lbox(x, y0 + wh + 2, PD - 9, 2, 2, 1, K.ivoryStone); }
  for (let z = 8; z < PD - 8; z += 3) { lbox(8, y0 + wh + 2, z, 1, 2, 2, K.ivoryStone); lbox(PW - 9, y0 + wh + 2, z, 1, 2, 2, K.ivoryStone); }
  for (const [tx, tz] of [[10, 10], [PW - 11, 10], [10, PD - 11], [PW - 11, PD - 11]]) {
    lcyl(tx, tz, 9, y0, y0 + 36, (x, y, z) => { const v = y - TF.y - y0; return v % 10 === 0 ? K.ivoryStoneD : (v % 10 === 5 && (x + z) % 4 === 0 ? K.win1 : K.ivoryStone); });
    lcyl(tx, tz, 10, y0 + 36, y0 + 38, K.turquoise); pyramid(tx, tz, 11, y0 + 38, 22, 14, K.emer, K.emerL, { tip: K.gold, flare: 2.4, curve: 1.1, rot: 0 }); lsphere(tx, y0 + 61, tz, 1.6, K.gold); lbox(tx, y0 + 62, tz, 1, 5, 1, K.goldL);
  }
  // octagonal gate towers + gate arch
  const gx = PW >> 1;
  for (const tx of [gx - 20, gx + 20]) { const tz = PD - 9; tower(tx, tz, 8, y0, 46, { n: 8, wall: K.ivoryStone, band: K.turquoise, every: 11, win: K.win1 }); lpoly(tx, tz, 10, 8, y0 + 46, y0 + 48, K.emerD, 0); pyramid(tx, tz, 11, y0 + 48, 24, 8, K.emer, K.emerL, { tip: K.gold, flare: 2.6, curve: 1.15 }); lbox(tx, y0 + 71, tz, 1, 7, 1, K.gold); lsphere(tx, y0 + 77, tz, 1.5, K.goldL); }
  lbox(gx - 12, y0 + 24, PD - 13, 24, 8, 8, K.ivoryStone); lbox(gx - 13, y0 + 30, PD - 14, 26, 2, 10, K.goldD); roofHip(gx - 14, PD - 14, 28, 10, y0 + 32, 7, { over: 3, a: K.emer, b: K.emerL, c: K.gold, trim: K.gold, up: 2 });
  for (let x = 0; x < 12; x++) { const dx = x - 5.5, top = 15 - Math.pow(Math.abs(dx) / 6, 2) * 4; for (let y = 0; y < top; y++) for (let z = PD - 13; z < PD - 3; z++) lset(gx - 6 + x, y0 + y, z, 0); }
  for (let x = 0; x < 12; x++) { const dx = x - 5.5, top = Math.floor(15 - Math.pow(Math.abs(dx) / 6, 2) * 4); for (let y = 0; y < top; y++) lset(gx - 6 + x, y0 + y, PD - 9, (x % 3 === 0 || y === top - 1) ? K.timberD : K.timber); }
  // gate stair + path
  for (let k = 0; k < 8; k++) lbox(gx - 12, 0, PD - 2 + k * 3, 24, 8 - k, 3, (x, y, z) => ((y - TF.y) & 1 ? K.stoneL : K.ivoryStone));
  // main hall (low block with emerald roof) between the towers
  shell(30, 56, 62, 34, y0, 22, { core: K.plasterTeal, pat: PAT.timber({ bay: 8, plaster: K.plasterTeal, timber: K.emerD, win: K.win1, winW: 3, winH: 4, shutter: K.turquoise, base: [K.ivoryStone, 3] }), postColor: K.emerD });
  lbox(29, y0 + 21, 55, 64, 2, 36, K.goldD); roofHip(30, 56, 62, 34, y0 + 23, 12, { over: 5, a: K.emer, b: K.emerL, c: K.gold, trim: K.turquoise, up: 2.8, plateauE: 3 });
  for (let x = 36; x < 90; x += 12) lbox(x, y0 + 12, 90, 2, 11, 2, K.goldD);
  // three tall octagonal towers: centre set back + two forward, long layered spires
  const TW = [{ x: 61, z: 38, r: 13, h: 146, tiers: 4 }, { x: 28, z: 78, r: 11, h: 122, tiers: 3 }, { x: 94, z: 78, r: 11, h: 122, tiers: 3 }];
  for (const t of TW) {
    lbox(t.x - t.r - 2, y0, t.z - t.r - 2, 2 * t.r + 5, 5, 2 * t.r + 5, wallE); lpoly(t.x, t.z, t.r + 2, 8, y0 + 5, y0 + 8, K.stoneL, 0);
    tower(t.x, t.z, t.r, y0 + 8, t.h, { n: 8, wall: K.ivoryStone, band: K.turquoise, every: 13, win: K.win1, tallWin: true, winW: 1.7 });
    for (let k = 1; k < t.h / 13; k++) lpoly(t.x, t.z, t.r + 1, 8, y0 + 8 + k * 13 - 1, y0 + 8 + k * 13 + 1, K.goldD, 0);
    // flared emerald eaves layered with gold rings at 3 levels, then the long pointed spire
    for (let e = 0; e < 3; e++) { const ey = y0 + 8 + t.h - 40 + e * 14; lpoly(t.x, t.z, t.r + 4, 8, ey, ey + 1, K.goldD, 0); pyramid(t.x, t.z, t.r + 5, ey + 1, 8, 8, K.emer, K.emerL, { tip: K.emer, flare: 3.2, curve: 0.9 }); }
    lpoly(t.x, t.z, t.r + 2, 8, y0 + 8 + t.h, y0 + 10 + t.h, K.gold, 0);
    spire(t.x, t.z, t.r - 1, y0 + 10 + t.h, { n: 8, a: K.emer, b: K.emerL, tiers: t.tiers, rise: 9, tall: 18, flare: 3 });
  }
  // two covered sky-bridges linking the forward towers to the central tower
  sideSkyBridge(TW[1].x + 8, TW[1].z - 2, TW[0].x - 9, TW[0].z + 4, y0 + 8 + 70, 5, K.emer, K.emerL);
  sideSkyBridge(TW[2].x - 8, TW[2].z - 2, TW[0].x + 9, TW[0].z + 4, y0 + 8 + 70, 5, K.emer, K.emerL);
  // bridge landings at the towers
  for (const t of [TW[0], TW[1], TW[2]]) { lbox(t.x - 5, y0 + 8 + 66, t.z - 5, 11, 2, 11, K.goldD); }
  for (let k = 0; k < 6; k++) banner(24 + k * 14, y0 + 20, PD - 11, 12, 4, k & 1 ? 'clothGreen' : 'clothTeal', { tip: 'clothGold', axis: 'x' });
  for (const [x, z] of [[18, 100], [PW - 19, 100], [50, 104], [PW - 51, 104]]) lcypress(x, y0, z, 0.9);
  for (const [x, z] of [[20, 50], [PW - 21, 50]]) lpine(x, y0, z, 0.9);
  LANDMARKS.emerald = { x: 228, y: 40, z: 10 };
}
