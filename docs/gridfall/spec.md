# Gridfall: build spec

Status: built, on branch `slope-game`. Not checked on a real phone yet.

## 1. What we are building

Clicking the ball on the desktop wallpaper drops it through the floor and into
Gridfall, a full-screen game about steering a ball down an endless track. When
the run ends, the normal site comes back with the high score in the middle of the
screen.

Downhill ball-rolling games such as Slope are the inspiration. The name, tracks,
obstacles, pacing, camera, look and code are our own.

**Done means:**

1. The wallpaper's icosahedron is a wireframe ball, and it is a real button.
2. Click to gameplay is one continuous shot: no cut, no loading screen, no route change.
3. The game follows the rules in section 4, with tracks and obstacles of our own.
4. It draws at the site's pixel density (`PIXEL_SIZE = 2`), in the site's one black and one green, at 60fps.
5. Starting the game closes every window. Losing returns to the clear desktop, with the high score mid-screen.
6. It looks the same on every viewport, matching the wallpaper, and the viewport never affects the simulation (5.6).
7. A run can never trap the visitor. If something sticks or breaks, the game quits by itself (5.7).
8. Nothing is redrawn, rebuilt or reallocated unless it has to be (6.3).

**Out of scope for v1:** sound, online leaderboard, accounts, menus.

![Gridfall's pins obstacle at the site's real pixel density](./track.png)

## 2. What we found

| Finding | Consequence |
| --- | --- |
| Slope belongs to someone else, and the copy we first looked at has no license | Use nothing from it: no name, layouts, numbers, art or code. An early version of this game did reuse its layouts and physics numbers, and those have been replaced |
| The wallpaper is not three.js. `HackerScene.tsx` is a hand-written Canvas 2D renderer, and `three` is not installed | No new dependency. Commit `d86b798` already dropped WebGL for being the slower option here |
| On `/`, the boot window covers almost the whole ball | The ball alone is not enough of an entry point. See 5.1 |
| `.desktop-shell` covers the viewport and takes every click | The ball needs its own button inside the shell |

### Why Canvas 2D is enough

The prototype renders a z-buffered, solid-shaded scene in JavaScript
(measured in Node 24 on this Mac, CPU time only):

| Viewport | Buffer | Median | p99 |
| --- | --- | --- | --- |
| 1440×900 | 720×450 | 0.4 ms | 0.7 ms |
| 1920×1080 | 960×540 | 0.5 ms | 1.0 ms |
| 2560×1440 | 1280×720 | 0.8 ms | 1.6 ms |

A 60fps frame allows 16.7 ms. This excludes `putImageData` and physics, and
phones will be several times slower. Section 8 has the finished game's timings in
the browser.

## 3. Coordinates

The track runs down a 45° slope, so **all game code uses axes that follow it**:

```
h = (y + z) / √2     height above the track surface
s = (z − y) / √2     distance down the track
x = x
```

A full piece of track is a flat tile 12 wide and 12 long, centred on `x`, with
its top at `h = 0`. The idea throughout is a signal running down a circuit: the
track has traces and prompts on it, and the obstacles are named to match.

## 4. Game rules

Every number lives in `lib/gridfall/config.ts`.

### 4.1 Ball and pace

| Constant | Value |
| --- | --- |
| Physics step | 0.01 s (100 Hz) |
| Gravity | 9.81, world down |
| Ball radius | 0.5 |
| Friction | 0.3 |
| Max spin | 9 rad/s |
| Start position (x, h, s) | 5, 4.6, −10.25, at rest |

- **Pace.** The track pulls the ball towards a set speed. It starts at 30 units/s when the ball lands, climbs by 0.25 every second, and jumps by 7 at each uplink. It never stops rising, so every run ends sooner or later. Each uplink also adds a burst of 16 that fades over 2 s.
- **Steering.** The sideways push is `17 + 0.25 × pace`. Drifting fades slowly once you let go, so the ball slides and has to be caught.
- **Jumps.** The ball is pressed to the track harder as the pace rises, so a jump never carries it over the next obstacle.

### 4.2 Controls

- Left: `←`, `A` or `Q`. Right: `→`, `D` or `E`. Holding both cancels out.
- Touch: hold the left or right half of the screen.
- `Esc` quits to the site.

### 4.3 Scoring

- +1 for reaching the end of each section: every obstacle and every uplink.
- The score stops the instant the ball dies.
- The best score is saved, and only a strictly higher score replaces it.

### 4.4 Dying

- **Crash:** touching any solid green surface. The ball bursts into 16 small cubes.
- **Fall:** dropping 4 units below the next stretch of track. The camera stops and turns to watch the ball go.

### 4.5 How the course is generated

- A lap is a few obstacles, then an **uplink**: in through an arch, which raises the pace, down a tunnel of 16 rings that seem to turn as they rush past, out through two more arches, and off a ramp.
- **Ramps** end every uplink, and the pins, stack, bank and conduit. Each throws the ball over a real gap. The gap is 40% of the expected flight and the landing runs past the end of it, both worked out from the lap's expected pace, so jumps get longer as the run speeds up.
- Lap 1 has 2 obstacles. Each lap adds one, up to 5.
- Obstacles are dealt from a shuffled pile, so each comes up before any comes up again, and never twice in a row. New ones join the pile as the laps go by.
- The clear track between moves grows from 3 tiles to 6 as the pace rises, so there is still time to react.
- Track is always built at least 450 units ahead of the ball.

### 4.6 Obstacles

Each starts with a small drop on to new track that may be up to 2 units to the
side, between two cabinets.

| Obstacle | From lap | What it is |
| --- | --- | --- |
| Pins | 1 | Three rows of diamond posts. Go through the middle, then either side, then the middle |
| Fork | 2 | The track splits into two narrow lanes with nothing between, and one is blocked. Three times, in quick succession |
| Stack | 1 | Four narrower platforms stepping down, each shifted to the other side |
| Trace | 1 | A path that zigzags, 7 wide, with softened corners |
| Ripple | 1 | Four waves that throw the ball in the air, with posts in the hollows |
| Bank | 2 | Three sweeping turns that lean inwards, each dropping on to the next |
| Conduit | 3 | A closed tunnel with walls, 2.6 high, across alternate sides. They carry on up the tunnel's sloping sides, so riding those is no way around |
| Bypass | 2 | Two dead ends, each with a curved wall to ride up to a higher track beside it, then a long jump back down |
| Trough | 2 | A valley with low walls across alternate halves, so the ball has to climb the sides |
| Crown | 3 | A ridge that sheds the ball to either side, with a post on top |
| Shutter | 3 | Two walls across the whole track, each with a gap swinging from side to side every 4 s |
| Packets | 4 | Three lanes of blocks running up the track towards the ball |

Trace and bank get gentler and longer as the pace rises. They never ask the ball
to go sideways faster than about 7 units/s, and each leg takes about 1.1 s at any
pace. With a fixed angle, the corners became impossible within a few laps.

**Insane obstacles** end every lap from lap 4, and come two to a lap from lap 7.
Each is worth 3 points, and `!! INSANE !!` shows as it begins. They are dealt from
their own shuffled pile.

| Obstacle | What it is |
| --- | --- |
| Crosstalk | The trace, with a deadly block sliding across each leg |
| Clock | Five shutters in quick succession, their gaps swinging out of step |
| Press | Five pairs of blocks slamming down on alternate sides. One side is always open |
| Drift | Five platforms that slide from side to side, with gaps to hop |
| Firewall | Three deadly walls across the whole track, each with one narrow ramp over it, on alternate sides |

### 4.7 Checking that it is fair

A test bot that looks 2.4 s ahead played each obstacle alone, three in a row, at
paces of 41, 63, 85, 118 and 151 units/s, six times each. Every obstacle was
beaten at least 4 times in 6 at every pace, and most every time. In full runs the
bot usually lasts past 100 s, at about these paces:

That bot reacts at once, so it misses sections that are too quick for a person. A
second one aims for the middle of the track and reacts 0.2 s late. It clears
trace, bank and stack 20 times in 20 at every pace from lap 1 to 11.

The insane obstacles were played by a bot that plans ahead, reacts 0.2 s late and
changes its mind about 6 times a second, 12 times each at laps 4, 6 and 9. It beat
each of them at least 9 times in 12.

| Uplink | Time | Pace after it |
| --- | --- | --- |
| Opening | 4 s | 38 |
| 1 | 17 s | 48 |
| 2 | 37 s | 60 |
| 3 | 60 s | 73 |
| 4 | 90 s | 87 |

## 5. The experience

### 5.1 Starting

- The ball replaces the icosahedron: a latitude/longitude wireframe with the same radius, spin and pointer parallax. It moves down slightly (`originY` 3.85 → 3.40), because its top is currently cut off by the screen edge.
- A transparent round `<button aria-label="Play the ball game">` tracks the ball's on-screen position. It sits **under** the icons and windows, so neither loses a click.
- On hover or focus the ball spins faster, the cursor becomes a pointer, and the game code starts downloading.
- The terminal gets a `play` command (listed in `help`) that starts the same sequence. This is the way in from `/`, where the boot window hides the ball, and on phones, where windows are full-screen.
- **Starting the game closes all open windows**, whether it starts from the ball or from `play`. They are really closed, not hidden, and the URL becomes `/desktop`. They close when the fall begins, not on the click, so a failed download leaves the visitor's windows alone.

### 5.2 The fall

A run opens with the ball falling down a square shaft for 1.75 s, and **that fall
is the transition.** The wallpaper ball *is* the game ball,
sitting at the game's start position, and clicking lets go of it.

To make this one continuous world, place the wallpaper scene in game space:
scale it by 0.5 / 1.82 = 0.2747, centre it on the start position, and flip z.

| Time | What happens |
| --- | --- |
| 0 | The ball lets go and physics starts. All windows close and the icons hide, blinking out in 4 steps over 200 ms like the site's other transitions |
| 0 to 0.45 s | The ball drops to the wallpaper's grid floor. From 0.1 s, the grid opens outward from the middle, one ring of cells every 0.1 s, because the shaft is wider than the whole grid |
| 0.45 to 1.75 s | The mouth of the shaft rises into view and the ball falls through it. The shaft starts 10 units below the floor: any higher and its far wall fills the screen at once. The wallpaper's rain and more glyphs hanging in the shaft streak upward past it |
| 0 to 1.2 s | The camera eases from the wallpaper view (FOV 48°) into the game's start view (FOV 62°) |
| 1.75 s | The ball lands on the slope. Steering has worked since time 0 |

If the game code has not arrived when the ball is clicked, the ball spins up in
place until it has. The fall never starts and then stalls. Time 0 in the table
is the moment the ball lets go.

### 5.3 Playing

- **Colour is the danger signal.** Safe surfaces are black with green edges. Deadly surfaces are solid green with black edges.
- Rain glyphs stream past at the sides for a sense of speed.
- The page behind is `inert`, so game keys cannot trigger anything in it. Arrow keys do not scroll.
- Controls: left is `←`, `A` or `Q`, and right is `→`, `D` or `E`. Holding both cancels out. On touch screens, hold the left or right half. A small `X` button quits.
- Hiding the tab or losing window focus pauses the game. The next steering key or tap resumes it.

### 5.4 Losing and returning

1. The ball bursts or falls. Hold for 1 s. Any key or tap skips the wait after the first 0.4 s, so someone still steering as they crash does not skip by accident.
2. The course blinks out in 4 steps over 200 ms and the wallpaper returns. A new ball drops in from the top and settles, 0.9 s in all. A fresh key press or tap skips straight to step 3, so pressing `Esc` twice leaves at once.
3. The icons return. The windows stay closed, so the ball and the score are in full view. Focus goes to the ball button.
4. The score panel appears mid-screen, just below the ball:

```
HIGH SCORE  41
last run    23
```

A new record reads `NEW HIGH SCORE` and blinks, using the existing `.blink` class.

The panel is part of the wallpaper layer, so any window opened later simply covers
it. It stays there on later visits. With no saved score, nothing is shown.
Clicking the ball again is the retry.

`Esc` during a run counts as ending it: the score is kept and step 1 is skipped.

### 5.5 Edge cases

| Case | Behaviour |
| --- | --- |
| Reduced motion | Cut straight to the ball landing. No FOV kicks and no burst animation. The game stays playable, since the visitor chose to start it |
| Browser back/forward mid-run | End the run, then let the navigation happen |
| Resize or rotation | Same look at the new size, and the run carries on untouched. See 5.6 |
| Game code fails to download, or takes over 8 s | The ball settles back to its normal spin. Nothing closes, and clicking tries again. The terminal says it could not load |
| Storage unavailable | The high score lasts until reload |
| Double click, or `play` during a run | Ignored |

### 5.6 Same look on every viewport

The game must look like the wallpaper it came from, at any size or shape of
screen. Both use **one shared projection function**, so they cannot drift apart.

- **Same pixels.** One buffer pixel is always `PIXEL_SIZE` (2) CSS pixels, square, on every screen. The canvas is sized to exactly twice the buffer, never stretched to fit. A bigger screen gets more pixels, not bigger ones.
- **Same framing.** The vertical view is fixed, so the ball and track take up the same share of the screen's height at any landscape size. A wider screen just shows more at the sides.
- **Tall screens.** With only the vertical view fixed, a phone in portrait would see little more than the ball. Below a width-to-height ratio of 0.75, the camera widens to keep the 0.75 view's full width. This applies to the wallpaper too, so on phones its ball will look smaller than today and fit on screen.
- **Same everything else.** Colours, line thickness, glyph size, draw distance and the speed of effects do not vary by viewport. The one exception already exists: the wallpaper uses fewer rain glyphs on narrow screens, and the game keeps the same set.

**The simulation never sees the viewport.** `physics.ts` and `course.ts` take no
width, height, pixel ratio or frame rate. Resizing or rotating mid-run changes
only the buffer and projection. The ball, course, score and timers carry on from
the same step.

### 5.7 Getting out when something goes wrong

`Esc` always works. On top of that, a watchdog ends the run by itself:

| Check | Trips when | Then |
| --- | --- | --- |
| Ball is stuck | It moves less than 1 unit down the track in 3 s of play | End the run normally and keep the score |
| Bad numbers | Any position, speed or force is not a finite number | Quit, keeping the last good score |
| Code error | Anything throws during a frame | Quit, keeping the last good score, and log the error |
| Drawing has stopped | No frame finishes for 3 s while the tab is visible | Quit, keeping the last good score |
| Too slow to play | Under 15fps for 5 s, even after dropping to 30fps drawing (section 8) | Quit, keeping the last good score |

- Paused time never counts, so leaving the tab cannot trip the watchdog.
- The stuck check should not fire in healthy play: gravity and the downhill push always act, so a free ball covers far more than 1 unit in 3 s. It catches cases like a ball wedged against a safe wall.
- The "drawing has stopped" check runs on its own one-second timer, because a dead frame loop cannot notice itself.
- When the game quits for a fault, the score panel adds one line: `run ended: something broke`. A stuck ball reads `run ended: ball stuck`, and a slow device `run ended: too slow on this device`.
- **Every exit uses one function, `endRun(reason)`**: death, `Esc`, back button and watchdog. It is safe to call twice, and always stops the loop, removes listeners, clears `inert` and brings the icons back. If the return animation itself fails, it skips straight to the finished desktop.

## 6. Architecture

### 6.1 One canvas, one loop

The wallpaper canvas becomes the game canvas. There is no second canvas and no
crossfade. One `requestAnimationFrame` loop runs at 30fps for the wallpaper, as
now, and at 60fps from the click until the return.

```
idle ──click──▶ loading ──▶ playing ──death──▶ dead ──▶ returning ──▶ idle
                               └────Esc or watchdog────────▲
```

The fall is the first 1.75 s of `playing`, not a separate state.

### 6.2 Files

| File | Job |
| --- | --- |
| `lib/scene/raster.ts` | Pixel buffer: clear, filled polygon with depth, depth-tested line, glyph, present |
| `lib/scene/projection.ts` | The one shared camera projection (5.6), used by wallpaper and game |
| `lib/scene/wallpaper.ts` | Grid, rain and ball, moved out of `HackerScene` |
| `lib/gridfall/config.ts` | Every number from section 4 |
| `lib/gridfall/pieces.ts` | Piece → flat faces, each marked safe or deadly |
| `lib/gridfall/course.ts` | Course generator. Takes a seeded random function |
| `lib/gridfall/physics.ts` | The ball step and collisions |
| `lib/gridfall/run.ts` | One play without a screen: ball, course, score, speed-ups, ending |
| `lib/gridfall/game.ts` | Ties the above together: camera, triggers, drawing. Loaded on demand |
| `lib/gridfall/entrance.ts` | The fall in 5.2: draws the wallpaper's floor and rain in the game's world and blends the cameras |
| `lib/gridfall/session.ts` | One run from start to exit: controls, pausing, messages and the watchdog |
| `lib/gridfall/watchdog.ts` | The checks in 5.7 |
| `lib/gridfall/high-score.ts` | `localStorage` key `portfolio.gridfall.v1` |
| `components/gridfall/GameProvider.tsx` | Phase, last score, best score, `play()` |
| `components/gridfall/BallButton.tsx`, `GameHud.tsx` | The DOM parts. The button also holds the score panel, since both follow the ball |

Changed: `HackerScene.tsx` (becomes a thin wrapper), `SceneCanvas.tsx`,
`DesktopShell.tsx`, `DesktopProvider.tsx` (a new `closeAllWindows` action, since
closing one at a time would rewrite the URL for each), `app/layout.tsx`,
`commands.tsx`, `Terminal.tsx`, `globals.css`, and `README.md`, which still describes the wallpaper as Three.js.

`course.ts`, `physics.ts`, `pieces.ts` and `run.ts` never touch the DOM or React, so they
can be tested directly.

React state changes only when the phase changes. The live score is written
straight to its element, so nothing re-renders during play.

### 6.3 Only do work that is needed

**This is the main efficiency rule for the whole build: if nothing changed, do
nothing.** Every redraw, rebuild and allocation needs a reason.

During play the camera moves every frame, so the 3D view does have to be redrawn
each time. That is the one unavoidable cost. Everything else is limited to:

| Work | Happens only when |
| --- | --- |
| Allocating the pixel and depth buffers | The buffer's size in pixels actually changes. Several resize events in one frame cause one rebuild |
| Drawing a game frame | The simulation or camera has moved since the last one |
| Any frame at all | Something is moving. Paused, tab hidden, or a full-screen window covering the wallpaper on a phone: the loop **stops**, rather than running and skipping |
| Drawing the wallpaper's grid | The camera moved. Otherwise a saved copy is reused, and only the ball and rain are drawn |
| Reduced-motion wallpaper | Once, then again only on resize |
| Building piece shapes | Once per piece type. Placed pieces share the shape and store only a position |
| Building course sections | Less than 450 units of track are left ahead |
| Updating a piece's position | It is a shutter or packet. Everything else never moves |
| Projecting and filling faces | The piece is in view and the face points toward the camera |
| Collision checks | The face is near the ball |
| Score and message text | The text changes |
| Moving the ball button | The ball has moved at least 1 px on screen. Never during play |
| React renders | The phase, last score or best score changes. Zero during play |
| High score write to storage | A run ends with a new best |

- **No allocation during play.** Vectors, vertex lists and piece slots are created up front and reused, so garbage collection cannot cause stutter.
- The camera follows the pointer by easing, which never quite arrives. Snap it into place once it is within a tenth of a pixel, or the saved grid would never be used.

### 6.4 Rendering

- Draw into a `Uint32Array` with a `Float32Array` depth buffer, then one `putImageData` per drawn frame.
- Fill each face, then draw its edges with a small depth bias. This gives solid shapes with hidden lines removed.
- Draw about 400 units ahead. Past about 250, skip the lines between blocks, which would merge into noise.
- Drop pieces once they are well behind the camera.
- Draw the HUD as normal DOM text in the site's VT323 font.

### 6.5 Physics

- Fixed 100 Hz steps, up to 10 per frame, with drawing interpolated between steps. Behaviour is then identical at 30, 60 or 120 Hz.
- **Split fast steps.** Within a few laps the ball moves more than its own radius in a step. Subdivide so it never moves more than 0.25 at a time, up to 32 parts. Needing more than that counts as bad numbers (5.7).
- **Handle the deepest contact first.** Once the ball is out of the track, the hidden edges where two blocks meet no longer reach it, so it cannot catch on them. No merging is needed.
- On contact: remove the velocity into the surface, apply friction against the *slip* velocity (including spin) up to `friction × normal impulse`, then cap the spin.
- Check only the faces near the ball's `s`.

## 7. Phases

Each phase is its own reviewable change and leaves the site working.

| # | Phase | Finished when |
| --- | --- | --- |
| 1 | **Ball and renderer.** Move the wallpaper onto the new pixel buffer and swap in the ball | Grid and rain look the same as `main` in side-by-side landscape screenshots, the tall-screen rule works, and an idle camera reuses the saved grid |
| 2 | **Rules.** `config`, `pieces`, `course` and `physics`, with tests | Tests pass |
| 3 | **Playable game.** Drawing, camera, input, HUD, death, watchdog. Started by the `play` command, which closes all windows | A full run can be played, the watchdog tests pass, and the performance budget is met |
| 4 | **The transition.** Ball button, fall, return, high score | Every step in 5.1 to 5.4 works on desktop |
| 5 | **Finish.** Phone icons that overlap the ball, touch, reduced motion, edge cases, README | Every row in 5.5 checked, including on a real phone |
| 6 | **Our own tracks.** Replace the reused layouts, physics numbers and camera | Every obstacle can be beaten at every pace, and nothing from the original is left |

Phase 2 is the riskiest, because it decides whether the game feels right. That
is why it comes before any polish.

## 8. Testing

**Automated.** Use Node's built-in runner, which runs TypeScript directly, so
there is no new dependency. Add `"test": "node --test"`. These files need
relative imports ending in `.ts`, because Node does not know the `@/` alias. That
needs `allowImportingTsExtensions` in `tsconfig.json`.

- Course: lap sizes, when each obstacle first appears, no repeats in a row, and points per section, over 500 seeds. Every bypass wall can be climbed by steering into it, from lap 2 to 10. Every ramp's jump lands, from lap 1 to 10, at 85% to 110% of the expected pace.
- Physics: the ball settles at the pace, no tunnelling through a wall at 300 units/s, and no bump crossing tile seams.
- The same seed and inputs give the same run. Phase 3 adds: at 30, 60 and 120fps.
- The same seed and inputs give the same run with and without resizes in the middle (phase 3).
- Watchdog: a pinned ball, a `NaN` speed, a thrown error and a stopped loop each end the run once and restore the desktop. A 10-minute pause does not.

**Viewports (wallpaper in phase 1, game in phase 3).** Screenshot the wallpaper and the same frozen game
frame at 375×812, 812×375, 768×1024, 1440×900 and 2560×1440. Pixel size must be
identical in all of them. Framing must match across the landscape sizes, and the
tall sizes must follow the 0.75 rule.

**Performance budget (phase 3).** In Chrome at 1440×900: under 4 ms of
scripting per frame, no dropped frames in a 60 s run, and a steady 60fps at 4×
CPU slowdown. The game chunk is under 20 KB gzipped and is not in the initial
page load. If a device cannot hold 60fps, drop the drawing rate to 30. Physics
stays at 100 Hz.

Development builds count frames drawn, buffer allocations, grid redraws and React
renders. The counts must show no frames while paused or hidden, no allocations or
React renders during play, and no grid redraws while the wallpaper camera is still.

**Measured in phase 3** (production build, built-in browser, on this Mac):

| Check | Result |
| --- | --- |
| Script time per frame at 1440×900 | 2.5 ms median, 3.5 ms p99 |
| Script time per frame at 2560×1440 | 3.7 ms median, 4.8 ms at most |
| Frame rate at 1440×900 | 120 frames in 2 s |
| Frames drawn while paused | 0 |
| New buffers during play | 0 |
| Game code, gzipped | 15.9 KB, none of it in the initial page load |

**Measured in phases 5 and 6** (production build, headless Chrome, 1440×900, over
back-to-back unsteered runs): no dropped frames in 68 s of play at full speed with
the old tracks, and none in 23 s at a 4× CPU slowdown with the new ones. Every row
in 5.5 was checked with the old tracks, and most again with the new ones.

After the faster pace, ring tunnel and four new obstacles were added, drawing a frame
took 0.42 ms in Node, against 0.40 ms before. Frame rates then could only be
measured under Chrome's 30fps battery cap, where no frame was late at 4× slowdown.

**Not checked yet:** a real phone.

## 9. Decisions made

| Question | Decision |
| --- | --- |
| The boot window hides the ball on `/`. How do people find the game? | Leave the window alone and add a `play` terminal command. The ball is clickable wherever it shows |
| What happens to open windows? | Starting the game closes them all, and they stay closed afterwards |
| How long to hold after you die? | 1 s, skippable |
| Sound? | None in v1 |
