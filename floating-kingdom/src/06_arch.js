// ============================================================================
// Architecture toolkit — local (rotatable) frame, roofs, walls, towers, spires, stairs, railings, banners
// Local frame: x to the right, z towards the building's FRONT, y up. rot (0..3) turns it by 90deg steps about (TF.x,TF.z).
// ============================================================================
const TF = { x: 0, y: 0, z: 0, rot: 0 };
function setTF(x, y, z, rot = 0) { TF.x = x; TF.y = y; TF.z = z; TF.rot = rot & 3; }
function wxz(lx, lz) { switch (TF.rot) { case 0: return [TF.x + lx, TF.z + lz]; case 1: return [TF.x - lz, TF.z + lx]; case 2: return [TF.x - lx, TF.z - lz]; default: return [TF.x + lz, TF.z - lx]; } }
function lset(lx, ly, lz, c) { const [x, z] = wxz(Math.round(lx), Math.round(lz)); W.set(x, TF.y + Math.round(ly), z, c); }
function lsetAir(lx, ly, lz, c) { const [x, z] = wxz(Math.round(lx), Math.round(lz)); W.setAir(x, TF.y + Math.round(ly), z, c); }
function lget(lx, ly, lz) { const [x, z] = wxz(Math.round(lx), Math.round(lz)); return W.get(x, TF.y + Math.round(ly), z); }
function lbox(lx, ly, lz, sx, sy, sz, c) {
  sx = Math.round(sx); sy = Math.round(sy); sz = Math.round(sz); if (sx <= 0 || sy <= 0 || sz <= 0) return; lx = Math.round(lx); lz = Math.round(lz);
  const [ax, az] = wxz(lx, lz), [bx, bz] = wxz(lx + sx - 1, lz + sz - 1); W.box(Math.min(ax, bx), TF.y + Math.round(ly), Math.min(az, bz), Math.abs(ax - bx) + 1, sy, Math.abs(az - bz) + 1, c);
}
function lcol(lx, lz, y0, y1, c) { const [x, z] = wxz(Math.round(lx), Math.round(lz)); W.col(x, z, TF.y + Math.round(y0), TF.y + Math.round(y1), c); }
function lcyl(cx, cz, r, y0, y1, c) { const [x, z] = wxz(cx, cz); W.cyl(x, z, r, TF.y + Math.round(y0), TF.y + Math.round(y1), c); }
function ltube(cx, cz, r, y0, y1, c, t = 1) { const [x, z] = wxz(cx, cz); W.tube(x, z, r, TF.y + Math.round(y0), TF.y + Math.round(y1), c, t); }
function lpoly(cx, cz, r, n, y0, y1, c, t = 0, rot = 0.3927) { const [x, z] = wxz(cx, cz); W.poly(x, z, r, n, TF.y + Math.round(y0), TF.y + Math.round(y1), c, t, rot + TF.rot * PI / 2); }
function lsphere(cx, cy, cz, r, c) { const [x, z] = wxz(cx, cz); W.sphere(x, TF.y + cy, z, r, c); }
function lellip(cx, cy, cz, rx, ry, rz, c) { const [x, z] = wxz(cx, cz); W.ellipsoid(x, TF.y + cy, z, TF.rot & 1 ? rz : rx, ry, TF.rot & 1 ? rx : rz, c); }
function lblob(cx, cy, cz, r, c, seed, rough, flat) { const [x, z] = wxz(cx, cz); W.blob(x, TF.y + cy, z, r, c, seed, rough, flat); }
function lline(x0, y0, z0, x1, y1, z1, c, t = 1) { const [ax, az] = wxz(x0, z0), [bx, bz] = wxz(x1, z1); W.line(ax, TF.y + y0, az, bx, TF.y + y1, bz, c, t); }
const pick = (rr, ...a) => a[Math.floor(rr() * a.length)];
const ground = (x, z) => { const t = topY(x, z); return t === NEG ? 0 : t; };

// ---------- roofs ----------
// Hip roof with curved (concave) Japanese slope and upturned eaves. o: {over, thick, curve, up, a, b, c (tile main/light/ridge), trim (hip lines), ridge}
function roofHip(lx0, lz0, w, d, ly, rise, o = {}) {
  const over = o.over === undefined ? 3 : o.over, thick = o.thick || 2, curve = o.curve || 1.5, up = o.up === undefined ? 2.2 : o.up;
  const A = o.a, B = o.b || o.a, Cc = o.c || o.a, trim = o.trim, under = o.under === undefined ? K.timberD : o.under;
  const ex0 = lx0 - over, ez0 = lz0 - over, ex1 = lx0 + w - 1 + over, ez1 = lz0 + d - 1 + over, Wd = ex1 - ex0 + 1, Dd = ez1 - ez0 + 1, emax = o.plateauE !== undefined ? o.plateauE : Math.min(Wd, Dd) / 2;
  const maxE = Math.floor((Math.min(Wd, Dd) - 1) / 2); let topY = 0;
  for (let z = ez0; z <= ez1; z++) for (let x = ex0; x <= ex1; x++) {
    const ex = Math.min(x - ex0, ex1 - x), ez = Math.min(z - ez0, ez1 - z), e = Math.min(ex, ez), t = Math.min(1, (e + 0.5) / emax);
    let h = rise * Math.pow(t, curve); h += up * (1 - smooth(0, 6, e)) * (0.3 + 0.7 * (1 - smooth(0, 9, Math.hypot(ex, ez))));
    const yTop = Math.round(h), ridge = e >= maxE && o.plateauE === undefined, hip = ex === ez && e > 1 && !(e >= maxE);
    const row = Math.floor(e * 0.85), c = ridge ? Cc : (hip && trim) ? trim : (row & 1 ? B : A);
    for (let k = 0; k < thick; k++) lset(x, ly + yTop - k, z, k === 0 ? c : A);
    if (o.edge && e === 0) lset(x, ly + yTop, z, o.edge);
    if (under && e < over + 1) lsetAir(x, ly + yTop - thick, z, (e <= 1 && ((x + z) & 1)) ? K.timberL : under);
    if (yTop > topY) topY = yTop;
  }
  o.top = ly + topY;
  if (o.ridgeCap) { const cx = lx0 + (w - 1) / 2, cz = lz0 + (d - 1) / 2, along = w >= d; const L = Math.abs(w - d) / 2; for (let s = -L; s <= L; s++) lset(along ? cx + s : cx, ly + Math.round(rise) + 1, along ? cz : cz + s, o.ridgeCap); }
}
// Gable roof. Ridge along local x (default) or local z (o.ridgeZ). Gable ends are filled with `gable` and trimmed with barge boards.
function roofGable(lx0, lz0, w, d, ly, rise, o = {}) {
  const az = !!o.ridgeZ, over = o.over === undefined ? 3 : o.over, thick = o.thick || 2, curve = o.curve || 1.35, up = o.up === undefined ? 1.6 : o.up, endOver = o.endOver === undefined ? 2 : o.endOver;
  const A = o.a, B = o.b || o.a, Cc = o.c || o.a, cLo = az ? lx0 : lz0, cLen = az ? w : d, aLo = az ? lz0 : lx0, aLen = az ? d : w;
  const c0 = cLo - over, c1 = cLo + cLen - 1 + over, half = (c1 - c0 + 1) / 2, a0 = aLo - endOver, a1 = aLo + aLen - 1 + endOver, maxE = Math.floor((c1 - c0) / 2); let topY = 0;
  const put = (a, c, y, id, air) => { const x = az ? c : a, z = az ? a : c; if (air) lsetAir(x, y, z, id); else lset(x, y, z, id); };
  for (let c = c0; c <= c1; c++) {
    const e = Math.min(c - c0, c1 - c), t = Math.min(1, (e + 0.5) / half), h = rise * Math.pow(t, curve) + up * (1 - smooth(0, 6, e)), yTop = Math.round(h), ridge = e >= maxE; if (yTop > topY) topY = yTop;
    for (let a = a0; a <= a1; a++) {
      const endE = Math.min(a - a0, a1 - a), edge = endE === 0, row = Math.floor(e * 0.85), col = ridge ? Cc : edge && o.barge ? o.barge : (row & 1 ? B : A);
      for (let k = 0; k < thick; k++) put(a, c, ly + yTop - k, k === 0 ? col : A);
      if (o.under !== null) put(a, c, ly + yTop - thick, (e <= 1 && ((a + c) & 1)) ? K.timberL : (o.under || K.timberD), true);
      if (!ridge && (a === aLo || a === aLo + aLen - 1) && o.gable !== null) for (let y = ly; y < ly + yTop - thick + 1; y++) put(a, c, y, o.gable || K.plaster, true);
    }
  }
  o.top = ly + topY;
}
// roof built from stacked, shrinking layers (pyramid / pavilion / tower caps) with flared eaves
function pyramid(cx, cz, r, ly, rise, n, A, B, o = {}) {
  const step = o.step || 1; const layers = Math.round(rise);
  for (let k = 0; k <= layers; k++) {
    const t = k / layers, rr = (r + (o.flare === undefined ? 2 : o.flare) * (1 - smooth(0, 0.28, t))) * (1 - Math.pow(t, o.curve || 1.25)) + 0.6; if (rr < 0.45 && k < layers) continue;
    if (rr < 0.7) { lset(cx, ly + k, cz, o.tip || B); continue; }
    lpoly(cx, cz, rr, n, ly + k, ly + k + 1, k & 1 ? B : A, 0, o.rot === undefined ? 0.3927 : o.rot);
  }
}

// ---------- walls ----------
// Wall pattern fn(u, v, len, hgt) -> palette id | 0 (open). Applied to a single-voxel-thick wall plane along local x or z.
function wallPlane(axis, fixed, a0, a1, y0, y1, fn, thickOut = 0) {
  const len = a1 - a0 + 1, hgt = y1 - y0 + 1;
  for (let u = 0; u < len; u++) for (let v = 0; v < hgt; v++) { const c = fn(u, v, len, hgt); if (c) { if (axis === 'x') lset(a0 + u, y0 + v, fixed, c); else lset(fixed, y0 + v, a0 + u, c); } }
}
const PAT = {
  // half-timbered plaster wall with posts, beams and glowing windows
  timber(o = {}) {
    const bay = o.bay || 6, wh = o.winH || 3, plaster = o.plaster || K.plaster, tim = o.timber || K.timber, win = o.win || K.win1, sill = o.sill === undefined ? K.timberL : o.sill, shut = o.shutter === undefined ? K.timberL : o.shutter, base = o.base, seed = o.seed || 0;
    return (u, v, len, hgt) => {
      if (base && v < base[1]) return base[0];
      const vv = v - (base ? base[1] : 0), hh = hgt - (base ? base[1] : 0);
      if (vv === hh - 1 || vv === 0 && !base) return tim; if (vv === hh - 2 && o.beam2) return o.beam2;
      const m = u % bay; if (u === 0 || u === len - 1 || m === 0) return tim;
      const hasWin = o.windows !== false && hh >= 6 && (o.winEvery ? ((u / bay | 0) % o.winEvery === 0) : true) && !(o.noWin && o.noWin(u, v, len));
      if (hasWin) { const wy0 = 2, wy1 = wy0 + wh - 1, c = (bay + 1) / 2 | 0, wx = m - c; const half = Math.floor((o.winW || 3) / 2); if (vv >= wy0 && vv <= wy1 && Math.abs(wx) <= half) { return o.arch && vv === wy1 && Math.abs(wx) === half ? plaster : win; } if (vv === wy0 - 1 && Math.abs(wx) <= half + 1) return sill; if (shut && vv >= wy0 && vv <= wy1 && Math.abs(wx) === half + 1) return shut; }
      return plaster;
    };
  },
  // storehouse "namako" wall: black tile with white plaster diamond lattice
  namako(o = {}) { const L = o.light || K.namakoL, D = o.dark || K.namakoD; return (u, v) => (u % 4 === 0 || v % 4 === 0) ? L : D; },
  plain(c) { return () => c; },
  stoneCourse(o = {}) { const a = o.a || K.stone, b = o.b || K.stoneL, cc = o.c || K.stoneD; return (u, v) => { const row = v >> 1, off = (row & 1) * 2; return ((u + off) % 5 === 0) ? cc : (hash2(u + row * 7, v >> 1) < 0.3 ? b : a); }; },
};
// A rectangular building shell in the local frame: solid core + 4 patterned walls (front = +z). Returns top y (local).
function shell(lx0, lz0, w, d, ly, h, o = {}) {
  const core = o.core === undefined ? K.plasterW : o.core; lbox(lx0, ly, lz0, w, h, d, core);
  const dflt = o.pat || PAT.timber(o.opt || {}), P = (s) => (o.pats && o.pats[s]) || dflt;
  wallPlane('x', lz0 + d - 1, lx0, lx0 + w - 1, ly, ly + h - 1, P('front')); wallPlane('x', lz0, lx0, lx0 + w - 1, ly, ly + h - 1, P('back'));
  wallPlane('z', lx0, lz0, lz0 + d - 1, ly, ly + h - 1, P('left')); wallPlane('z', lx0 + w - 1, lz0, lz0 + d - 1, ly, ly + h - 1, P('right'));
  if (o.posts !== false) for (const [px, pz] of [[lx0, lz0], [lx0 + w - 1, lz0], [lx0, lz0 + d - 1], [lx0 + w - 1, lz0 + d - 1]]) lbox(px, ly, pz, 1, h, 1, o.postColor || K.timber);
  return ly + h;
}
function doorway(lx, lz, ly, w, h, c, side = 'front', frame = K.timberD) { // carve + frame a door in the front/back wall
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) lset(lx + i, ly + j, lz, j === h - 1 && w > 3 ? frame : c);
  lbox(lx - 1, ly, lz, 1, h + 1, 1, frame); lbox(lx + w, ly, lz, 1, h + 1, 1, frame); lbox(lx - 1, ly + h, lz, w + 2, 1, 1, frame);
}
function windowArch(lx, lz, ly, w, h, c, axis = 'x') { // arched window painted into a wall plane
  const cx = (w - 1) / 2, ry = w / 2, base = h - ry;
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (j < base || Math.hypot(i - cx, j - base) <= ry) { if (axis === 'x') lset(lx + i, ly + j, lz, c); else lset(lx, ly + j, lz + i, c); }
}

// ---------- structure helpers ----------
function plinth(lx0, lz0, w, d, ly, steps, c1, c2, inset = 2, stepH = 2) { // stepped stone plinth, returns top
  let y = ly; for (let i = 0; i < steps; i++) { lbox(lx0 + i * inset, y, lz0 + i * inset, w - 2 * i * inset, stepH, d - 2 * i * inset, i & 1 ? c2 : c1); y += stepH; } return y;
}
function stairsZ(lx, lz, ly, w, steps, c, c2, dir = 1, run = 2, rise = 1) { // stairs ascending away from z (dir=+1 ascends towards +z)
  for (let i = 0; i < steps; i++) lbox(lx, ly, lz + dir * i * run - (dir < 0 ? run - 1 : 0), w, (i + 1) * rise, run, i & 1 ? c2 || c : c);
}
function stairsX(lx, lz, ly, d, steps, c, c2, dir = 1, run = 2, rise = 1) { for (let i = 0; i < steps; i++) lbox(lx + dir * i * run - (dir < 0 ? run - 1 : 0), ly, lz, run, (i + 1) * rise, d, i & 1 ? c2 || c : c); }
function railingX(lx0, lx1, lz, ly, o = {}) { const post = o.post || K.timber, rail = o.rail || K.timberL, h = o.h || 3, sp = o.sp || 4; for (let x = lx0; x <= lx1; x++) { lset(x, ly + h - 1, lz, rail); if ((x - lx0) % sp === 0 || x === lx1) lbox(x, ly, lz, 1, h, 1, post); else if (o.mid !== false) lset(x, ly + 1, lz, rail); } }
function railingZ(lx, lz0, lz1, ly, o = {}) { const post = o.post || K.timber, rail = o.rail || K.timberL, h = o.h || 3, sp = o.sp || 4; for (let z = lz0; z <= lz1; z++) { lset(lx, ly + h - 1, z, rail); if ((z - lz0) % sp === 0 || z === lz1) lbox(lx, ly, z, 1, h, 1, post); else if (o.mid !== false) lset(lx, ly + 1, z, rail); } }
function battlements(lx0, lz0, w, d, ly, c, o = {}) { const per = o.every || 3; for (let x = lx0; x < lx0 + w; x++) { if ((x - lx0) % per < per - 1) { lset(x, ly, lz0, c); lset(x, ly, lz0 + d - 1, c); } } for (let z = lz0; z < lz0 + d; z++) if ((z - lz0) % per < per - 1) { lset(lx0, ly, z, c); lset(lx0 + w - 1, ly, z, c); } }
function banner(lx, ly, lz, len, wid, color, o = {}) { // hanging cloth from a pole; weight rises towards the free edge
  const axis = o.axis || 'x'; const pole = o.pole === undefined ? K.timberD : o.pole;
  for (let i = 0; i < wid; i++) { if (pole) { if (axis === 'x') lset(lx + i, ly, lz, pole); else lset(lx, ly, lz + i, pole); } for (let j = 1; j <= len; j++) { const id = clothVar(color, j / len); const tip = o.tip && j > len - 2 ? clothVar(o.tip, j / len) : id; if (axis === 'x') lset(lx + i, ly - j, lz, tip); else lset(lx, ly - j, lz + i, tip); } }
}
function pennant(lx, ly, lz, len, color, dirx = 1) { for (let i = 0; i < len; i++) { const h = Math.max(1, Math.round((1 - i / len) * 3)); for (let j = 0; j < h; j++) lset(lx + dirx * i, ly - j, lz, clothVar(color, i / len)); } lset(lx, ly + 1, lz, K.goldL); }
function flagpole(lx, ly, lz, h, color) { lbox(lx, ly, lz, 1, h, 1, K.timberD); lset(lx, ly + h, lz, K.gold); pennant(lx + 1, ly + h - 1, lz, 8, color); }
function lantern(lx, ly, lz, c = K.lantern, o = {}) { lset(lx, ly, lz, o.cap || K.timberD); lset(lx, ly - 1, lz, c); if (o.tall !== false) lset(lx, ly - 2, lz, c); lset(lx, ly - 3, lz, o.cap || K.timberD); }
function lampPost(x, y, z, o = {}) { const h = o.h || 9; W.box(x, y, z, 1, h, 1, K.iron); W.set(x, y + h, z, K.ironD); W.box(x - 1, y + h + 1, z - 1, 3, 1, 3, K.ironL); W.box(x, y + h + 1, z, 1, 3, 1, K.lantern); W.box(x - 1, y + h + 4, z - 1, 3, 1, 3, K.ironD); W.set(x, y + h + 5, z, K.gold); }
function stoneLantern(x, y, z, o = {}) { const s = o.c || K.stoneL, d = K.stone; W.box(x - 1, y, z - 1, 3, 1, 3, d); W.box(x, y + 1, z, 1, 3, 1, s); W.box(x - 1, y + 4, z - 1, 3, 1, 3, s); W.box(x, y + 4, z, 1, 1, 1, K.lantern); W.set(x, y + 5, z, K.lantern); W.box(x - 2, y + 6, z - 2, 5, 1, 5, d); W.box(x - 1, y + 7, z - 1, 3, 1, 3, s); W.set(x, y + 8, z, d); }
function torii(lx, lz, ly, w, h, c = K.lacquer, o = {}) { // shinto gate, opening along local x
  const t = o.t || 2; lbox(lx, ly, lz, t, h, t, c); lbox(lx + w - t, ly, lz, t, h, t, c); lbox(lx - 2, ly + h, lz - 1, w + 4, 2, t + 2, K.timberD); lbox(lx - 1, ly + h + 2, lz, w + 2, 1, t, c); lbox(lx, ly + h - 3, lz, w, 1, t, c); lbox(lx + w / 2 - 1, ly + h - 3, lz, 2, 3, t, K.goldD);
  lbox(lx - 1, ly, lz - 0, t + 2, 1, t + 0, K.stoneD); lbox(lx + w - t - 1, ly, lz, t + 2, 1, t, K.stoneD);
}
// tapering octagonal / round tower with window slits and colour bands: returns top y (local)
function tower(cx, cz, r, ly, h, o = {}) {
  const n = o.n || 8, wall = o.wall || K.ivoryStone, band = o.band || K.stoneL, win = o.win === undefined ? K.win1 : o.win, every = o.every || 9, taper = o.taper || 0;
  const [tx, tz] = wxz(cx, cz), q = TAU / n;
  const fn = (x, y, z) => {
    const v = y - TF.y - ly, m = v % every; if (m === 0 && v > 0) return band; if (o.bandTop && v === h - 1) return band;
    if (win && v > 2 && (m === 4 || m === 5 || (o.tallWin && (m === 3 || m === 6)))) { const dx = x - tx, dz = z - tz, R = Math.hypot(dx, dz), ang = Math.atan2(dz, dx), delta = (((ang + q / 2) % q) + q) % q - q / 2; if (Math.abs(Math.sin(delta)) * R < (o.winW || 1.5) && R > r * 0.55) return win; }
    return wall;
  };
  if (o.round) W.cyl(tx, tz, r, TF.y + ly, TF.y + ly + h, fn);
  else if (taper === 0) W.poly(tx, tz, r, n, TF.y + ly, TF.y + ly + h, fn, 0, 0.3927 + TF.rot * PI / 2);
  else for (let y = 0; y < h; y++) W.poly(tx, tz, r - taper * (y / h), n, TF.y + ly + y, TF.y + ly + y + 1, fn, 0, 0.3927 + TF.rot * PI / 2);
  return ly + h;
}
// pointed spire (stacked flared eaves + gold rings); returns top y
function spire(cx, cz, r, ly, o = {}) {
  const n = o.n || 8, tiers = o.tiers || 3, A = o.a, B = o.b || o.a, gold = o.gold || K.gold; let y = ly;
  for (let t = 0; t < tiers; t++) {
    const rr = r - t * (r * 0.28), rise = Math.round((o.rise || 7) * (1 - t * 0.12)); pyramid(cx, cz, rr + (o.flare === undefined ? 2.4 : o.flare), y, rise, n, A, B, { tip: gold, flare: 1.4, curve: 1.05 });
    lpoly(cx, cz, rr * 0.72, n, y - 1, y, gold, 0); y += Math.round(rise * 0.62);
  }
  const top = y + Math.round((o.tall || 12)); for (let k = y; k < top; k++) { const rr = Math.max(0.5, (r * 0.34) * (1 - (k - y) / (top - y))); lpoly(cx, cz, rr + 0.4, n, k, k + 1, (k - y) % 5 === 4 ? K.goldL : A, 0); }
  for (let k = 0; k < 3; k++) lpoly(cx, cz, r * 0.34 - k * 0.5 + 1, n, y + 2 + k * 4, y + 3 + k * 4, gold, 0);
  lsphere(cx, top + 1, cz, 1.6, K.gold); lbox(cx, top + 2, cz, 1, 5, 1, K.goldL); lset(cx, top + 7, cz, K.goldL);
  return top;
}
function finial(cx, cz, ly, h = 8, o = {}) { lbox(cx, ly, cz, 1, h, 1, K.gold); lsphere(cx, ly + h * 0.5 | 0, cz, 1.4, K.gold); lsphere(cx, ly + h * 0.8 | 0, cz, 1.1, K.goldL); lset(cx, ly + h, cz, K.goldL); }
// golden shachihoko-style ridge ends (curled fish tails) at both ends of a ridge running along local x
function shachi(lx0, lx1, lz, ly, rise = 5) { for (const [x, d] of [[lx0, -1], [lx1, 1]]) { for (let k = 0; k < rise; k++) { const off = Math.round(Math.pow(k / rise, 2) * 3) * d; lset(x + off, ly + k, lz, K.gold); lset(x + off, ly + k, lz + 1, K.goldD); } lset(x + 3 * d, ly + rise, lz, K.goldL); lset(x + 2 * d, ly + rise, lz, K.gold); } }
