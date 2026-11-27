// Main: shot lookup, frame rendering, playback, ?t= freeze, scrubbing, HUD.
const AF = (window.AF = {});
const Q = new URLSearchParams(location.search);
const outC = document.getElementById('out');
const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
const bgC = mk(), fgC = mk(), bg = bgC.getContext('2d'), fg = fgC.getContext('2d');
const cam = new Camera();

SHOTS.sort((a, b) => a.t0 - b.t0);
const T0 = -(typeof INTRO !== 'undefined' ? INTRO : 0);
function findShot(t) { for (let i = SHOTS.length - 1; i >= 0; i--) if (t >= SHOTS[i].t0) return SHOTS[i]; return SHOTS[0]; }

function renderFrame(t, o = {}) {
  bg.setTransform(1, 0, 0, 1, 0, 0); fg.setTransform(1, 0, 0, 1, 0, 0);
  bg.clearRect(0, 0, W, H); fg.clearRect(0, 0, W, H);
  RS.t = t; RS.lights = []; RS.sunDir = SUN.dir; RS.fog = 0.013; RS.rays = 1; RS.dust = 1;
  const post = {};
  const testKind = o.test || Q.get('test');
  if (testKind) { setPalette(parseFloat(Q.get('pal') || '0')); RS.cam = cam; RS.lights = []; RS.keyL2 = null; testCard(testKind, bg, fg, cam); Post.present(bgC, fgC, { bloom: .12, vig: .2, grain: .03 }); return; }
  let shot = o.shot || (o.cam || Q.has('cam') ? null : (SHOTS.length ? findShot(t) : null));
  if (shot) { shot.render({ t, bg, fg, cam, post, u: (t - shot.t0) / (shot.t1 - shot.t0) }); }
  else { // world-only test card: ?cam=px,py,pz,tx,ty,tz,fov,roll &pal=0..1
    const c = (o.cam || Q.get('cam') || '0,1.7,-5,0,1.7,20,55,0').split(',').map(Number);
    setPalette(o.pal !== undefined ? o.pal : parseFloat(Q.get('pal') || '0'));
    cam.look([c[0], c[1], c[2]], [c[3], c[4], c[5]], c[6] || 55, c[7] || 0);
    setPalette(o.pal !== undefined ? o.pal : parseFloat(Q.get('pal') || '0')); const sc = new Scene(cam, bg, fg); queueWorld(sc, { room: Q.get('room') || 'hall' }); sc.flush();
  }
  Post.present(bgC, fgC, post);
}
AF.render = renderFrame; AF.cam = cam;

// ------------------------------------------------------------ player
Post.init(outC);
const hud = document.getElementById('hud'), bar = document.querySelector('#bar i');
let playing = !Q.has('t'), clock = Q.has('t') ? parseFloat(Q.get('t')) : T0, last = 0, fpsAvg = 60;
function frame(ts) {
  if (!last) last = ts; const dt = Math.min(0.1, (ts - last) / 1000); last = ts;
  if (playing) { clock += dt; if (clock >= DUR) clock = T0; }
  const f = Math.floor(clock * FPS + 1e-6) / FPS;
  const t0 = performance.now(); renderFrame(playing ? f : clock); const ms = performance.now() - t0;
  fpsAvg = lerp(fpsAvg, 1000 / Math.max(1, dt * 1000), .05);
  bar.style.width = ((clock - T0) / (DUR - T0) * 100) + '%';
  hud.textContent = `t=${clock.toFixed(3)}s  frame ${Math.round(clock * FPS)}  ${SHOTS.length ? findShot(clock).id : 'test'}\ndraw ${ms.toFixed(1)}ms  ${fpsAvg.toFixed(0)}fps  ${Post.gl ? 'webgl' : '2d'}`;
  requestAnimationFrame(frame);
}
addEventListener('keydown', (e) => {
  if (e.code === 'Space') { playing = !playing; e.preventDefault(); }
  else if (e.code === 'ArrowRight') { playing = false; clock = Math.min(DUR - 1 / FPS, clock + (e.shiftKey ? 1 : 1 / FPS)); }
  else if (e.code === 'ArrowLeft') { playing = false; clock = Math.max(T0, clock - (e.shiftKey ? 1 : 1 / FPS)); }
  else if (e.code === 'KeyH') document.body.classList.toggle('hud');
  else if (e.code === 'KeyR') { clock = T0; playing = true; }
});
document.getElementById('bar').addEventListener('click', (e) => { const r = e.currentTarget.getBoundingClientRect(); clock = T0 + (e.clientX - r.left) / r.width * (DUR - T0); });
if (Q.has('hud')) document.body.classList.add('hud');
AF.ready = true;
if (!Q.has('noloop')) requestAnimationFrame(frame);
