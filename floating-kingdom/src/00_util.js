// ============================================================================
// THE FLOATING KINGDOM — utilities: constants, noise, rng, palette registry
// World units are metres. One voxel = VS metres. All generators work in voxel units.
// ============================================================================
const VS = 0.4;                 // metres per voxel (finer than the usual 1 m voxel scene)
const CHUNK = 32, REGION = 64;  // chunk edge (voxels), region edge (voxels) = 2x2x2 chunks
const TAU = Math.PI * 2, PI = Math.PI;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mod = (a, n) => ((a % n) + n) % n;
const sgn = (x) => (x > 0 ? 1 : x < 0 ? -1 : 0);

// ---------- hashing / noise (deterministic) ----------
function ihash(x, y, z, s) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1274126177) + Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917);
  return (h ^ (h >>> 16)) >>> 0;
}
const rnd3 = (x, y, z, s = 0) => ihash(x, y, z, s) / 4294967296;
function vnoise2(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = rnd3(xi, yi, 0, s), b = rnd3(xi + 1, yi, 0, s), c = rnd3(xi, yi + 1, 0, s), d = rnd3(xi + 1, yi + 1, 0, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function vnoise3(x, y, z, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const c000 = rnd3(xi, yi, zi, s), c100 = rnd3(xi + 1, yi, zi, s), c010 = rnd3(xi, yi + 1, zi, s), c110 = rnd3(xi + 1, yi + 1, zi, s);
  const c001 = rnd3(xi, yi, zi + 1, s), c101 = rnd3(xi + 1, yi, zi + 1, s), c011 = rnd3(xi, yi + 1, zi + 1, s), c111 = rnd3(xi + 1, yi + 1, zi + 1, s);
  const x0 = c000 + (c100 - c000) * u, x1 = c010 + (c110 - c010) * u, x2 = c001 + (c101 - c001) * u, x3 = c011 + (c111 - c011) * u;
  const y0 = x0 + (x1 - x0) * v, y1 = x2 + (x3 - x2) * v;
  return y0 + (y1 - y0) * w;
}
function fbm2(x, y, oct = 4, s = 0, lac = 2, gain = 0.5) { let a = 1, f = 1, sum = 0, n = 0; for (let i = 0; i < oct; i++) { sum += a * vnoise2(x * f, y * f, s + i * 31); n += a; a *= gain; f *= lac; } return sum / n; }
function fbm3(x, y, z, oct = 3, s = 0, lac = 2, gain = 0.5) { let a = 1, f = 1, sum = 0, n = 0; for (let i = 0; i < oct; i++) { sum += a * vnoise3(x * f, y * f, z * f, s + i * 31); n += a; a *= gain; f *= lac; } return sum / n; }
function makeRng(seed) { let a = seed >>> 0; const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; r.range = (a, b) => a + (b - a) * r(); r.int = (a, b) => Math.floor(a + (b - a + 1) * r()); r.pick = (arr) => arr[Math.floor(r() * arr.length)]; r.chance = (p) => r() < p; return r; }
const R0 = makeRng(20240229);

// ---------- palette registry (Uint8 voxel ids) ----------
// material classes (must match the shader table in 02_materials.js)
const MC = { STONE: 0, PLASTER: 1, WOOD: 2, WET: 3, TILE: 4, GOLD: 5, COPPER: 6, LEAF: 7, BARK: 8, TERRAIN: 9, CLOTH: 10, ROPE: 11, WINDOW: 12, LANTERN: 13, CRYSTAL: 14, ROCK: 15, IRON: 16, SNOW: 17, INSIDE: 255 };
const PAL = { names: [], cls: [], rgb: [], sway: [] };
const K = {};            // K.name -> palette id
const INSIDE = 254;      // invisible solid used to hollow islands (culls faces, never drawn)
function hexRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
function defc(name, hex, cls, sway = 0) { const id = PAL.names.length + 1; if (id >= INSIDE) throw new Error('palette overflow'); PAL.names.push(name); PAL.cls.push(cls); PAL.rgb.push(hexRgb(hex)); PAL.sway.push(sway); K[name] = id; return id; }
function defMany(cls, obj, sway = 0) { for (const k in obj) defc(k, obj[k], cls, sway); }
// stone & masonry
defMany(MC.STONE, { stone: '#bdb5a6', stoneD: '#908a7e', stoneL: '#d8d1c0', ivoryStone: '#efe7d3', ivoryStoneD: '#d9cfb6', rose: '#cf8a7c', roseD: '#ad6a62', roseL: '#e0a899', sand: '#dcb98a', sandD: '#c19d70', slate: '#5b6372', slateD: '#464d5a', slateL: '#757e8e', cobble: '#8f887b', cobbleD: '#736d62', cobbleL: '#a8a193', marble: '#f2efe8', jadeStone: '#5fb89c', mossStone: '#7f8f68', darkStone: '#3e434d', brick: '#a8523f', brickD: '#8a3f30' });
// plaster
defMany(MC.PLASTER, { plaster: '#f6f0de', plasterW: '#efe5cb', plasterG: '#d9d3c4', plasterRose: '#f1d8cf', plasterBlue: '#dfe8ee', plasterTeal: '#d8ece6', namakoD: '#2b2f3a', namakoL: '#f1ece0', whitewash: '#fbf8ef', bird: '#f4f4f0', birdD: '#cfcfca', sheep: '#f1ede2', sheepD: '#d3cdbd' });
// wood
defMany(MC.WOOD, { timber: '#5d3b2a', timberD: '#3f281d', timberL: '#7d5538', woodLight: '#b0834f', woodRed: '#8c3a2a', lacquer: '#a3201f', lacquerD: '#7a1616', bamboo: '#9fb85e', bambooD: '#7b9442', bambooL: '#bcd078', plank: '#9a7448', plankD: '#7c5a36', thatch: '#cdb26a', thatchD: '#a98f4e', thatchL: '#e1c987' });
defMany(MC.WET, { wetWood: '#3d2b22', dock: '#5a4838' });
// glazed roof tiles (main / light / ridge-dark)
defMany(MC.TILE, { burg: '#8a2234', burgL: '#a43044', burgD: '#5e1624', terra: '#b9572f', terraL: '#cd6c3d', terraD: '#8c3d20', sapph: '#1a4fa6', sapphL: '#2c68c8', sapphD: '#112f78', slateR: '#3e475c', slateRL: '#546079', slateRD: '#2b3345', emer: '#0b8456', emerL: '#139f69', emerD: '#075a3c', teal: '#14868f', tealL: '#1fa1ab', tealD: '#0d5f66', roofGrey: '#707888', roofGreyL: '#8a92a2', roofGreyD: '#555c6b', roofWhite: '#e8e2d2', turquoise: '#1fb3b0' });
// metals
defMany(MC.GOLD, { gold: '#f4c552', goldD: '#c8942c', goldL: '#ffe49a' });
defMany(MC.COPPER, { copper: '#b2602f', copperD: '#8d4a24', patina: '#52b39a', patinaD: '#3d8e7a', patinaL: '#7fd1b8' });
defMany(MC.IRON, { iron: '#3b3e48', ironL: '#5d626f', ironD: '#262830', chain: '#454955' });
// foliage (leaves sway)
defMany(MC.LEAF, { sakura1: '#f7b8d0', sakura2: '#ee93b6', sakura3: '#fcd9e6', sakuraD: '#d56f9a', pine1: '#215e3c', pine2: '#2c7549', pine3: '#18492f', cyp1: '#1d5037', cyp2: '#27633f', maple1: '#d8432d', maple2: '#f07b33', maple3: '#b3272b', gink1: '#f4cb3c', gink2: '#e5ab2b', leaf1: '#62b046', leaf2: '#4b9c3d', leaf3: '#80c658', bleaf: '#7ec24f', wist1: '#9a80d3', wist2: '#b79ee8', elder1: '#2f7f3e', elder2: '#41a04c', elder3: '#1f5c31', elder4: '#58b955', moss: '#5f8438', fern: '#3f8f3f', willow: '#8cc063', shroomR: '#d94438', shroomW: '#f6f1e2', shroomP: '#bf7cdf', hedge: '#2e7a43', lotus: '#3f9d52', lotusPink: '#f19ac0', reed: '#a8b867', crop1: '#9dcf42', crop2: '#dcc047', crop3: '#3f8f3c', flowerR: '#e0453f', flowerY: '#f6d24a', flowerW: '#f8f2f0', flowerP: '#d86ab8', vine: '#3f8a45' }, 0.35);
defMany(MC.BARK, { bark1: '#5c4534', bark2: '#493729', bark3: '#705741', barkCherry: '#4c3b38', barkPine: '#6b4a36', barkGiant: '#5a4a3a', barkGiantD: '#3f3329', barkGiantL: '#7a6650' });
// terrain
defMany(MC.TERRAIN, { grass1: '#6dc04b', grass2: '#5bb044', grass3: '#7fd056', grassD: '#3f9140', grassDry: '#9cba52', dirt: '#8b6b4a', dirtD: '#6f5239', path: '#cdb88c', beach: '#e8d4a0', soil: '#5b3f2b', clay: '#b88a62' });
// rock strata of the undersides (warm sandstone -> slate)
defMany(MC.ROCK, { rock1: '#d2a574', rock2: '#c48e5f', rock3: '#b4784f', rock4: '#9c6a52', rock5: '#835f58', rock6: '#6b5a62', rock7: '#565868', rock8: '#454a5a', rock9: '#383d4c', rockMoss: '#6f7d4c', rockD: '#5b4638' });
// emissive
defMany(MC.WINDOW, { win1: '#ffd37c', win2: '#ffbd5e', win3: '#fff1b6' });
defMany(MC.LANTERN, { lantern: '#ff9f48', lantern2: '#ffd6a0', lanternR: '#ff6a4a' });
defMany(MC.CRYSTAL, { crystalB: '#62d6ff', crystalG: '#7affc6', crystalP: '#d98cff', crystalW: '#e8fbff', eyeGlow: '#ffe45e', heart: '#7ffcff' });
// cloth (sway-weight variants are created on demand via clothVar)
const CLOTH_COLORS = { crimson: '#b8162c', crimsonD: '#8e1022', clothGold: '#e8b73c', clothWhite: '#f1ece0', clothBlue: '#2a63b8', clothGreen: '#1f9a66', clothTeal: '#1a9ea5', clothOrange: '#e5762f', awnR: '#c8283a', awnW: '#f4efe1', awnB: '#2d6fb3', awnG: '#2e9a63', awnY: '#e6b53a', sailWhite: '#f2e9d2', sailTan: '#dac79c', sailRed: '#c4422f', kim1: '#7f2f3f', kim2: '#2f4f86', kim3: '#3f7a56', kim4: '#a8742c', kim7: '#2f2f3a', obi: '#d4b24c', skin1: '#f1c9a5', skin2: '#d9a57e', hair1: '#2a2220', hair2: '#4b3326', hat1: '#d9c27a', balloonR: '#d9402e', balloonB: '#2d62c4', balloonY: '#f0c23a', balloonG: '#2fa066', balloonW: '#f4efe4' };
defMany(MC.CLOTH, CLOTH_COLORS, 0);
function clothVar(name) { const id = K[name]; if (id === undefined) throw new Error('clothVar: unknown colour ' + name); return id; }   // sway weight is derived by the mesher from attachment distance
defMany(MC.ROPE, { rope: '#b89c66', ropeD: '#8f774a' }, 0.4);
defMany(MC.SNOW, { snow: '#f4f8fc' });
// dragons / creatures
defMany(MC.TILE, { dJade: '#2fc191', dJadeD: '#1c8f6c', dJadeL: '#84f2c8', dRed: '#cc3422', dRedD: '#8f2216', dRedL: '#f06a4a', dGold: '#e9b43a', dGoldD: '#b88222', dBlue: '#2a6fd0', dBlueD: '#1b4a96', dBlueL: '#6aa6f0', horn: '#efe6c8', tooth: '#fffaf0' });
// registry for the mesher: packed arrays
function paletteForMesher() {
  const n = 256, mat = new Uint8Array(n), r = new Uint8Array(n), g = new Uint8Array(n), b = new Uint8Array(n), sw = new Uint8Array(n);
  for (let i = 0; i < PAL.names.length; i++) { const id = i + 1; mat[id] = PAL.cls[i]; r[id] = PAL.rgb[i][0]; g[id] = PAL.rgb[i][1]; b[id] = PAL.rgb[i][2]; sw[id] = PAL.sway[i]; }
  mat[INSIDE] = 255; return { mat, r, g, b, sway: sw };
}
// quick colour list used by dynamic voxel models too
const rgbOf = (name) => PAL.rgb[PAL.names.indexOf(name)] || [255, 0, 255];
