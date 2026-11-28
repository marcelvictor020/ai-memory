// ============================================================================
// Castle-town building library. All builders work in the local frame (front = +z) via setTF; o = {ox, oz, rot, w, d, y, dist, rr}
// ============================================================================
const SMOKE = [], BELLS = [], STEAM = [], LANT_STRINGS = [];
const DISTRICTS = {
  W: { name: 'Rosewood', roofs: [['burg', 'burgL', 'burgD'], ['terra', 'terraL', 'terraD'], ['burg', 'burgL', 'burgD']], plaster: ['plasterRose', 'plasterW', 'plaster'], timber: 'timberD', trim: 'lacquer', awn: ['awnR', 'awnY', 'awnW'], sill: 'timberL', shutter: 'lacquer', accent: 'lacquer', noren: ['crimson', 'clothOrange', 'clothGold'] },
  C: { name: 'Sapphire', roofs: [['sapph', 'sapphL', 'sapphD'], ['slateR', 'slateRL', 'slateRD'], ['sapph', 'sapphL', 'sapphD']], plaster: ['plaster', 'plasterBlue', 'whitewash'], timber: 'timber', trim: 'timberD', awn: ['awnB', 'awnW', 'awnR'], sill: 'timberL', shutter: 'timberL', accent: 'sapphD', noren: ['clothBlue', 'clothWhite', 'crimson'] },
  E: { name: 'Emerald', roofs: [['emer', 'emerL', 'emerD'], ['teal', 'tealL', 'tealD'], ['emer', 'emerL', 'emerD']], plaster: ['plasterTeal', 'plaster', 'plasterBlue'], timber: 'emerD', trim: 'tealD', awn: ['awnG', 'awnW', 'awnB'], sill: 'turquoise', shutter: 'teal', accent: 'turquoise', noren: ['clothGreen', 'clothTeal', 'clothWhite'] },
};
const districtAt = (x) => (x < -95 ? 'W' : x > 95 ? 'E' : 'C');
const KK = (n) => K[n];
function styleOf(o) { const D = DISTRICTS[o.dist || 'C'], rr = o.rr, rf = rr.pick(D.roofs); return { D, roof: { a: KK(rf[0]), b: KK(rf[1]), c: KK(rf[2]) }, plaster: KK(rr.pick(D.plaster)), timber: KK(D.timber), trim: KK(D.trim), sill: KK(D.sill), shutter: KK(D.shutter), awn: D.awn, accent: KK(D.accent), noren: D.noren }; }
function stoneBase(lx, lz, w, d, h, c1 = K.stone, c2 = K.stoneD) { lbox(lx, 0, lz, w, h, d, (x, y, z) => { const row = (y - TF.y) >> 0; return ((x + z + (row & 1) * 2) % 5 === 0) ? c2 : (hash3i(x, y, z) < 0.18 ? K.stoneL : c1); }); }
function pentRoof(lx0, lz0, w, d, ly, S, o = {}) { // thin sloping skirt roof around a storey
  const over = o.over || 2;
  for (let z = lz0 - over; z < lz0 + d + over; z++) for (let x = lx0 - over; x < lx0 + w + over; x++) {
    const ex = Math.min(x - (lx0 - over), lx0 + w + over - 1 - x), ez = Math.min(z - (lz0 - over), lz0 + d + over - 1 - z), e = Math.min(ex, ez); if (e >= over + 1) continue;
    const h = e >= over ? 1 : 0; lset(x, ly + h, z, (x + z) & 1 ? S.roof.b : S.roof.a); if (e === 0) lset(x, ly + h + 1, z, S.roof.c);
  }
}
function chimney(lx, lz, ly, h, c = K.brick) { lbox(lx, ly, lz, 3, h, 3, (x, y, z) => ((y - TF.y) % 3 === 0 ? K.brickD : c)); lbox(lx - 1, ly + h, lz - 1, 5, 1, 5, K.ironD); const [wx, wz] = wxz(lx + 1, lz + 1); SMOKE.push({ x: wx, y: TF.y + ly + h + 1, z: wz, s: 1 }); }
function noren(lx, lz, ly, w, h, color) { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) lset(lx + i, ly - j, lz, (j > 0 && j < 3 && i > 1 && i < w - 2 && (i + j) % 3 === 0) ? clothVar('clothWhite', j / h) : clothVar(color, 0.3 + 0.7 * j / h)); }
function awning(lx, lz, ly, w, depth, colors, drop = 2) { // striped cloth awning sloping out from the wall
  for (let i = 0; i < w; i++) for (let k = 0; k <= depth; k++) { const c = colors[(i >> 1) % colors.length], wgt = 0.15 + 0.85 * (k / depth); lset(lx + i, ly - Math.round(k * drop / depth), lz + k, clothVar(c, wgt)); if (k === depth) { lset(lx + i, ly - Math.round(drop) - 1, lz + k, clothVar(c, 1)); } }
  for (const x of [lx, lx + w - 1]) lbox(x, ly - drop - 4, lz + depth, 1, 4, 1, K.timber);
}
function goodsTable(lx, lz, w, rr, ly = 0) { lbox(lx, ly, lz, w, 3, 3, K.plankD); lbox(lx, ly + 3, lz, w, 1, 3, K.plank); const goods = [K.maple2, K.leaf3, K.sakura2, K.gold, K.flowerR, K.crop2, K.crystalB, K.terra]; for (let i = 0; i < w - 1; i += 2) { const g = rr.pick(goods); lbox(lx + i, ly + 4, lz, 2, 1, 2, g); if (rr() < 0.5) lbox(lx + i, ly + 5, lz, 1, 1, 1, g); } }
function hangingSign(lx, ly, lz, w, color, o = {}) { lbox(lx, ly, lz, 1, 1, 4, K.ironD); lbox(lx, ly - 1, lz + 3, 1, 1, 1, K.ironD); const cc = color || K.lacquer; lbox(lx - 1, ly - 7, lz + 4, 3, 6, 1, cc); lbox(lx - 1, ly - 3, lz + 4, 3, 1, 1, K.gold); lbox(lx, ly - 6, lz + 4, 1, 3, 1, K.goldL); }
function flowerBox(lx, lz, ly, w, rr) { lbox(lx, ly, lz, w, 1, 1, K.plankD); for (let i = 0; i < w; i++) { lset(lx + i, ly + 1, lz, rr.pick([K.flowerR, K.flowerY, K.flowerP, K.leaf3, K.flowerW])); if (rr() < 0.4) lset(lx + i, ly + 2, lz, K.leaf2); } }
function doorFront(lx, lz, ly, w, h, S, rr) { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) lset(lx + i, ly + j, lz, (i === (w >> 1) || (j === h - 2 && i === 0)) ? K.timberD : K.timberL); lbox(lx - 1, ly, lz, 1, h + 1, 1, S.timber); lbox(lx + w, ly, lz, 1, h + 1, 1, S.timber); lbox(lx - 1, ly + h, lz, w + 2, 1, 1, S.timber); lset(lx + w - 2, ly + h / 2 | 0, lz + 0, K.goldD); lbox(lx - 3, ly - 1, lz + 1, w + 6, 1, 2, K.stoneL); lbox(lx - 1, ly - 2, lz + 3, w + 2, 1, 1, K.stone); lantern(lx - 2, ly + h + 2, lz + 1, K.lantern, { tall: false }); lantern(lx + w + 1, ly + h + 2, lz + 1, K.lantern, { tall: false }); }
function ridgeOrnaments(lx0, lx1, lz, ly, S) { for (const x of [lx0, lx1]) { lbox(x, ly, lz, 2, 3, 2, S.roof.c); lbox(x - (x === lx0 ? 1 : 0), ly + 3, lz, 2, 1, 2, K.goldD); } }
function laundry(lx, ly, lz, len, rr) { for (let i = 0; i < len; i++) lset(lx + i, ly, lz, K.rope); for (let i = 1; i < len - 1; i += 3) for (let j = 1; j <= 3; j++) lset(lx + i, ly - j, lz, clothVar(rr.pick(['clothWhite', 'clothBlue', 'awnR', 'clothGold', 'clothGreen']), j / 3)); }
function potPlant(lx, lz, ly, rr) { lbox(lx, ly, lz, 2, 2, 2, K.terra); lbox(lx, ly + 2, lz, 2, 2, 2, rr.pick([K.leaf1, K.leaf3, K.fern])); lset(lx, ly + 4, lz, rr.pick([K.flowerR, K.flowerP, K.flowerY])); }

// ------------- generic two/three storey house (machiya) -------------
function bHouse(o) {
  const S = styleOf(o), rr = o.rr, w = o.w, d = o.d, F = o.floors || 2, fh = 8; setTF(o.ox, o.y, o.oz, o.rot);
  stoneBase(0, 0, w, d, 2, K.stone, K.stoneD); let y = 2, wd = w, dd = d, x0 = 0, z0 = 0;
  for (let f = 0; f < F; f++) {
    shell(x0, z0, wd, dd, y, fh, { core: S.plaster, pat: PAT.timber({ bay: 7, plaster: S.plaster, timber: S.timber, win: K.win1, winW: 3, winH: f === 0 ? 3 : 4, sill: S.sill, shutter: S.shutter, seed: o.seed }), postColor: S.timber });
    lbox(x0 - 1, y + fh - 1, z0 - 1, wd + 2, 1, dd + 2, S.timber);
    if (f < F - 1) { pentRoof(x0, z0, wd, dd, y + fh, S, { over: 2 }); }
    if (f === 1 && F >= 2 && wd > 12 && rr() < 0.7) { lbox(x0 + 2, y, z0 + dd, wd - 4, 1, 3, K.plankD); railingX(x0 + 2, x0 + wd - 3, z0 + dd + 2, y + 1, { post: S.timber, rail: S.timberL, h: 3, sp: 4 }); flowerBox(x0 + 3, z0 + dd + 2, y + 1, 4, rr); laundry(x0 + 2, y + 6, z0 + dd + 2, wd - 5, rr); }
    y += fh + 1; if (f < F - 1) { x0 += 1; z0 += 1; wd -= 2; dd -= 2; }
  }
  const rise = Math.max(7, Math.round(Math.min(wd, dd) * 0.5));
  if (o.gable && wd >= dd) { const ro = { ridgeZ: false, over: 1, endOver: 1, a: S.roof.a, b: S.roof.b, c: S.roof.c, barge: S.roof.c, gable: S.plaster, up: 1.8 }; roofGable(x0, z0, wd, dd, y - 1, rise, ro); ridgeOrnaments(x0 - 2, x0 + wd + 1, z0 + (dd >> 1) - 1, ro.top + 1, S); }
  else roofHip(x0, z0, wd, dd, y - 1, rise, { over: 1, a: S.roof.a, b: S.roof.b, c: S.roof.c, trim: K.goldD, up: 2 });
  doorFront(((w - 4) >> 1), d - 1, 2, 4, 6, S, rr); potPlant(2, d + 1, 2, rr); potPlant(w - 4, d + 1, 2, rr);
  if (rr() < 0.5) chimney(rr.int(3, Math.max(4, w - 6)), 2, y - 4, 6);
  if (rr() < 0.35) lbox(w - 3, 2, d, 2, 4, 2, K.barkPine), lblob(w - 2, 7, d + 1, 2.4, K.leaf1, o.seed, 0.4, 0.8);
}
// ------------- shop with striped awning and goods -------------
function bShop(o) {
  const S = styleOf(o), rr = o.rr, w = o.w, d = o.d, fh = 8; setTF(o.ox, o.y, o.oz, o.rot);
  stoneBase(0, 0, w, d, 1, K.stone, K.stoneD);
  shell(0, 0, w, d, 1, fh + 1, { core: S.plaster, pat: PAT.timber({ bay: 8, plaster: S.plaster, timber: S.timber, win: K.win1, winW: 3, winH: 3, sill: S.sill, shutter: S.shutter, noWin: (u) => u > 1 }), postColor: S.timber });
  for (let x = 3; x < w - 3; x++) for (let y = 2; y < 7; y++) lset(x, y, d - 1, y === 6 ? S.timber : (x % 6 === 0 ? S.timber : 0));   // wide open shop front
  lbox(3, 1, d - 2, w - 6, 3, 1, K.plankD); lbox(3, 4, d - 3, w - 6, 1, 2, K.plank);
  for (let x = 4; x < w - 4; x += 4) { lbox(x, 5, 2, 3, 1, 2, K.plank); lbox(x, 6, 2, 3, 2, 2, rr.pick([K.maple2, K.terra, K.crystalB, K.leaf3, K.gold])); }
  const y = fh + 2; shell(1, 1, w - 2, d - 2, y, fh - 1, { core: S.plaster, pat: PAT.timber({ bay: 7, plaster: S.plaster, timber: S.timber, win: K.win1, winW: 3, winH: 3, sill: S.sill, shutter: S.shutter }), postColor: S.timber });
  lbox(-1, y - 1, -1, w + 2, 1, d + 2, S.timber); lbox(-1, y + fh - 2, -1, w, 1, d + 2, S.timber);
  const ro = { ridgeZ: false, over: 1, endOver: 1, a: S.roof.a, b: S.roof.b, c: S.roof.c, barge: S.roof.c, gable: S.plaster, up: 1.8 }; roofGable(1, 1, w - 2, d - 2, y + fh - 1, 8, ro); ridgeOrnaments(-1, w, (d >> 1) - 1, ro.top + 1, S);
  awning(1, d, 8, w - 2, 5, S.awn.map((c) => c), 3);
  goodsTable(3, d + 2, Math.min(8, w - 8), rr); if (w > 18) goodsTable(w - 11, d + 2, 8, rr);
  hangingSign(w - 2, 12, d, 3, rr.pick([K.lacquer, K.sapphD, K.emerD])); noren(w >> 1, d, 8, 4, 4, rr.pick(S.noren)); barrelStack(...wxz2(w - 6, d + 2), 2);
  potPlant(1, d + 3, 1, rr);
}
function wxz2(lx, lz) { const [x, z] = wxz(lx, lz); return [x, TF.y + 1, z]; }
// ------------- inn with lantern balcony -------------
function bInn(o) {
  const S = styleOf(o), rr = o.rr, w = o.w, d = o.d, fh = 9; setTF(o.ox, o.y, o.oz, o.rot);
  stoneBase(0, 0, w, d, 2, K.stone, K.stoneD);
  shell(0, 0, w, d, 2, fh, { core: S.plaster, pat: PAT.timber({ bay: 8, plaster: S.plaster, timber: S.timber, win: K.win1, winW: 3, winH: 4, sill: S.sill, shutter: S.shutter }), postColor: S.timber });
  lbox(-1, 2 + fh - 1, -1, w + 2, 1, d + 2, S.timber);
  const y = 2 + fh; lbox(2, y, d - 1, w - 4, 1, 5, K.plankD); for (let x = 2; x < w - 2; x++) { lbox(x, y - 1, d + 3, 1, 1, 1, K.timberD); }
  railingX(2, w - 3, d + 3, y + 1, { post: S.timber, rail: S.timberL, h: 3, sp: 4 }); railingZ(2, d - 1, d + 3, y + 1, { post: S.timber, rail: S.timberL, h: 3, sp: 4 }); railingZ(w - 3, d - 1, d + 3, y + 1, { post: S.timber, rail: S.timberL, h: 3, sp: 4 });
  for (let x = 4; x < w - 3; x += 5) lantern(x, y + 3, d + 3, rr() < 0.7 ? K.lantern : K.lanternR);
  shell(1, 1, w - 2, d - 2, y, fh - 1, { core: S.plaster, pat: PAT.timber({ bay: 7, plaster: S.plaster, timber: S.timber, win: K.win1, winW: 3, winH: 4, sill: S.sill, shutter: S.shutter }), postColor: S.timber });
  for (let i = 0; i < 3; i++) lbox(w / 2 - 6 + i * 4, y + 1, d - 2, 3, 6, 1, K.win1);
  lbox(0, y + fh - 2, 0, w, 1, d, S.timber); pentRoof(0, 0, w, d, y - 1, S, { over: 3 });
  roofHip(1, 1, w - 2, d - 2, y + fh - 1, 11, { over: 4, a: S.roof.a, b: S.roof.b, c: S.roof.c, trim: K.goldD, up: 2.4 });
  // karahafu gable over the entrance
  const gx = w >> 1; for (let k = 0; k < 11; k++) lbox(gx - 5 + k, y + fh + 1 + Math.round(Math.sin(k / 10 * PI) * 3), d + 1, 1, 2, 2, k & 1 ? K.gold : K.goldL);
  doorFront(gx - 2, d - 1, 2, 5, 6, S, rr); lbox(gx - 3, 9, d + 1, 6, 1, 3, S.roof.c); hangingSign(w - 3, 13, d + 3, 3, K.crimson);
  chimney(w - 6, 3, y + fh + 1, 5);
}
// ------------- temple hall -------------
function bTemple(o) {
  const S = styleOf(o), rr = o.rr, w = o.w, d = o.d; setTF(o.ox, o.y, o.oz, o.rot);
  lbox(0, 0, 0, w, 2, d, K.stoneL); lbox(2, 2, 2, w - 4, 2, d - 4, K.stone); lbox(4, 4, 4, w - 8, 1, d - 8, K.stoneL);
  const hx = 8, hz = 6, hw = w - 16, hd = d - 16, y = 5;
  shell(hx, hz, hw, hd, y, 13, { core: S.plaster, pat: PAT.timber({ bay: 8, plaster: S.plaster, timber: K.lacquer, win: K.win1, winW: 3, winH: 4, sill: K.gold, shutter: null, plasterOnly: false }), postColor: K.lacquer });
  for (let x = hx - 3; x < hx + hw + 3; x += 5) { lbox(x, y, hz + hd + 2, 2, 13, 2, K.lacquer); lbox(x - 1, y, hz + hd + 1, 4, 1, 4, K.stoneD); } lbox(hx - 4, y + 13, hz - 2, hw + 8, 1, hd + 6, K.timberD); lbox(hx - 4, y + 14, hz - 2, hw + 8, 1, hd + 6, K.lacquerD);
  pentRoof(hx - 2, hz - 1, hw + 4, hd + 4, y + 15, S, { over: 3 });
  lbox(hx, y + 15, hz, hw, 5, hd, S.plaster); wallPlane('x', hz + hd - 1, hx, hx + hw - 1, y + 15, y + 19, PAT.timber({ bay: 8, plaster: S.plaster, timber: K.lacquer, win: K.win1, winW: 3, winH: 3 }));
  roofHip(hx - 2, hz - 1, hw + 4, hd + 2, y + 20, 13, { over: 5, a: S.roof.a, b: S.roof.b, c: S.roof.c, trim: K.gold, up: 3, plateauE: undefined }); shachi(hx, hx + hw - 1, hz + (hd >> 1), y + 33, 5);
  for (const sx of [10, w - 11]) stoneLantern(...wxz3(sx, d - 4)); lbox((w >> 1) - 5, 0, d, 10, 1, 8, K.cobble); for (let k = 0; k < 4; k++) lbox((w >> 1) - 4, 1 + k, d - 6 + (3 - k) * 2, 8, 1, 2, K.stoneL);
  const [bx, bz] = wxz((w >> 1) + 0, d + 5); W.cyl(bx, bz, 2.4, TF.y + 1, TF.y + 4, K.ironL); W.cyl(bx, bz, 1.6, TF.y + 4, TF.y + 5, K.ironD);
  for (let k = 0; k < 4; k++) lsakura(rr.pick([6, w - 8]), 0, rr.int(12, d - 4), 0.7 + 0.2 * rr());
}
const wxz3 = (lx, lz) => { const [x, z] = wxz(lx, lz); return [x, TF.y + 4, z]; };
// ------------- shrine with torii -------------
function bShrine(o) {
  const S = styleOf(o), rr = o.rr, w = o.w, d = o.d; setTF(o.ox, o.y, o.oz, o.rot);
  lbox(0, 0, 0, w, 1, d, K.cobble);
  const sx = (w >> 1) - 6, sz = 4; lbox(sx - 2, 1, sz - 2, 16, 2, 14, K.stoneL); shell(sx, sz, 12, 10, 3, 8, { core: K.plaster, pat: PAT.timber({ bay: 6, plaster: K.plaster, timber: K.lacquer, win: K.win1, winW: 2, winH: 3 }), postColor: K.lacquer });
  roofGable(sx, sz, 12, 10, 11, 7, { ridgeZ: true, over: 3, endOver: 3, a: K.roofGreyD, b: K.roofGrey, c: K.gold, barge: K.gold, gable: K.plaster, up: 2 });
  for (const x of [sx - 2, sx + 13]) { lbox(x, 11 + 7, sz + 12, 1, 4, 1, K.goldL); } lbox(sx + 4, 3, sz + 10, 4, 1, 4, K.stoneL); for (let k = 0; k < 3; k++) lbox(sx + 3, 1 + k, sz + 14 + (2 - k) * 2, 6, 1, 2, K.stoneL);
  torii((w >> 1) - 5, d - 8, 1, 10, 12, K.lacquer); torii((w >> 1) - 5, d - 18, 1, 10, 12, K.lacquer);
  for (const x of [(w >> 1) - 9, (w >> 1) + 8]) stoneLantern(...wxz3(x, d - 14)); for (const x of [(w >> 1) - 9, (w >> 1) + 8]) { const [fx, fz] = wxz(x, d - 22); W.box(fx, TF.y + 1, fz, 3, 3, 2, K.stoneL); W.box(fx, TF.y + 4, fz, 3, 2, 2, K.stone); W.set(fx, TF.y + 5, fz, K.crimson); W.set(fx + 2, TF.y + 5, fz, K.crimson); }
  lpine(w - 8, 1, 6, 0.9); lsakura(7, 1, 8, 0.8);
}
// ------------- storehouse (kura) with namako walls -------------
function bKura(o) {
  const S = styleOf(o), rr = o.rr, w = o.w, d = o.d, h = 18; setTF(o.ox, o.y, o.oz, o.rot);
  stoneBase(0, 0, w, d, 3, K.stoneD, K.stone);
  const pn = PAT.namako({ light: K.namakoL, dark: K.namakoD }); shell(0, 3, w, d - 3, 3, h, { core: K.namakoD, pat: (u, v, len, hgt) => (v > hgt - 3 ? K.namakoL : pn(u, v)), postColor: K.namakoL }); lbox(0, 3 + h - 1, 3, w, 1, d - 3, K.namakoL);
  const dd = d - 3; for (const wx of [w / 4 | 0, (w * 3 / 4) | 0]) { lbox(wx - 1, 3 + 9, dd + 2, 3, 3, 1, K.win1); lbox(wx - 2, 3 + 9, dd + 2, 5, 1, 1, K.ironD); lbox(wx - 2, 3 + 12, dd + 2, 5, 1, 1, K.ironD); }
  doorFront((w >> 1) - 3, d - 1, 3, 6, 8, S, rr); for (let i = 0; i < 8; i++) lset((w >> 1) - 3 + (i % 6), 5 + (i / 6 | 0) * 3, d, K.iron);
  roofHip(0, 3, w, d - 3, 3 + h, 10, { over: 4, a: K.slateR, b: K.slateRL, c: K.slateRD, trim: K.namakoL, up: 2.4, thick: 3 });
}
// ------------- bathhouse with chimney + steam -------------
function bBath(o) {
  const S = styleOf(o), rr = o.rr, w = o.w, d = o.d; setTF(o.ox, o.y, o.oz, o.rot);
  stoneBase(0, 0, w, d, 2, K.stoneL, K.stone); shell(0, 0, w, d, 2, 12, { core: K.plaster, pat: PAT.timber({ bay: 8, plaster: K.plaster, timber: K.timber, win: K.win3, winW: 3, winH: 3, sill: K.timberL, shutter: K.timberL, seed: o.seed }), postColor: K.timber });
  lbox(-1, 13, -1, w + 2, 1, d + 2, K.timberD); roofGable(0, 0, w, d, 14, 11, { ridgeZ: false, over: 4, endOver: 3, a: K.roofGreyD, b: K.roofGrey, c: K.roofGreyD, barge: K.timberD, gable: K.plaster, up: 2.6 });
  for (let k = 0; k < 11; k++) lbox((w >> 1) - 5 + k, 25 + Math.round(Math.sin(k / 10 * PI) * 3), d + 1, 1, 2, 2, K.timberD);
  doorFront((w >> 1) - 3, d - 1, 2, 6, 7, S, rr); noren((w >> 1) - 3, d + 0, 9, 6, 5, 'clothBlue'); lbox((w >> 1) - 5, 11, d + 1, 10, 3, 1, K.lacquer); lbox((w >> 1) - 4, 12, d + 1, 8, 1, 1, K.goldL);
  chimney(w - 7, 4, 14, 22, K.brick); const [sx, sz] = wxz(w - 6, 5); STEAM.push({ x: sx, y: TF.y + 14 + 22 + 2, z: sz, s: 2 }); for (const [x, z] of [[w - 12, 2], [4, 2]]) { const [px, pz] = wxz(x, z); STEAM.push({ x: px, y: TF.y + 15, z: pz, s: 1 }); }
  lbox(0, 2, d + 1, w, 1, 2, K.plankD);
}
// ------------- workshop with forge, chimney smoke -------------
function bWorkshop(o) {
  const S = styleOf(o), rr = o.rr, w = o.w, d = o.d; setTF(o.ox, o.y, o.oz, o.rot);
  stoneBase(0, 0, w, d, 2, K.stone, K.stoneD); shell(0, 0, w, d, 2, 10, { core: K.plasterG || K.plasterW, pat: PAT.timber({ bay: 8, plaster: K.plasterW, timber: K.timberD, win: K.win2, winW: 3, winH: 3, sill: K.timberL, shutter: K.timberL }), postColor: K.timberD });
  lbox(-1, 11, -1, w + 2, 1, d + 2, K.timberD); roofGable(0, 0, w, d, 12, 8, { ridgeZ: true, over: 3, endOver: 3, a: S.roof.a, b: S.roof.b, c: S.roof.c, barge: S.roof.c, gable: K.plasterW, up: 2 });
  for (let x = 3; x < w - 3; x++) for (let y = 3; y < 9; y++) lset(x, y, d - 1, y === 8 ? K.timberD : (x % 7 === 0 ? K.timberD : 0));
  lbox(w - 10, 2, 3, 6, 5, 5, K.stoneD); lbox(w - 9, 7, 4, 4, 1, 3, K.ironD); lbox(w - 8, 3, 6, 2, 2, 3, K.lanternR); chimney(w - 9, 5, 12, 12, K.stoneD);
  lbox(4, 2, d - 5, 4, 2, 2, K.ironL); lbox(5, 4, d - 5, 2, 1, 2, K.ironD); for (let i = 0; i < 5; i++) { lbox(2 + i * 2, 2, 2, 2, 2, 8, K.timberL); }
  barrelStack(...wxz2(w - 5, d + 2), 3); crateStack(...wxz2(3, d + 2), 3); lantern(w >> 1, 10, d + 1, K.lanternR, { tall: false });
}
// ------------- library (patina copper roof, arched windows, pillars) -------------
function bLibrary(o) {
  const S = styleOf(o), rr = o.rr, w = o.w, d = o.d; setTF(o.ox, o.y, o.oz, o.rot);
  lbox(0, 0, 0, w, 3, d, K.stoneL); for (let k = 0; k < 3; k++) lbox(2 + k, 0, d + (2 - k) * 2, w - 4 - 2 * k, 1 + k, 2, K.stoneL);
  const mas = (x, y, z) => ((x + z + (y >> 1)) % 6 === 0 ? K.ivoryStoneD : K.ivoryStone);
  lbox(3, 3, 3, w - 6, 20, d - 6, mas);
  for (let f = 0; f < 2; f++) for (let c = 0; c < 4; c++) { const wx = 6 + c * ((w - 18) / 3 | 0); windowArch(wx, d - 3, 6 + f * 9, 5, 7, K.win1, 'x'); lbox(wx - 1, 6 + f * 9, d - 3, 1, 7, 1, K.ivoryStoneD); lbox(wx + 5, 6 + f * 9, d - 3, 1, 7, 1, K.ivoryStoneD); for (let k = 0; k < 4; k++) lbox(wx + 1, 7 + f * 9 + k, d - 3, 3, 1, 1, k & 1 ? K.win1 : K.timberD); }
  lbox(2, 12, 2, w - 4, 1, d - 4, K.stoneL); lbox(2, 22, 2, w - 4, 1, d - 4, K.stoneL);
  for (let i = 0; i < 4; i++) { lbox(5 + i * ((w - 14) / 3 | 0), 3, d - 2, 3, 19, 3, K.marble); lbox(4 + i * ((w - 14) / 3 | 0), 22, d - 3, 5, 2, 5, K.stoneL); }
  roofHip(1, 1, w - 2, d - 2, 24, 13, { over: 3, a: K.patina, b: K.patinaL, c: K.patinaD, trim: K.copper, up: 2.2 }); lbox((w >> 1) - 1, 37, (d >> 1) - 1, 3, 6, 3, K.patina); lsphere(w >> 1, 44, d >> 1, 2, K.copper);
  for (let i = 0; i < 4; i++) lbox(7 + i * 4, 3 + 3, d - 2, 2, 2, 1, rr.pick([K.crimson, K.sapph, K.emer, K.gold]));
  stoneLantern(...wxz3(-3, d + 2)); stoneLantern(...wxz3(w + 2, d + 2));
}
// ------------- pagoda (5 tiers) -------------
function bPagoda(o) {
  const S = styleOf(o), rr = o.rr, w = o.w; setTF(o.ox, o.y, o.oz, o.rot); const c = (w >> 1);
  lbox(0, 0, 0, w, 2, w, K.stoneL); lbox(2, 2, 2, w - 4, 2, w - 4, K.stone); let y = 4, ww = w - 8;
  for (let t = 0; t < 5; t++) {
    const x0 = c - (ww >> 1), h = 8; shell(x0, x0, ww, ww, y, h, { core: K.lacquer, pat: PAT.timber({ bay: 6, plaster: K.plasterW, timber: K.lacquer, win: K.win1, winW: 2, winH: 3, shutter: null, sill: K.gold }), postColor: K.lacquerD });
    lbox(x0 - 1, y + h - 1, x0 - 1, ww + 2, 1, ww + 2, K.goldD);
    roofHip(x0, x0, ww, ww, y + h, t === 4 ? 9 : 5, { over: 4, a: S.roof.a, b: S.roof.b, c: S.roof.c, trim: K.gold, up: 3.4, plateauE: t === 4 ? undefined : Math.floor((ww - 4) / 2) + 2, edge: S.roof.c }); y += h + (t === 4 ? 9 : 4); ww -= 3;
  }
  lbox(c, y, c, 1, 14, 1, K.gold); for (let k = 0; k < 5; k++) lpoly(c, c, 3 - k * 0.5, 8, y + 2 + k * 2, y + 3 + k * 2, k & 1 ? K.gold : K.goldL, 0); lsphere(c, y + 15, c, 1.4, K.goldL);
  for (const [x, z] of [[-2, w + 1], [w + 1, w + 1]]) stoneLantern(...wxz3(x, z));
}
// ------------- bell tower (open frame, swinging bell is a dynamic model) -------------
function bBellTower(o) {
  const S = styleOf(o), rr = o.rr, w = 18; setTF(o.ox, o.y, o.oz, o.rot);
  lbox(0, 0, 0, w, 3, w, K.stoneL); lbox(2, 3, 2, w - 4, 3, w - 4, K.stone);
  for (const [x, z] of [[3, 3], [w - 5, 3], [3, w - 5], [w - 5, w - 5]]) lbox(x, 6, z, 2, 24, 2, K.lacquer);
  for (const y of [6, 18, 29]) lbox(3, y, 3, w - 6, 1, 2, K.timberD), lbox(3, y, w - 5, w - 6, 1, 2, K.timberD), lbox(3, y, 3, 2, 1, w - 6, K.timberD), lbox(w - 5, y, 3, 2, 1, w - 6, K.timberD);
  for (let y = 7; y < 18; y += 3) { lbox(5, y, 4, 1, 1, w - 8, K.timberL); lbox(w - 6, y, 4, 1, 1, w - 8, K.timberL); }
  lbox(2, 30, 2, w - 4, 1, w - 4, K.timberD); roofHip(0, 0, w, w, 31, 11, { over: 4, a: S.roof.a, b: S.roof.b, c: S.roof.c, trim: K.gold, up: 3.2 }); finial(w >> 1, w >> 1, 42, 9);
  lbox(w >> 1, 20, w >> 1, 1, 10, 1, K.ironD); const [bx, bz] = wxz((w >> 1), (w >> 1)); BELLS.push({ x: bx, y: TF.y + 22, z: bz, rot: TF.rot });
  for (let k = 0; k < 8; k++) lbox(6 + k, 6 + k * 3, w - 2, 1, 1, 3, K.plank);
}
// ------------- zen garden -------------
function bZen(o) {
  const rr = o.rr, w = o.w, d = o.d; setTF(o.ox, o.y, o.oz, o.rot);
  lbox(0, 0, 0, w, 1, d, K.cobble); for (let x = 1; x < w - 1; x++) for (let z = 1; z < d - 1; z++) lset(x, 0, z, ((x + (Math.sin(z * 0.45) * 1.6) | 0) & 1) ? K.stoneL : K.beach);
  const rocks = [[w * 0.3, d * 0.4, 3.2], [w * 0.62, d * 0.55, 2.4], [w * 0.5, d * 0.25, 1.8]]; for (const [rx, rz, r] of rocks) { for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { const dd = Math.hypot(x, z); if (dd > r + 1.2 && dd < r + 2.6) lset(rx + x, 0, rz + z, K.stone); } const [ax, az] = wxz(rx | 0, rz | 0); rock(ax, TF.y + 1, az, r, K.stoneD); if (r > 2) { W.blob(ax, TF.y + 1 + r * 1.2, az, 1.8, K.moss, 3, 0.3, 0.6); } }
  for (let x = 0; x < w; x++) { lset(x, 1, 0, K.bamboo); lset(x, 2, 0, K.bambooD); lset(x, 1, d - 1, K.bamboo); lset(x, 2, d - 1, K.bambooD); if (x % 5 === 0) { lbox(x, 1, 0, 1, 4, 1, K.bambooL); lbox(x, 1, d - 1, 1, 4, 1, K.bambooL); } }
  for (let z = 0; z < d; z++) { lset(0, 1, z, K.bamboo); lset(w - 1, 1, z, K.bamboo); if (z % 5 === 0) { lbox(0, 1, z, 1, 4, 1, K.bambooL); lbox(w - 1, 1, z, 1, 4, 1, K.bambooL); } }
  const [mx, mz] = wxz(w - 6, 6); mapleTree(mx, TF.y + 1, mz, 0.9, o.rr() < 0.4); stoneLantern(...wxz3(4, 5));
  lbox(w - 14, 1, d - 12, 10, 1, 8, K.plank); for (const [x, z] of [[w - 14, d - 12], [w - 5, d - 12], [w - 14, d - 5], [w - 5, d - 5]]) lbox(x, 2, z, 1, 6, 1, K.timber); roofHip(w - 15, d - 13, 12, 10, 8, 3, { over: 2, a: K.thatch, b: K.thatchL, c: K.thatchD, up: 1.2 });
}
const BUILDERS = { house: bHouse, shop: bShop, inn: bInn, temple: bTemple, shrine: bShrine, kura: bKura, bath: bBath, workshop: bWorkshop, library: bLibrary, pagoda: bPagoda, bell: bBellTower, zen: bZen };
const SIZES = { house: [[12, 11, 2], [11, 11, 3], [13, 11, 2], [10, 10, 3], [12, 12, 3], [14, 11, 2]], shop: [[16, 11], [18, 12], [14, 11]], inn: [[26, 17]], temple: [[38, 32]], shrine: [[26, 32]], kura: [[13, 13]], bath: [[22, 16]], workshop: [[20, 15]], library: [[28, 20]], pagoda: [[20, 20]], bell: [[16, 16]], zen: [[24, 20]] };
