# Changelog

What changed for people who make games with Bones, newest first. Each version is a tag (`v0.1.0`) and a
[release](https://github.com/spacemandev-git/bones-games-engine/releases). `tools/bones version` tells which one you have.

Versions are MAJOR.MINOR.PATCH. While MAJOR is 0: MINOR goes up for new features, and for changes that ask you to change your game;
PATCH goes up when things are only repaired or made faster. Entries that ask something of you stand under **Changed** or **Removed** and say what to do.

## [Unreleased]

### Added
- Threads in the browser: `par.chunks` runs on up to four threads there, with no change to your game and with the same bits. Build again with `tools/build-web.sh` or `tools/pack.sh` and publish the whole folder: it holds a second game file and `isolate.js`. A static host needs no settings, and threads start with a player's second visit; on itch.io switch on "SharedArrayBuffer support". Without them the game runs on one thread as before. [How it works](docs/WEB_THREADS.md).

  What it gives, in Chromium on an M4 Mac at 960x540:

  | Scene | Frames per second, 1 thread | 4 threads | Game code per frame, 1 thread | 4 threads |
  | --- | --- | --- | --- | --- |
  | 25,000 walkers finding their way | 18 | 60 | 53.3 ms | 7.7 ms |
  | 6,000 falling bodies | 10 | 48 | 95.4 ms | 13.8 ms |
  | 3,000 falling bodies | 55 | 60 | 12.6 ms | 7.0 ms |
  | 10,000 walkers | 59 | 60 | 6.5 ms | 2.8 ms |
  | A cloth curtain; 4,000 dancers | 56 to 60 | 54 to 56 | 3 to 4 ms | no gain |

  Big crowds, much physics and the making of large worlds gain. Light scenes do not, nor do those that wait for the graphics card.
- `foliage.grow_in` grows a plant in a bark that you made yourself, and `geo.Steps` is an exact, quick table for a rising function from 0..1 to a byte, such as a colour curve.
- `swift tools/test/safari.swift build/web/GAME` runs a web build, or every scene of a built site, in Safari's engine on a Mac: first picture, frame rate, GPU errors, a screenshot.
- When a browser game needs more than ten seconds to start, one line on the console says when each step was done: graphics card, helpers, game file, shaders, pictures.
- `tools/test.sh`: every test side by side; `--changed` runs only those your changes touch.

### Faster
- Loading: models are shaded in half the time, plants are painted faster, and a browser game with sound no longer stands still for up to a second while the sound starts.
- The first visit in Safari is shorter: a game that loads goes on while its shaders are prepared, those of the first picture come first, grass takes two pipelines instead of six, and the ground one instead of two.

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
