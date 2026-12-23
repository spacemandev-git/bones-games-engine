# Changelog

What changed for people who make games with Bones, newest first. Each version is a tag (`v0.1.0`) and a
[release](https://github.com/spacemandev-git/bones-games-engine/releases). `tools/bones version` tells which one you have.

Versions are MAJOR.MINOR.PATCH. While MAJOR is 0: MINOR goes up for new features, and for changes that ask you to change your game;
PATCH goes up when things are only repaired or made faster. Entries that ask something of you stand under **Changed** or **Removed** and say what to do.

## [Unreleased]

### Added
- `games/rally`, Tarn Valley: a hill rally over 4.3 km with three cars, three kinds of weather, rivals, ghosts, pace notes, medals and replays. It puts terrain, foliage, town, sky, vehicle, phys, vfx, mixer, ui, seq, logic and agent to work together.
- phys: `World.ballast` gives a shape another centre of mass and inertia, as a low car needs.
- foliage: `ForestDesc.shade` lowers the detail of tree shadows alone; 0.4 is hard to tell from 1 and costs about half.
- agent: `Agent.loading()` tells tools that a game is still loading, so that they wait.
- `tools/bones playtest` drives: it holds the throttle and steers after a marker that keeps ahead of a vehicle.

### Fixed
- foliage, terrain: a lamp that casts shadows no longer stops the game.
- vehicle: replacing skid marks while a `MarksView` draws them no longer stops the game.
- gfx: rain leaves soil and turf rough, puddles have ragged edges and stand on level ground only.
- terrain: a moving sun no longer costs one slow frame in eight; far shadows follow it over eight frames.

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
