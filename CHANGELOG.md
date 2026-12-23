# Changelog

What changed for people who make games with Bones, newest first. Each version is a tag (`v0.1.0`) and a
[release](https://github.com/spacemandev-git/bones-games-engine/releases). `tools/bones version` tells which one you have.

Versions are MAJOR.MINOR.PATCH. While MAJOR is 0: MINOR goes up for new features, and for changes that ask you to change your game;
PATCH goes up when things are only repaired or made faster. Entries that ask something of you stand under **Changed** or **Removed** and say what to do.

## [Unreleased]

### Changed
- Five Beacons: the mountains behind the coast have gullies, ledges and scree, where one smooth orange wall stood.
- Five Beacons: the five dots that count the beacons can be seen, and the touch hint fits on a phone.
- The ruins: the two switches say what they show, candles wake ahead of the ranger, and the end names what still sleeps.
- The cast: faces keep a little light away from the fire, and the words say how to light the lanterns.
- The isles: the help stands on a dark plate and is larger; the camera goes round houses and under trees instead of into them.

### Fixed
- Five Beacons: the keeper's thighs no longer come through the tunic; the cloak makes room for the swinging hem.
- The ruins: nobody runs on the spot against a wall, a pillar or the altar.
- The cast: one sound button instead of two; on a phone the buttons make room for the walking thumb; neighbours no longer stand before the lens.
- The jungle: beside a cliff the camera changes shoulders and goes round; it no longer looks at rock, into the explorer or down on her from above.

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
