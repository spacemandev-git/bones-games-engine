# Changelog

What changed for people who make games with Bones, newest first. Each version is a tag (`v0.1.0`) and a
[release](https://github.com/spacemandev-git/bones-games-engine/releases). `tools/bones version` tells which one you have.

Versions are MAJOR.MINOR.PATCH. While MAJOR is 0: MINOR goes up for new features, and for changes that ask you to change your game;
PATCH goes up when things are only repaired or made faster. Entries that ask something of you stand under **Changed** or **Removed** and say what to do.

## [Unreleased]

### Added
- Ten small complete games to start from: `tools/bones new NAME --kind first`, or `third`, `side`, `top`, `boat`, `flight`, `race`, `tiles`, `click`, `coop`. Six of them keep their world in a scene file that the running game follows.
- [`kit`](engine/kit/README.md): the wiring every game shares, so that a small game fits in 200 lines: window, sky, camera, keys and gamepad, menus, settings, heroes, vehicles, creatures that chase, levels with pickups, goals, gates and people, films, and `kit.Country` for landscapes.
- A shared library in `library/`: 87 models, 70 materials, 46 effects and 124 sounds. `tools/bones assets search "something to sit on"` finds them by words.
- `tools/bones` makes content as well: `model`, `mat`, `sound`, `vfx`, `terrain`, `town`, `scene` and `seq` describe, change, draw and check without a game. `preflight` checks a whole game before you show it, `guide` explains one topic.
- `tools/bones playtest`: goes back in time instead of starting anew, leaps gaps, fights what takes many blows, checks the gamepad, and with `--web` repeats its best run in the browser.
- Input scripts and tools can press and move a gamepad, natively and in browsers.
- [`theatre`](engine/theatre/README.md) plays a film's sounds, effects, clips and voices by name; actors speak their subtitles with moving lips.
- `seq`: recorded films hold stereo sound; accents, folded subtitles, and framing for narrow pictures.
- `mixer`: babble voices from text, sound that comes round corners and through doorways, hearing by direction for headphones, Ogg Vorbis files, more musical styles, stingers and changes of song in time.
- `anim`: faces in clips, from recipes, speech and glTF; people who stagger, fall and get up (`Walker.shove`, `Doll`); dogs, horses and cats steered live (`BeastWalker`); two moves for getting up.
- `gfx`: `Post.lens`, a depth of field that keeps sharp edges clean; `Frame.blur_from` chooses the camera that motion blur starts at.
- `sky`: looks, a whole mood under one name (`sky.Look.named("rainy_dusk")`) or in a few lines of text.
- `vfx`: smoke goes behind glass and under water. Call `fx.draw_behind(mut frame, batch, mut cmd)` just before `batch.draw_late`.
- `vfx`: `fit` takes a reference film apart into layers, reads AVI, and says how far off the effect was and is.
- [`floorplan`](engine/floorplan/README.md) and `plans`: a drawing of a floor plan, or a plan written in letters, becomes a house with doors, stairs, windows, roofs and furniture.
- `water`: any number of rivers and lakes, as long as they share 32 styles; the rivers of `terrain` flow in it.
- `gltf`: levels of detail in one file, export of models with a texture atlas. `sprite`: isometric pictures from solids (`Lump`).
- `phys`: `World.drive_to` turns a joint towards a rotation; a `World` can be cloned.
- `net`: up to 1,024 viewers watch a match through the relay with a watch code that does not lead back to the room (`Online.present`, `net.Watch`). The [README](engine/net/README.md) tells how to run a relay.
- [27 short recipes](docs/RECIPES.md) for common wishes, each taken from code that is built and tested.
- Experimental, native only: sun shadows and reflections traced by the graphics card, with [`rays`](engine/rays/README.md) and a wgpu-native you build yourself: [docs/RAY_TRACING.md](docs/RAY_TRACING.md).
- `gfx`: levels of detail. `Batch.add_levels` draws a model with fewer triangles the smaller it is on screen, and as a picture at the far end; `Batch` also draws morph targets and models with several skeletons.
- `gfx`: `Environment.roofs` keeps sky light out of houses, `Light.room` keeps a lamp's light inside its walls, and parts that glow no longer shade their own lamp.
- [`globe`](engine/globe/README.md): a whole planet, from orbit down to the grass, from a seed or from map data in files.
- Worlds without a border: `Frame.rebase` and `sky.View.east`/`south` let a game move its origin while light, shadows and clouds stay where they are.
- `gi`: light settles in about 8 frames after a start or a cut; `Gi.stir` says that much has changed at once.
- `sky`: falling rain and snow (`Sky.draw_rain`, `Weather.SNOW`) and lightning with a bolt you can see.
- `water`: breakers curl over and land, wakes reach 256 m, and `Water.spray` tells where water flies. `fluid`: `Liquid.mesh` turns a splash into a mesh.
- `town`: attics, a great tower to climb, stairs wide enough to walk. `city`: shops to walk into, courtyards, cars that drive to places and never touch at junctions.
- `terrain`: islands that join into an archipelago, and maps from heights made elsewhere (`over`). `vgeo`: copies can be stretched, meshes dropped.
- `logic`: `Actions.tap`, so buttons on the screen leave the keys working. `nav`: `Crowd.place` for cuts and loaded games. `anim`: `Walker.follow` climbs stairs smoothly.
- For films: movement between ticks (`Batch.between`, `Drape.between`, `Vfx.look_back`), sharper shadow maps (`set_shadow_size`, `set_lamp_size`), pictures drawn up to twice as large (`Post.scale`), and `Stage.steady`, which keeps the quality.
- `stage`: `exposure`, `shadows` and your own `lights`.
- Films of a running game with real motion blur, camera keys and colour: `games/film` for any demo, `tools/film.sh` to run it, and [the trailer](docs/trailer.md) as an example.
- Two larger games to play and read: Lantern Eve (`games/village`), an evening in a village, and The Last Lamps (`games/voyage`), a ship between islands in a storm.
- `BONES_TIMES=1` prints what every GPU pass of a native game cost.

### Changed
- `net` speaks protocol 2: old and new games cannot play together, and an old relay does not fit. Build the relay again, put it up, and give all players the new game.
- `net`: room codes that the game makes have 16 letters instead of 6, so that nobody can guess them. Make room for them on your screens. Codes you choose yourself still work; under 13 letters the log warns.
- `tools/relay` allows 32 connections from one address. Behind a proxy start it with `--proxy X-Forwarded-For`, for a school or an event raise `--per-address`.
- Linux releases from `tools/pack.sh` start on every system with glibc 2.31 or newer, not only on ones as new as yours. Run `tools/fetch-native.sh` once more before you pack: it fetches what this needs.
- `vfx`: smoke throws a soft shadow of the sun on the scene and is lit by the glow of other effects. Look at your effects again: scenes with much smoke become darker below it.
- Errors about a wrong buffer, texture or pipeline name the kind of thing that was expected.
- `gfx`: lamps cast shadows in every demo now. If your game loops over `0..gfx.CASCADES`, loop over `frame.shadows()` instead to get them; give lamps that only tint `shadow: false`.
- `gfx`: glass with `alpha: .Blend` is a thin wall that shows what is inside it. Leave `.Blend` out for solid glass that bends light.
- `gfx` and `sky` take more GPU timer slots. If you time passes of your own, use the slots that the [`gfx` README](engine/gfx/README.md) calls free.
- Model recipes: a `loft` with a negative size, or with an empty section in the middle, is refused; it used to give a wrong shape. For a line of points use `pipe`.

### Fixed
- `anim`: held feet roll over heel and ball instead of sliding (5 mm a step, was 56), feet no longer jump between walk and run, paws no longer drag in fast gaits, and distant people in crowds move evenly.
- `sky`: far clouds no longer flicker in front of trees at dusk, and puddles mirror whole clouds.
- `seq`: a `Group` shot no longer drifts to its default distance.
- Native games: writing a file makes its missing folders.
- Model recipes: `ground=no` means no. A `param` or loop variable that hides a material (`param paint=0.3`, then `mat=paint`) is named in the error, as is a length given beside `from` and `to`.

- `mixer`: the report on a sound names only tones that are really in it.
- `foliage`: flowers keep their shape further away on large pictures.
- Demos: no slit of sky under the islands of Isle, no holes in the mist of Jungle, no sky in the puddles beside the walls of Ruins.

### Faster
- `net`: snapshots for players in a crowd take less than half the time.
- Pictures and tests of native games compile only the shaders they use, and keep them between runs on macOS.
- Light, shadows and cut-out leaves cost a quarter to a third less on the GPU, and far shadows of the sun are redrawn less often.
- `water`, `sky`, `vgeo`, `fluid`, `town` and `city` cost less in every scene; streets take about half the GPU time they did.

## [0.1.0] - 2026-12-22

The first complete version, kept private: 0.2.0 is the first public one. Needs the Blood compiler 0.0.19.

### Added
- 35 engine packages in Blood: rendering and light, worlds, physics and vehicles, animation and characters, gameplay, effects and fluids, sound, interface and 2D, 3D models from text, multiplayer, films, assets. The [README](README.md#features) lists them.
- Native games for macOS (Metal) and Linux x86-64 and arm64 (Vulkan), and browser games (WebGPU) from the same source.
- `tools/bones`, on the command line and as an MCP server: agents make a game, build it, look at it, play it, test it and pack it.
- A skill that teaches coding agents to make games with Bones: `skills/bones`.
- 38 demos and small games. Eight scenes to play in the browser at [bloodandbones.dev](https://bloodandbones.dev/), with films for browsers without WebGPU.

### Known limits
- No Windows build. Browser games run on one thread. No hardware ray tracing.
- In Safari the first visit to a large scene can take a minute, while Safari prepares the shaders.

[Unreleased]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.1.0...main
[0.1.0]: https://github.com/spacemandev-git/bones-games-engine/releases/tag/v0.1.0
