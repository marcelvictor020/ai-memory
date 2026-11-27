// Act 1a: 0.5 - 6.0 s   (shot 0.0 and 3.0 live in 07a_keys.js)
const orb = (cx, cz, az, dist, h, fov = 50, roll = 0, ty = 1.25) => { const a = az * DEG; return [cx + Math.sin(a) * dist, h, cz - Math.cos(a) * dist, cx, ty, cz, fov, roll]; };
const HIT_DOOR = HITS.push({ wall: 0, t: -5, hit: [0, 1.25], r: 1.2, dir: [0, 0, 1], power: 0, silent: true }) - 1;
const HIT_WALL0 = HITS.push({ wall: 0, t: 1.5, hit: [.3, 1.7], r: 2.5, dir: [-.1, .1, 1], power: 1.0 }) - 1;
const HIT_WALL1 = HITS.push({ wall: 1, t: 5.0, hit: [-1.4, 1.9], r: 1.8, dir: [-.35, .05, 1], power: .9 }) - 1;
const HIT_WALL2 = HITS.push({ wall: 2, t: 5.5, hit: [1.0, 1.8], r: 1.6, dir: [.3, .05, 1], power: .9 }) - 1;
hitstop(1.5, 3); shake(1.5, 18, 8); hitstop(4.0, 2); shake(4.0, 12, 9); hitstop(5.0, 3); shake(5.0, 16, 8); hitstop(5.5, 2); shake(5.5, 10, 9);
const whiteStreak = (ctx, x0, y0, x1, y1, w = 7, a = 1) => { ctx.save(); ctx.lineCap = 'round'; ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,250,240,${.25 * a})`; ctx.lineWidth = w * 4; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.restore(); };

// 0.5 close over-the-shoulder: B blocks with a raised clawed hand, A's kick, spinning debris, green dart
{
  const B = ACT('B', .5, 1, [['claw', 0, 20, 0, { mod: { hd: [0, 4, 0] } }], ['claw', 0, 20.04, 2, { mod: { hd: [4, 4, 0] } }]]);
  const A = ACT('A', .5, 1, [['kickHi', .22, 21.55, 182], ['kickHi', .22, 21.35, 182, { e: 'out' }]]);
  SHOT(.5, 1.0, { id: 'ots-block', room: 'hall', pal: 0, hold: 2, actors: [B, A], hand: [.012, .5, 3, 2],
    cam: camTrack([{ t: .5, pos: V(-.5, 1.62, 18.7), tgt: V(.15, 1.5, 21.4), fov: 44 }, { t: 1.0, pos: V(-.42, 1.6, 18.9), tgt: V(.15, 1.48, 21.4), fov: 42, e: 'out' }]),
    fx: (R, sc, ta, t) => {
      const lt = t - .5; for (let i = 0; i < 6; i++) { const r = RNG(40 + i), p = [r.range(-.7, .5) + lt * r.sym(.6), r.range(.8, 2.0) + lt * r.sym(.5), 19.5 + r.range(0, 1.6)]; const R0 = mAxis(vnorm([r.sym(1), r.sym(1), r.sym(1)]), lt * r.range(6, 12)); const z = RS.cam.depth(p); if (z > 0.3) sc.add(z, (ctx, zz) => cuboid(ctx, p, [r.range(.04, .1), r.range(.03, .08), r.range(.04, .09)], R0, debrisShade, lwAt(zz, 1.8))); }
      fgOnTop(sc, (ctx) => dart(ctx, V(.02 + lt * .4, 1.6, 20.7 + lt), V(.1 + lt * .45, 1.62, 21.0 + lt), 1));
    }, post: warmPost });
}
// 1.0 wide: dark wall, hot orange-white flash in the doorway
{
  SHOT(1.0, 1.5, { id: 'wall-flash', room: 'hall', pal: 0, hold: 2, actors: [], rays: .4, cam: camTrack([{ t: 1, pos: V(-3.6, 1.5, 10.2), tgt: V(-3.6, 2.3, 21.6), fov: 48 }, { t: 1.5, pos: V(-3.6, 1.5, 11.4), tgt: V(-3.6, 2.3, 21.6), fov: 46, e: 'in' }]),
    fx: (R, sc, ta, t) => {
      const k = .6 + .4 * ease.in2(inv(1, 1.5, t));
      sc.add(21.6 - 10.0 + 9.9, (ctx) => { const q = RS.cam.poly([[-4.9, .02, 22.3], [-2.3, .02, 22.3], [-2.3, 2.6, 22.3], [-4.9, 2.6, 22.3]]); if (q) { const g = ctx.createRadialGradient(640, 330, 10, 640, 330, 220); g.addColorStop(0, css([255, 250, 232], 1)); g.addColorStop(.5, css([255, 190, 110], 1)); g.addColorStop(1, css([220, 120, 70], 1)); fillFlat(ctx, q, g); } });
      fgOnTop(sc, (ctx) => { const q = RS.cam.project([-3.6, 1.3, 22.1]); if (q) { glow2D(ctx, q[0], q[1], 360 * k, [255, 190, 110], .85 * k); glow2D(ctx, q[0], q[1], 140 * k, [255, 250, 230], .9 * k); } puffs(ctx, [-3.6, 0, 21.9], 1.0, t, { n: 12, size: .9, spread: 1.6, rise: 1.3, dur: 1.4, seed: 8, col: [236, 190, 150] }); });
    }, post: (p, t) => { warmPost(p); p.bloom = .95; p.bloomTh = .5; } });
}
// 1.5 impact frame: the wall shatters into flat white cutout chunks
{
  const A = ACT('A', 1.5, 2.0, [['flail', -3.3, 17.6, 12, { y: 1.9, pitch: -20 }], ['flail', -3.5, 20.6, 8, { y: 2.2, pitch: -50 }]]);
  SHOT(1.5, 2.0, { id: 'impact-wall', room: 'hall', pal: 0, hold: 1, actors: [], rays: .3, cam: camTrack([{ t: 1.5, pos: V(-3.4, 1.7, 12.8), tgt: V(-3.0, 2.5, 21.6), fov: 50 }, { t: 2.0, pos: V(-3.9, 1.7, 13.6), tgt: V(-3.0, 2.2, 21.6), fov: 52, e: 'out' }]),
    fx: (R, sc, ta, t) => {
      const age = t - 1.5;
      if (age < 5 / FPS) fgOnTop(sc, (ctx) => { ctx.fillStyle = css([28, 14, 12], .55); ctx.fillRect(0, 0, W, H); wallCutout(ctx, 0, HIT_WALL0, age * 5, [255, 252, 244]); speedLines(ctx, 700, 380, 3, 60, 120, 900, .005, [255, 255, 255], .8); });
      fgOnTop(sc, (ctx) => { const q = RS.cam.project([-3.4 - age * .6, 3.4 + (age < .25 ? age * 2 : .5 - age * .6), 21.2 - age * 1.5]); if (q) { ctx.save(); ctx.translate(q[0], q[1]); const s = q[3] * .55; ctx.fillStyle = css([34, 24, 28]); ctx.beginPath(); ctx.ellipse(0, 0, s * .25, s * .7, .8 + age * 3, 0, TAU); ctx.fill(); ctx.restore(); } });
      sc.add(2, (ctx) => puffs(ctx, [-3.2, .2, 21.3], 1.5, t, { n: 18, size: 1.2, spread: 2.2, rise: 1.8, dur: 2, seed: 4 }));
    }, post: (p, t) => { warmPost(p); const age = t - 1.5; if (age < 1.2 / FPS) { p.invert = 1; } p.radial = [.55, .45, age < .25 ? .1 * (1 - age * 4) : 0]; } });
}
// 2.0 - 3.0 rubble explodes, A tumbles through pallets and smashes into the floor
{
  const A = ACT('A', 2.0, 3.0, [['tumble', -3.4, 19.3, 18, { y: 1.6, pitch: 30, roll: 10 }], ['tumble', -3.9, 18.2, 10, { y: 1.0, pitch: 150, roll: 30, t: 2.25 }], ['tumble', -4.3, 17.5, -20, { y: .75, pitch: 260, roll: 60, t: 2.55 }], ['prone', -4.3, 16.6, -40, { y: 0, pitch: 360, roll: 70, t: 3.0, mod: { hip: [0, .2, 0] } }]]);
  const boards = [[-5.6, 18.4, .3], [-4.8, 19.2, -.6], [-3.5, 17.2, .9], [-5.2, 16.4, -.2]];
  SHOT(2.0, 3.0, { id: 'crash', room: 'storage', pal: 0, hold: 2, actors: [A], rays: .6,
    cam: camTrack([{ t: 2, pos: V(-5.6, 1.75, 11.6), tgt: V(-3.8, 1.5, 19.6), fov: 54 }, { t: 2.5, pos: V(-5.2, 1.5, 12.8), tgt: V(-4.0, 1.1, 18.6), fov: 50 }, { t: 3.0, pos: V(-3.9, 1.15, 13.6), tgt: V(-4.2, .5, 17.6), fov: 46, e: 'out' }]),
    fx: (R, sc, ta, t) => {
      boards.forEach(([x, z, yaw], i) => { const lt = clamp((t - 2.15 - i * .05) / .5), y = .15 + (1 - ease.in2(lt)) * 2.4, c = [x, y, z], R0 = mEuler(yaw + lt * 1.4, lt * 1.1, lt * .6); if (t > 2.1) sc.add(RS.cam.depth(c), (ctx, zz) => cuboid(ctx, c, [.9, .035, .09], R0, (n, dep, cc) => litAdd(fogC(n[1] > .5 ? PAL.c.wood : PAL.c.woodDark, dep), cc, n), lwAt(zz, 1.2))); });
      sc.add(2, (ctx) => { puffs(ctx, [-3.2, .1, 21.2], 1.5, t, { n: 22, size: 1.4, spread: 3.2, rise: 2.2, dur: 2.4, seed: 4 }); puffs(ctx, [-4.3, .1, 17.4], 2.55, t, { n: 14, size: 1.0, spread: 2.0, rise: 1.0, dur: 1.6, seed: 9 }); });
    }, post: warmPost });
}
// 4.0 orange fire-burst hit with a white streak flash
{
  const A = ACT('A', 4, 4.5, [['guard', -3.8, 17.2, 60], ['flinch', -3.6, 17.3, 70]]);
  const B = ACT('B', 4, 4.5, [['hookR', -2.2, 18.2, 240], ['punchR', -2.3, 18.1, 240]]);
  SHOT(4.0, 4.5, { id: 'fire-hit', room: 'storage', pal: 0, hold: 2, actors: [A, B], cam: camTrack([{ t: 4, pos: V(-1.0, 1.5, 11.2), tgt: V(-3.2, 1.4, 18.4), fov: 46 }, { t: 4.5, pos: V(-1.3, 1.5, 11.8), tgt: V(-3.2, 1.4, 18.4), fov: 44, e: 'out' }]),
    fx: (R, sc, ta, t) => { const age = t - 4; LIGHT([-3.7, 1.3, 17.3], ORANGE, 1.6 * (1 - age), 2.2); hitBurst(sc, t, 4.0, [-3.3, 1.4, 17.8], { size: 1.0, dur: .5, col: [255, 110, 40] });
      fgOnTop(sc, (ctx) => { const a = 1 - age * 1.2; whiteStreak(ctx, -40, 220 + age * 40, 560 - age * 60, 400, 6, clamp(a)); const q = RS.cam.project([-3.6, 1.3, 17.4]); if (q) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const r = RNG(70 + i), ang = r() * TAU, d = r.range(30, 140) * (.4 + age); glow2D(ctx, q[0] + Math.cos(ang) * d * .6, q[1] + Math.sin(ang) * d, r.range(10, 30), [255, 110 + r() * 60, 40], .55 * (1 - age)); } ctx.restore(); } });
    }, post: warmPost });
}
// 4.5 / 5.0 / 5.5 mid-wide exchanges, hit sparks drawn as flat white negative silhouettes on the wall
{
  const A1 = ACT('A', 4.5, 5.0, [['lunge', -3.6, 18.4, 80], ['lunge', -2.4, 18.8, 80]]);
  const B1 = ACT('B', 4.5, 5.0, [['block', .4, 19.0, 262], ['block', .5, 19.0, 262]]);
  SHOT(4.5, 5.0, { id: 'neg-silhouette', room: 'storage', pal: 0, hold: 2, actors: [A1, B1], cam: camTrack([{ t: 4.5, pos: V(-1.2, 1.5, 10.2), tgt: V(-.9, 1.4, 19.4), fov: 50 }, { t: 5.0, pos: V(-1.0, 1.5, 10.6), tgt: V(-.9, 1.4, 19.4), fov: 48, e: 'out' }]),
    fx: (R, sc, ta, t) => { fgOnTop(sc, (ctx) => { const age = t - 4.5; if (age < .3) glyphBurst(ctx, 640 + 60 * age * 4, 300, 120 + age * 160, 14, clamp(1 - age * 2.4)); whiteStreak(ctx, 0, 330 - age * 60, 420, 360, 5, clamp(.9 - age)); }); }, post: warmPost });
  const A2 = ACT('A', 5, 5.5, [['punchR', .4, 19.5, 262, { e: 'snap' }], ['guard', .1, 19.4, 262]]);
  const B2 = ACT('B', 5, 5.5, [['flinch', -1.8, 19.2, 82], ['flinch', -2.3, 19.2, 82, { mod: { hd: [-20, 8, 0] } }]]);
  SHOT(5.0, 5.5, { id: 'wall-burst-1', room: 'storage', pal: 0, hold: 2, actors: [B2, A2], cam: camTrack([{ t: 5, pos: V(-.8, 1.5, 10.6), tgt: V(-.8, 1.6, 19.8), fov: 52 }, { t: 5.5, pos: V(-.6, 1.5, 10.9), tgt: V(-.8, 1.6, 19.8), fov: 50, e: 'out' }]),
    fx: (R, sc, ta, t) => { const age = t - 5; if (age < 4 / FPS) fgOnTop(sc, (ctx) => wallCutout(ctx, 1, HIT_WALL1, age * 6, [255, 252, 244])); hitBurst(sc, t, 5.0, [-.9, 1.6, 19.4], { size: 1.0, dur: .5 }); sc.add(2, (ctx) => puffs(ctx, [1.4, .3, 21.2], 5.0, t, { n: 16, size: 1.2, spread: 2.6, rise: 1.6, dur: 2, seed: 6 })); }, post: warmPost });
  const A3 = ACT('A', 5.5, 6.0, [['guard', 2.0, 18.4, 268], ['guard', 1.6, 18.6, 268]]);
  const B3 = ACT('B', 5.5, 6.0, [['kickLow', -1.6, 19.2, 88], ['hookR', -1.2, 19.0, 88]]);
  SHOT(5.5, 6.0, { id: 'wall-burst-2', room: 'storage', pal: 0, hold: 2, actors: [B3, A3], cam: camTrack([{ t: 5.5, pos: V(-.3, 1.5, 10.8), tgt: V(0, 1.5, 19.8), fov: 52 }, { t: 6.0, pos: V(-.1, 1.5, 11.0), tgt: V(0, 1.5, 19.8), fov: 52, e: 'out' }]),
    fx: (R, sc, ta, t) => { const age = t - 5.5; if (age < 4 / FPS) fgOnTop(sc, (ctx) => wallCutout(ctx, 2, HIT_WALL2, age * 6, [255, 252, 244])); hitBurst(sc, t, 5.5, [-.4, 1.5, 19.2], { size: .9, dur: .45 }); }, post: warmPost });
}
