// ============================================================================
// World layout: all islands, rivers, ponds, plateaus; generation pipeline (async, staged)
// Axes: +x east (right), +z south (towards the opening camera), +y up. Units: voxels (VS = 0.4 m).
// ============================================================================
let MAIN_ISLE = null;
const REALMS = {};          // id -> {name, island, focus:[x,y,z] (voxels), cam:{dist,yaw,pitch}, ...}
function defineIslands() {
  const M = MAIN_ISLE = new Island({ id: 'main', name: 'Sapphire Isle', cx: 0, cy: 0, cz: 40, rx: 412, rz: 348, depth: 200, rim: 11, amp: 1.8, shape: 0.15, seed: 7, hills: 0.7, vineDensity: 1.2, crystalDensity: 1.2 });
  // castle plots (flattened ground)
  M.addPlateau(0, -125, 100, 78, 0, { blend: 16 }); M.addPlateau(0, 175, 380, 175, 0, { blend: 50 }); M.addPlateau(-228, 6, 98, 62, 0, { blend: 14 }); M.addPlateau(228, 10, 66, 70, 0, { blend: 14 });
  // three canals + side / rear rivers
  M.addRiver([[-125, -330], [-118, -200], [-112, -100], [-108, 0], [-100, 100], [-106, 200], [-114, 410]], 4.5, { name: 'canalW', bankSurf: K.cobble, widen: 0.9 });
  M.addRiver([[125, -330], [118, -200], [112, -100], [108, 0], [100, 100], [106, 200], [114, 410]], 4.5, { name: 'canalE', bankSurf: K.cobble, widen: 0.9 });
  M.addRiver([[0, 72], [5, 120], [-4, 180], [2, 240], [0, 420]], 4, { name: 'canalC', bankSurf: K.cobble, widen: 1.1 });
  M.addRiver([[-60, -232], [-130, -250], [-175, -290], [-210, -330]], 4, { name: 'riverRear', speed: 0.9, widen: 1.3 });
  M.addRiver([[150, -170], [215, -135], [275, -100], [350, -80]], 4.5, { name: 'riverEast', speed: 0.9, widen: 1.3 });
  M.addRiver([[-160, -150], [-230, -170], [-300, -130], [-360, -110]], 4, { name: 'riverWest', speed: 0.9, widen: 1.3 });
  M.addPond(0, 40, 34, { name: 'lotusPond', rough: 0.1 });
  LANDMARKS.pond = { x: 0, z: 40, r: 34, island: M };
  // satellites
  const S = (id, name, cx, cy, cz, rx, rz, o = {}) => new Island(Object.assign({ id, name, cx, cy, cz, rx, rz, depth: Math.min(rx, rz) * 0.85, rim: 8, amp: 2.2, shape: 0.2, seed: id.length * 31 + Math.abs(cx) % 17 + 3, hills: 0.7 }, o));
  S('skyhold', 'Western Skyhold', -780, 30, -40, 150, 130, { amp: 3, seed: 21 });
  S('blossom', 'Blossom Monastery', -480, 40, -600, 140, 120, { seed: 22 });
  S('sanctuary', 'Eastern Sanctuary', 800, 20, -120, 140, 125, { seed: 23 });
  S('fallen', 'Fallen Kingdom', 430, 10, -690, 150, 125, { seed: 24, grass: 'dry', amp: 3.5 });
  S('elderwood', 'Elderwood', -60, 30, -770, 185, 150, { seed: 25, grass: 'dark', depth: 150 });
  S('tidehaven', 'Tidehaven', 660, -10, 680, 180, 150, { seed: 26, amp: 1.2 });
  S('millbrook', 'Millbrook', -660, -20, 680, 170, 140, { seed: 27, amp: 3.5, hills: 1.1 });
  S('g_wisteria', 'Wisteria Pergola', -540, 70, 340, 56, 50, { seed: 28, rim: 6, depth: 46 });
  S('g_bamboo', 'Bamboo Tea House', 540, 60, 340, 56, 50, { seed: 29, rim: 6, depth: 46 });
  S('g_stones', 'Stone Circle', -340, 150, 600, 52, 50, { seed: 30, rim: 6, depth: 44, grass: 'dry' });
  S('g_torii', 'Torii Tunnel', 340, 120, 580, 58, 52, { seed: 31, rim: 6, depth: 46 });
  S('g_moon', 'Moon Pavilion', 130, 150, -470, 52, 48, { seed: 32, rim: 6, depth: 44 });
  return ISLANDS;
}

async function generateWorld(progress) {
  const P = (p, s) => { if (progress) progress(p, s); return tick(); };
  defineIslands(); await P(0.02, 'Sculpting the islands…');
  for (const isl of ISLANDS) { isl.shapeIsland(); }
  await P(0.08, 'Planning the castle town…');
  if (typeof planTown === 'function') planTown();
  if (typeof planRealms === 'function') planRealms();
  await P(0.12, 'Laying stone and soil…');
  let n = 0; for (const isl of ISLANDS) { isl.writeVoxels(); n++; await P(0.12 + 0.12 * n / ISLANDS.length); }
  await P(0.26, 'Hanging vines, roots and crystals…');
  for (const isl of ISLANDS) isl.decorate();
  await P(0.3, 'Raising the castles…');
  if (typeof buildCastles === 'function') await buildCastles(P);
  await P(0.52, 'Building the castle town…');
  if (typeof buildTown === 'function') await buildTown(P);
  await P(0.7, 'Planting forests and gardens…');
  if (typeof buildNature === 'function') await buildNature(P);
  await P(0.78, 'Raising the satellite kingdoms…');
  if (typeof buildRealms === 'function') await buildRealms(P);
  await P(0.92, 'Spanning the bridges…');
  if (typeof buildBridges === 'function') await buildBridges(P);
  await P(1, 'Polishing every last stone…');
}
