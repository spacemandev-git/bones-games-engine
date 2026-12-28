# Architecture

```
games/*            a game: init(), frame(), main, two web exports
engine/kit         the wiring games share: window, sky, camera, input, menus, and a world from a scene file
engine/<system>    one folder per system; plain data in, plain data or draw commands out
engine/graft       grafts, the mods of players: read, ordered, run in the box of engine/wasm, written with engine/nerve (GRAFTS.md)
grafts/*           grafts of this repository; games/GAME_api says what grafts of a game may do
engine/gfx         frame graph, shared WGSL, Batch mesh renderer
engine/app         main loop, quality, capture
engine/input       keys, mouse, fingers, gamepads, settings, log; its names begin with `app.`
engine/geo         meshes, materials, models, skeletons, ground, hits: data everyone exchanges
engine/par         threads natively, and on the web where the page may share memory (WEB_THREADS.md)
engine/live        models made while the game runs, a little in each frame: jobs of model in a row of par, shown by gfx
engine/kept        results kept from an earlier run or worked out by the build, under a key of all that they were made from
engine/plat        window, events, sound output, files, saves, clock, network; the host ABI of the platform
  native/*.c       this ABI over SDL3 and sockets
engine/rhi         typed GPU API over the host ABI of the graphics card; uses plat, never the other way
  native/gpu.c     this ABI over wgpu-native
  native/film.c    films, the half that every system shares; film_windows.c, film_apple.m and film_android.c read and decode (engine/video)
  web/host.js      both ABIs over WebGPU and the DOM
  web/webgl.js     a device over WebGL2 for browsers without WebGPU
engine/wgsl        WGSL to GLSL, for that device
engine/motes       particles on the processor, for that device
engine/held        parts that a browser build leaves out when no file of the game names them (PERFORMANCE.md, Size)
engine/sorting     lists in order, one copy of the code for all types
```

## Conventions
Metres, seconds, radians, kilograms. Right-handed, +Y up, -Z forward, counter-clockwise front faces. Linear Rec.709 colour, HDR.
Depth is reverse-Z (clear 0, `Greater`); shadow maps are standard (clear 1, `Less`). Four samples per pixel in the opaque and late passes.

## A frame
```
systems tick (`app.Ticks.due`: 0..n fixed 60 Hz steps, drawn between the last two) → batch.upload / system.upload → Frame.begin
compute passes of your own (particles, culling, water)
4 × begin_shadow … end        depth only, bind group 0 = bones_cast
begin_opaque … end            HDR, group 0 = bones
begin_late … end              HDR, blended; may read bones_scene_color and bones_scene_depth
                              (begin_behind … end_behind inside it: what glass or water should cover)
Frame.finish                  exposure, tone map, to the screen
interface over the top
```
Group 0 belongs to `gfx`. Yours start at 1. `BonesSurface` + `bones_light` + `bones_fog` light any surface the same way, so every improvement to `gfx` reaches every system.

## The shape of a system
```
pub struct Water { … }
pub fn Water.new(f: gfx.Frame, d: WaterDesc) -> Water needs { rhi.Host }
pub fn Water.tick(mut w: Water, …)                     // deterministic, CPU, fixed step; no services
pub fn Water.upload(mut w: Water, …) needs { rhi.Host }
pub fn Water.compute(w: Water, mut c: rhi.Cmd)
pub fn Water.cast(w: Water, mut c: rhi.Cmd)            // inside begin_shadow
pub fn Water.draw(w: Water, mut c: rhi.Cmd)            // inside begin_opaque
pub fn Water.draw_late(w: Water, mut c: rhi.Cmd)       // inside begin_late
```
Leave out what you do not need. Descriptions are plain structs with good defaults, so `WaterDesc {}` already looks right and an agent changes one field at a time.

## Agents first
- Every tunable is a named field with a unit and a range in its doc comment.
- Systems that make content take a text or struct *recipe* and a seed; the same recipe gives the same result everywhere.
- Bad input returns a sentence that says what to change, never a trap.
- State worth debugging can be printed as short text.

## Shared data
`geo.Heights` is the ground. `geo.Hit` is the answer to any cast, with a surface kind (`geo.ASPHALT`) that friction, sound and particles all read. `geo.Model` is any object, whether modelled, imported or generated.
