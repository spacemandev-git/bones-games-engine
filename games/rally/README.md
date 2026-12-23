# Tarn Valley

A hill rally on one road: 4.3 km from a lake village through a forest, over a moor and down to the finish. Three cars,
three kinds of weather that change on the way, up to three rivals, a ghost to follow, pace notes, medals and replays.
It exists to show that the engine's packages work together; everything in it is made by code, there are no asset files.

```
tools/play.sh rally                       play in a window
tools/build-web.sh rally                  the same source for the browser, into build/web/rally
tools/play.sh rally record run.tape       keep a run; `watch run.tape` shows it, `check run.tape [web]` proves it bit for bit
tools/bones playtest rally                the tester drives the stage by itself
tools/blood test games/rally --release    the rules (building the stage is too slow for a dev build)
```

## Playing

| | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Steer | A D, arrows | left stick | stick on the left |
| Throttle, brake | W S, arrows | triggers | throttle is on unless you brake |
| Hand brake | Space | B, right bumper | padlock |
| Back on the road (5 s) | R | Y | wait for the marshals |
| Camera: chase, bonnet, far, trackside | C | left bumper | eye |
| Pause | Escape, P | Start | pause |

- **Notes.** The nearest call is big, the next two small: direction, tightness (1 hairpin to 6 nearly flat), metres to go.
  The co-driver rings them as well: falling and on the left for a left bend, rising and on the right for a right one; the lower, the tighter; a third stroke
  means long.
- **Cars.** *Tarn R4* turns in best. *Vesper GT* has rear drive and the most power, and loses its tail on mud. *Boulder* is
  heavy and hard to upset.
- **Help.** None; stability control; or full, which steers and brakes in time while you hold the throttle.
- **Weather.** Mist that burns off, a golden evening, or a storm that breaks a quarter of the way up and clears on the moor.
  Rain takes a quarter of the grip on tarmac and dirt, an eighth on gravel.
- **Ghost.** Your best run with that car, weather and help. Without one, a pace car driven by the game goes ahead of you.
- **Medals.** From what the car manages by itself: bronze is 15 % slower, silver 1 % slower, gold 7 % faster.
- **Settings** has a quality choice: Low, Medium, High or Auto. Each holds 14.5 ms of GPU time by lowering the resolution when
  needed. Auto, the default, steps down a level when that would blur the picture too much, and climbs again with time to
  spare. It starts on High, in the browser on Medium, and on phones (`BONES_LIGHT=1`) on Low.
  `TOUCH=1` shows the buttons for fingers before the first touch.

## How it is put together

| File | What | Engine packages |
|---|---|---|
| `stage.blood`, `route.blood` | the valley from a terrain recipe; the road's line, heights, kinds, crests, notes; carving it into the land | terrain, vehicle (`Path`), geo |
| `land.blood` | trees, bushes and ferns; every trunk within 24 m is a collider | foliage |
| `layout.blood`, `props.blood` | village, gates, crowds, barriers, bales, boards: where they stand and how they look | town, gfx |
| `sim.blood` | the race: cars, clock, splits, penalties, rivals, resets. No drawing | phys, vehicle |
| `save.blood` | best times, ghosts, the pace car | logic |
| `road.blood`, `sky.blood`, `scene.blood` | the road's surface, sun and weather over time, one picture in its passes | gfx, sky, water, foliage, terrain |
| `variant.blood`, `season.blood` | another drive from every number, for recordings; summer, autumn and snow as other colours of the same land | agent, foliage, terrain |
| `cars.blood`, `fx.blood`, `cams.blood` | bodies, numbers and lamps; dust, mud, spray, smoke, sparks, straw, rain; cameras | vehicle, vfx, seq |
| `auto.blood` | quality that finds its own level | |
| `sound.blood` | motors, tyres by surface, wind, rain, crowd, knocks, notes, music that follows the pace | mixer |
| `hud.blood` | instruments and menus from plain values | ui |
| `rally.blood` | modes, input, recording, tools | app, logic, agent |

- **One step, one order.** `Race.step` runs at 60 Hz: drivers choose, `vehicle` turns wheels and tyres into a force and a
  torque, `phys` moves the bodies among trunks, walls, barriers, bales and each other, and the clock looks where they are.
  Wheels feel the height field itself, with the kind of ground of the road they are on.
- **Replays.** A tape keeps the setup, the input of every tick and a hash of every car and loose thing. The same tape gives
  the same bits on macOS, Linux (x86-64 and arm64) and in the browser.
- **Rivals and the pace car** use the player's rules. Their speed comes from the bends, the ground and the rain.
- **The start** builds the stage in 23 parts, one a frame, behind a loading screen.

## Tools

`RALLY_BOT=1` lets the car drive itself. `CAR WEATHER HELP RIVALS QUALITY` set a race, `RALLY_FROM=1150` starts it at that
metre, `RALLY_FIXED=0.85` draws at that share of the size whatever it costs, `RALLY_CAM=bonnet|far|side` picks a camera, `RALLY_PAGE=setup|times|settings|pause|results|replay` opens a page.
`SHEET=folder/ SHEET_STEP=200` takes a picture every 200 m, `BONES_FAST=8` runs 8 ticks a frame.
For films: `RALLY_PACK=13,28` puts the rivals so many metres ahead, `RALLY_NERVE=1.1` lets the bot drive harder, `RALLY_DUST=3` throws up three times the dust.
`RALLY_TRACE=all build/rally` drives every car in every weather without a window in a few seconds and prints a line for each.

## Numbers

- **Stage.** The driver finishes all 36 runs (3 cars, 3 weathers, 0 to 3 rivals) in 214 to 250 s, with at most one
  reset. Hashes are the same on macOS arm64, Linux x86-64 and Linux arm64.
- **Replay.** A storm run with three rivals, 13,536 ticks, gives the same bits natively and in the browser.
- **Playtester.** Passes: 12 of 12 goals, 7 of 7 controls, holding the throttle with full help.
- **Size.** 4.4 MB of wasm. **CPU:** 1.3 to 3.5 ms a frame.

GPU on a plain M4 (10 cores), quality High, 1920x1080, load 5 to 14, best of three. Passes overlap on Apple chips, so the frame is less than
their sum. Slots: 1 opaque, 2 late, 26 ambient occlusion (2 and 26 mostly wait for 1), 32 middle shadow.

| Held scene, resolution fixed | Frame | Longest pass | Late | AO | Middle shadow |
|---|---|---|---|---|---|
| Wood, metre 1200 | 22.6 ms | opaque 14.5 | 13.4 | 14.1 | 2.6 |
| Moor, metre 3000 | 14.6 ms | opaque 9.5 | 8.2 | 8.7 | 0.6 |
| Wood on Medium (85 %) | 19.1 ms | AO 10.6 | 10.2 | 10.6 | 2.8 |
| Wood on Low (66 %) | 13.4 ms | opaque 6.4 | 5.9 | 6.1 | 2.0 |

The table is from before the road hid the land under it and before leaves and levels got cheaper. Since then the held wood, drawn
at the full 1920x1080, takes 19.0 ms on High, 16.1 on Medium and 14.1 on Low (cheapest of about 200 frames, on a busy machine).

**High still misses 16 ms at full resolution in the wood**, and driving costs more than standing (27 to 32 ms before these
changes). The budget keeps the frame rate by drawing smaller. Which level Auto settles on there on a calm M4 is not measured yet.

**Browser.** Chromium on the same Mac, 960x540, Auto, while other programs used the graphics card: 54 to 60 frames a second,
ready 3 s after the page. Download 4.4 MB, 1.7 with gzip.

**Dust** of three cars, NVIDIA GB10 shared with other programs, 1920x1080 at full resolution, median and 95th percentile of the same 180
frames: from the driver's camera the late pass takes 0.41 / 0.87 ms with it and 0.16 / 0.21 without, from a camera low in the dust
(`games/trailer/shots/rally.shot`)0.52 / 1.60 and 0.22 / 0.32. Moving and lighting it takes 0.17 ms more. That is High; Medium makes 65 % of the puffs, Low 35 %,
each a little larger. Not yet measured on an M4.

## Limits

- In browsers the settings have no page for gamepads: pads the browser knows play as they come, and the feel or an unknown device is set up in the native game only. `u.pads_page()` would add it ([why not](../../docs/CONTROLLERS.md)).
- High needs a faster GPU than a plain M4 to draw the wood sharply; see above.
- One stage, driven one way. No damage: knocks cost time only.
- Notes are tones and signs, not speech.
- The drivers in rivals and full help keep a margin and brake early; they do not slide the car on purpose.
- Trackside cameras avoid trunks, banks and houses, but a branch may still hang into the picture.
- Phones get the touch layout, and tests check that every page fits them; it has not been played on a real phone.
