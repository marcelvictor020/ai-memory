// The six review shots (0.0, 3.0, 19.0, 30.0, 36.0, 52.0) + their neighbours. Times are absolute seconds.
const fgOnTop = (sc, fn, z = 0.01) => sc.add(z, fn);
const warmPost = (p, t, u, lt) => { p.bloom = .5; p.vig = .42; p.grain = .05; p.ca = .0007; p.contrast = 1.08; p.bloomTh = .66; };
const nightPost = (p, t, u, lt) => { p.bloom = .6; p.vig = .5; p.grain = .06; p.ca = .0016; p.contrast = 1.1; p.bloomTh = .6; };

// ---------------------------------------------------------------- 0.0 low wide: A leaps over the gallery edge (big in the air), B small on the ledge; hot doorway glow at the left
{
  const A = ACT('A', 0, .5, [['bound', -6.6, 8.6, -48, { y: 4.0 }], ['fly', -5.9, 6.9, -34, { y: 3.5, e: 'out' }]]);
  const B = ACT('B', 0, .5, [['guard', -9.7, 8.9, 64, { y: 2.4 }], ['guard', -9.7, 8.8, 64, { y: 2.4 }]]);
  SHOT(0.0, 0.5, { id: 'ledge-leap', leaves: 12, room: 'hall', pal: 0, keyL2: [-.78, -.5], hold: 2, actors: [A, B],
    cam: camTrack([{ t: 0, pos: V(-12.4, 3.4, 14.6), tgt: V(-8.0, 4.1, 8.0), fov: 50, roll: 5 }, { t: .5, pos: V(-12.1, 3.4, 14.0), tgt: V(-8.0, 4.1, 8.0), fov: 50, roll: 5, e: 'out' }]),
    fx: (R, sc, ta, t) => { fgOnTop(sc, (ctx) => { const g = ctx.createLinearGradient(0, 0, W * .22, 0); g.addColorStop(0, 'rgba(255,246,226,.96)'); g.addColorStop(.45, 'rgba(255,226,170,.5)'); g.addColorStop(1, 'rgba(255,200,130,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W * .22, H); }); }, post: warmPost });
}
// ---------------------------------------------------------------- 3.0 locked-off wide: one big pillar in the foreground left, A in the rubble behind it
{
  const A = ACT('A', 3.0, 4.0, [['prone', -1.2, 8.6, 84, { pitch: 90 }], ['prone', -1.2, 8.6, 84, { pitch: 90, t: 3.4 }], ['getup', -1.1, 8.7, 80, { t: 3.9 }]]);
  SHOT(3.0, 4.0, { id: 'locked-wide', leaves: 9, room: 'storage', pal: 0, hold: 3, drift: false, actors: [A],
    fx: (R, sc) => { rubblePile(sc, 2.6, 20, 3.0, 34, 7); rubblePile(sc, -1.0, 8.9, .9, 8, 9);
      sc.add(8.9e5, (ctx) => { const Q = (pts, a) => { const q = RS.cam.poly(pts); if (q) fillFlat(ctx, q, css(PAL.c.deep, a)); }; Q([[3.5, .01, 12], [9, .01, 12], [22, .01, 40], [14, .01, 40]], .22); });
      fgOnTop(sc, (ctx) => { const g = ctx.createLinearGradient(0, 0, W * .12, 0); g.addColorStop(0, 'rgba(255,150,80,.85)'); g.addColorStop(1, 'rgba(255,120,60,0)'); ctx.fillStyle = g; ctx.fillRect(0, H * .3, W * .12, H * .3); }); },
    cam: () => ({ pos: V(1.0, 1.2, 4.6), tgt: V(1.4, 1.55, 30), fov: 52, roll: 0 }), post: warmPost });
}
// ---------------------------------------------------------------- 19.0 low dutch wide: both fighters large mid-frame, beams slashing across, debris hanging
{
  const A = ACT('A', 19, 19.5, [['fly', 3.3, 18.2, 10, { y: 1.9 }], ['leap', 3.45, 18.5, 10, { y: 2.1 }]]);
  const B = ACT('B', 19, 19.5, [['guard', 4.3, 19.4, 190], ['guard', 4.3, 19.4, 190]]);
  SHOT(19.0, 19.5, { id: 'cathedral', leaves: 14, room: 'hall', pal: 0, hold: 2, actors: [A, B], cam: camTrack([{ t: 19, pos: V(5.9, .45, 11.6), tgt: V(3.6, 2.5, 18.6), fov: 58, roll: -11 }, { t: 19.5, pos: V(5.7, .5, 12.0), tgt: V(3.6, 2.5, 18.6), fov: 58, roll: -12, e: 'out' }]),
    fx: (R, sc, ta, t) => { floatBoards(sc, t, 18.6, 99, { c: [3.6, 0, 18.4], n: 14, spread: .8, rise: 1.0, seed: 41 }); rubblePile(sc, 1.2, 15.5, 1.8, 18, 5); fgOnTop(sc, (ctx) => embers(ctx, t, { c: [3.4, 2.2, 18.5], r: 2.6, n: 26, s: .1 })); }, post: warmPost });
}
// ---------------------------------------------------------------- 29.5-31.0 palette crash: ECU A's eyes lit from below by the red line
{
  const A = ACT('A', 29.5, 31, [[P({ eyeO: .64, squint: .45, brw: -.85, mth: 0, smile: -.7, gx: .6, gy: -.35, hatch: .5, hd: [14, 14, -8] }, POSES.stand), 0, 12, 176], [P({ eyeO: .74, squint: .55, brw: -1, mth: .05, smile: -.8, gx: .7, gy: -.4, hatch: .6, hd: [16, 16, -10] }, POSES.stand), 0, 12, 170, { e: 'out' }]]);
  const hp = (t) => A.skel(t).head;
  SHOT(29.5, 31.0, { id: 'eyes', room: 'hall', pal: 1, hold: 1, world: false, keyL2: [.2, .98], actors: [{ actor: A, opts: { blood: true } }],
    cam: (t, u) => { const h = hp(t); return { pos: vadd(h, [-.16 - .05 * u, .035, -.56 + .06 * u]), tgt: vadd(h, [-.01, -.004, 0]), fov: 30, roll: -9 + 3 * u }; },
    fx: (R, sc, ta, t, u) => {
      const h = hp(ta); LIGHT(vadd(h, [.0, -.3, -.25]), RED, 1.1 + .25 * Math.sin(t * 40), .7, 1);
      const y0 = 560 - 80 * u, ang = -.2 + .04 * u;
      fgOnTop(sc, (ctx) => { ctx.save(); ctx.translate(640, y0); ctx.rotate(ang); const g = ctx.createLinearGradient(0, -22, 0, 22); g.addColorStop(0, css(RED, 0)); g.addColorStop(.35, css(RED, .8)); g.addColorStop(.5, 'rgba(255,240,235,1)'); g.addColorStop(.65, css(RED, .8)); g.addColorStop(1, css(RED, 0));
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(-900, -22, 1800, 44); ctx.fillStyle = css(RED, .2); ctx.fillRect(-900, -60, 1800, 120);
        const r = RNG(Math.floor(t * 24) + 5); ctx.fillStyle = css([255, 200, 200], .8); for (let i = 0; i < 40; i++) ctx.fillRect(r.range(-700, 700), r.sym(12), r.range(6, 40), r.range(1, 2.4)); ctx.restore(); });
      if (t > 30.2) fgOnTop(sc, (ctx) => { const dx = 800, dy = 250 + 40 * ease.out3(inv(30.2, 31, t)); ctx.save(); ctx.fillStyle = 'rgba(210,235,245,.8)'; ctx.strokeStyle = 'rgba(20,30,40,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(dx, dy - 22); ctx.bezierCurveTo(dx + 16, dy, dx + 14, dy + 18, dx, dy + 20); ctx.bezierCurveTo(dx - 14, dy + 18, dx - 16, dy, dx, dy - 22); ctx.fill(); ctx.stroke(); ctx.restore(); });
    },
    pre: (R) => { const g = R.bg.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0B1418'); g.addColorStop(1, '#17262C'); R.bg.fillStyle = g; R.bg.fillRect(0, 0, W, H); },
    post: (p) => { p.bloom = .8; p.vig = .62; p.grain = .07; p.ca = .0022; p.bloomTh = .5; p.tint = [1.02, .96, 1.0]; } });
}
// ---------------------------------------------------------------- 36.0 night: A's back, green slash rings
{
  const A = ACT('A', 36, 36.5, [['flail', 0, 18, 8, { y: .1, mod: { pel: [0, -10, -10], sp: [-18, 22, 26], hd: [24, 12, 12] } }], ['flail', .1, 18.4, 14, { y: .1, mod: { pel: [0, -14, -12], sp: [-30, 26, 30], hd: [30, 14, 14] } }]]);
  SHOT(36.0, 36.5, { id: 'night-rings', room: 'hall', pal: 1, hold: 2, actors: [A], keyL2: [.55, -.7], fog: .02,
    cam: camTrack([{ t: 36, pos: V(.8, 1.5, 15.6), tgt: V(0, 1.35, 18.6), fov: 44, roll: -2 }, { t: 36.5, pos: V(.6, 1.45, 16.0), tgt: V(0, 1.35, 18.6), fov: 42, roll: -4 }]),
    fx: (R, sc, ta, t) => {
      LIGHT([0, 1.3, 17.5], GREEN, 1.2, 2.6, .28); LIGHT([-1, 2.2, 19], CYAN, .7, 3, .28);
      fgOnTop(sc, (ctx) => { const a = ease.out3(inv(36, 36.4, t));
        disc3(ctx, [.05, .98 + .04 * a, 18.2], .62 + .1 * a, { a: 1, w: 6, fill: .6, sx: 1.25, ax: [1, .12, 0], az: [0, .1, 1] }); disc3(ctx, [-.05, 1.85, 18.1], .5, { a: .95, w: 5, sx: 1.4, fill: .6, ax: [1, -.15, 0] }); disc3(ctx, [-.75, 2.45 + a * .2, 18.5], .38, { a: .95, w: 4, fill: .6, sx: 1.6, ax: [1, .2, 0] }); disc3(ctx, [.55, 2.3, 18.3], .3, { a: .9, w: 4, sx: 1.7, fill: .6 }); disc3(ctx, [-1.1, 2.0, 18.9], .26, { a: .9, w: 3, sx: 1.7, fill: .6 });
        slash(ctx, V(.15, 1.5, 17.6), vnorm([1, .45, 0]), { len: 1.1, wid: .038, col: GREEN, core: [200, 255, 232], a: .95, trail: .2 }); slash(ctx, V(-.1, 1.15, 17.6), vnorm([1, .4, 0]), { len: .85, wid: .028, col: GREEN, core: [200, 255, 232], a: .9, trail: .2 });
        slash(ctx, V(-3.4 + 1.2 * a, 3.0, 22), vnorm([1, .05, .2]), { len: 3.4, wid: .2, col: GREEN, a: .9 });
        const r = RNG(77); for (let i = 0; i < 22; i++) { const p = [r.sym(2.4), r.range(.4, 3), 18 + r.sym(1.5)], q = RS.cam.project(p); if (!q) continue; glow2D(ctx, q[0], q[1], 4 + r() * 4, GREEN, .8); } });
    }, post: nightPost });
}
// ---------------------------------------------------------------- 52.0 top-down: C crashes and tumbles through scattered blocks
{
  const C = ACT('C', 52, 52.5, [['tumble', -.9, 20.2, 70, { y: .4, pitch: 70, roll: 25, mod: { hip: [0, .3, 0] } }], ['tumble', -.6, 20.4, 40, { y: .35, pitch: 100, roll: 40, mod: { hip: [0, .3, 0] } }]]);
  const blocks = (() => { const r = RNG(52), L = []; for (let i = 0; i < 7; i++) L.push({ c: [r.range(-2.2, 2.2), .1, 20 + r.range(-1.3, 1.3)], h: [r.range(.07, .17), r.range(.07, .14), r.range(.07, .16)], yaw: r() * TAU }); L.push({ c: [1.0, .18, 19.5], h: [.2, .18, .2], yaw: .4 }, { c: [-1.4, .12, 21.6], h: [.15, .12, .14], yaw: 1.1 }, { c: [1.9, .16, 21.4], h: [.3, .16, .25], yaw: .7 }); return L; })();
  SHOT(52.0, 52.5, { id: 'topdown', room: 'hall', dawn: 1, pal: 0, hold: 2, actors: [C], up: V(0, 0, 1), world: {}, rays: .4,
    cam: () => ({ pos: V(0, 2.9, 20.0), tgt: V(0, 0, 20.0), fov: 44, roll: 0 }),
    fx: (R, sc, ta, t) => {
      sc.add(9e5, (ctx) => { const q = RS.cam.poly([[-3.4, .004, 16], [-1.9, .004, 16], [-.5, .004, 24], [-2.4, .004, 24]]); if (q) fillFlat(ctx, q, css(PAL.c.floorShade, .5)); });
      for (const b of blocks) { // hard cast shadow (sun low from the left) then the block
        const R = mRY(b.yaw), pts = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = m3v(R, [sx * b.h[0], 0, sz * b.h[2]]), g = [b.c[0] + w[0], .004, b.c[2] + w[2]]; pts.push(g, [g[0] + b.h[1] * 3.2, .004, g[2] - b.h[1] * 1.5]); }
        const sp = pts.map((p) => RS.cam.project(p)).filter(Boolean).map((q) => [q[0], q[1]]); if (sp.length > 3) sc.add(8.5e5, (ctx) => fillFlat(ctx, hull2(sp), css(PAL.c.floorShade, .55)));
        const z = RS.cam.depth(b.c); sc.add(z, (ctx, zz) => cuboid(ctx, b.c, b.h, R, debrisShade, 2.0)); }
      fgOnTop(sc, (ctx) => { // A's hair mass looming at the bottom-right corner (out-of-focus foreground, like the reference)
        const r = RNG(52), n = 15; ctx.save(); ctx.translate(0, 0);
        for (let i = 0; i < n; i++) { const x0 = W * (.6 + i * .029) + r.sym(8), h = 150 + r() * 120 + Math.sin(i * 1.7) * 30, w0 = 40 + r() * 36, lean = -26 + i * 3.4 + r.sym(14), sw = Math.sin(t * 1.2 + i) * 4;
          const g = ctx.createLinearGradient(0, H - h, 0, H + 10); g.addColorStop(0, '#9A6A48'); g.addColorStop(.45, '#6E4630'); g.addColorStop(1, '#3E261C');
          ctx.beginPath(); ctx.moveTo(x0 - w0 * .5, H + 14); ctx.quadraticCurveTo(x0 - w0 * .35 + lean * .3, H - h * .55, x0 + lean + sw, H - h); ctx.quadraticCurveTo(x0 + w0 * .45 + lean * .4, H - h * .5, x0 + w0 * .55, H + 14); ctx.closePath(); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#1E120E'; ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x0 - w0 * .1, H + 6); ctx.quadraticCurveTo(x0 + lean * .25, H - h * .5, x0 + lean * .9 + sw, H - h * .86); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(226,170,120,.55)'; ctx.stroke(); }
        ctx.restore(); });
      fgOnTop(sc, (ctx) => { for (let k = 0; k < 2; k++) { const pts = []; for (let i = 0; i < 14; i++) { const u = i / 13; pts.push([-2.0 + u * 4.0 + Math.sin(u * 5 + k * 2 + t * 2) * .3, .05 + Math.sin(u * 3 + k) * .03, 19.4 + k * .7 + Math.sin(u * 4 + k * 1.7 + t) * .4]); } thread(ctx, pts, { w: .22, a: .5, t, seed: k, jit: 0 }); } });
    }, post: warmPost });
}
