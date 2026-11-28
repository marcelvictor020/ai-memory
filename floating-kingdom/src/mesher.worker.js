// Voxel mesher: hidden-face culling + per-vertex ambient occlusion + AO-aware greedy merging.
// Runs inside Web Workers (source embedded as text) and, as a fallback, on the main thread.
// Input: padded Uint8 volume D of (nx+2)(ny+2)(nz+2), index = (z*PX + x)*PY + y. Palette P: {mat,r,g,b,sway}.
// Vertex layout (12 bytes): x,y,z,class | r,g,b,ao | face,sway,0,0   (positions are voxel-local, 0..64)
function meshVolume(D, nx, ny, nz, P) {
  const PX = nx + 2, PY = ny + 2;
  const dims = [nx, ny, nz];
  const stride = [PY, 1, PX * PY];        // x, y, z strides in the padded array
  const mat = P.mat, pr = P.r, pg = P.g, pb = P.b, psw = P.sway;
  let cap = 8192, vb = new Uint8Array(cap * 12), ib = new Uint32Array(cap * 2), nv = 0, ni = 0;
  const AO8 = [112, 166, 212, 255];
  function ensure(q) { if (nv + q * 4 > cap) { while (nv + q * 4 > cap) cap *= 2; const v2 = new Uint8Array(cap * 12); v2.set(vb.subarray(0, nv * 12)); vb = v2; const i2 = new Uint32Array(cap * 2); i2.set(ib.subarray(0, ni)); ib = i2; } }
  const ao = (a, b, c) => (a && b ? 0 : 3 - (a + b + c));
  // sway weight of cloth / rope = distance (in voxels) to the nearest solid that is NOT cloth/rope (pole, wall, rope line): attached edges stay put, free edges flutter
  const P3 = [0, 0, 0];
  function anchorDist(idx0) {
    let best = 8;
    for (let k = 0; k < 3; k++) for (let sg = -1; sg <= 1; sg += 2) {
      let idx = idx0, p = P3[k];
      for (let st = 1; st < best; st++) { p += sg; if (p < -1 || p > dims[k]) break; idx += sg * stride[k]; const q = D[idx]; if (q !== 0) { const m = mat[q]; if (m === 10 || m === 11) continue; if (st < best) best = st; break; } }
    }
    return best;
  }
  const pos = [0, 0, 0];
  function emit(d, u, v, s, c, i, j, w, h, pal, a0, a1, a2, a3, swq) {
    ensure(1);
    const plane = c + (s > 0 ? 1 : 0), cls = mat[pal], r = pr[pal], g = pg[pal], b = pb[pal], sw = (cls === 10 || cls === 11) ? Math.round(swq * 255 / 7) : psw[pal], face = d * 2 + (s > 0 ? 0 : 1);
    const lax = w >= h * 1.6 ? u : h >= w * 1.6 ? v : 3;   // world axis the quad is elongated along (3 = none)
    // corner order CCW seen from the face normal
    const cu = s > 0 ? [i, i + w, i + w, i] : [i, i, i + w, i + w];
    const cv = s > 0 ? [j, j, j + h, j + h] : [j, j + h, j + h, j];
    const av = s > 0 ? [a0, a1, a2, a3] : [a0, a3, a2, a1];
    const base = nv;
    for (let k = 0; k < 4; k++) {
      pos[d] = plane; pos[u] = cu[k]; pos[v] = cv[k];
      const o = (nv + k) * 12;
      vb[o] = pos[0]; vb[o + 1] = pos[1]; vb[o + 2] = pos[2]; vb[o + 3] = cls;
      vb[o + 4] = r; vb[o + 5] = g; vb[o + 6] = b; vb[o + 7] = AO8[av[k]];
      vb[o + 8] = face; vb[o + 9] = sw; vb[o + 10] = lax; vb[o + 11] = 0;
    }
    nv += 4;
    if (av[0] + av[2] >= av[1] + av[3]) { ib[ni++] = base; ib[ni++] = base + 1; ib[ni++] = base + 2; ib[ni++] = base; ib[ni++] = base + 2; ib[ni++] = base + 3; }
    else { ib[ni++] = base + 1; ib[ni++] = base + 2; ib[ni++] = base + 3; ib[ni++] = base + 1; ib[ni++] = base + 3; ib[ni++] = base; }
  }
  for (let d = 0; d < 3; d++) {
    const u = (d + 1) % 3, v = (d + 2) % 3, du = dims[u], dv = dims[v], dd = dims[d], sd = stride[d], su = stride[u], sv = stride[v];
    const mask = new Int32Array(du * dv);
    for (let dir = 0; dir < 2; dir++) {
      const s = dir === 0 ? 1 : -1, off = s * sd;
      for (let c = 0; c < dd; c++) {
        let any = false, n = 0;
        for (let j = 0; j < dv; j++) {
          let base = (c + 1) * sd + (j + 1) * sv + su;
          for (let i = 0; i < du; i++, n++, base += su) {
            const a = D[base];
            if (a === 0 || mat[a] === 255 || D[base + off] !== 0) { mask[n] = 0; continue; }
            const L = base + off;
            const e1 = D[L - su] !== 0, e2 = D[L + su] !== 0, e3 = D[L - sv] !== 0, e4 = D[L + sv] !== 0;
            const q0 = ao(e1, e3, D[L - su - sv] !== 0), q1 = ao(e2, e3, D[L + su - sv] !== 0), q2 = ao(e2, e4, D[L + su + sv] !== 0), q3 = ao(e1, e4, D[L - su + sv] !== 0);
            let swq = 0; const mc = mat[a]; if (mc === 10 || mc === 11) { P3[d] = c; P3[u] = i; P3[v] = j; swq = Math.round(Math.min(1, (anchorDist(base) - 1) / 6) * 7); }
            mask[n] = a | ((q0 | (q1 << 2) | (q2 << 4) | (q3 << 6)) << 8) | (swq << 16); any = true;
          }
        }
        if (!any) continue;
        for (let j = 0; j < dv; j++) {
          for (let i = 0; i < du;) {
            const m = mask[j * du + i];
            if (m === 0) { i++; continue; }
            const sig = (m >> 8) & 255, swq = m >> 16, pal = m & 255, a0 = sig & 3, a1 = (sig >> 2) & 3, a2 = (sig >> 4) & 3, a3 = (sig >> 6) & 3;
            let w = 1, h = 1;
            if (a0 === a1 && a1 === a2 && a2 === a3) {
              while (i + w < du && mask[j * du + i + w] === m) w++;
              outer: while (j + h < dv) { for (let k = 0; k < w; k++) if (mask[(j + h) * du + i + k] !== m) break outer; h++; }
            }
            for (let jj = 0; jj < h; jj++) for (let ii = 0; ii < w; ii++) mask[(j + jj) * du + i + ii] = 0;
            emit(d, u, v, s, c, i, j, w, h, pal, a0, a1, a2, a3, swq);
            i += w;
          }
        }
      }
    }
  }
  const verts = vb.slice(0, nv * 12);
  const index = nv < 65536 ? Uint16Array.from(ib.subarray(0, ni)) : ib.slice(0, ni);
  return { verts, index, nv, ni };
}
if (typeof self !== 'undefined' && typeof document === 'undefined' && typeof self.postMessage === 'function') {
  let PALETTE = null;
  self.onmessage = (e) => {
    const m = e.data;
    if (m.type === 'pal') { PALETTE = m.pal; return; }
    const r = meshVolume(m.data, m.nx, m.ny, m.nz, PALETTE);
    self.postMessage({ id: m.id, verts: r.verts, index: r.index, nv: r.nv, ni: r.ni }, [r.verts.buffer, r.index.buffer]);
  };
}
