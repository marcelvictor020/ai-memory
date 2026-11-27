# Sakuga fight — a procedural anime fight in a Japanese dojo (working notes)

Deliverable: `index.html` — ONE self-contained file (Canvas2D scene + WebGL2 post), built from `src/*.js` by `node build.mjs`.
No image / video / font / external assets: every pixel is drawn procedurally. 1280×720, 24 fps film cadence.

* Fight timeline: **0 – 54 s** (storyboard grid, unchanged: beats, timing, camera angles, hit rhythm).
* Pre-roll (negative time, `INTRO = 12`): **−12 … 0 s** — painted exterior (wide establishing with leaves → path past spider lilies → a 2.5D push through the studded gate into the real 3D hall → interior establishing pass that introduces B, A, C before the first hit).
* Palettes: Act 1 warm afternoon (0–29 s) → at 29.5 s the lanterns blow out into indigo moonlight lit by the energy (green `#3CFFB0` → `#B8FFE4`, cyan rim `#7FF5E0`, red thread `#FF2A3A`) → dawn light from 51 s with the red threads still glowing.

## Run
* Open `index.html` in a browser. Space = play/pause, ←/→ = frame step (Shift = 1 s), click the bar to scrub, `H` = HUD, `R` = restart.
* `?t=SECONDS` freezes on a frame (negative values reach the pre-roll). `?q=0|1|2` pins render quality (default: adaptive scaler in the player). `?hud=1` shows the HUD.
* Deterministic: every frame is a pure function of `t` (hash-based RNG / noise, closed-form particles, precomputed debris tables); the player never redraws an identical 24 fps frame.
* `node render.mjs [--from -12] [--to 54] [--workers 4] [--out frames] [--mp4 out.mp4]` dumps PNG frames with headless Chromium (Playwright) and prints/runs the ffmpeg command:
  `ffmpeg -y -framerate 24 -i frames/f_%05d.png -c:v libx264 -pix_fmt yuv420p -crf 14 sakuga_fight.mp4`
  Use `--from 0 --to 54` for the 54 s fight only.

## Source layout (`src/`, concatenated alphabetically)
| file | content |
|---|---|
| `00_core` | math, easing, seeded hash/RNG/noise, vec3/mat3, colour, **palette roles** (`setPalette(k, dawn)`, `PAL.c.role`), 2D polygon helpers |
| `01_camera` | virtual camera (pos / look-at / fov / roll), near-plane polygon clipping |
| `02_world` | dojo room sets (`hall`, `tatami`, `storage`, `engawa`, `shrine`): timber posts / beams / rafters, wood + tatami floors with reflections, shoji walls, courtyard glimpses, raised gallery, props (lanterns, scrolls, racks, drums, dais, candles), sun patches with shoji lattice shadows, god rays, dust, painter-sorted `Scene` |
| `03_rig` | skeleton FK + 2-bone IK, pose library, `Actor` (keyed tracks with snap / spring easing, 240 Hz skeleton cache), `SPEC` (A/B/C proportions), `EXPR` presets |
| `04_chars` | cel-shaded bezier limbs, hands (3-segment fingers, knuckles, nails, palm lines), shoes, actor layer + dilated heavy outline, **coloured-light tint** (`T()`), `charLight` |
| `04b_faces` | 3D head cage, faces (eyes with tapered lash + flick + catchlights, brows, nose, per-emotion mouths, tears / sweat / blood / hatching), hair (toon-split spike blades with one union outline, delay-line strands), C's oni mask |
| `04c_ink` / `04d_cloth` | tapered-ink toolkit (`inkLine`, `inkRing`, `crescent`, `hatchBox`) / garments, folds, haori skirt, hakama pleats |
| `05_fx`, `05b_fx2` | LIGHT, glow, starburst, speed lines, shock rings, sparks, puffs, slash crescents, thread, discs, embers, brush wipes, **shoji partitions + paper / lattice debris physics**, glyph (negative silhouette) bursts, sunset gate + pagoda |
| `06_test` | dev test cards: `?test=face:A:rage` `expr:A` `hand:A:fist` `body:A:guard` `poses:A` (+ `yaw=`, `roll=`, `hroll=` params) |
| `07_shots` | `SHOT`, `camTrack`, handheld, hit-stop / shake tables, `ACT` / `CAMS` DSL |
| `07a…07i` | shots: `07a` the six review shots (0 / 3 / 19 / 30 / 36 / 52 s), `07b` 0.5–5.5 s, `07d` 6–19, `07e` 19.5–29.5, `07f` 29.5–40.5 (night), `07g` 41–54 + interior establishing pass, `07c` helpers (DUO, paintFire, flameWipe, shatterOver, sphereClash, floatBoards, rubblePile, flatWorld, crackWorld), `07i` exterior pre-roll |
| `08_post` | WebGL2 post: directional / radial blur (bg), rack-focus blur (fg), bloom, chromatic aberration, grain, vignette, ink invert, duotone, flash; Canvas2D fallback |
| `09_main` | player (24 fps frame cache, adaptive quality), `?t=`, keyboard, HUD, `AF.render(t)` |

World convention: +x right, +y up, +z forward; actor yaw 0 faces +z, yaw 180 faces the default camera. Pose angles are degrees.

## Tools
* `node build.mjs` — bundle + **syntax guard** (a broken module now fails the build instead of shipping a page that never starts).
* `node tools/shot.mjs --out DIR --name N --times 0,3,19 [--query "test=face:A:rage&yaw=24"] [--eval "js"]` — stills with headless Chromium (SwiftShader).
* `python3 tools/compare.py OUT.png 30:render.png … [--w 640]` — storyboard panel (left) vs render (right).
* `node tools/qa.mjs [--step .25]` — renders the whole timeline, flags blank / flat frames and page errors (currently: 264 frames, none flagged, no errors).
* `node tools/modelsheet.mjs --out review` — model sheets (expressions, full body, hands) per character.

## Status (honest)
Everything in the brief exists and runs (full timeline, dojo, three rigged characters, FX kit, post, tools). **Visual quality is not at the JJK bar the update asked for.** Scores out of 10 against the reference panels / style frames (see `review/SCORES.md` for the per-criterion table):

| item | now | main gap |
|---|---|---|
| model sheet A / B / C (faces, hands, bodies) | 6 / 5.5 / 5.5 | faces read as anime and carry the six expressions, hair is toon-shaded; bodies are still stiff tube-built figures, hands/feet simplified |
| dojo interior / hall | 6.5 | clean timber + shoji + light shafts; lacks painted texture, aging, clutter |
| exterior establishing | 6.5 | painted multiplane (soft cumulus, shaded roofs, leaf-mark foliage, sun shafts, paper mottle); still no real depth of field |
| 0 / 3 / 19 s stills | 6 / 6.5 / 6.5 | composition now matches the panels; character pose + line quality hold them back |
| 30 / 36 / 52 s stills | 6.5 / 6 / 6 | lighting + FX read well; faces/bodies and cast shadows are the weak axis |

Known limits: 60 fps is **not verified** — the machine used here has no GPU (software GL: 20–100 ms per frame). The player skips identical 24 fps frames and degrades quality adaptively (q2 → q0) when frames run slow; on a real GPU the post pass is a few ms and the scene (Canvas2D) is the cost. Pose library and per-shot choreography reuse the same ~35 poses, so full-body acting is repetitive.

## Ideas not done yet
Painted brush-texture overlays for interiors; physically driven cloth; a second pass on the hakama / haori silhouettes; bespoke key poses for the six review shots; real orbit moves around every hit (only a few shots orbit; locked-off shots get an automatic slow push-in); more exterior glimpses through open shoji during fights.
