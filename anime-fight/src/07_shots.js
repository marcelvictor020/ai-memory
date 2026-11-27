// Timeline / shot system. shots[] = {t0,t1,pal,cam,actors,fx,post}. Every frame is a pure function of t.
const SHOTS = [];
const HITSTOPS = [];  // [t, frames]  freeze animation time for N frames (2-4) on big hits
const SHAKES = [];    // [t, amp(px), decay, hz]
const hitstop = (t, frames = 3) => HITSTOPS.push([t, frames]);
const shake = (t, amp = 14, decay = 9, hz = 22) => SHAKES.push([t, amp, decay, hz]);
const D2R = DEG;
const V = (x, y, z) => [x, y, z];

// camera track: keys [{t,pos,tgt,fov,roll,e}] -> (t) => {pos,tgt,fov,roll}
function camTrack(keys) {
  return (t) => {
    let i = 0; while (i < keys.length - 1 && t >= keys[i + 1].t) i++;
    const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
    let u = b.t > a.t ? clamp((t - a.t) / (b.t - a.t)) : 1; u = (EASES[b.e || 'io'] || ease.io2)(u);
    return { pos: vlerp(a.pos, b.pos, u), tgt: vlerp(a.tgt, b.tgt, u), fov: lerp(a.fov || 50, b.fov || 50, u), roll: lerp(a.roll || 0, b.roll || 0, u) };
  };
}
const CAM = (pos, tgt, fov = 50, roll = 0) => ({ t: 0, pos, tgt, fov, roll });
// handheld wobble applied on top of a camera result
function handheld(c, t, amp = .03, rollAmp = .5, seed = 1, hz = 3) {
  const n = (k) => fbm1(t * hz + k * 13.7, seed * 31 + k, 2);
  return { pos: vadd(c.pos, [n(1) * amp, n(2) * amp, n(3) * amp]), tgt: vadd(c.tgt, [n(4) * amp * 2, n(5) * amp * 2, n(6) * amp * 2]), fov: c.fov, roll: c.roll + n(7) * rollAmp };
}
function shakeAt(t) {
  let sx = 0, sy = 0, sr = 0;
  for (const [t0, amp, dec, hz] of SHAKES) { const a = t - t0; if (a < 0 || a > 1.6) continue; const f = Math.exp(-a * dec) * amp; sx += Math.sin(a * hz * TAU + t0 * 9.1) * f; sy += Math.cos(a * hz * 1.31 * TAU + t0 * 4.7) * f * .8; sr += Math.sin(a * hz * .7 * TAU) * f * .02; }
  return [sx, sy, sr];
}
function animTime(t, hold = 2) {
  let ta = t; for (const [t0, fr] of HITSTOPS) if (t >= t0 && t < t0 + fr / FPS) ta = Math.min(ta, t0);
  return Math.floor(ta * FPS / hold + 1e-6) * hold / FPS;
}

function SHOT(t0, t1, d) {
  d.t0 = t0; d.t1 = t1; d.id = d.id || ('s' + t0.toFixed(1));
  d.render = (R) => { try { renderShot(d, R); } catch (e) { if (!d._err) { d._err = 1; console.error('shot ' + d.id + ': ' + (e.stack || e)); } R.bg.setTransform(1, 0, 0, 1, 0, 0); R.fg.setTransform(1, 0, 0, 1, 0, 0); } }; SHOTS.push(d); return d;
}
function renderShot(d, R) {
  const { t, bg, fg, cam, post } = R; const dur = d.t1 - d.t0, u = clamp((t - d.t0) / dur), lt = t - d.t0;
  setPalette(typeof d.pal === 'function' ? d.pal(t, u) : d.pal || 0, d.dawn || 0);
  RS.t = t; RS.lights = []; RS.keyL2 = d.keyL2 || null; RS.sunDir = d.sun ? vnorm(d.sun) : SUN.dir; RS.fog = d.fog === undefined ? .013 : d.fog; RS.rays = d.rays === undefined ? 1 : d.rays; RS.dust = d.dust === undefined ? 1 : d.dust;
  const ta = animTime(t, d.hold || 2);
  let c = d.cam(t, u, lt);
  if (d._still === undefined) { // locked-off shots get a slow motivated push-in + breathing roll so no 3D shot is ever dead static (drift:false opts out)
    d._still = false; if (d.drift !== false && d.world !== false) { try { const a = d.cam(d.t0 + .001, 0, 0), b = d.cam(d.t1 - .001, 1, dur); d._still = vlen(vsub(a.pos, b.pos)) < .15 && vlen(vsub(a.tgt, b.tgt)) < .15 && Math.abs((a.fov || 0) - (b.fov || 0)) < 1.5; } catch (e) { d._still = false; } } }
  if (d._still) { const k = (d.drift === undefined ? .05 * clamp(dur / 1.2, .35, 1) : d.drift) * ease.io2(u); c = Object.assign({}, c, { pos: vlerp(c.pos, c.tgt, k), roll: (c.roll || 0) + Math.sin((t - d.t0) * 1.1 + d.t0) * .5 * (1 - k) }); }
  if (d.hand) c = handheld(c, t, d.hand[0], d.hand[1], d.hand[2] || 1, d.hand[3] || 3);
  const sh = shakeAt(t); c = { pos: vadd(c.pos, [sh[0] * .004, sh[1] * .004, 0]), tgt: c.tgt, fov: c.fov, roll: c.roll + sh[2] * 20 };
  cam.look(c.pos, c.tgt, c.fov, c.roll, c.up || d.up || null);
  const sc = new Scene(cam, bg, fg); RS.cam = cam; RS.scene = sc;
  Object.assign(post, { shake: [sh[0], sh[1]] });
  if (d.pre) d.pre(R, sc, ta, t);
  if (d.world !== false) { queueWorld(sc, Object.assign({ room: d.room || 'hall' }, d.world || {})); queueParts(sc, t, d.parts || {}); }
  if (d.split) sc.split = typeof d.split === 'function' ? d.split(t, u) : d.split;
  if (d.actors) for (const a of d.actors) if (!a.hide || !a.hide(t)) queueActor(sc, a.actor || a, a.time !== undefined ? a.time : ta, a.opts || {});
  if (d.fx) d.fx(R, sc, ta, t, u, lt);
  if (d.leaves) sc.add(.004, (ctx) => leafStorm(ctx, t, d.leaves, d.leafLayer || .8, d.leafDir || [1, .22]));   // wind-blown maple / ginkgo leaves drifting through the hall (Act 1)
  if (d.solo) { d.solo(R, sc, ta, t, u, lt); }
  sc.flush();
  if (d.over) d.over(R, bg, fg, ta, t, u, lt);   // screen-space overlays drawn after everything (inside fg)
  if (d.post) d.post(post, t, u, lt);
}

// ---- authoring DSL ----
// ACT('A', t0, t1, [[pose, x, z, yawDeg, {y, pitch, roll, mod, e, t, grab}], ...])  keys spread evenly across [t0,t1]
function ACT(id, t0, t1, keys) {
  const ks = keys.map((k, i) => {
    const [pose, x, z, yaw, o = {}] = k; const t = o.t !== undefined ? o.t : lerp(t0, t1, keys.length > 1 ? i / (keys.length - 1) : 0);
    const base = typeof pose === 'string' ? POSES[pose] : pose; if (!base) throw new Error('unknown pose ' + pose);
    return K(t, o.mod ? P(o.mod, base) : base, { pos: [x, o.y || 0, z], yaw, pitch: o.pitch, roll: o.roll, e: o.e || 'io', grab: o.grab });
  });
  return new Actor(id, SPEC[id], ks);
}
const camP = (px, py, pz, tx, ty, tz, fov = 50, roll = 0) => ({ pos: [px, py, pz], tgt: [tx, ty, tz], fov, roll });
// static or two-key camera from arrays [px,py,pz,tx,ty,tz,fov,roll]
function CAMS(...a) { const ks = a.map((c, i) => ({ t: i, pos: [c[0], c[1], c[2]], tgt: [c[3], c[4], c[5]], fov: c[6] || 50, roll: c[7] || 0, e: c[8] || 'io' })); return (t, u) => camTrack(ks.map((k, i) => ({ ...k, t: i / Math.max(1, ks.length - 1) })))(u); }
