// ============================================================================
// Atmosphere & FX: cloud sea, cumulus, water bodies (planar reflection), waterfall sheets, spray, mist, rainbows
// ============================================================================
const FXG = new THREE.Group(); FXG.name = 'fx';
const ANIM = [];                    // per-frame updaters  fn(dt, t)
let SPR_SOFT = null, SPR_PUFF = null;
function softTexture(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  if (kind === 'puff') {
    const r = makeRng(5); g.clearRect(0, 0, 128, 128);
    for (let i = 0; i < 22; i++) { const x = 64 + (r() - 0.5) * 60, y = 66 + (r() - 0.5) * 34, rr = 18 + r() * 24, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); }
  } else { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- cloud sea + cumulus ----------
const CLOUD_Y = -150;   // world metres
function buildClouds() {
  const g = new THREE.Group(); g.name = 'clouds';
  const layers = [{ y: CLOUD_Y, l: 0 }, { y: CLOUD_Y + 22, l: 1 }, { y: CLOUD_Y - 34, l: 2 }];
  for (const L of layers) { const m = new THREE.Mesh(new THREE.PlaneGeometry(26000, 26000, 1, 1), makeCloudSeaMaterial(L.l)); m.rotation.x = -PI / 2; m.position.y = L.y; m.renderOrder = -900 + L.l; m.frustumCulled = false; g.add(m); }
  // follow camera horizontally so the sea is endless
  ANIM.push(() => { for (const m of g.children) if (m.geometry.type === 'PlaneGeometry') { m.position.x = Math.round(RT.camera.position.x / 200) * 200; m.position.z = Math.round(RT.camera.position.z / 200) * 200; } });
  // puffy cumulus billboards: kept far behind / well below the skyline
  const tex = softTexture('puff'), rr = makeRng(99), N = 160, pos = [], sz = [], col = [];
  const geo = new THREE.BufferGeometry(); const sp = [];
  for (let i = 0; i < N; i++) {
    const a = rr() * TAU, d = rr.range(900, 3200), y = rr.range(-190, 80) + (d > 2000 ? 60 : 0);
    if (Math.abs(a - PI / 2) < 0.9 && d < 1500 && y > -60) continue;   // keep the front corridor clean
    sp.push(Math.cos(a) * d, y, Math.sin(a) * d, rr.range(180, 520), rr());
  }
  const n2 = sp.length / 5, p = new Float32Array(n2 * 3), s = new Float32Array(n2), sd = new Float32Array(n2);
  for (let i = 0; i < n2; i++) { p[i * 3] = sp[i * 5]; p[i * 3 + 1] = sp[i * 5 + 1]; p[i * 3 + 2] = sp[i * 5 + 2]; s[i] = sp[i * 5 + 3]; sd[i] = sp[i * 5 + 4]; }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('aSize', new THREE.BufferAttribute(s, 1)); geo.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: Object.assign({ tMap: { value: tex } }, U),
    vertexShader: `attribute float aSize; attribute float aSeed; varying float vSeed; varying vec3 vWP; uniform float uTime; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vWP = (modelMatrix * vec4(position, 1.0)).xyz; vSeed = aSeed; gl_PointSize = aSize * 14.0 / max(-mv.z * 0.012, 1.0) * (0.9 + 0.1 * sin(uTime * 0.2 + aSeed * 30.0)); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D tMap; uniform float uNight, uCloudDark; uniform vec3 uSunColor, uSkyHorizon, uSkyMid; varying float vSeed; varying vec3 vWP;
void main() { vec4 t = texture2D(tMap, gl_PointCoord); float sh = smoothstep(1.0, 0.0, gl_PointCoord.y) * 0.7; vec3 lit = mix(vec3(1.0), uSunColor * 1.05, 0.25), shade = mix(vec3(0.62, 0.70, 0.86), uSkyMid * 0.8, 0.4);
  vec3 c = mix(lit, shade, clamp(sh + vSeed * 0.15 + uCloudDark * 0.5, 0.0, 1.0)); c *= mix(1.0, 0.09, uNight); c = mix(c, uSkyHorizon, 0.22);
  gl_FragColor = vec4(c, t.a * 0.75); }`,
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = -800; g.add(pts);
  FXG.add(g); return g;
}

// ---------- water bodies -> meshes ----------
function buildWaterMeshes() {
  // reflection groups: one planar reflection per distinct water level cluster (main island canals / tidehaven lagoon)
  const groups = new Map();
  for (const wb of WATERS) {
    if (!wb.cells.size) continue;
    const key = wb.group === 'tide' ? 'tide' : 'main'; let G = groups.get(key);
    if (!G) { G = new PlanarReflection(wb.level * VS - 0.15 * VS, 512); G.key = key; G.enabled = true; groups.set(key, G); RT.reflGroups.push(G); }
  }
  // BFS shore distance per body, then quads
  for (const wb of WATERS) {
    if (!wb.cells.size) continue; const cells = wb.cells, dist = new Map(), q = [];
    for (const [k, c] of cells) { const [x, z] = c; let edge = false; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!cells.has((x + dx) + ',' + (z + dz))) { edge = true; break; } if (edge) { dist.set(k, 0); q.push(c); } }
    for (let h = 0; h < q.length; h++) { const [x, z] = q[h], d = dist.get(x + ',' + z); if (d >= 8) continue; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k2 = (x + dx) + ',' + (z + dz); if (cells.has(k2) && !dist.has(k2)) { dist.set(k2, d + 1); q.push(cells.get(k2)); } } }
    const n = cells.size, pos = new Float32Array(n * 12), shore = new Float32Array(n * 4), flow = new Float32Array(n * 8), idx = new Uint32Array(n * 6); let i = 0;
    const y = (wb.level - 0.35) * VS;
    for (const [k, c] of cells) {
      const [x, z, fx, fz] = c, d = Math.min(1, (dist.get(k) + 0.5) / 7), o = i * 12;
      const corners = [[x, z], [x + 1, z], [x + 1, z + 1], [x, z + 1]];
      for (let j = 0; j < 4; j++) { pos[o + j * 3] = corners[j][0] * VS; pos[o + j * 3 + 1] = y; pos[o + j * 3 + 2] = corners[j][1] * VS; shore[i * 4 + j] = d; flow[i * 8 + j * 2] = fx; flow[i * 8 + j * 2 + 1] = fz; }
      const b = i * 4, ii = i * 6; idx[ii] = b; idx[ii + 1] = b + 2; idx[ii + 2] = b + 1; idx[ii + 3] = b; idx[ii + 4] = b + 3; idx[ii + 5] = b + 2; i++;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aShore', new THREE.BufferAttribute(shore, 1)); geo.setAttribute('aFlow', new THREE.BufferAttribute(flow, 2)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeBoundingSphere();
    const G = groups.get(wb.group === 'tide' ? 'tide' : 'main'); const mat = makeWaterMaterial(G.target.texture, G.texMat);
    if (wb.tint) mat.uniforms.uTint.value.set(wb.tint); if (wb.deep) mat.uniforms.uDeep.value.set(wb.deep);
    const mesh = new THREE.Mesh(geo, mat); mesh.renderOrder = 10; mesh.name = 'water:' + wb.name; FXG.add(mesh); G.waters.push(mesh); wb.mesh = mesh;
    mat.uniforms.uReflOn.value = 1;
  }
}
function setMirror(on) { for (const G of RT.reflGroups) { G.userVisible = on; for (const m of G.waters) m.material.uniforms.uReflOn.value = on ? 1 : 0; } }

// ---------- waterfalls: curved animated sheets + spray + mist ----------
// FALLS entries: {x,z (lip, voxels), y (lip level voxels), dx,dz (outward dir), w (width voxels), drop (voxels), tier}
function buildFalls() {
  const fallMat = makeFallMaterial(); const sprayPts = [], mistPts = [];
  for (const f of FALLS) {
    const W_ = f.w * VS, segsV = 28, segsU = 6, drop = f.drop * VS, ox = f.dx, oz = f.dz, nrm = [-oz, ox];
    const pos = [], uv = [], ind = [];
    for (let j = 0; j <= segsV; j++) {
      const v = j / segsV, m = v * drop;
      // ballistic lip: water leaves the lip horizontally then falls; the sheet bulges outwards then hugs the cliff
      const out = (1 - Math.exp(-m * 0.9)) * (0.9 + f.bulge) * 1.1 + Math.sin(v * PI) * f.bulge * 2.2 * 0.5;
      const widen = 1 + v * 0.18;
      for (let i = 0; i <= segsU; i++) {
        const u = i / segsU, lat = (u - 0.5) * W_ * widen, wob = Math.sin(v * 9 + i * 2 + f.x) * 0.06 * m * 0.02;
        pos.push(f.x * VS + ox * out + nrm[0] * lat, f.y * VS - m, f.z * VS + oz * out + nrm[1] * lat + wob);
        uv.push(u, m, smooth(0, 0.035, v) * (1 - smooth(0.78, 1, v)));
      }
    }
    for (let j = 0; j < segsV; j++) for (let i = 0; i < segsU; i++) { const a = j * (segsU + 1) + i, b = a + 1, c = a + segsU + 1, d = c + 1; ind.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aUV', new THREE.Float32BufferAttribute(uv, 3)); g.setIndex(ind); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, fallMat); m.renderOrder = 12; m.frustumCulled = true; FXG.add(m);
    f.top = [f.x * VS, f.y * VS, f.z * VS]; f.bottom = [f.x * VS + ox * 2, f.y * VS - drop, f.z * VS + oz * 2];
    const ns = Math.round(26 * Math.max(0.6, f.w / 14) * RT.q.parts + 10); for (let k = 0; k < ns; k++) sprayPts.push(f.x * VS, f.y * VS, f.z * VS, ox, oz, W_, drop, Math.random() * 100, Math.random());
    if (f.mist !== false) for (let k = 0; k < 8; k++) mistPts.push(f.bottom[0] + (Math.random() - 0.5) * W_, f.bottom[1] + Math.random() * 4, f.bottom[2] + (Math.random() - 0.5) * W_, 18 + Math.random() * 36, Math.random());
  }
  // spray droplets (sparkling, ballistic, in the vertex shader)
  if (sprayPts.length) {
    const n = sprayPts.length / 9, a1 = new Float32Array(n * 3), a2 = new Float32Array(n * 4), a3 = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { a1[i * 3] = sprayPts[i * 9]; a1[i * 3 + 1] = sprayPts[i * 9 + 1]; a1[i * 3 + 2] = sprayPts[i * 9 + 2]; a2[i * 4] = sprayPts[i * 9 + 3]; a2[i * 4 + 1] = sprayPts[i * 9 + 4]; a2[i * 4 + 2] = sprayPts[i * 9 + 5]; a2[i * 4 + 3] = sprayPts[i * 9 + 6]; a3[i * 2] = sprayPts[i * 9 + 7]; a3[i * 2 + 1] = sprayPts[i * 9 + 8]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a1, 3)); g.setAttribute('aDir', new THREE.BufferAttribute(a2, 4)); g.setAttribute('aRnd', new THREE.BufferAttribute(a3, 2));
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: Object.assign({ tMap: { value: softTexture('soft') } }, U),
      vertexShader: `attribute vec4 aDir; attribute vec2 aRnd; varying float vA; varying float vS; uniform float uTime; void main() {
  float life = 1.8 + aRnd.y * 1.6; float t = mod(uTime * (0.6 + aRnd.y * 0.5) + aRnd.x, life); float k = t / life; float u = (aRnd.x * 7.31 - floor(aRnd.x * 7.31) - 0.5) * aDir.z;
  float fall = k * k * aDir.w * 0.95 * (0.6 + aRnd.y * 0.5); vec3 p = position + vec3(aDir.x * (0.4 + k * 3.2 * aRnd.y), -fall, aDir.y * (0.4 + k * 3.2 * aRnd.y)) + vec3(-aDir.y, 0.0, aDir.x) * u * (1.0 + k * 0.6);
  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp((2.6 + 4.5 * aRnd.y) * 260.0 / max(-mv.z, 1.0), 1.5, 26.0); vA = (1.0 - k) * smoothstep(0.0, 0.08, k); vS = aRnd.y; }`,
      fragmentShader: `uniform sampler2D tMap; uniform float uNight, uTime; varying float vA; varying float vS; void main() { float a = texture2D(tMap, gl_PointCoord).a * vA; float tw = 0.6 + 0.4 * sin(uTime * 14.0 + vS * 40.0); gl_FragColor = vec4(vec3(0.85, 0.97, 1.0) * mix(1.0, 0.25, uNight) * (0.7 + tw), a * 0.55); }` });
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 14; FXG.add(pts);
  }
  // mist banks where the falls meet the sea of clouds (with rainbow tint opposite the sun)
  if (mistPts.length) {
    const n = mistPts.length / 5, a1 = new Float32Array(n * 3), a2 = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { a1[i * 3] = mistPts[i * 5]; a1[i * 3 + 1] = mistPts[i * 5 + 1]; a1[i * 3 + 2] = mistPts[i * 5 + 2]; a2[i * 2] = mistPts[i * 5 + 3]; a2[i * 2 + 1] = mistPts[i * 5 + 4]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a1, 3)); g.setAttribute('aSZ', new THREE.BufferAttribute(a2, 2));
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: Object.assign({ tMap: { value: softTexture('puff') } }, U),
      vertexShader: `attribute vec2 aSZ; varying vec3 vWP; varying float vR; uniform float uTime; void main() { vec3 p = position + vec3(sin(uTime * 0.3 + aSZ.y * 20.0) * 2.0, sin(uTime * 0.5 + aSZ.y * 9.0) * 1.2, cos(uTime * 0.27 + aSZ.y * 13.0) * 2.0); vec4 mv = modelViewMatrix * vec4(p, 1.0); vWP = (modelMatrix * vec4(p, 1.0)).xyz; vR = aSZ.y; gl_PointSize = clamp(aSZ.x * 420.0 / max(-mv.z, 1.0), 4.0, 700.0); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D tMap; uniform float uNight, uRainbow; uniform vec3 uSunDir, uSunColor; varying vec3 vWP; varying float vR;
void main() { vec4 t = texture2D(tMap, gl_PointCoord); vec3 V = normalize(vWP - cameraPosition); float ang = degrees(acos(clamp(dot(V, -uSunDir), -1.0, 1.0))); float rb = smoothstep(38.0, 40.0, ang) * smoothstep(46.5, 44.0, ang); float tt = clamp((ang - 40.0) / 4.5, 0.0, 1.0);
  vec3 spec = clamp(abs(mod(tt * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); vec3 c = mix(vec3(0.93, 0.97, 1.0), uSunColor, 0.15) * mix(1.0, 0.1, uNight); c += spec * rb * 0.9 * (1.0 - uNight) * (0.45 + 0.55 * (1.0 - vR * 0.0));
  gl_FragColor = vec4(c, t.a * 0.42); }` });
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = -700; FXG.add(pts);
  }
}

async function buildAtmosphere() {
  RT.scene.add(FXG);
  buildClouds();
  buildWaterMeshes();
  buildFalls();
  for (const f of QUALITY_HOOKS) f(RT.q);
  setMirror(RT.q.refl > 0);
}
function updateFX(dt, t) { for (const f of ANIM) f(dt, t); }
function updateWorld(dt, t) { updateFX(dt, t); if (typeof updateLife === 'function') updateLife(dt, t); if (typeof updateUI === 'function') updateUI(dt, t); }
