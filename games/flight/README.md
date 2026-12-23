# High Country (`flight`)

A small plane, a helicopter and sixteen kilometres of mountains, coast and cloud. Five missions with medals, and free flight:

| mission | what to do |
|---|---|
| First post | take off, drop three parcels inside three circles, land at home |
| Canyon run | nine rings down between the walls |
| Above the clouds | by helicopter through a closed layer to Summit Hut, take three climbers aboard, bring them down |
| Short strips | land at Gull Point (420 m) and at The Ledge (380 m, with a drop at its end) |
| Formation race | ten rings, two planes; each second flown wing to wing takes half a second off both clocks |

```
tools/play.sh flight                       # in a window
tools/build-web.sh flight                  # for the browser, same source
tools/play.sh flight record|watch|check FILE [web]
tools/net-two.sh flight                    # two pilots on this machine; or Formation race, Two pilots, in both windows
```

| | keyboard and mouse | gamepad |
|---|---|---|
| nose down, up; bank | W S; A D (or arrows, or drag with the right button) | left stick |
| power; rudder; brakes | R F (or Shift, Ctrl); Q E; B | triggers; LB RB; X |
| parcel; flaps | Space; G | A; up |
| view; map; pause | C; M; Escape | Y; Back; Start |

Touch shows a stick and buttons. The stick asks for a bank and a climb and the flaps look after themselves; "Direct controls" in the
hangar moves the surfaces instead. Keys, volumes and quality are in the settings.

## How it is put together
`Sim.step` (sim) turns one word of input per craft into the next state, 60 times a second. Tapes, rollback and the autopilot use only that.

| file | engine systems |
|---|---|
| land, built | terrain (recipe, canyon, levelled strips), town (hamlets), geo |
| mission, sim, pilot, arena | vehicle (`Plane`, `Copter`), phys (parcels), logic (records, tapes), net (`net.Game`, rollback) |
| scene | sky, water, foliage, vgeo (crags and hamlets), gfx, and the quality levels |
| actors | cloth (parachutes, windsocks, wreckage), vfx (trails, exhaust, dust, rotor wash) |
| views, sound, hud | seq (cameras), mixer (engine, wind, music), ui |
| flight, tools | menus, the race for two, agent (probes, goals, markers); flights and pictures for tests |

For tests: `MISSION=canyon`, `SKIP=ticks`, `BONES_BOT=1` (autopilot), `QUALITY=0..2`, `PAGE=hangar`, `TRIAL=all` (every mission without
pictures), `MOTION=mission:tick:pictures:step` (pictures for finding pops), `TOUR=x,z,height,yaw,pitch;…`.

## Numbers
- Autopilot: mail 396 s, canyon 139 s, rescue 413 s, short strips 644 s, race 276 s, no crash; the same hashes on x86 Linux and an M4.
- Race for two with 120 ms, 20 ms jitter, 5 % loss: 3600 ticks, same hash, 270 rollbacks, deepest 10, 900 bytes of state. Also native against browser.
- A tape of a mail flight, 23,800 ticks, replays the same natively and in Chromium.
GPU_TABLE
- Browser: 5.9 MB of wasm (2.2 MB compressed). Loading screen after 0.1 s, the mountains after 6 to 10 s. 57 to 60 frames a second at 960 x 540 on an M4.
- Popping: 0.01 to 0.26 blocks of 16 pixels jump per picture along the mail and strip flights, at two ticks between pictures.

## Limits
- The two planes of the race pass through each other. The autopilot flies for whoever leaves; coming back within a minute gives the seat back.
- Browsers reach another machine only through a relay (`BONES_RELAY`).
- Crags and hamlets cast no shadow from more than 300 m towards the sun. Far peaks show through small gaps in puffy clouds.
- The cockpit is plain: a dash with instruments, no pilot. Parcels past the 24th take the place of those that have lain longest.
- `tools/bones playtest` cannot fly: it checks the missions with the autopilot, and holds keys to see that they answer.
