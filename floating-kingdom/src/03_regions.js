// ============================================================================
// Region meshing manager: workers (or main-thread fallback), 64^3 region meshes, small dynamic voxel models
// ============================================================================
let MESH_MAIN = null, PALM = null;
function getMainMesher() { if (!MESH_MAIN) MESH_MAIN = new Function(document.getElementById('mesher-src').textContent + '\n;return meshVolume;')(); return MESH_MAIN; }

class MesherPool {
  constructor(n) {
    this.pending = new Map(); this.queue = []; this.idle = []; this.workers = []; this.nextId = 1; this.fallback = false; PALM = paletteForMesher();
    try {
      const url = URL.createObjectURL(new Blob([document.getElementById('mesher-src').textContent], { type: 'text/javascript' }));
      for (let i = 0; i < n; i++) {
        const w = new Worker(url); w.postMessage({ type: 'pal', pal: PALM });
        w.onmessage = (e) => { const r = e.data; const p = this.pending.get(r.id); this.pending.delete(r.id); this.idle.push(w); if (p) p(r); this.pump(); };
        w.onerror = () => { this.fallback = true; };
        this.workers.push(w); this.idle.push(w);
      }
    } catch (e) { this.fallback = true; }
    if (!this.workers.length) this.fallback = true;
  }
  job(data, nx, ny, nz) {
    return new Promise((res) => { this.queue.push({ data, nx, ny, nz, res }); this.pump(); });
  }
  pump() {
    while (this.queue.length) {
      if (this.fallback) { const j = this.queue.shift(); const f = getMainMesher(); setTimeout(() => j.res(f(j.data, j.nx, j.ny, j.nz, PALM)), 0); continue; }
      if (!this.idle.length) return;
      const j = this.queue.shift(), w = this.idle.pop(), id = this.nextId++; this.pending.set(id, j.res);
      w.postMessage({ id, data: j.data, nx: j.nx, ny: j.ny, nz: j.nz }, [j.data.buffer]);
    }
  }
}

function geometryFromMesh(res, sphereC, sphereR) {
  const g = new THREE.BufferGeometry();
  const ib = new THREE.InterleavedBuffer(res.verts, 12);
  g.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0, false));
  g.setAttribute('aClass', new THREE.InterleavedBufferAttribute(ib, 1, 3, false));
  g.setAttribute('color', new THREE.InterleavedBufferAttribute(ib, 3, 4, true));
  g.setAttribute('aAO', new THREE.InterleavedBufferAttribute(ib, 1, 7, true));
  g.setAttribute('aFace', new THREE.InterleavedBufferAttribute(ib, 1, 8, false));
  g.setAttribute('aSway', new THREE.InterleavedBufferAttribute(ib, 1, 9, true));
  g.setAttribute('aAxis', new THREE.InterleavedBufferAttribute(ib, 1, 10, false));
  g.setIndex(new THREE.BufferAttribute(res.index, 1));
  g.boundingSphere = new THREE.Sphere(sphereC, sphereR);
  g.boundingBox = new THREE.Box3(new THREE.Vector3(sphereC.x - sphereR, sphereC.y - sphereR, sphereC.z - sphereR), new THREE.Vector3(sphereC.x + sphereR, sphereC.y + sphereR, sphereC.z + sphereR));
  return g;
}

const REGION_MESHES = new Map();
let VOX_MAT = null, VOX_DEPTH = null;
const regionGroup = new THREE.Group(); regionGroup.name = 'regions';
function addRegionMesh(rx, ry, rz, res) {
  if (!res.nv) return null;
  const g = geometryFromMesh(res, new THREE.Vector3(32, 32, 32), 56);
  const m = new THREE.Mesh(g, VOX_MAT);
  m.position.set(rx * 64 * VS, ry * 64 * VS, rz * 64 * VS); m.scale.setScalar(VS);
  m.castShadow = true; m.receiveShadow = true; m.customDepthMaterial = VOX_DEPTH; m.matrixAutoUpdate = false; m.updateMatrix();
  m.userData.region = [rx, ry, rz]; regionGroup.add(m); REGION_MESHES.set(rx + ',' + ry + ',' + rz, m);
  return m;
}

async function meshWorld(world, pool, onProgress) {
  const regs = world.regionKeys(); let done = 0, total = regs.length;
  const jobs = []; let inflight = 0; const limit = Math.max(2, pool.workers.length * 2);
  await new Promise((resolve) => {
    let next = 0;
    const launch = () => {
      while (inflight < limit && next < regs.length) {
        const [rx, ry, rz] = regs[next++]; const buf = new Uint8Array(66 * 66 * 66);
        if (!world.paddedRegion(rx, ry, rz, buf)) { done++; continue; }
        inflight++;
        pool.job(buf, 64, 64, 64).then((res) => { addRegionMesh(rx, ry, rz, res); inflight--; done++; if (onProgress && (done & 7) === 0) onProgress(done / total); if (done >= total) resolve(); else launch(); });
      }
      if (done >= total && inflight === 0) resolve();
    };
    launch();
  });
  if (onProgress) onProgress(1);
}

// ---- small voxel models (dragons, ships, villagers ...) meshed on the main thread ----
function meshModel(vw, pivot) {
  const [x0, y0, z0, x1, y1, z1] = vw.bounds(); if (x1 < x0) return null;
  const nx = x1 - x0 + 1, ny = y1 - y0 + 1, nz = z1 - z0 + 1, PX = nx + 2, PY = ny + 2, buf = new Uint8Array(PX * PY * (nz + 2));
  for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { const o = ((z + 1) * PX + (x + 1)) * PY + 1; for (let y = 0; y < ny; y++) buf[o + y] = vw.get(x0 + x, y0 + y, z0 + z); }
  const res = getMainMesher()(buf, nx, ny, nz, PALM || (PALM = paletteForMesher()));
  const g = geometryFromMesh(res, new THREE.Vector3(nx / 2, ny / 2, nz / 2), Math.hypot(nx, ny, nz) / 2 + 1);
  const m = new THREE.Mesh(g, VOX_MAT); m.scale.setScalar(VS); m.castShadow = true; m.receiveShadow = true; m.customDepthMaterial = VOX_DEPTH;
  const p = pivot || [0, 0, 0]; m.position.set((x0 - p[0]) * VS, (y0 - p[1]) * VS, (z0 - p[2]) * VS);
  m.userData.size = [nx, ny, nz]; m.userData.min = [x0, y0, z0];
  const grp = new THREE.Group(); grp.add(m); grp.userData.mesh = m; return grp;
}
// build a model with a generator fn(vw) operating on a fresh world; returns a THREE.Group
function buildModel(fn, pivot) { const vw = new VoxelWorld(); withWorld(vw, () => fn(vw)); return meshModel(vw, pivot); }
