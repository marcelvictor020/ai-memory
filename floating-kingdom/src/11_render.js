// ============================================================================
// Renderer, lights, shadows, sky/env, time-of-day, post-processing, quality
// ============================================================================
const QUALITY = {
  low: { pr: 0.8, msaa: 0, shadow: 1024, bloom: false, god: false, refl: 0, parts: 0.35, label: 'Low' },
  medium: { pr: 1.0, msaa: 2, shadow: 2048, bloom: true, god: true, refl: 384, parts: 0.7, label: 'Medium' },
  high: { pr: 1.5, msaa: 4, shadow: 4096, bloom: true, god: true, refl: 640, parts: 1, label: 'High' },
  ultra: { pr: 2.0, msaa: 4, shadow: 4096, bloom: true, god: true, refl: 1024, parts: 1.25, label: 'Ultra' },
};
const RT = { // render runtime state
  renderer: null, scene: null, camera: null, composer: null, sun: null, fill: null, hemi: null, moon: null, sky: null, envSky: null, pmrem: null, envRT: null,
  quality: 'high', q: QUALITY.high, hour: 13.5, lastEnvHour: -99, shadowDirty: true, lastShadowDir: new THREE.Vector3(), lastShadowFocus: new THREE.Vector3(1e9, 0, 0), focus: new THREE.Vector3(),
  passes: {}, reflGroups: [], dynCasters: [], frame: 0, size: new THREE.Vector2(1280, 720),
};

// ---------- time of day ----------
const TOD_KEYS = [
  { h: 0, zen: '#02071c', mid: '#050e2c', hor: '#0b1a3e', gro: '#071225', haze: '#0b1736', sun: '#8fa3ff', si: 0.0, hs: '#2a3b78', hg: '#101a35', hi: 0.7, ex: 1.18, night: 1.0, cd: 0.9 },
  { h: 4.8, zen: '#071438', mid: '#17306e', hor: '#4a4a82', gro: '#26335a', haze: '#3a4474', sun: '#ffa070', si: 0.0, hs: '#34508a', hg: '#1b2440', hi: 0.8, ex: 1.12, night: 0.85, cd: 0.7 },
  { h: 6.2, zen: '#2c62b8', mid: '#86a6dc', hor: '#ffb48a', gro: '#f0b79a', haze: '#f5c0a4', sun: '#ffab62', si: 3.4, hs: '#8fa9e0', hg: '#c58a70', hi: 0.22, ex: 0.98, night: 0.12, cd: 0.1 },
  { h: 8.0, zen: '#1b6be0', mid: '#66aef2', hor: '#c9e4fb', gro: '#e2ecf7', haze: '#c3dcf5', sun: '#ffeccb', si: 3.8, hs: '#9ec4ee', hg: '#c9b79a', hi: 0.2, ex: 0.92, night: 0, cd: 0 },
  { h: 13.0, zen: '#0b5fe6', mid: '#3f9cf6', hor: '#b7dcfc', gro: '#eef5fc', haze: '#b9d9f6', sun: '#fff1d6', si: 4.1, hs: '#9ec4ee', hg: '#cdbb9a', hi: 0.30, ex: 0.9, night: 0, cd: 0 },
  { h: 17.0, zen: '#1c66da', mid: '#62aeee', hor: '#f4d9b4', gro: '#f3dcc4', haze: '#e6d3be', sun: '#ffd49a', si: 3.8, hs: '#95b6e6', hg: '#d9b68e', hi: 0.2, ex: 0.94, night: 0, cd: 0 },
  { h: 18.3, zen: '#2955b0', mid: '#8995d0', hor: '#ffae6c', gro: '#ffc596', haze: '#f6b98c', sun: '#ff9d4f', si: 3.6, hs: '#8b9ad6', hg: '#cf8e70', hi: 0.22, ex: 0.98, night: 0.1, cd: 0.1 },
  { h: 19.6, zen: '#19296a', mid: '#58508f', hor: '#ff7868', gro: '#a76b7c', haze: '#c47a86', sun: '#ff7048', si: 1.8, hs: '#5a62a8', hg: '#6a4658', hi: 0.5, ex: 1.05, night: 0.5, cd: 0.4 },
  { h: 21.2, zen: '#050c2c', mid: '#0a1b4a', hor: '#1a2c62', gro: '#0c1832', haze: '#18285a', sun: '#8fa3ff', si: 0.0, hs: '#2a3b78', hg: '#101a35', hi: 0.7, ex: 1.16, night: 0.96, cd: 0.85 },
  { h: 24, zen: '#02071c', mid: '#050e2c', hor: '#0b1a3e', gro: '#071225', haze: '#0b1736', sun: '#8fa3ff', si: 0.0, hs: '#2a3b78', hg: '#101a35', hi: 0.7, ex: 1.18, night: 1.0, cd: 0.9 },
];
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function todSample(h) {
  h = mod(h, 24); let i = 0; while (i < TOD_KEYS.length - 2 && h >= TOD_KEYS[i + 1].h) i++;
  const a = TOD_KEYS[i], b = TOD_KEYS[i + 1], t = clamp((h - a.h) / (b.h - a.h)), s = t * t * (3 - 2 * t);
  const col = (k) => new THREE.Color(a[k]).lerp(_c2.set(b[k]), s);
  return { zen: col('zen'), mid: col('mid'), hor: col('hor'), gro: col('gro'), haze: col('haze'), sun: col('sun'), hs: col('hs'), hg: col('hg'), si: lerp(a.si, b.si, s), hi: lerp(a.hi, b.hi, s), ex: lerp(a.ex, b.ex, s), night: lerp(a.night, b.night, s), cd: lerp(a.cd, b.cd, s) };
}
function sunDirAt(h) {
  const a = (h - 6) / 12 * PI, el = 0.56 * Math.sin(a) - 0.0, az = (h - 12) / 12 * PI * 0.62;
  return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
}
const WEATHER = { type: 'clear', wet: 0, snow: 0, rain: 0, petals: 0, rainbow: 0, wind: 0.35, cover: 0.45, dark: 0 };
function applyTimeOfDay(h) {
  RT.hour = h; const T = todSample(h), sd = sunDirAt(h);
  const sunEl = sd.y, moon = new THREE.Vector3(-sd.x * 0.8, -sd.y, sd.z * 0.8 - 0.25).normalize(); if (moon.y < 0.05) moon.y = 0.05, moon.normalize();
  U.uSunDir.value.copy(sd); U.uMoonDir.value.copy(moon); U.uSunColor.value.copy(T.sun);
  U.uNight.value = T.night; U.uSkyZenith.value.copy(T.zen); U.uSkyMid.value.copy(T.mid); U.uSkyHorizon.value.copy(T.hor); U.uSkyGround.value.copy(T.gro); U.uHazeColor.value.copy(T.haze);
  // weather modulates
  const grey = WEATHER.dark; if (grey > 0.01) { const lum = (c) => c.r * 0.3 + c.g * 0.55 + c.b * 0.15; for (const c of [U.uSkyZenith.value, U.uSkyMid.value, U.uSkyHorizon.value, U.uHazeColor.value]) { const l = lum(c); c.r = lerp(c.r, l * 0.85, grey * 0.6); c.g = lerp(c.g, l * 0.9, grey * 0.6); c.b = lerp(c.b, l * 1.0, grey * 0.5); } }
  U.uCloudCover.value = WEATHER.cover; U.uCloudDark.value = Math.max(T.cd * 0, WEATHER.dark);
  // Key light. The sun disk sits behind the palace (in frame, as composed), which would leave every facade backlit - so the shadow-casting key
  // is swung round to the camera's side (same left/right and elevation as the sun) and the true sun direction drives only the sky, glints, rays and a warm rim light.
  const w = smooth(0.04, -0.1, sunEl);
  const keyDay = new THREE.Vector3(-0.40 + sd.x * 0.55, Math.max(sd.y * 1.05 + 0.1, 0.14), 0.66).normalize(), keyNight = new THREE.Vector3(-0.35 + moon.x * 0.4, Math.max(moon.y, 0.4), 0.7).normalize();
  const dir = keyDay.clone().lerp(keyNight, w).normalize();
  const sunI = T.si * (1 - WEATHER.dark * 0.55) * smooth(-0.06, 0.06, sunEl), moonI = 0.85 * smooth(-0.02, -0.18, sunEl) * (1 - WEATHER.dark * 0.4);
  RT.lightDir = dir; RT.sun.color.copy(T.sun).lerp(_c1.set('#9db6ff'), w); RT.sun.intensity = sunI + moonI;
  RT.rim.position.copy(sd).multiplyScalar(500); RT.rim.color.copy(T.sun); RT.rim.intensity = 0.9 * smooth(-0.04, 0.12, sunEl) * (1 - WEATHER.dark * 0.8) * (1 - T.night);
  RT.hemi.color.copy(T.hs); RT.hemi.groundColor.copy(T.hg); RT.hemi.intensity = T.hi * (1 + WEATHER.dark * 0.15) * 1.05;
  RT.fill.color.copy(T.hor).lerp(_c1.set('#bcd4ff'), 0.4); RT.fill.intensity = (0.18 * (1 - T.night) + 0.05) * (1 - WEATHER.dark * 0.4);
  RT.renderer.toneMappingExposure = T.ex * (QUALITY_EXPOSURE || 1);
  U.uHazeAmt.value = 0.62; U.uWind.value = WEATHER.wind; U.uWet.value = WEATHER.wet; U.uSnow.value = WEATHER.snow; U.uRainbow.value = WEATHER.rainbow;
  if (RT.passes.grade) { const g = RT.passes.grade.uniforms; g.uWarm.value = 1 - T.night * 0.6; g.uNight.value = T.night; }
  positionSunShadow(true);
  const sunScreen = RT.passes.god; if (sunScreen) sunScreen.uniforms.uStr.value = (0.2 * (1 - T.night) * smooth(-0.05, 0.25, sunEl)) * (1 - WEATHER.dark * 0.7);
}
let QUALITY_EXPOSURE = 1;
function positionSunShadow(force) {
  const d = RT.lightDir; if (!d) return; const f = RT.focus;
  const moved = d.distanceTo(RT.lastShadowDir) > 0.0015 || f.distanceTo(RT.lastShadowFocus) > 38;
  if (!(moved || force)) return;
  // snap focus to texel grid to avoid shimmering
  const ext = RT.shadowExtent, tex = (ext * 2) / RT.q.shadow, sx = Math.round(f.x / tex) * tex, sy = Math.round(f.y / tex) * tex, sz = Math.round(f.z / tex) * tex;
  RT.sun.target.position.set(sx, sy, sz); RT.sun.position.set(sx + d.x * 700, sy + d.y * 700, sz + d.z * 700); RT.sun.target.updateMatrixWorld(); RT.sun.updateMatrixWorld();
  RT.lastShadowDir.copy(d); RT.lastShadowFocus.copy(f); RT.shadowDirty = true;
}

// ---------- planar reflection (Reflector-style mirrored camera at a water height) ----------
class PlanarReflection {
  constructor(height, size) {
    this.h = height; this.target = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, samples: 0, depthBuffer: true });
    this.vcam = new THREE.PerspectiveCamera(); this.texMat = new THREE.Matrix4(); this.waters = []; this.visible = false; this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -height);
  }
  update(renderer, scene, camera) {
    const h = this.h, cam = camera, v = this.vcam;
    if (cam.position.y < h + 0.2) { this.visible = false; return; }
    this.visible = true; cam.updateMatrixWorld();
    v.position.set(cam.position.x, 2 * h - cam.position.y, cam.position.z);
    const look = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion).add(cam.position); look.y = 2 * h - look.y;
    v.up.set(0, 1, 0).applyQuaternion(cam.quaternion); v.up.y *= -1; v.up.x *= 1;
    v.lookAt(look); v.far = cam.far; v.near = cam.near; v.updateMatrixWorld(); v.projectionMatrix.copy(cam.projectionMatrix); v.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    this.texMat.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1); this.texMat.multiply(v.projectionMatrix); this.texMat.multiply(v.matrixWorldInverse);
    // oblique near plane clip so nothing below the water leaks into the mirror
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -h + 0.15); pl.applyMatrix4(v.matrixWorldInverse);
    const cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), pm = v.projectionMatrix, q = new THREE.Vector4();
    q.x = (Math.sign(cp.x) + pm.elements[8]) / pm.elements[0]; q.y = (Math.sign(cp.y) + pm.elements[9]) / pm.elements[5]; q.z = -1; q.w = (1 + pm.elements[10]) / pm.elements[14];
    cp.multiplyScalar(2 / cp.dot(q)); pm.elements[2] = cp.x; pm.elements[6] = cp.y; pm.elements[10] = cp.z + 1 - 0.003; pm.elements[14] = cp.w;
    const ct = renderer.getRenderTarget(), sa = renderer.shadowMap.autoUpdate, sne = renderer.shadowMap.needsUpdate;
    for (const w of this.waters) w.visible = false;
    renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false;
    renderer.setRenderTarget(this.target); renderer.clear(); renderer.render(scene, v); renderer.setRenderTarget(ct);
    renderer.shadowMap.autoUpdate = sa; renderer.shadowMap.needsUpdate = sne;
    for (const w of this.waters) w.visible = true;
  }
}

// ---------- post shaders ----------
const GodRayShader = {
  uniforms: { tDiffuse: { value: null }, uSun: { value: new THREE.Vector2(0.5, 0.8) }, uStr: { value: 0.25 }, uVis: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform vec2 uSun; uniform float uStr, uVis;
float hh(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec4 c = texture2D(tDiffuse, vUv);
  if (uStr < 0.002 || uVis < 0.01) { gl_FragColor = c; return; }
  vec2 dir = uSun - vUv; float dist = length(dir); vec2 st = dir / max(dist, 1e-4) * min(dist, 0.75) / 26.0;
  vec2 p = vUv + st * hh(vUv * 913.0); vec3 acc = vec3(0.0); float w = 1.0;
  for (int i = 0; i < 26; i++) { p += st; vec4 s = texture2D(tDiffuse, p); float sky = 1.0 - s.a; float l = dot(s.rgb, vec3(0.3, 0.55, 0.15)); acc += vec3(1.0, 0.93, 0.8) * sky * clamp(l - 1.1, 0.0, 6.0) * w; w *= 0.955; }
  float near = smoothstep(0.95, 0.0, dist);
  gl_FragColor = vec4(c.rgb + acc / 26.0 * uStr * uVis * (0.1 + near * 0.8), c.a);
}`,
};
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uVig: { value: 0.34 }, uSat: { value: 1.2 }, uCon: { value: 1.14 }, uWarm: { value: 1 }, uNight: { value: 0 }, uTime: { value: 0 } },
  vertexShader: GodRayShader.vertexShader,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uVig, uSat, uCon, uWarm, uNight, uTime;
void main() {
  vec3 c = texture2D(tDiffuse, vUv).rgb;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uSat);
  c = (c - 0.18) * uCon + 0.18; c = max(c, 0.0);
  vec3 sh = mix(vec3(0.94, 0.99, 1.06), vec3(0.9, 0.96, 1.1), uNight), hi = mix(vec3(1.06, 1.0, 0.92), vec3(1.0, 1.0, 1.04), uNight);
  c *= mix(sh, hi, smoothstep(0.02, 0.9, l));
  vec2 q = vUv - 0.5; float v = smoothstep(0.92, 0.28, length(q * vec2(1.0, 0.86)) * 1.25); c *= mix(1.0 - uVig, 1.0, v);
  gl_FragColor = vec4(c, 1.0);
}`,
};

function initRender(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false });
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
  r.setClearColor(0x000000, 0); RT.renderer = r;
  const scene = new THREE.Scene(); RT.scene = scene;
  const cam = new THREE.PerspectiveCamera(52, 16 / 9, 0.4, 14000); RT.camera = cam; scene.add(cam);
  VOX_MAT = makeVoxelMaterial(); VOX_DEPTH = makeVoxelDepthMaterial();
  // lights
  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 2.2; sun.shadow.blurSamples = 16;
  RT.shadowExtent = 190; Object.assign(sun.shadow.camera, { left: -190, right: 190, top: 190, bottom: -190, near: 10, far: 1500 }); sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun, sun.target); RT.sun = sun;
  RT.hemi = new THREE.HemisphereLight(0xaaccff, 0xcdb89a, 0.9); scene.add(RT.hemi);
  RT.rim = new THREE.DirectionalLight(0xffe2b0, 1); RT.rim.castShadow = false; scene.add(RT.rim);
  RT.fill = new THREE.DirectionalLight(0xbcd4ff, 0.5); RT.fill.position.set(0, 0.35, 1).multiplyScalar(500); RT.fill.castShadow = false; scene.add(RT.fill);
  // sky dome
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), makeSkyMaterial()); sky.scale.setScalar(6000); sky.frustumCulled = false; sky.renderOrder = -1000; scene.add(sky); RT.sky = sky;
  // environment: same sky shader rendered into a PMREM
  RT.envScene = new THREE.Scene(); RT.envSky = new THREE.Mesh(sky.geometry, sky.material); RT.envSky.scale.setScalar(50); RT.envScene.add(RT.envSky);
  RT.pmrem = new THREE.PMREMGenerator(r);
  scene.add(regionGroup);
  return r;
}
function updateEnvironment() {
  const old = RT.envRT; RT.envRT = RT.pmrem.fromScene(RT.envScene, 0.0, 1, 200);
  RT.scene.environment = RT.envRT.texture; if (old) old.dispose(); RT.lastEnvHour = RT.hour;
  const ei = 0.38 + 0.08 * (1 - U.uNight.value); VOX_MAT.envMapIntensity = ei; RT.envIntensity = ei;
}
function buildComposer() {
  const r = RT.renderer, q = RT.q, w = RT.size.x, h = RT.size.y, pr = r.getPixelRatio();
  if (RT.composer) { RT.composer.renderTarget1.dispose(); RT.composer.renderTarget2.dispose(); }
  const rt = new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, samples: q.msaa });
  const comp = new EffectComposer(r, rt); comp.renderTarget2.samples = 0; comp.setPixelRatio(pr); comp.setSize(w, h);
  comp.addPass(new RenderPass(RT.scene, RT.camera));
  const god = new ShaderPass(GodRayShader); god.enabled = q.god; comp.addPass(god); RT.passes.god = god;
  const bloom = new UnrealBloomPass(new THREE.Vector2(w * pr * 0.5, h * pr * 0.5), 0.42, 0.55, 1.35); bloom.enabled = q.bloom; comp.addPass(bloom); RT.passes.bloom = bloom;
  const grade = new ShaderPass(GradeShader); comp.addPass(grade); RT.passes.grade = grade;
  comp.addPass(new OutputPass()); RT.composer = comp;
}
function setQuality(name) {
  RT.quality = name; RT.q = QUALITY[name]; const r = RT.renderer;
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, RT.q.pr));
  RT.sun.shadow.mapSize.set(RT.q.shadow, RT.q.shadow); if (RT.sun.shadow.map) { RT.sun.shadow.map.dispose(); RT.sun.shadow.map = null; }
  buildComposer(); RT.shadowDirty = true; RT.lastShadowFocus.set(1e9, 0, 0);
  for (const g of RT.reflGroups) { g.target.setSize(Math.max(64, RT.q.refl), Math.max(64, RT.q.refl)); g.enabled = RT.q.refl > 0; }
  for (const f of QUALITY_HOOKS) f(RT.q);
}
const QUALITY_HOOKS = [];
function resizeRender() {
  const w = Math.max(2, window.innerWidth), h = Math.max(2, window.innerHeight); RT.size.set(w, h);
  RT.renderer.setSize(w, h, false); RT.camera.aspect = w / h; RT.camera.updateProjectionMatrix();
  if (RT.composer) { RT.composer.setPixelRatio(RT.renderer.getPixelRatio()); RT.composer.setSize(w, h); }
}
const _sunP = new THREE.Vector3(), _fw = new THREE.Vector3();
function renderFrame(dt, time) {
  const r = RT.renderer, cam = RT.camera; RT.frame++;
  U.uTime.value = time; RT.passes.grade && (RT.passes.grade.uniforms.uTime.value = time);
  RT.sky.position.copy(cam.position);
  // god-ray sun position
  if (RT.passes.god) { _sunP.copy(U.uSunDir.value).multiplyScalar(1000).add(cam.position).project(cam); cam.getWorldDirection(_fw); const vis = clamp(_fw.dot(U.uSunDir.value) * 3 + 0.3); RT.passes.god.uniforms.uSun.value.set(_sunP.x * 0.5 + 0.5, _sunP.y * 0.5 + 0.5); RT.passes.god.uniforms.uVis.value = vis * (RT.q.god ? 1 : 0); }
  // environment refresh when the sky changed enough
  if (Math.abs(RT.hour - RT.lastEnvHour) > 0.12 || RT.envDirty) { updateEnvironment(); RT.envDirty = false; }
  // shadows
  positionSunShadow(false);
  const dynTick = RT.dynCasters.length && (RT.frame % 6 === 0);
  if (RT.shadowDirty || dynTick) { r.shadowMap.needsUpdate = true; RT.shadowDirty = false; }
  // planar reflections for visible water groups
  if (RT.q.refl > 0 && (RT.frame % 2 === 0 || !RT._reflInit)) { for (const g of RT.reflGroups) if (g.enabled && g.userVisible !== false) g.update(r, RT.scene, cam); RT._reflInit = true; }
  RT.composer.render(dt);
}
