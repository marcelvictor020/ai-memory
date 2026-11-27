// Rig: jointed skeleton (hips, spine, neck, head, shoulders, elbows, wrists, knees, ankles) solved with FK + 2-bone IK,
// a pose library, keyframed actors (ease with anticipation / snap / overshoot) and delay-line secondary motion hooks.
const R2D = DEG;
const POSE_BASE = {
  hip: [0, .95, 0], pel: [0, 0, 0], sp: [0, 0, 0], hd: [0, 0, 0],
  hL: [-.03, -.54, .02], hR: [.03, -.54, .02], eL: [-.5, -.3, -.8], eR: [.5, -.3, -.8],
  fL: [-.12, .08, 0], fR: [.12, .08, 0], kL: [-.1, 0, 1], kR: [.1, 0, 1], fpL: 0, fpR: 0, fyL: -.12, fyR: .12,
  gL: .45, gR: .45, rL: 0, rR: 0,
  eyeGlow: 0, eyeO: 1, brw: 0, mth: 0, grin: 0, smile: 0, gx: 0, gy: 0, squint: 0, tear: 0, sweat: 0, blood: 0, hatch: 0, smirk: 0, hsL: -1, hsR: -1,
};
const POSES = {};
function P(over = {}, base = POSE_BASE) {
  const o = {}; for (const k in base) o[k] = Array.isArray(base[k]) ? base[k].slice() : base[k];
  for (const k in over) { let v = over[k]; if (Array.isArray(v) && (k === 'pel' || k === 'sp' || k === 'hd')) v = v.map((d) => d * R2D); else if (['fpL', 'fpR', 'fyL', 'fyR', 'rL', 'rR'].includes(k)) v = v * R2D; o[k] = Array.isArray(v) ? v.slice() : v; }
  return o;
}
function defPose(name, over, base = 'stand') { POSES[name] = P(over, base === 'stand' && !POSES.stand ? POSE_BASE : POSES[base] || POSE_BASE); return POSES[name]; }
const mirrorPose = (p) => {
  const q = {}; for (const k in p) q[k] = Array.isArray(p[k]) ? p[k].slice() : p[k];
  const sw = (a, b, f) => { const x = p[a], y = p[b]; q[a] = f(y); q[b] = f(x); };
  const mx = (v) => [-v[0], v[1], v[2]]; sw('hL', 'hR', mx); sw('eL', 'eR', mx); sw('fL', 'fR', mx); sw('kL', 'kR', mx);
  sw('fpL', 'fpR', (v) => v); sw('fyL', 'fyR', (v) => -v); sw('gL', 'gR', (v) => v); sw('rL', 'rR', (v) => -v); sw('hsL', 'hsR', (v) => v); q.smirk = -p.smirk;
  q.hip = [-p.hip[0], p.hip[1], p.hip[2]];
  q.pel = [-p.pel[0], p.pel[1], -p.pel[2]]; q.sp = [-p.sp[0], p.sp[1], -p.sp[2]]; q.hd = [-p.hd[0], p.hd[1], -p.hd[2]]; q.gx = -p.gx;
  return q;
};

// ---- library (degrees for pel/sp/hd; hand targets relative to shoulder in chest frame; feet relative to root) ----
defPose('stand', {});
defPose('relax', { hip: [0, .94, 0], sp: [0, 4, 0], hd: [0, 6, 0], hL: [-.05, -.52, .06], hR: [.05, -.52, .06], gL: .3, gR: .3 });
defPose('guard', { hip: [0, .86, .02], pel: [-18, 4, 0], sp: [12, 6, 0], hd: [10, 4, 0], hL: [.02, -.16, .30], hR: [.1, -.02, .42], eL: [-.4, -1, -.3], eR: [.3, -1, -.2], fL: [-.17, .08, -.26], fR: [.14, .08, .28], kL: [-.2, 0, 1], kR: [.15, 0, 1], fyL: .5, fyR: .05, gL: 0, gR: 0 });
defPose('guardHi', { hip: [0, .88, 0], pel: [-14, 3, 0], sp: [10, 8, 0], hd: [8, 6, 0], hL: [.08, .04, .28], hR: [.06, .06, .34], eL: [-.5, -1, -.2], eR: [.4, -1, -.2], fL: [-.16, .08, -.22], fR: [.14, .08, .24], gL: 0, gR: 0, fyL: .4 });
defPose('claw', { hip: [0, .9, 0], pel: [-10, 2, 0], sp: [6, 6, 0], hd: [0, 6, 0], hL: [-.12, .02, .34], hR: [.16, .1, .4], eL: [-.8, -.6, -.2], eR: [.8, -.5, -.2], gL: 1, gR: 1, rL: 30, rR: -30, fL: [-.17, .08, -.15], fR: [.15, .08, .2] });
defPose('punchR', { hip: [0, .84, .12], pel: [-26, 6, 0], sp: [-30, 14, 0], hd: [20, 6, 0], hL: [-.02, -.2, .26], hR: [0, -.02, .64], eL: [-.4, -1, -.3], eR: [.2, -1, -.1], fL: [-.2, .08, -.34], fR: [.14, .08, .38], kL: [-.2, 0, 1], kR: [.1, 0, 1], fyL: .6, gL: 0, gR: 0 });
defPose('punchRwind', { hip: [0, .86, -.05], pel: [22, 4, 0], sp: [26, 10, 0], hd: [-14, 4, 0], hL: [.05, -.04, .36], hR: [.16, -.28, -.1], eL: [-.4, -1, -.1], eR: [.6, -.6, -1], fL: [-.17, .08, -.2], fR: [.15, .08, .2], gL: 0, gR: 0 });
defPose('hookR', { hip: [0, .84, .06], pel: [-34, 4, 0], sp: [-40, 10, 0], hd: [26, 4, 0], hL: [.02, -.16, .3], hR: [.2, .02, .46], eL: [-.4, -1, -.3], eR: [.4, .2, -.9], fL: [-.2, .08, -.3], fR: [.15, .08, .3], gL: 0, gR: 0, rR: 70 });
defPose('kickHi', { hip: [0, .9, 0], pel: [-30, -30, 0], sp: [8, 18, 0], hd: [0, 4, 0], hL: [-.15, -.1, .3], hR: [.2, .1, .2], eL: [-.8, -.5, -.3], eR: [.6, -.4, -.5], fL: [-.1, .08, -.05], fR: [.1, .95, .62], kL: [-.1, 0, 1], kR: [0, .4, 1], fpR: -50, gL: .3, gR: .3 });
defPose('kickLow', { hip: [0, .72, -.05], pel: [-12, 20, 6], sp: [6, -10, 0], hd: [0, 6, 0], hL: [-.3, -.2, .1], hR: [.3, -.1, .2], fL: [-.12, .08, -.2], fR: [.15, .08, .75], kL: [-.1, .2, 1], kR: [.1, .1, 1], gL: .3, gR: .3 });
defPose('crouch', { hip: [0, .6, 0], pel: [-14, 18, 0], sp: [0, 22, 0], hd: [0, -10, 0], hL: [-.1, -.3, .3], hR: [.1, -.3, .3], eL: [-.8, -.6, -.2], eR: [.8, -.6, -.2], fL: [-.2, .08, -.05], fR: [.2, .08, .15], kL: [-.3, .1, 1], kR: [.3, .1, 1], gL: .3, gR: .3 });
defPose('duck', { hip: [0, .56, .06], pel: [-8, 34, 0], sp: [4, 36, 0], hd: [0, -26, 0], hL: [-.1, -.26, .3], hR: [.1, -.26, .35], eL: [-.8, -.7, -.1], eR: [.8, -.7, -.1], fL: [-.22, .08, -.08], fR: [.2, .08, .2], kL: [-.3, .2, 1], kR: [.3, .2, 1], gL: .2, gR: .2 });
defPose('block', { hip: [0, .86, 0], pel: [-12, 6, 0], sp: [4, 12, 0], hd: [0, 10, 0], hL: [.12, .14, .3], hR: [.16, .1, .34], eL: [-.3, .4, -.8], eR: [.3, .4, -.8], fL: [-.17, .08, -.2], fR: [.15, .08, .22], gL: 1, gR: 1, rL: 40, rR: -40 });
defPose('lunge', { hip: [0, .66, .22], pel: [-22, 20, 0], sp: [-14, 24, 0], hd: [6, 12, 0], hL: [-.2, -.1, .1], hR: [.05, -.04, .6], eL: [-.8, -.6, -.4], eR: [.3, -.9, -.2], fL: [-.2, .08, -.55], fR: [.15, .08, .55], kL: [-.1, .1, 1], kR: [.1, 0, 1], gR: 1, gL: .2 });
defPose('fly', { hip: [0, .9, 0], pel: [0, 14, 0], sp: [0, 16, 0], hd: [0, -8, 0], hL: [-.3, .15, -.35], hR: [.3, .12, -.3], eL: [-.8, -.2, -.8], eR: [.8, -.2, -.8], fL: [-.1, .35, -.5], fR: [.12, .12, -.62], kL: [-.1, 0, 1], kR: [.1, .2, 1], fpL: 30, fpR: 40, gL: .6, gR: .6 });
defPose('leap', { hip: [0, .9, 0], pel: [-14, 18, 0], sp: [-8, 22, 0], hd: [0, 8, 0], hL: [-.2, .35, .15], hR: [.26, -.1, .5], eL: [-.8, -.3, -.5], eR: [.6, -.6, -.5], fL: [-.12, .5, -.2], fR: [.14, .22, .42], kL: [-.1, .1, 1], kR: [.1, 0, 1], fpL: 40, fpR: -20, gL: .5, gR: .3 });
defPose('bound', { hip: [0, .9, 0], pel: [-18, 14, 0], sp: [-10, 16, 0], hd: [10, 12, 0], hL: [-.2, -.18, -.4], hR: [.22, .06, .52], eL: [-.8, -.5, -.8], eR: [.6, -.5, -.3], fL: [-.12, .66, -.52], fR: [.14, .22, .52], kL: [-.1, .2, 1], kR: [.1, 0, 1], fpL: 55, fpR: -18, gL: .35, gR: .5 });
defPose('tumble', { hip: [0, .7, 0], pel: [0, 40, 10], sp: [10, 42, 0], hd: [0, 26, 0], hL: [-.25, -.2, .3], hR: [.25, -.2, .3], eL: [-.8, -.4, -.4], eR: [.8, -.4, -.4], fL: [-.12, .4, .25], fR: [.12, .46, .28], kL: [-.1, .3, 1], kR: [.1, .3, 1], fpL: 40, fpR: 40, gL: .4, gR: .4 });
defPose('flail', { hip: [0, .85, 0], pel: [0, 18, 8], sp: [-10, 8, 10], hd: [0, -14, 0], hL: [-.2, .45, .2], hR: [.28, .4, -.2], eL: [-.8, 0, -.5], eR: [.8, 0, -.5], fL: [-.16, .3, -.3], fR: [.14, .18, .4], kL: [-.2, 0, 1], kR: [.2, 0, 1], gL: 1, gR: 1, rL: 30, rR: -30, eyeO: 1.15, mth: .6 });
defPose('prone', { hip: [0, .17, 0], pel: [0, 0, 0], sp: [0, -4, 0], hd: [20, -26, 0], hL: [-.3, -.1, .35], hR: [.3, -.1, .35], eL: [-.8, -.5, -.3], eR: [.8, -.5, -.3], fL: [-.12, .1, -.1], fR: [.12, .1, .1], gL: .3, gR: .3 });
defPose('kneel', { hip: [0, .46, 0], pel: [0, 10, 0], sp: [0, 24, 0], hd: [0, 14, 0], hL: [-.12, -.46, .22], hR: [.1, -.46, .2], eL: [-.6, -.3, -.6], eR: [.6, -.3, -.6], fL: [-.14, .08, -.3], fR: [.14, .08, .22], kL: [-.1, 0, 1], kR: [.1, 0, 1], gL: .3, gR: .3 });
defPose('getup', { hip: [0, .62, 0], pel: [-10, 16, 0], sp: [4, 28, 0], hd: [0, 6, 0], hL: [-.14, -.36, .28], hR: [.12, -.4, .22], eL: [-.7, -.4, -.5], eR: [.7, -.4, -.5], fL: [-.2, .08, -.3], fR: [.16, .08, .22], kL: [-.2, .1, 1], kR: [.2, .1, 1], gL: .3, gR: .3 });
defPose('fingerGun', { hip: [0, .9, 0], pel: [-22, 2, 0], sp: [-14, 4, 0], hd: [8, 4, 0], hL: [-.1, -.5, .12], hR: [.04, .02, .6], eL: [-.4, -.6, -.6], eR: [.2, -1, -.1], fL: [-.16, .08, -.1], fR: [.14, .08, .2], gL: .25, gR: .0, rR: 0 });
defPose('reach', { hip: [0, .9, 0], pel: [-6, 6, 0], sp: [-6, 8, 0], hd: [0, 4, 0], hL: [-.04, .04, .6], hR: [.04, .04, .6], eL: [-.3, -1, -.1], eR: [.3, -1, -.1], gL: .85, gR: .85 });
defPose('armsUp', { hip: [0, .78, 0], pel: [0, 4, 0], sp: [0, -6, 0], hd: [0, -8, 0], hL: [-.2, .56, .1], hR: [.2, .56, .1], eL: [-.8, 0, -.4], eR: [.8, 0, -.4], fL: [-.16, .08, -.04], fR: [.16, .08, .04], kL: [-.3, 0, 1], kR: [.3, 0, 1], gL: 1, gR: 1, grin: 1 });
defPose('slash', { hip: [0, .74, .05], pel: [-30, 16, 0], sp: [-34, 20, 0], hd: [0, 8, 0], hL: [-.35, .2, .35], hR: [.4, -.1, .5], eL: [-.9, 0, -.3], eR: [.8, -.4, -.3], fL: [-.22, .08, -.28], fR: [.2, .08, .32], kL: [-.2, 0, 1], kR: [.25, 0, 1], gL: 1, gR: 1 });
defPose('spin', { hip: [0, .62, 0], pel: [0, 24, 0], sp: [30, 28, 0], hd: [0, 12, 0], hL: [-.5, -.1, .15], hR: [.5, -.1, .1], eL: [-1, 0, 0], eR: [1, 0, 0], fL: [-.28, .08, -.1], fR: [.28, .08, .1], kL: [-.3, .1, 1], kR: [.3, .1, 1], gL: 1, gR: 1 });
defPose('slide', { hip: [0, .42, 0], pel: [20, 10, 0], sp: [-10, 4, 0], hd: [0, 4, 0], hL: [-.2, -.2, .4], hR: [.2, .1, -.4], eL: [-.6, -.5, -.3], eR: [.6, -.5, -.3], fL: [-.12, .08, .62], fR: [.14, .2, .9], kL: [-.1, .2, 1], kR: [.1, .2, 1], fpL: -10, fpR: -30, gL: .5, gR: .5 });
defPose('grab', { hip: [0, .82, .04], pel: [-10, 8, 0], sp: [6, 12, 0], hd: [0, 6, 0], hL: [-.02, -.04, .44], hR: [.02, -.04, .44], eL: [-.5, -.9, -.2], eR: [.5, -.9, -.2], fL: [-.17, .08, -.18], fR: [.15, .08, .26], gL: .8, gR: .8 });
defPose('flinch', { hip: [0, .84, -.08], pel: [14, -6, 0], sp: [-14, -16, 4], hd: [-8, -8, 0], hL: [-.14, .06, .3], hR: [.12, .04, .26], eL: [-.6, .2, -.6], eR: [.6, .2, -.6], fL: [-.17, .08, -.15], fR: [.15, .08, .1], gL: .8, gR: .8, eyeO: 1.1 });

// ---- skeleton ----
function ik2(root, tgt, l1, l2, pole) {
  const d = vsub(tgt, root); const dist = vlen(d) || 1e-6; const dir = vmul(d, 1 / dist);
  const dc = clamp(dist, Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-3);
  const a = (l1 * l1 - l2 * l2 + dc * dc) / (2 * dc), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let pv = vsub(pole, vmul(dir, vdot(pole, dir))); if (vlen(pv) < 1e-4) pv = [0, 1, 0]; pv = vnorm(pv);
  return { mid: vadd(vmad(root, dir, a), vmul(pv, h)), end: vmad(root, dir, dc) };
}
function solveSkel(spec, st) {
  const S = spec.scale, p = st.pose, hipL = vmul(p.hip, S);
  const Rb = mEuler(st.yaw || 0, st.pitch || 0, st.roll || 0);
  const pos = st.pos;
  const W_ = (l) => { const r = vsub(l, hipL); const w = m3v(Rb, r); return [pos[0] + hipL[0] + w[0], pos[1] + hipL[1] + w[1], pos[2] + hipL[2] + w[2]]; };
  const Rp = mEuler(p.pel[0], p.pel[1], p.pel[2]), Rc = m3mul(Rp, mEuler(p.sp[0], p.sp[1], p.sp[2])), Rh = m3mul(Rc, mEuler(p.hd[0], p.hd[1], p.hd[2]));
  const Rpw = m3mul(Rb, Rp), Rcw = m3mul(Rb, Rc), Rhw = m3mul(Rb, Rh);
  const pelvis = W_(hipL);
  const waist = vadd(pelvis, m3v(Rpw, [0, .10 * S * spec.torso, 0]));
  const chest = vadd(waist, m3v(Rcw, [0, .22 * S * spec.torso, 0]));
  const shLine = vadd(chest, m3v(Rcw, [0, .14 * S * spec.torso, 0]));
  const shL = vadd(shLine, m3v(Rcw, [-.19 * S * spec.sw, -.01 * S, 0])), shR = vadd(shLine, m3v(Rcw, [.19 * S * spec.sw, -.01 * S, 0]));
  const neck = vadd(shLine, m3v(Rcw, [0, .03 * S, 0]));
  const head = vadd(neck, m3v(Rhw, [0, .168 * S * spec.neck, .012 * S]));
  // arms
  const tL = st.grab && st.grab.L ? st.grab.L : vadd(shL, m3v(Rcw, vmul(p.hL, S))), tR = st.grab && st.grab.R ? st.grab.R : vadd(shR, m3v(Rcw, vmul(p.hR, S)));
  const aL = ik2(shL, tL, spec.ua * S, spec.fa * S, m3v(Rcw, p.eL)), aR = ik2(shR, tR, spec.ua * S, spec.fa * S, m3v(Rcw, p.eR));
  // legs
  const hipJL = vadd(pelvis, m3v(Rpw, [-.095 * S * spec.hw, -.04 * S, 0])), hipJR = vadd(pelvis, m3v(Rpw, [.095 * S * spec.hw, -.04 * S, 0]));
  const anL0 = W_(vmul(p.fL, S)), anR0 = W_(vmul(p.fR, S));
  const lL = ik2(hipJL, st.plantL || anL0, spec.th * S, spec.sh * S, m3v(Rpw, p.kL)), lR = ik2(hipJR, st.plantR || anR0, spec.th * S, spec.sh * S, m3v(Rpw, p.kR));
  const foot = (an, fy, fp) => { const Rf = m3mul(Rpw, m3mul(mRY(fy), mRX(fp))); const f = m3v(Rf, [0, 0, 1]), u = m3v(Rf, [0, 1, 0]); return { fwd: f, up: u, heel: vadd(vmad(an, f, -.075 * S), vmul(u, -.03 * S)), toe: vadd(vmad(an, f, .175 * S), vmul(u, -.065 * S)), ball: vadd(vmad(an, f, .11 * S), vmul(u, -.072 * S)) }; };
  const handFrame = (el, wr, side, roll) => {
    const dir = vnorm(vsub(wr, el)); const ref = m3v(Rcw, [-side, 0, 0]); let n0 = vsub(ref, vmul(dir, vdot(ref, dir))); n0 = vlen(n0) < 1e-3 ? [0, 1, 0] : vnorm(n0);
    const n = m3v(mAxis(dir, roll * side), n0); const s = vcross(dir, n);
    return { dir, n, thumb: vmul(s, -side) };
  };
  return {
    spec, st, S, pos, Rb, Rpw, Rcw, Rhw, pelvis, waist, chest, shLine, shL, shR, neck, head,
    elL: aL.mid, wrL: aL.end, elR: aR.mid, wrR: aR.end, hipJL, hipJR, knL: lL.mid, anL: lL.end, knR: lR.mid, anR: lR.end,
    footL: foot(lL.end, p.fyL, p.fpL), footR: foot(lR.end, p.fyR, p.fpR),
    handL: handFrame(aL.mid, aL.end, -1, p.rL), handR: handFrame(aR.mid, aR.end, 1, p.rR), pose: p,
  };
}

// ---- actors: keyed tracks with eased interpolation ----
const EASES = { lin: ease.lin, io: ease.io2, io3: ease.io3, out: ease.out3, out4: ease.out4, in: ease.in3, snap: (t) => ease.snap(t), snapS: (t) => ease.snap(t, .18, .16), back: ease.outBack, pop: (t) => ease.outBack(t, 2.4), spring: (t) => ease.spring(t, 11, 6) };
const lerpArr = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
function lerpPose(a, b, u) { const o = {}; for (const k in a) o[k] = Array.isArray(a[k]) ? lerpArr(a[k], b[k], u) : a[k] + (b[k] - a[k]) * u; return o; }
function K(t, pose, o = {}) { return { t, pose: typeof pose === 'string' ? POSES[pose] : pose, pos: o.pos || null, yaw: o.yaw, pitch: o.pitch || 0, roll: o.roll || 0, e: o.e || 'io', grab: o.grab || null, mod: o.mod || null }; }
// idle life: breathing, weight shift with counter-rotating shoulders, slow head drift and the odd blink - tiny and continuous so held poses never freeze into a mannequin
function lifeLayer(pose, t, id) {
  const ph = id === 'A' ? 0 : id === 'B' ? 1.7 : 3.1, s1 = Math.sin(t * 2.3 + ph), s2 = Math.sin(t * 1.3 + ph * 1.7), s3 = Math.sin(t * .8 + ph * 2.3);
  const sp = pose.sp.slice(), pel = pose.pel.slice(), hd = pose.hd.slice();
  sp[0] += s1 * .016; pel[2] += s2 * .04; sp[2] -= s2 * .03; hd[2] += s3 * .045; hd[1] += s3 * .05; hd[0] += s1 * .012;
  const bt = ((t * .27 + ph * .13) % 1 + 1) % 1, eo = pose.eyeO; let eyeO = eo; if (bt < .035 && eo > .5 && eo < 1.15) eyeO = eo * (bt < .0175 ? .12 : .5);
  return Object.assign({}, pose, { sp, pel, hd, eyeO });
}
class Actor {
  constructor(id, spec, keys) { this.id = id; this.spec = spec; this.keys = keys.slice().sort((a, b) => a.t - b.t); this._c = new Map(); }
  state(t) {
    const ks = this.keys; let i = 0; while (i < ks.length - 1 && t >= ks[i + 1].t) i++;
    const a = ks[i], b = ks[Math.min(i + 1, ks.length - 1)];
    let u = b.t > a.t ? clamp((t - a.t) / (b.t - a.t)) : 1; const fn = EASES[b.e] || ease.io2; u = t <= a.t ? 0 : fn(u);
    const L3 = (x, y) => (x && y ? vlerp(x, y, u) : x || y);
    const pose = lifeLayer(lerpPose(a.pose, b.pose, u), t, this.id);
    const st = { pos: L3(a.pos, b.pos) || [0, 0, 0], yaw: lerp(a.yaw || 0, b.yaw === undefined ? a.yaw || 0 : b.yaw, u) * DEG, pitch: lerp(a.pitch, b.pitch, u) * DEG, roll: lerp(a.roll, b.roll, u) * DEG, pose };
    if (a.grab || b.grab) { const ga = a.grab || b.grab, gb = b.grab || a.grab; st.grab = {}; for (const s of ['L', 'R']) { const x = ga[s] && ga[s](t), y = gb[s] && gb[s](t); if (x || y) st.grab[s] = x && y ? vlerp(x, y, u) : x || y; } }
    return st;
  }
  skel(t) { const k = Math.round(t * 240); let s = this._c.get(k); if (!s) { s = solveSkel(this.spec, this.state(k / 240)); s.t = k / 240; if (this._c.size > 600) this._c.clear(); this._c.set(k, s); } return s; }
}

// ---- character specs (model sheets reused every shot) ----
const SPEC = {
  A: { id: 'A', scale: 1.0, torso: 1, sw: 1, hw: 1, ua: .30, fa: .27, th: .45, sh: .45, neck: 1, headS: 1.1, gender: 'm' },
  B: { id: 'B', scale: 1.04, torso: 1.02, sw: .92, hw: .9, ua: .32, fa: .29, th: .49, sh: .48, neck: 1.1, headS: 1.06, gender: 'm' },
  C: { id: 'C', scale: .8, torso: .92, sw: 1.15, hw: 1.1, ua: .28, fa: .24, th: .3, sh: .3, neck: .55, headS: 1.6, gender: 'x' },
};

// ---- expression presets (merge with P(): P(EXPR.rage, pose)) ----
const EXPR = {
  calm: { eyeO: .86, brw: .05, mth: 0, grin: 0, smile: 0, smirk: 0, squint: 0 },
  smirk: { eyeO: .66, brw: -.3, mth: 0, grin: .18, smile: .4, smirk: .85, squint: .2, gx: .5 },
  rage: { eyeO: .8, brw: -1, squint: .7, mth: .22, grin: .62, smile: -1.4, hatch: .8 },
  scream: { eyeO: .32, brw: -.75, mth: 1, grin: .25, squint: .3, hatch: .55 },
  shock: { eyeO: 1.3, brw: .75, mth: .42, squint: 0, sweat: .8 },
  cry: { eyeO: .1, brw: .85, mth: .75, tear: 1, hatch: .3, grin: 0 },
};
const HANDS = { fist: 0, relaxed: 1, open: 2, claw: 3, point: 4, knife: 5 };
