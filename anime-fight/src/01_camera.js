// Virtual camera: position, look-at, FOV, roll. Perspective projection with near-plane polygon clipping.
// World: +x right, +y up, +z forward (into the hall). Screen: y down.
class Camera {
  constructor() { this.near = 0.06; this.look([0, 1.6, 0], [0, 1.6, 10], 50, 0); }
  look(pos, target, fovDeg = 50, rollDeg = 0, up = null) {
    this.pos = pos; this.fov = fovDeg; this.roll = rollDeg;
    let f = vnorm(vsub(target, pos));
    let upv = up || (Math.abs(f[1]) > 0.985 ? [0, 0, 1] : [0, 1, 0]);
    let r = vnorm(vcross(upv, f)); let u = vcross(f, r);
    const a = rollDeg * DEG, c = Math.cos(a), s = Math.sin(a);
    const r2 = [r[0] * c + u[0] * s, r[1] * c + u[1] * s, r[2] * c + u[2] * s];
    const u2 = [-r[0] * s + u[0] * c, -r[1] * s + u[1] * c, -r[2] * s + u[2] * c];
    this.f = f; this.r = r2; this.u = u2;
    this.F = (H / 2) / Math.tan(fovDeg * DEG / 2);
    return this;
  }
  view(p) { const d0 = p[0] - this.pos[0], d1 = p[1] - this.pos[1], d2 = p[2] - this.pos[2], r = this.r, u = this.u, f = this.f; return [d0 * r[0] + d1 * r[1] + d2 * r[2], d0 * u[0] + d1 * u[1] + d2 * u[2], d0 * f[0] + d1 * f[1] + d2 * f[2]]; }
  depth(p) { return (p[0] - this.pos[0]) * this.f[0] + (p[1] - this.pos[1]) * this.f[1] + (p[2] - this.pos[2]) * this.f[2]; }
  // -> [sx, sy, depth, pxPerMeter] or null when behind the near plane
  project(p) { const v = this.view(p); if (v[2] < this.near) return null; const k = this.F / v[2]; return [W / 2 + v[0] * k, H / 2 - v[1] * k, v[2], k]; }
  // project a 3D polygon with near-plane clipping -> flat [x,y,...] or null
  poly(pts) {
    const n = pts.length, v = new Array(n);
    for (let i = 0; i < n; i++) v[i] = this.view(pts[i]);
    let out = [];
    for (let i = 0; i < n; i++) {
      const a = v[i], b = v[(i + 1) % n], ain = a[2] >= this.near, bin = b[2] >= this.near;
      if (ain) out.push(a);
      if (ain !== bin) { const t = (this.near - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, this.near]); }
    }
    if (out.length < 3) return null;
    const res = new Array(out.length * 2);
    for (let i = 0; i < out.length; i++) { const k = this.F / out[i][2]; res[i * 2] = W / 2 + out[i][0] * k; res[i * 2 + 1] = H / 2 - out[i][1] * k; }
    return res;
  }
  // world-space ray through a screen pixel
  ray(sx, sy) {
    const x = (sx - W / 2) / this.F, y = -(sy - H / 2) / this.F;
    return vnorm([this.f[0] + this.r[0] * x + this.u[0] * y, this.f[1] + this.r[1] * x + this.u[1] * y, this.f[2] + this.r[2] * x + this.u[2] * y]);
  }
  // world point where a screen pixel's ray meets the horizontal plane y = h (or null)
  onPlane(sx, sy, h = 0) { const d = this.ray(sx, sy); if (Math.abs(d[1]) < 1e-5) return null; const t = (h - this.pos[1]) / d[1]; return t > 0 ? vmad(this.pos, d, t) : null; }
  // world point at a given view depth under a screen pixel
  atDepth(sx, sy, z) { const d = this.ray(sx, sy); const k = z / vdot(d, this.f); return vmad(this.pos, d, k); }
  // screen-space unit direction (and sign) of a world direction at world point p
  dir2(p, d) { const a = this.project(p), b = this.project(vadd(p, d)); if (!a || !b) return [0, -1]; const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }
}
