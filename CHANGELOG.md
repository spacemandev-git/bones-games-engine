# Changelog

What changed for people who make games with Bones, newest first. Each version is a tag (`v0.1.0`) and a
[release](https://github.com/spacemandev-git/bones-games-engine/releases). `tools/bones version` tells which one you have.

Versions are MAJOR.MINOR.PATCH. While MAJOR is 0: MINOR goes up for new features, and for changes that ask you to change your game;
PATCH goes up when things are only repaired or made faster. Entries that ask something of you stand under **Changed** or **Removed** and say what to do.

## [Unreleased]

### Added
- For films and stills, all off by default: `Post.lens` (depth of field that keeps sharp edges clean), `Frame.set_shadow_size` and `Frame.set_lamp_size`, `Post.scale` up to 2, `BONES_ANISO=16`, and `Batch.between`, `Drape.between` and `Vfx.look_back` for motion between ticks.
- `Stage.exposure`, `Stage.shadows`, `Stage.steady`, and lamps of your own in `Stage.lights`.
- Plants for close 4K pictures, off by default: `ForestDesc.picture`, `TurfDesc.floor`, `GrassDesc.fine`, `bark_pictures` and `fallen_leaf`.
- `terrain.ViewDesc.fine`: snow drifts, glitter and cracked rock close to the lens. Off by default.
- `water.WaterDesc.shore_detail` draws a beach down to bubbles and wet ripples, `fine_drops` in `fluid` drops that fill the picture. Off by default.

### Fixed
- `mixer.analyse` no longer names the slope beside a peak as a tone of its own.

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
