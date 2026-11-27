# Sakuga fight — procedural recreation (working notes)

Deliverable: `index.html` (single self-contained file, built from `src/*.js` by `node build.mjs`). No image/video/font assets.

## Layout
- `src/00_core.js`   math, easing, deterministic hash/RNG/noise, vec3/mat3, colour, **palette system** (warm<->night, `setPalette(k)`, `PAL.c.role`), 2D helpers
- `src/01_camera.js` virtual camera (pos/look-at/fov/roll), near-plane polygon clip
- `src/02_world.js`  concrete hall (7x10 pillars @7.2m, H=7.2, beams, windows, ledge slab, rubble), sun patches projected along `SUN.dir`, god rays, dust, painter-sorted `Scene`
- `src/03_rig.js`    skeleton + 2-bone IK, `POSES`, `Actor` (keyed tracks w/ easing), `SPEC` (A/B/C model sheets)
- `src/04_chars.js`  limbs/hands/shoes/torso cel drawing, `charLight` (rim + coloured light), `queueActor`
- `src/04b_faces.js` torso/cloth, 3D head cage + faces, hair (A spikes, B/C delay-line strands + sheet), C oni mask
- `src/05_fx.js`     LIGHT, glow, starburst, speed lines, rings, sparks, puffs, slash, thread, disc3, arcs, embers, brush wipe, **Voronoi PARTS + debris**
- `src/06_test.js`   dev test cards (`?test=poses:A|faces:B...`)
- `src/07_shots.js`  SHOT system, camTrack, handheld, hitstop/shake, ACT/CAMS DSL
- `src/07a_keys.js`  the 6 review shots (0, 3, 19, 30, 36, 52) — more shot files to come (07b.. per act)
- `src/08_post.js`   WebGL2 post (bg/fg layers, dir/radial blur, bloom, CA, grain, vignette, invert/duotone/flash) + 2D fallback
- `src/09_main.js`   player, `?t=SECONDS`, keys, HUD (`H`), `AF.render(t)`

## Tools
- `node build.mjs`  -> index.html
- `node tools/shot.mjs --out DIR --name N --times 0,3,19 [--query "test=poses:A"] [--eval "js"]` (headless chromium + SwiftShader WebGL)
- `python3 tools/compare.py OUT.png 0:render0.png 3:render3.png [--w 640]` storyboard panel (left) vs render (right)
- Storyboard sheets (scratch, not in repo): `<scratchpad>/storyboard_raw/sheet_01..07.jpg` (4x4 panels of 400x225, 0.5 s apart; sheet N covers (N-1)*8 s). Video frames: `<scratchpad>/ref_all/f_NNN.jpg` (2 fps, index=round(t*2)+1). NOTE: ffmpeg `-ss` seeking on the clip is unreliable — use sequential decode.

## Conventions
- World: +x right, +y up, +z forward. Character local: +x = character's right, facing +z at yaw 0 (yaw>0 turns toward +x). yaw=180 faces the default camera.
- Pose angles in degrees in `defPose`; hand targets relative to the shoulder in chest frame; feet relative to root.
- Every frame is a pure function of `t` (no state) -> deterministic scrubbing.
- Brow param: `brw<0` angry/tense, `>0` worried. `eyeGlow` = B's green star eyes.

## Status
See task list in the session; stills 0/3/19/30/36/52 are being compared against storyboard panels (scores recorded in review/).
