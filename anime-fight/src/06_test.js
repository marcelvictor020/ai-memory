// Dev test cards (not part of the film). ?test=face:A:rage | expr:A | hand:A:fist | body:A:guard | poses:A | faces:A
function testBG(bg, kind = 'warm') {
  const g = bg.createLinearGradient(0, 0, 0, H);
  if (kind === 'red') { g.addColorStop(0, '#6A1218'); g.addColorStop(1, '#2A070C'); } else if (kind === 'dark') { g.addColorStop(0, '#16181F'); g.addColorStop(1, '#07080C'); } else { g.addColorStop(0, css(PAL.c.wallFar)); g.addColorStop(.6, css(PAL.c.haze)); g.addColorStop(1, css(PAL.c.floorLit)); }
  bg.fillStyle = g; bg.fillRect(0, 0, W, H);
}
function headCam(act, dist, yawOff, fov, up = 0, roll = 0) { const sk = act.skel(.1), h = sk.head, a = (180 + yawOff) * DEG; /* camera orbits the head; yaw 180 = actor faces -z */ return { pos: vadd(h, [Math.sin(a - Math.PI) * dist, up, -Math.cos(a - Math.PI) * dist * -1 * -1]), tgt: h, fov, roll }; }
function testCard(kind, bg, fg, cam) {
  const [mode, who = 'A', arg = ''] = kind.split(':'); const spec = SPEC[who], sc = new Scene(cam, bg, bg); RS.keyL2 = [.82, -.5];
  testBG(bg, arg === 'rage' || arg === 'scream' ? 'red' : arg === 'cry' || arg === 'shock' ? 'dark' : 'warm');
  const stand = POSES.stand;
  if (mode === 'face') {
    const pose = P(Object.assign({}, EXPR[arg || 'calm'], { hd: [-16, 4, -6] }), stand), act = new Actor(who, spec, [K(0, pose, { pos: [0, 0, 0], yaw: 180 })]), h = act.skel(.1).head;
    const yo = (parseFloat(Q.get('yaw') || '24')) * DEG; cam.look(vadd(h, [Math.sin(yo) * .66, .015, -Math.cos(yo) * .66]), vadd(h, [0, .004, 0]), 25, parseFloat(Q.get('roll') || '-5'));
    queueActor(sc, act, .1, { smear: false, shadow: false, hatch: arg === 'rage' || arg === 'scream' ? .8 : .35, cry: arg === 'cry' ? 1 : 0, blood: arg === 'rage' ? 0 : 0 });
  } else if (mode === 'expr') {
    const names = ['calm', 'smirk', 'rage', 'scream', 'shock', 'cry']; cam.look([0, 0, -2.6], [0, 0, 0], 20, 0);
    names.forEach((nm, i) => { const col = i % 3, row = Math.floor(i / 3), pose = P(Object.assign({}, EXPR[nm], { hd: [-14, 4, -5] }), stand), act = new Actor(who, spec, [K(0, pose, { pos: [-.62 + col * .62, -1.62 + (row ? -.3 : .3), 0], yaw: 180 })]); queueActor(sc, act, .1, { smear: false, shadow: false, hatch: nm === 'rage' || nm === 'scream' ? .7 : .2, cry: nm === 'cry' ? 1 : 0 }); });
  } else if (mode === 'hand') {
    const hsi = HANDS[arg] === undefined ? 1 : HANDS[arg], two = arg === 'sign';
    const pose = P(two ? { hL: [.07, -.1, .3], hR: [-.07, -.1, .3], hsL: 5, hsR: 5, rL: 90, rR: -90, eL: [-.3, -1, 0], eR: [.3, -1, 0] } : { hR: [.12, -.3, .52], hsR: hsi, eR: [.4, -1, -.2], rR: parseFloat(Q.get('hroll') || '20') }, stand), act = new Actor(who, spec, [K(0, pose, { pos: [0, 0, 0], yaw: 180 })]), sk = act.skel(.1);
    const tgt = two ? vlerp(sk.wrL, sk.wrR, .5) : sk.wrR; cam.look(vadd(tgt, [-.14 + parseFloat(Q.get('hx') || '0'), .12, -.62]), vadd(tgt, [0, .02, 0]), 28, -6); queueActor(sc, act, .1, { smear: false, shadow: false });
  } else if (mode === 'body') {
    const act = new Actor(who, spec, [K(0, POSES[arg || 'guard'], { pos: [0, 0, 0], yaw: 205 })]); cam.look([1.3, 1.15, -3.5], [0, .95, 0], 32, -3); queueActor(sc, act, .1, { smear: false });
  } else if (mode === 'poses') {
    cam.look([0, 0, -9.5], [0, 0, 0], 34, 0); const sets = { A: ['stand', 'guard', 'punchR', 'kickHi', 'duck', 'flail'], B: ['relax', 'claw', 'fingerGun', 'hookR', 'lunge', 'block'], C: ['armsUp', 'slash', 'spin', 'crouch', 'fly', 'getup'] };
    sets[who].forEach((nm, i) => { const col = i % 3, row = Math.floor(i / 3), act = new Actor(who, spec, [K(0, nm, { pos: [-2.5 + col * 2.5, 1.35 - row * 2.7 - .9, 0], yaw: 180 + [-25, 30, -35, 20, 40, -20][i] })]); queueActor(sc, act, .1, { smear: false }); });
  }
  sc.flush();
}
