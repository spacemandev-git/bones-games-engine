# The Last Lamps (`voyage`)

Two lighthouses are dark and a storm is coming. Bring oil to Gull Rock, crates to Port Amara and oil to the Widow, then run
for home. About seven minutes. Sail hard and the cargo goes over the rail; stop beside it to hook it out again.

```
tools/play.sh voyage                       # in a window
tools/build-web.sh voyage                  # for the browser, same source
tools/play.sh voyage record|watch|check FILE [web]
```

| | keyboard | gamepad |
|---|---|---|
| steer; more or less sail and engine | A D; W S (or arrows) | left stick; triggers |
| cast off, moor, hook, speak; ease off | E; Space | A; B |
| mate takes the helm; horn | M; H | Y; X |
| chart; answers | C or Tab; 1 2 | Back |
| save, load | F5, F9 | |

Touch shows its own buttons. Keys, volumes and quality are in the settings screen.

## How it is put together
`Sim.tick` reads actions and changes `Voyage` 60 times a second. The game saves, hashes and replays that state.
`Sim.thaw` and `Play.resume` return an empty string on success or a reason the save could not be loaded. On failure, discard the simulation passed to `thaw`. `resume` keeps the current voyage intact.

| file | engine systems |
|---|---|
| weather | one storm clock that sea, sky, sails and sound all ask |
| sim, ship, pilot | phys (hull, sliding cargo, mooring), vehicle (`Boat`), water (heights), logic (actions, saves) |
| story | logic (dialogue, quests) |
| isles, scene | terrain, foliage, town, water, sky, gfx |
| models, rigging, crew | model (text recipes), cloth (sails, pennant, lines), anim (helmsman, keepers) |
| effects, beams | vfx (spray, rain, fire, smoke), lamp beams |
| camera, screens, sound | seq (chase, film shots), ui, mixer (thunder arrives late by its distance) |
| voyage, report | agent (probes, goals, markers), replay, voyages without pictures |

Settings for tests are listed at the top of `voyage.blood`; `BONES_BOT=1` sails by itself, `REPORT=0` sails without pictures.
Run its tests with `tools/blood test --release --timeout=60 games/voyage`: whole voyages take 40 s that way and minutes without `--release`.

## Numbers
- Bot: cutter home in 384 s, launch in 393 s, both 3 stars, 6 of 6 crates, 2.4 km.
- `tools/bones playtest voyage`: PASS, goals 5/5, controls 7/7, with a script that presses E and lets the mate steer:
  `--strategy scripted --play "wait 1s, 14x(press E, wait 0.5s), press M, 420x(press E, wait 0.9s)" --seconds 20`
- Replay: 25 500 ticks of each ship have the same hashes on x86 and ARM Linux; the cutter's also in the browser (macOS).
- CPU: 0.56 ms a tick, 0.49 of it the sea; sound 0.2 ms a tick. Sound: -21 LUFS in calm, -16 in the storm, peaks under -3 dB.
- Browser: 5.3 MB wasm, `gpuErrors: 0`.

**GPU, M4, 1920 x 1080: the goal of 16 ms was not reached in any run.** The Mac was never quiet: load 19 to 30, GPU 98 % busy with
other games, so these are upper bounds. Quietest / median ms, `TIMES=1 BONES_SYNC=1`:

| | whole picture | opaque | late | ao | water | cloud shadow | fog | final |
|---|---|---|---|---|---|---|---|---|
| day, `LEG=2`, run 1 | 23.1 / 60.3 | 5.5 / 11.8 | 7.8 / 27.6 | 7.8 / 27.8 | 1.1 / 2.3 | 1.3 / 2.1 | 0.7 / 1.5 | 0.1 / 7.2 |
| the same, run 2, quality 0 | 37.6 / 57.5 | 8.9 / 15.7 | 6.7 / 27.5 | 7.1 / 27.3 | 1.1 / 1.6 | 1.3 / 1.9 | 0.8 / 1.3 | 0.1 / 4.0 |
| the same, run 2, quality 1 | 49.6 / 81.1 | 11.3 / 24.8 | 17.6 / 36.0 | 11.2 / 36.4 | 1.2 / 2.5 | 1.3 / 2.2 | 0.9 / 1.5 | 0.2 / 10.0 |
| the same, run 2, quality 2 | 37.7 / 82.1 | 12.6 / 25.3 | 13.8 / 40.0 | 13.8 / 39.9 | 1.1 / 2.3 | 1.2 / 2.3 | 0.8 / 1.4 | 1.3 / 10.0 |
| storm, `LEG=3` | 29.9 / 72.9 | 4.9 / 11.0 | 7.7 / 33.1 | | | | | |

Slots overlap and include waiting for earlier passes: do not add them up. In a window the resolution drops to hold 14 ms.

## Limits
- In browsers the settings have no page for gamepads: pads the browser knows play as they come, and the feel or an unknown device is set up in the native game only. `u.pads_page()` would add it ([why not](../../docs/CONTROLLERS.md)).
- Measure again on a quiet M4 before believing any frame time; the noise hides even the difference between qualities.
- Gamepad and touch were checked by code and pictures, never by hand. Sound was measured, never listened to.
- Beating out of Gull Rock into the full gale, the mate can run the cutter aground (1 of 24 starts at odd places and hours, tried
  before the harbour towns moved; not repeated in full since).
- The mate knows only the route of the story. Sails and ropes follow the wind but do not push the ship; `vehicle` does.
