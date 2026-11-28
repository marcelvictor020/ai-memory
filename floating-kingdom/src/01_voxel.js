// ============================================================================
// Chunked voxel store (32^3 chunks, Uint8 palette indices) + construction primitives
// Layout inside a chunk: y fastest -> idx = ((z&31)<<10) | ((x&31)<<5) | (y&31)
// ============================================================================
class VoxelWorld {
  constructor() { this.chunks = new Map(); this.lk = -1; this.lch = null; this.count = 0; }
  static key(cx, cy, cz) { return (cx + 1024) + 2048 * ((cz + 1024) + 2048 * (cy + 256)); }
  static unkey(k) { const cx = (k % 2048) - 1024; const r = Math.floor(k / 2048); return [cx, Math.floor(r / 2048) - 256, (r % 2048) - 1024]; }
  chunk(cx, cy, cz, make) {
    const k = VoxelWorld.key(cx, cy, cz);
    if (k === this.lk) return this.lch;
    let c = this.chunks.get(k);
    if (!c) { if (!make) return null; c = new Uint8Array(32768); this.chunks.set(k, c); }
    this.lk = k; this.lch = c; return c;
  }
  get(x, y, z) { const c = this.chunk(x >> 5, y >> 5, z >> 5, false); return c ? c[((z & 31) << 10) | ((x & 31) << 5) | (y & 31)] : 0; }
  set(x, y, z, v) { const c = this.chunk(x >> 5, y >> 5, z >> 5, true); c[((z & 31) << 10) | ((x & 31) << 5) | (y & 31)] = v; }
  setAir(x, y, z, v) { const c = this.chunk(x >> 5, y >> 5, z >> 5, true), i = ((z & 31) << 10) | ((x & 31) << 5) | (y & 31); if (c[i] === 0) c[i] = v; }
  // vertical run [y0,y1) in column (x,z)
  col(x, z, y0, y1, c) {
    let y = y0; const fn = typeof c === 'function';
    while (y < y1) {
      const ch = this.chunk(x >> 5, y >> 5, z >> 5, true), ly = y & 31, run = Math.min(y1 - y, 32 - ly), base = (((z & 31) << 10) | ((x & 31) << 5)) + ly;
      if (fn) { for (let k = 0; k < run; k++) { const v = c(x, y + k, z); if (v >= 0) ch[base + k] = v; } } else ch.fill(c, base, base + run);
      y += run;
    }
  }
  colAir(x, z, y0, y1, c) { for (let y = y0; y < y1; y++) this.setAir(x, y, z, c); }
  box(x, y, z, sx, sy, sz, c) { if (sx <= 0 || sy <= 0 || sz <= 0) return; for (let zz = z; zz < z + sz; zz++) for (let xx = x; xx < x + sx; xx++) this.col(xx, zz, y, y + sy, c); }
  boxAir(x, y, z, sx, sy, sz, c) { for (let zz = z; zz < z + sz; zz++) for (let xx = x; xx < x + sx; xx++) this.colAir(xx, zz, y, y + sy, c); }
  // inclusive corners
  fill(x0, y0, z0, x1, y1, z1, c) { this.box(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), Math.abs(x1 - x0) + 1, Math.abs(y1 - y0) + 1, Math.abs(z1 - z0) + 1, c); }
  hollow(x, y, z, sx, sy, sz, c, t = 1) { // walls only (no floor/ceiling)
    this.box(x, y, z, sx, sy, t, c); this.box(x, y, z + sz - t, sx, sy, t, c); this.box(x, y, z + t, t, sy, sz - 2 * t, c); this.box(x + sx - t, y, z + t, t, sy, sz - 2 * t, c);
  }
  carve(x, y, z, sx, sy, sz) { this.box(x, y, z, sx, sy, sz, 0); }
  cyl(cx, cz, r, y0, y1, c) { const r2 = r * r + 0.25; for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) { const dx = x - cx, dz = z - cz; if (dx * dx + dz * dz <= r2) this.col(x, z, y0, y1, c); } }
  tube(cx, cz, r, y0, y1, c, t = 1) { const r2 = r * r + 0.25, ri = (r - t) * (r - t) + 0.25; for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) { const dx = x - cx, dz = z - cz, d = dx * dx + dz * dz; if (d <= r2 && d > ri) this.col(x, z, y0, y1, c); } }
  // regular n-gon prism (octagon = 8); r = circumradius-ish, t = wall thickness (0 = solid)
  poly(cx, cz, r, n, y0, y1, c, t = 0, rot = 0.3927) {
    const apo = r * Math.cos(PI / n); const inner = apo - t;
    const inside = (x, z, rr) => { const dx = x - cx, dz = z - cz; for (let i = 0; i < n; i++) { const a = rot + (i + 0.5) * TAU / n; if (dx * Math.cos(a) + dz * Math.sin(a) > rr) return false; } return true; };
    for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) { if (!inside(x, z, apo)) continue; if (t > 0 && inside(x, z, inner)) continue; this.col(x, z, y0, y1, c); }
  }
  sphere(cx, cy, cz, r, c, yMin = -1e9) { this.ellipsoid(cx, cy, cz, r, r, r, c, yMin); }
  ellipsoid(cx, cy, cz, rx, ry, rz, c, yMin = -1e9) {
    for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / rx, dz = (z - cz) / rz, d = dx * dx + dz * dz; if (d > 1) continue; const h = ry * Math.sqrt(1 - d);
      this.col(x, z, Math.max(Math.round(cy - h), yMin), Math.round(cy + h) + 1, c);
    }
  }
  // noisy blob (foliage clumps, boulders): radius modulated by 3-d value noise
  blob(cx, cy, cz, r, c, seed = 0, rough = 0.35, flat = 1, onlyAir = false) {
    const R = Math.ceil(r * (1 + rough)) + 1;
    for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) {
      const d = Math.sqrt(x * x + (y / flat) * (y / flat) + z * z); if (d > r * (1 + rough)) continue;
      const n = vnoise3((cx + x) * 0.55, (cy + y) * 0.55, (cz + z) * 0.55, seed);
      if (d < r * (1 - rough * 0.5 + rough * n)) { const v = typeof c === 'function' ? c(cx + x, cy + y, cz + z) : c; if (v < 0) continue; if (onlyAir) this.setAir(cx + x | 0, cy + y | 0, cz + z | 0, v); else this.set(Math.round(cx + x), Math.round(cy + y), Math.round(cz + z), v); }
    }
  }
  line(x0, y0, z0, x1, y1, z1, c, t = 1) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) * 1.3)), h = (t - 1) / 2;
    for (let i = 0; i <= n; i++) { const f = i / n, x = Math.round(x0 + dx * f), y = Math.round(y0 + dy * f), z = Math.round(z0 + dz * f); if (t <= 1) this.set(x, y, z, c); else this.box(Math.round(x - h), Math.round(y - h), Math.round(z - h), t, t, t, c); }
  }
  // tapered tube between two points (branches, limbs) radius r0 -> r1
  limb(x0, y0, z0, x1, y1, z1, r0, r1, c) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) * 1.5));
    for (let i = 0; i <= n; i++) { const f = i / n, r = lerp(r0, r1, f); this.blobSolid(x0 + dx * f, y0 + dy * f, z0 + dz * f, r, c); }
  }
  blobSolid(cx, cy, cz, r, c) { const R = Math.ceil(r), r2 = r * r + 0.3; for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) if (x * x + y * y + z * z <= r2) { const v = typeof c === 'function' ? c(cx + x, cy + y, cz + z) : c; if (v >= 0) this.set(Math.round(cx + x), Math.round(cy + y), Math.round(cz + z), v); } }
  count(x, y, z, sx, sy, sz) { let n = 0; for (let zz = z; zz < z + sz; zz++) for (let xx = x; xx < x + sx; xx++) for (let yy = y; yy < y + sy; yy++) if (this.get(xx, yy, zz)) n++; return n; }
  // regions that contain any chunk
  regionKeys() { const s = new Map(); for (const k of this.chunks.keys()) { const [cx, cy, cz] = VoxelWorld.unkey(k); const rx = cx >> 1, ry = cy >> 1, rz = cz >> 1; s.set(rx + ',' + ry + ',' + rz, [rx, ry, rz]); } return [...s.values()]; }
  // fill 66^3 padded copy of region (rx,ry,rz) into out (Uint8Array(287496)), index = (z*66 + x)*66 + y
  paddedRegion(rx, ry, rz, out) {
    out.fill(0); const ox = rx * 64 - 1, oy = ry * 64 - 1, oz = rz * 64 - 1; let any = false;
    for (let z = 0; z < 66; z++) {
      const wz = oz + z, cz = wz >> 5, lz = wz & 31;
      for (let x = 0; x < 66; x++) {
        const wx = ox + x, cx = wx >> 5, base = (lz << 10) | ((wx & 31) << 5), o = (z * 66 + x) * 66;
        for (let y = 0; y < 66;) {
          const wy = oy + y, ly = wy & 31, run = Math.min(66 - y, 32 - ly), ch = this.chunks.get(VoxelWorld.key(cx, wy >> 5, cz));
          if (ch) { out.set(ch.subarray(base + ly, base + ly + run), o + y); any = true; }
          y += run;
        }
      }
    }
    return any;
  }
  // voxel DDA. returns {x,y,z,nx,ny,nz,t} or null. Origin/direction in voxel units.
  raycast(ox, oy, oz, dx, dy, dz, maxT = 2000) {
    let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
    const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const tdx = dx !== 0 ? Math.abs(1 / dx) : 1e30, tdy = dy !== 0 ? Math.abs(1 / dy) : 1e30, tdz = dz !== 0 ? Math.abs(1 / dz) : 1e30;
    let tx = dx !== 0 ? ((dx > 0 ? x + 1 - ox : ox - x)) * tdx : 1e30, ty = dy !== 0 ? ((dy > 0 ? y + 1 - oy : oy - y)) * tdy : 1e30, tz = dz !== 0 ? ((dz > 0 ? z + 1 - oz : oz - z)) * tdz : 1e30;
    let t = 0, nx = 0, ny = 0, nz = 0;
    while (t <= maxT) {
      if (this.get(x, y, z)) return { x, y, z, nx, ny, nz, t };
      if (tx < ty && tx < tz) { x += sx; t = tx; tx += tdx; nx = -sx; ny = 0; nz = 0; } else if (ty < tz) { y += sy; t = ty; ty += tdy; nx = 0; ny = -sy; nz = 0; } else { z += sz; t = tz; tz += tdz; nx = 0; ny = 0; nz = -sz; }
    }
    return null;
  }
  // tight bounds of everything stored (iterates chunks; fine for small models)
  bounds() {
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (const [k, ch] of this.chunks) { const [cx, cy, cz] = VoxelWorld.unkey(k); for (let i = 0; i < 32768; i++) if (ch[i]) { const y = (cy << 5) + (i & 31), x = (cx << 5) + ((i >> 5) & 31), z = (cz << 5) + (i >> 10); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } }
    return [x0, y0, z0, x1, y1, z1];
  }
}
let W = new VoxelWorld();     // the world currently being built into (swapped when building models)
const MAIN = W;
function withWorld(w, fn) { const old = W; W = w; try { return fn(w); } finally { W = old; } }
// terse global wrappers used by the architecture generators
const vset = (x, y, z, c) => W.set(Math.round(x), Math.round(y), Math.round(z), c);
const vget = (x, y, z) => W.get(Math.round(x), Math.round(y), Math.round(z));
const vbox = (x, y, z, sx, sy, sz, c) => W.box(Math.round(x), Math.round(y), Math.round(z), Math.round(sx), Math.round(sy), Math.round(sz), c);
const vfill = (x0, y0, z0, x1, y1, z1, c) => W.fill(Math.round(x0), Math.round(y0), Math.round(z0), Math.round(x1), Math.round(y1), Math.round(z1), c);
