# Changelog

What changed for people who make games with Bones, newest first. Each version is a tag (`v0.1.0`) and a
[release](https://github.com/spacemandev-git/bones-games-engine/releases). `tools/bones version` tells which one you have.

Versions are MAJOR.MINOR.PATCH. While MAJOR is 0: MINOR goes up for new features, and for changes that ask you to change your game;
PATCH goes up when things are only repaired or made faster. Entries that ask something of you stand under **Changed** or **Removed** and say what to do.

## [Unreleased]

### Added
- The game `games/flight`: fly a small plane and a helicopter from a mountain airfield. Mail drops, a canyon run, a rescue above the clouds, short strips, and a formation race for two over the network. It uses 21 engine packages at once.
- `gfx`: `Post.least_scale` sets how far dynamic resolution may go down.
- `terrain`: `canyon x= z= reach=` keeps a canyon in one part of a large map, a `road` with `grade=0` is one level strip, for a runway, and levelled or painted ground stays so in fine tiles (`Map.calm`, `Map.painted`).
- `net`: `Online.enter` opens or joins a room from inside a game, not only from the settings at its start.
- `vehicle`: `Plane.state`, `Plane.set_state`, `Copter.state` and `Copter.set_state` give and take everything about a craft, for rollback and replays.

### Fixed
- Lamps that cast shadows no longer stop a game that draws `terrain`, `foliage` or `vgeo`, and those three now cast in their light.
- `terrain`: tiles change their level of detail without a visible jump, steep slopes show no saw teeth, and far mountains keep their shadows.
- `foliage`: distant trees no longer flash or get holes when they turn into images, and their shadows fade instead of jumping.
- `vgeo`: no cracks where simplified vertices left the packing grid.
- `sky`: clouds stand in front of water where they are nearer, and the light of the sky follows the hour smoothly instead of in steps.
- `gfx`: the last shadow cascade fades out at its end.

### Faster
- `vgeo.build` takes about half the time for models of many small loose pieces, such as a village.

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
