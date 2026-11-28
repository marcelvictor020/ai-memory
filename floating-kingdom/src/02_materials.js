// ============================================================================
// Shared uniforms + the uber voxel material (one MeshStandardMaterial patched per voxel class)
// ============================================================================
const U = {
  uTime: { value: 0 }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunColor: { value: new THREE.Color(1, 0.95, 0.85) },
  uNight: { value: 0 }, uSnow: { value: 0 }, uWet: { value: 0 }, uWind: { value: 0.35 }, uWindDir: { value: new THREE.Vector2(0.8, 0.6) },
  uHazeColor: { value: new THREE.Color(0.7, 0.8, 0.95) }, uHazeStart: { value: 380 }, uHazeEnd: { value: 2600 }, uHazeAmt: { value: 0.62 },
  uMoonDir: { value: new THREE.Vector3(0, 1, 0) }, uSkyZenith: { value: new THREE.Color() }, uSkyMid: { value: new THREE.Color() }, uSkyHorizon: { value: new THREE.Color() }, uSkyGround: { value: new THREE.Color() },
  uRainbow: { value: 0 }, uCloudCover: { value: 0.45 }, uCloudDark: { value: 0 },
};
// per class tables (index = MC.*)
const CLS_ROUGH = [0.9, 0.9, 0.74, 0.36, 0.3, 0.17, 0.3, 0.82, 0.95, 0.97, 0.9, 0.92, 0.12, 0.5, 0.18, 0.97, 0.4, 0.88];
const CLS_METAL = [0, 0, 0, 0, 0.0, 1.0, 0.85, 0, 0, 0, 0, 0, 0.0, 0, 0.12, 0, 0.85, 0];
const CLS_SPEC = [0.55, 0.45, 0.6, 0.9, 0.5, 1.0, 1.0, 0.5, 0.45, 0.4, 0.5, 0.4, 0.8, 0.8, 1.0, 0.4, 1.0, 0.7];
const CLS_JIT = [0.16, 0.05, 0.11, 0.08, 0.07, 0.03, 0.1, 0.15, 0.12, 0.14, 0.04, 0.08, 0.04, 0.05, 0.1, 0.16, 0.08, 0.04];
const glslArr = (a) => 'float[' + a.length + '](' + a.map((v) => v.toFixed(3)).join(',') + ')';

const VOX_VERT_PARS = `
attribute float aClass; attribute float aAO; attribute float aFace; attribute float aSway; attribute float aAxis;
varying float vClass; varying float vAO; varying vec3 vWN; varying vec3 vWP; varying vec3 vVox; varying float vSw; varying float vAx;
uniform float uTime, uWind; uniform vec2 uWindDir;
const vec3 FN[6] = vec3[6](vec3(1,0,0), vec3(-1,0,0), vec3(0,1,0), vec3(0,-1,0), vec3(0,0,1), vec3(0,0,-1));
`;
const VOX_VERT_BEGIN = `
vec3 transformed = vec3(position);
{
  vec3 wp0 = (modelMatrix * vec4(position, 1.0)).xyz;
  float cl = aClass; vClass = cl; vAO = aAO; vSw = aSway; vAx = aAxis;
  float ph = wp0.x * 0.21 + wp0.z * 0.17 + wp0.y * 0.09;
  vec3 wd = vec3(uWindDir.x, 0.0, uWindDir.y);
  if (cl > 6.5 && cl < 7.5) {
    float k = 0.30 + 0.70 * uWind;
    transformed += (vec3(sin(uTime * 1.7 + ph * 1.3), sin(uTime * 2.3 + ph * 2.1) * 0.45, cos(uTime * 1.9 + ph * 1.1)) * 0.42 + wd * (0.5 + 0.5 * sin(uTime * 0.7 + ph * 0.4)) * 0.55) * k * (0.6 + 0.4 * aSway);
  } else if (cl > 9.5 && cl < 11.5) {
    float w = aSway * (cl < 10.5 ? 1.0 : 0.45);
    float flut = sin(uTime * (3.2 + uWind * 3.5) - ph * 2.4 + wp0.y * 0.55);
    float gust = 0.55 + 0.45 * sin(uTime * 0.8 + ph * 0.35);
    transformed += (wd * gust * (1.4 + 3.2 * uWind) + vec3(-wd.z, 0.0, wd.x) * flut * (0.9 + 1.5 * uWind) + vec3(0.0, flut * 0.55 - 0.25 * uWind, 0.0)) * w;
  }
  vec3 wp1 = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vWP = wp1; vVox = wp1 / ${VS.toFixed(4)};
  vWN = normalize(mat3(modelMatrix) * FN[int(aFace + 0.5)]);
}
`;
const VOX_FRAG_PARS = `
varying float vClass; varying float vAO; varying vec3 vWN; varying vec3 vWP; varying vec3 vVox; varying float vSw; varying float vAx;
uniform float uTime, uNight, uSnow, uWet, uHazeStart, uHazeEnd, uHazeAmt; uniform vec3 uSunDir, uSunColor, uHazeColor;
const float CROUGH[18] = ${glslArr(CLS_ROUGH)};
const float CMETAL[18] = ${glslArr(CLS_METAL)};
const float CJIT[18] = ${glslArr(CLS_JIT)};
const float CSPEC[18] = ${glslArr(CLS_SPEC)};
float h13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h13(i), h13(i + vec3(1,0,0)), f.x), mix(h13(i + vec3(0,1,0)), h13(i + vec3(1,1,0)), f.x), f.y), mix(mix(h13(i + vec3(0,0,1)), h13(i + vec3(1,0,1)), f.x), mix(h13(i + vec3(0,1,1)), h13(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec2 fuv(vec3 p, vec3 n) { vec3 a = abs(n); return a.y > 0.5 ? p.xz : (a.x > 0.5 ? vec2(p.z, p.y) : vec2(p.x, p.y)); }
`;
const VOX_FRAG_COLOR = `
#include <color_fragment>
int ci = int(vClass + 0.5);
vec3 wn = normalize(vWN);
vec3 cell = floor(vVox - wn * 0.5);
float h1 = h13(cell), h2 = h13(cell + 17.3);
float jit = CJIT[ci];
diffuseColor.rgb *= 1.0 + (h1 - 0.5) * jit * 2.0;
float upF = clamp(wn.y, 0.0, 1.0);
float camD = length(vWP - cameraPosition);
vec2 uvf = fuv(vVox, wn);
float aaw = max(fwidth(uvf.x), fwidth(uvf.y));                 // voxels per pixel: sub-voxel detail fades out when a voxel is only a few pixels wide
float ps = 1.0 - smoothstep(0.22, 0.55, aaw);
float gbev = 1.0;
if (ps > 0.01) {
  vec2 fu = fract(uvf); float eb = min(min(fu.x, 1.0 - fu.x), min(fu.y, 1.0 - fu.y));
  float bev = smoothstep(0.0, 0.10, eb);
  if (ci == 0) {   // ashlar masonry: staggered courses, sub-voxel mortar, per-block tone
    float row = floor(uvf.y / 2.0), rs = h21(vec2(row, floor(cell.y * 0.0) + 3.0)), bw = 3.0 + floor(rs * 2.99), ux = (uvf.x + rs * 7.0) / bw, bx = floor(ux);
    vec2 f = vec2(fract(ux) * bw, fract(uvf.y * 0.5) * 2.0); float e = min(min(f.x, bw - f.x), min(f.y, 2.0 - f.y));
    float mortar = 1.0 - smoothstep(0.14 - aaw, 0.14 + aaw + 0.03, e);
    float bt = h21(vec2(bx + row * 13.0, row) + dot(abs(wn), vec3(1.0, 2.0, 3.0)) * 5.0);
    vec3 tone = mix(vec3(0.9, 0.9, 0.92), vec3(1.07, 1.03, 0.97), bt);
    float bev2 = 0.88 + 0.12 * smoothstep(0.0, 0.7, e);
    diffuseColor.rgb = mix(diffuseColor.rgb * tone * bev2, diffuseColor.rgb * vec3(0.56, 0.54, 0.52), mortar * ps);
    diffuseColor.rgb *= 1.0 + (vn3(vec3(uvf * 3.7, bx)) - 0.5) * 0.10 * ps;     // fine pitting
  } else if (ci == 15) {   // natural rock: strata streaks + cracks
    float st = vn3(vec3(uvf.x * 0.35, uvf.y * 1.6, dot(abs(wn), vec3(3.0, 5.0, 7.0))));
    diffuseColor.rgb *= 0.88 + 0.26 * st; float crack = smoothstep(0.47, 0.5, abs(vn3(vec3(uvf * vec2(1.8, 1.1), 9.0)) - 0.5)); diffuseColor.rgb *= mix(0.72, 1.0, crack);
  } else if (ci == 1) {   // plaster: soft mottling + rain stains running down
    float m = vn3(vVox * 0.55) * 0.5 + vn3(vVox * 2.3) * 0.25;
    float stain = smoothstep(0.55, 0.85, vn3(vec3(uvf.x * 0.8, uvf.y * 0.07, 2.0))) * 0.09;
    diffuseColor.rgb *= 0.965 + 0.07 * m - stain;
  } else if (ci == 2 || ci == 3) {   // timber: grain stretched along the member
    vec3 sc = vAx < 0.5 ? vec3(0.07, 1.0, 1.0) : vAx < 1.5 ? vec3(1.0, 0.07, 1.0) : vAx < 2.5 ? vec3(1.0, 1.0, 0.07) : vec3(0.5);
    float g = vn3(vVox * sc * vec3(2.2, 2.2, 2.2) + 11.0), g2 = vn3(vVox * sc * 5.0 + 3.0);
    diffuseColor.rgb *= 0.86 + 0.22 * g + 0.06 * (g2 - 0.5);
    diffuseColor.rgb *= 0.93 + 0.07 * bev;
  } else if (ci == 4) {   // glazed tile: staggered scales with bright glaze edge
    vec2 tu = uvf * vec2(2.0, 2.0); float tr = floor(tu.y); tu.x += mod(tr, 2.0) * 0.5; vec2 tf = fract(tu);
    float edgeD = smoothstep(0.0, 0.14, tf.y) * (1.0 - smoothstep(0.86, 1.0, tf.y)), ed2 = smoothstep(0.0, 0.1, tf.x) * smoothstep(1.0, 0.9, tf.x);
    diffuseColor.rgb *= mix(0.78, 1.0, ed2 * edgeD * 0.5 + 0.5 * ed2) * (0.95 + 0.1 * h21(floor(tu)));
    diffuseColor.rgb += vec3(0.05) * smoothstep(0.7, 0.95, tf.y) * ps;
  } else if (ci == 7) {   // foliage: dappled lights + voxel bevel
    diffuseColor.rgb *= 0.9 + 0.1 * bev; diffuseColor.rgb += vec3(0.05, 0.06, 0.02) * step(0.85, h21(floor(uvf * 2.0) + cell.xz)) * ps;
  } else if (ci == 8) { float g = vn3(vVox * vec3(0.4, 1.8, 0.4) + 5.0); diffuseColor.rgb *= 0.8 + 0.34 * g; diffuseColor.rgb *= 0.9 + 0.1 * bev; }
  else if (ci == 9) { float bl = vn3(vec3(uvf * vec2(7.0, 13.0), 4.0)); if (wn.y > 0.5) diffuseColor.rgb *= 0.9 + 0.2 * bl; else diffuseColor.rgb *= 0.88 + 0.2 * vn3(vVox * 1.6); diffuseColor.rgb *= 0.94 + 0.06 * bev; }
  else if (ci == 10) { vec2 wv = uvf * 3.0; float wv2 = step(0.5, fract(wv.x)) * step(0.5, fract(wv.y)) + step(0.5, 1.0 - fract(wv.x)) * step(0.5, 1.0 - fract(wv.y)); diffuseColor.rgb *= 0.95 + 0.05 * wv2; }
  else if (ci == 11) { diffuseColor.rgb *= 0.8 + 0.4 * step(0.5, fract(uvf.x * 2.0 + uvf.y * 2.0)); }
  else if (ci == 5) { diffuseColor.rgb *= 0.9 + 0.1 * bev; }
  else if (ci == 12) { gbev = smoothstep(0.0, 0.16, eb); }   // window pane: dark lattice between voxels
  else if (ci == 13) { gbev = 0.55 + 0.45 * smoothstep(0.0, 0.2, eb); }
  else if (ci == 16 || ci == 6) { diffuseColor.rgb *= 0.92 + 0.08 * bev; }
}
// weathering: moss on up-facing and cavity stone
if (ci == 0 || ci == 15) {
  float mpatch = vn3(floor(cell * 0.28) + 3.7);
  float moss = smoothstep(0.50, 0.78, mpatch * 0.55 + upF * 0.38 + (1.0 - vAO) * 0.55 + (h2 - 0.5) * 0.2);
  if (ci == 15) moss *= 0.35;
  moss *= 1.0 - smoothstep(0.55, 0.78, dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))) * 0.9;   // pale marble / ivory stays clean
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.43, 0.17) * (0.75 + 0.5 * h2), moss * 0.8);
  diffuseColor.rgb *= 1.0 - 0.18 * smoothstep(0.55, 1.0, 1.0 - vAO);
}
if (ci == 7) { diffuseColor.rgb *= mix(vec3(1.0), vec3(1.07, 0.98, 0.9), h2); diffuseColor.rgb *= 0.88 + 0.22 * upF; }
diffuseColor.rgb *= 1.0 - 0.2 * uWet;
float sn = uSnow * smoothstep(0.42, 0.78, wn.y + (h1 - 0.5) * 0.3) * (ci >= 12 && ci <= 14 ? 0.0 : 1.0);
vec3 snowC = vec3(0.94, 0.97, 1.0) * (0.96 + 0.04 * vn3(vVox * 1.3)) + vec3(0.9) * step(0.987, h21(floor(uvf * 5.0) + cell.xz + floor(uTime * 3.0))) * ps * 0.5;
diffuseColor.rgb = mix(diffuseColor.rgb, snowC, sn);
float lit = step(0.26, h1);
`;
const VOX_FRAG_ROUGH = `
float roughnessFactor = CROUGH[ci];
roughnessFactor = mix(roughnessFactor, max(0.08, roughnessFactor * 0.35), uWet * (1.0 - CMETAL[ci]));
roughnessFactor = mix(roughnessFactor, 0.75, sn);
`;
const VOX_FRAG_METAL = `float metalnessFactor = mix(CMETAL[ci], 0.0, sn);`;
const VOX_FRAG_EMIS = `
vec3 totalEmissiveRadiance = vec3(0.0);
if (ci == 12) { // windows: by day pale reflective glass over warm paper, at night most panes glow (some stay dark), with a lattice between voxels
  float on = mix(1.0, lit, uNight);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.62, 0.74), (1.0 - uNight) * 0.6) * (0.45 + 0.55 * gbev);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.07, 0.13), uNight * (1.0 - lit));
  totalEmissiveRadiance = vColor.rgb * gbev * on * (0.22 + uNight * 2.5) * (0.92 + 0.1 * sin(uTime * (4.0 + h1 * 5.0) + h2 * 60.0)); }
else if (ci == 13) { totalEmissiveRadiance = vColor.rgb * gbev * (0.7 + uNight * 2.8) * (0.93 + 0.1 * sin(uTime * (6.0 + h1 * 4.0) + h2 * 40.0)); diffuseColor.rgb *= 0.4; }
else if (ci == 14) { totalEmissiveRadiance = vColor.rgb * (1.15 + 0.4 * sin(uTime * 1.6 + h1 * 6.28)) * (1.0 + uNight * 1.1); diffuseColor.rgb *= 0.35; }
if (ci == 7 || ci == 10) { // sun transmitted through leaves / cloth when backlit
  vec3 V = normalize(vWP - cameraPosition);
  float tr = pow(clamp(dot(V, uSunDir), 0.0, 1.0), 3.0) * (1.0 - uNight);
  totalEmissiveRadiance += diffuseColor.rgb * uSunColor * tr * (ci == 7 ? 0.55 : 0.4);
}
`;
const VOX_FRAG_AO = `
float aoF = vAO * vAO;
reflectedLight.indirectDiffuse *= aoF;
reflectedLight.indirectSpecular *= mix(1.0, aoF, 0.85) * CSPEC[ci];
reflectedLight.directDiffuse *= mix(1.0, vAO, 0.28);
`;
const VOX_FRAG_HAZE = `
{
  float dist = length(vWP - cameraPosition);
  float hz = smoothstep(uHazeStart, uHazeEnd, dist) * uHazeAmt;
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uHazeColor, hz);
}
`;
function makeVoxelMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 1.0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VOX_VERT_PARS)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = FN[int(aFace + 0.5)];')
      .replace('#include <begin_vertex>', VOX_VERT_BEGIN);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + VOX_FRAG_PARS)
      .replace('#include <color_fragment>', VOX_FRAG_COLOR)
      .replace('#include <roughnessmap_fragment>', VOX_FRAG_ROUGH)
      .replace('#include <metalnessmap_fragment>', VOX_FRAG_METAL)
      .replace('vec3 totalEmissiveRadiance = emissive;', '')
      .replace('#include <emissivemap_fragment>', VOX_FRAG_EMIS)
      .replace('#include <aomap_fragment>', VOX_FRAG_AO)
      .replace('#include <fog_fragment>', VOX_FRAG_HAZE);
  };
  m.customProgramCacheKey = () => 'voxel-uber-v1';
  return m;
}
// depth material for shadows that follows leaf / cloth sway so shadows move with the foliage
function makeVoxelDepthMaterial() {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aClass; attribute float aSway; uniform float uTime, uWind; uniform vec2 uWindDir;')
      .replace('#include <begin_vertex>', `vec3 transformed = vec3(position); { vec3 wp0 = (modelMatrix * vec4(position, 1.0)).xyz; float ph = wp0.x * 0.21 + wp0.z * 0.17 + wp0.y * 0.09; vec3 wd = vec3(uWindDir.x, 0.0, uWindDir.y); float cl = aClass;
        if (cl > 6.5 && cl < 7.5) { float k = 0.30 + 0.70 * uWind; transformed += (vec3(sin(uTime * 1.7 + ph * 1.3), sin(uTime * 2.3 + ph * 2.1) * 0.45, cos(uTime * 1.9 + ph * 1.1)) * 0.42 + wd * (0.5 + 0.5 * sin(uTime * 0.7 + ph * 0.4)) * 0.55) * k * (0.6 + 0.4 * aSway); }
        else if (cl > 9.5 && cl < 11.5) { float w = aSway * (cl < 10.5 ? 1.0 : 0.45); float flut = sin(uTime * (3.2 + uWind * 3.5) - ph * 2.4 + wp0.y * 0.55); float gust = 0.55 + 0.45 * sin(uTime * 0.8 + ph * 0.35); transformed += (wd * gust * (1.4 + 3.2 * uWind) + vec3(-wd.z, 0.0, wd.x) * flut * (0.9 + 1.5 * uWind) + vec3(0.0, flut * 0.55 - 0.25 * uWind, 0.0)) * w; } }`);
  };
  m.customProgramCacheKey = () => 'voxel-depth-v1';
  return m;
}

// ============================================================================
// Sky dome shader (sun disk, gradient, procedural clouds, stars, milky way, moon, rainbow)
// ============================================================================
const SKY_COMMON = `
float sh1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float sn2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sh1(i), sh1(i + vec2(1,0)), f.x), mix(sh1(i + vec2(0,1)), sh1(i + vec2(1,1)), f.x), f.y); }
float sfbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * sn2(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
float sh3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
`;
function makeSkyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: U,
    vertexShader: `varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `
varying vec3 vDir; uniform float uTime, uNight, uRainbow, uCloudCover, uCloudDark; uniform vec3 uSunDir, uSunColor, uMoonDir, uSkyZenith, uSkyMid, uSkyHorizon, uSkyGround;
${SKY_COMMON}
void main() {
  vec3 d = normalize(vDir); float h = d.y;
  float sd = dot(d, uSunDir);
  // gradient
  vec3 col = mix(uSkyHorizon, uSkyMid, smoothstep(0.0, 0.22, h));
  col = mix(col, uSkyZenith, smoothstep(0.12, 0.85, h));
  col = mix(col, uSkyGround, smoothstep(0.0, -0.35, h));
  // warm glow around the sun + horizon glow towards the sun
  float glow = pow(max(sd, 0.0), 6.0), glow2 = pow(max(sd, 0.0), 48.0);
  float dayK = 1.0 - uNight;
  col += uSunColor * (glow * 0.28 + glow2 * 0.55) * dayK * (0.6 + 0.4 * smoothstep(-0.1, 0.4, uSunDir.y + 0.1));
  col += uSunColor * pow(max(sd, 0.0), 3.0) * 0.12 * smoothstep(0.35, 0.0, h) * dayK;
  // high clouds
  if (h > -0.02) {
    vec2 uv = d.xz / (h + 0.22) * 0.9 + vec2(uTime * 0.004, uTime * 0.0025);
    float n = sfbm(uv * 1.7), n2 = sfbm(uv * 1.7 + vec2(0.9, 0.5) * normalize(uSunDir.xz + 0.001) * 0.18);
    float cov = mix(0.58, 0.40, uCloudCover);
    float dens = smoothstep(cov, cov + 0.22, n) * smoothstep(-0.02, 0.18, h);
    float edge = clamp((n - n2) * 5.0 + 0.5, 0.0, 1.0);
    vec3 shade = mix(vec3(0.58, 0.64, 0.80), vec3(0.28, 0.30, 0.38), uCloudDark) , lite = mix(vec3(1.0), vec3(0.62, 0.64, 0.7), uCloudDark);
    vec3 under = mix(shade, uSunColor * 1.15 + vec3(0.1, 0.05, 0.0), pow(max(sd, 0.0), 2.0) * 0.8);
    vec3 cc = mix(under, lite * (0.85 + 0.25 * uSunColor), edge);
    cc = mix(cc, uSkyHorizon * 0.9, smoothstep(0.35, 0.0, h) * 0.55);
    cc *= mix(1.0, 0.07, uNight);
    col = mix(col, cc, dens * 0.9 * dayK + dens * 0.25 * uNight);
  }
  // sun disk (HDR so bloom blooms)
  float disk = smoothstep(0.99955, 0.99975, sd);
  col += uSunColor * disk * 14.0 * dayK * step(-0.03, uSunDir.y);
  col += uSunColor * pow(max(sd, 0.0), 1400.0) * 3.0 * dayK;
  // stars + milky way
  float starK = smoothstep(0.1, 0.9, uNight) * smoothstep(-0.05, 0.15, h);
  if (starK > 0.0) {
    vec3 sp = d * 220.0; vec3 ip = floor(sp), fp = fract(sp) - 0.5;
    float hh = sh3(ip); float dist = length(fp);
    float star = step(0.9915, hh) * smoothstep(0.32, 0.0, dist) * (0.6 + 0.4 * sin(uTime * (1.5 + hh * 4.0) + hh * 100.0));
    col += vec3(0.9, 0.95, 1.0) * star * 2.2 * starK * mix(0.5, 1.4, sh3(ip + 7.0));
    vec3 mwn = normalize(vec3(0.35, 0.8, 0.5)); float band = abs(dot(d, mwn));
    float mw = exp(-band * band * 18.0) * (0.35 + 0.65 * sfbm(d.xz * 6.0 + d.y * 4.0));
    mw *= 0.6 + 0.6 * sfbm(d.xy * 14.0 + 3.0);
    col += vec3(0.42, 0.52, 0.85) * mw * 0.55 * starK + vec3(0.9, 0.7, 0.55) * mw * mw * 0.25 * starK;
  }
  // crescent moon
  float md = dot(d, uMoonDir);
  float moonDisk = smoothstep(0.99935, 0.99955, md);
  vec3 moonOff = normalize(uMoonDir + normalize(cross(uMoonDir, vec3(0.0, 1.0, 0.2))) * 0.025 + vec3(0.0, 0.01, 0.0));
  float cut = smoothstep(0.99935, 0.99955, dot(d, moonOff));
  float cres = clamp(moonDisk - cut, 0.0, 1.0);
  col += vec3(1.0, 0.96, 0.85) * cres * 7.0 * uNight + vec3(0.6, 0.7, 1.0) * pow(max(md, 0.0), 220.0) * 0.5 * uNight + vec3(0.3, 0.4, 0.7) * moonDisk * 0.05 * uNight;
  // rainbow opposite the sun
  if (uRainbow > 0.001) {
    float ang = degrees(acos(clamp(dot(d, -uSunDir), -1.0, 1.0)));
    float t = (ang - 39.5) / 4.5;
    if (t > 0.0 && t < 1.0) {
      vec3 rb = clamp(abs(mod(t * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); rb = rb * rb * (3.0 - 2.0 * rb);
      col += rb * 0.5 * uRainbow * smoothstep(0.0, 0.12, t) * smoothstep(1.0, 0.8, t) * smoothstep(-0.05, 0.25, h) * dayK;
    }
  }
  gl_FragColor = vec4(col, 0.0);
}`,
  });
}

// ============================================================================
// Sea of clouds (stacked shader planes with sun-lit cumulus relief)
// ============================================================================
function makeCloudSeaMaterial(layer) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: Object.assign({ uLayer: { value: layer } }, U),
    vertexShader: `varying vec3 vWP; void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `
varying vec3 vWP; uniform float uTime, uNight, uCloudDark, uLayer, uHazeStart, uHazeEnd; uniform vec3 uSunDir, uSunColor, uSkyHorizon, uSkyGround, uSkyMid;
${SKY_COMMON}
float cdens(vec2 p, float t) { float n = sfbm(p * 0.0042 + vec2(t * 0.004, t * 0.002)); float m = sfbm(p * 0.011 - vec2(t * 0.006, 0.0) + 7.0); return clamp(n * 0.8 + m * 0.4 - 0.12, 0.0, 1.0); }
void main() {
  vec2 p = vWP.xz + uLayer * 913.0; float t = uTime;
  float d0 = cdens(p, t);
  vec2 sdir = normalize(uSunDir.xz + 0.0001) * 38.0;
  float d1 = cdens(p + sdir, t);
  float cov = 0.26 + uLayer * 0.06;
  float dens = smoothstep(cov, cov + 0.22, d0);
  float rel = clamp((d0 - d1) * 11.0 + 0.5, 0.0, 1.0);
  float detail = sfbm(p * 0.035 + t * 0.012), puff = sfbm(p * 0.09 - t * 0.02);
  float topK = clamp(smoothstep(0.28, 0.75, d0) * 0.75 + rel * 0.55 + (detail - 0.5) * 0.5 + (puff - 0.5) * 0.25, 0.0, 1.0);
  vec3 lite = mix(vec3(1.0, 0.985, 0.95), uSunColor * 1.08, 0.28), shade = mix(vec3(0.40, 0.52, 0.76), uSkyMid * 0.7, 0.3), deep = vec3(0.26, 0.36, 0.60);
  vec3 col = mix(mix(deep, shade, smoothstep(0.0, 0.35, topK)), lite, smoothstep(0.3, 0.85, topK));
  col = mix(col, shade * 0.55, uCloudDark * 0.7);
  col *= mix(1.0, 0.1, uNight); col += vec3(0.02, 0.03, 0.07) * uNight;
  float dist = length(vWP - cameraPosition);
  float fade = smoothstep(1800.0 + uLayer * 400.0, 7500.0, dist);
  col = mix(col, uSkyHorizon, fade * 0.9);
  float a = dens * (uLayer < 0.5 ? 1.0 : 0.62 - uLayer * 0.1) * (1.0 - fade * 0.35);
  gl_FragColor = vec4(col, a);
}`,
  });
}

// ============================================================================
// Water (planar reflection + env sky + flowing normals + glints + shore foam + depth tint)
// ============================================================================
function makeWaterMaterial(reflTex, texMat) {
  const uni = Object.assign({ tRefl: { value: reflTex }, uTexMat: { value: texMat }, uReflOn: { value: 1 }, uWaterLevel: { value: 0 }, uTint: { value: new THREE.Color(0.1, 0.62, 0.66) }, uDeep: { value: new THREE.Color(0.02, 0.2, 0.34) } }, U);
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: uni,
    vertexShader: `attribute float aShore; attribute vec2 aFlow; varying vec3 vWP; varying float vShore; varying vec2 vFlow; varying vec4 vRefl; uniform mat4 uTexMat;
void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz; vShore = aShore; vFlow = aFlow; vRefl = uTexMat * wp; gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `
varying vec3 vWP; varying float vShore; varying vec2 vFlow; varying vec4 vRefl;
uniform float uTime, uNight, uReflOn, uWet, uHazeStart, uHazeEnd, uHazeAmt; uniform vec3 uSunDir, uSunColor, uSkyHorizon, uSkyMid, uSkyZenith, uSkyGround, uHazeColor, uTint, uDeep; uniform sampler2D tRefl;
${SKY_COMMON}
vec2 wnorm(vec2 p, vec2 flow, float t) {
  vec2 q1 = p * 0.9 - flow * t * 0.9, q2 = p * 2.1 + vec2(0.7, -1.3) * t * 0.25 - flow * t * 1.6, q3 = p * 5.3 + vec2(-t * 0.5, t * 0.35);
  float e = 0.06;
  float a = sfbm(q1), b = sfbm(q2), c = sn2(q3);
  vec2 g1 = vec2(sfbm(q1 + vec2(e, 0.0)) - a, sfbm(q1 + vec2(0.0, e)) - a) / e, g2 = vec2(sfbm(q2 + vec2(e, 0.0)) - b, sfbm(q2 + vec2(0.0, e)) - b) / e;
  return g1 * 0.5 + g2 * 0.35 + (vec2(sn2(q3 + vec2(e, 0.0)) - c, sn2(q3 + vec2(0.0, e)) - c) / e) * 0.12;
}
vec3 skyAt(vec3 d) {
  float h = d.y; vec3 c = mix(uSkyHorizon, uSkyMid, smoothstep(0.0, 0.22, h)); c = mix(c, uSkyZenith, smoothstep(0.12, 0.85, h)); c = mix(c, uSkyGround, smoothstep(0.0, -0.3, h));
  float sd = max(dot(d, uSunDir), 0.0); c += uSunColor * (pow(sd, 6.0) * 0.28 + pow(sd, 48.0) * 0.55) * (1.0 - uNight); return c;
}
void main() {
  vec2 flow = vFlow; float fl = length(flow); if (fl < 0.01) flow = vec2(0.05, 0.02);
  vec2 g = wnorm(vWP.xz * 0.34, flow, uTime);
  float amp = mix(0.55, 0.22, smoothstep(0.0, 0.5, vShore)) * (0.7 + 0.8 * min(fl, 1.0));
  vec3 N = normalize(vec3(-g.x * amp, 1.0, -g.y * amp));
  vec3 V = normalize(cameraPosition - vWP); float ndv = clamp(dot(N, V), 0.0, 1.0);
  float fres = 0.02 + 0.98 * pow(1.0 - ndv, 5.0); fres = clamp(fres * 1.15, 0.0, 1.0);
  vec3 R = reflect(-V, N); R.y = abs(R.y);
  vec3 env = skyAt(normalize(R));
  vec3 refl = env;
  if (uReflOn > 0.5) { vec2 ruv = vRefl.xy / vRefl.w + N.xz * 0.045; vec3 rc = texture2D(tRefl, ruv).rgb; float inb = step(0.001, ruv.x) * step(ruv.x, 0.999) * step(0.001, ruv.y) * step(ruv.y, 0.999); refl = mix(env, rc, inb * 0.92); }
  float depthK = smoothstep(0.0, 1.0, vShore);
  vec3 body = mix(uTint, uDeep, depthK * 0.85); body *= mix(1.0, 0.12, uNight);
  body += uSunColor * 0.06 * (1.0 - uNight) * smoothstep(0.5, 0.0, depthK);
  vec3 col = mix(body, refl, fres * 0.9 + 0.08);
  // sun glints + sparkle
  vec3 H = normalize(V + uSunDir);
  float sp = pow(clamp(dot(N, H), 0.0, 1.0), 900.0) * 14.0 + pow(clamp(dot(N, H), 0.0, 1.0), 120.0) * 0.6;
  float spark = step(0.94, sn2(vWP.xz * 6.5 + uTime * vec2(0.9, 0.6))) * pow(clamp(dot(N, H), 0.0, 1.0), 40.0) * 2.5;
  col += uSunColor * (sp + spark) * (1.0 - uNight) * smoothstep(-0.02, 0.15, uSunDir.y);
  col += vec3(0.7, 0.8, 1.0) * pow(clamp(dot(N, normalize(V + vec3(-0.3, 0.8, 0.2))), 0.0, 1.0), 400.0) * 3.0 * uNight;
  // shoreline foam
  float fn = sfbm(vWP.xz * 1.6 + uTime * 0.25 + flow * uTime * 0.2);
  float foam = smoothstep(0.30, 0.0, vShore + (fn - 0.5) * 0.14) * (0.55 + 0.45 * sin(uTime * 1.3 + vWP.x * 0.7 + vWP.z * 0.5));
  foam += smoothstep(0.72, 0.9, fn + length(flow) * 0.12) * 0.22 * smoothstep(0.1, 0.5, length(flow));
  col = mix(col, vec3(0.96, 0.99, 1.0) * mix(1.0, 0.3, uNight), clamp(foam, 0.0, 1.0) * 0.85);
  float dist = length(vWP - cameraPosition); float hz = smoothstep(uHazeStart, uHazeEnd, dist) * uHazeAmt; col = mix(col, uHazeColor, hz);
  float alpha = mix(0.93, 0.74, depthK * 0.0 + (1.0 - ndv) * 0.0);
  gl_FragColor = vec4(col, clamp(alpha + foam * 0.2, 0.0, 1.0));
}`,
  });
}

// ============================================================================
// Waterfall sheets (curved ribbon with flowing streaks, foam lip, mist fade)
// ============================================================================
function makeFallMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U,
    vertexShader: `attribute vec3 aUV; varying vec3 vUV; varying vec3 vWP; void main() { vUV = aUV; vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `
varying vec3 vUV; varying vec3 vWP; uniform float uTime, uNight, uHazeStart, uHazeEnd, uHazeAmt; uniform vec3 uSunDir, uSunColor, uHazeColor, uSkyHorizon;
${SKY_COMMON}
void main() {
  float u = vUV.x, v = vUV.y; // u across 0..1, v = metres below lip
  float edge = smoothstep(0.0, 0.1, u) * smoothstep(1.0, 0.9, u);
  float sp = 22.0 + v * 0.0;
  float s1 = sfbm(vec2(u * 14.0, v * 0.45 - uTime * 7.5)), s2 = sfbm(vec2(u * 31.0 + 4.0, v * 0.9 - uTime * 11.0)), s3 = sn2(vec2(u * 60.0, v * 2.4 - uTime * 16.0));
  float streak = clamp(s1 * 0.6 + s2 * 0.45 + s3 * 0.25, 0.0, 1.0);
  vec3 deep = vec3(0.06, 0.62, 0.68), light = vec3(0.78, 0.97, 1.0);
  vec3 col = mix(deep, light, smoothstep(0.38, 0.85, streak));
  float lip = smoothstep(2.2, 0.0, v); col = mix(col, vec3(1.0), lip * 0.8);
  float sunk = 0.55 + 0.45 * clamp(dot(normalize(vec3(0.0, 0.4, 1.0)), uSunDir) * 0.5 + 0.6, 0.0, 1.0);
  col *= mix(1.0, 0.12, uNight) * sunk; col += uSunColor * pow(smoothstep(0.7, 1.0, streak), 2.0) * 0.12 * (1.0 - uNight);
  float dist = length(vWP - cameraPosition); float hz = smoothstep(uHazeStart, uHazeEnd, dist) * uHazeAmt; col = mix(col, uHazeColor, hz);
  float a = edge * (0.55 + 0.4 * streak) * vUV.z;
  gl_FragColor = vec4(col, clamp(a, 0.0, 0.95));
}`,
  });
}
