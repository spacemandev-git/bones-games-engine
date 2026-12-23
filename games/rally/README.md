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
- **Settings** has a quality choice (Low, Medium, High). Each holds a GPU budget by lowering the resolution when needed.
  The browser starts on Medium.

## How it is put together

| File | What | Engine packages |
|---|---|---|
| `stage.blood`, `route.blood` | the valley from a terrain recipe; the road's line, heights, kinds, crests, notes; carving it into the land | terrain, vehicle (`Path`), geo |
| `land.blood` | trees, bushes and ferns; every trunk within 24 m is a collider | foliage |
| `layout.blood`, `props.blood` | village, gates, crowds, barriers, bales, boards: where they stand and how they look | town, gfx |
| `sim.blood` | the race: cars, clock, splits, penalties, rivals, resets. No drawing | phys, vehicle |
| `save.blood` | best times, ghosts, the pace car | logic |
| `road.blood`, `sky.blood`, `scene.blood` | the road's surface, sun and weather over time, one picture in its passes | gfx, sky, water, foliage, terrain |
| `cars.blood`, `fx.blood`, `cams.blood` | bodies, numbers and lamps; dust, mud, spray, smoke, sparks, straw, rain; cameras | vehicle, vfx, seq |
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
metre, `RALLY_CAM=bonnet|far|side` picks a camera, `RALLY_PAGE=setup|times|settings|pause|results|replay` opens a page.
`SHEET=folder/ SHEET_STEP=200` takes a picture every 200 m, `BONES_FAST=8` runs 8 ticks a frame.
`RALLY_TRACE=all build/rally` drives every car in every weather without a window in a few seconds and prints a line for each.

## Numbers

NUMBERS

## Limits

- One stage, driven one way. No damage: knocks cost time only.
- Notes are tones and signs, not speech.
- The drivers in rivals and full help keep a margin and brake early; they do not slide the car on purpose.
- Trackside cameras avoid trunks, banks and houses, but a branch may still hang into the picture.
- Phones get the touch layout, and tests check that every page fits them; it has not been played on a real phone.
