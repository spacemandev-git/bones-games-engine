# Worlds that others change

A finished game can go on growing in the hands of other people. There are two ways in, and they are for different people:

| | A **graft** | An **organ** |
| --- | --- | --- |
| For | players: they change a game that somebody has finished | makers of games: they add a finished part to their own |
| How | one file, dropped on the game's window, also in a browser | a command, and the part is built in |
| May do | only what the game offers; no files, no network, no clock | everything the game may, at full speed |
| Trust | **Grafts run in a closed box that nobody independent has checked yet. Switch on only grafts from authors you trust.** The box has a limit on work and memory | it is code in your game like any other: read it, and **add only organs from authors you trust** |
| Example | a wolf made of moonlight, a winter, another way to play | rain that comes by itself, a fishing rod |
| All about it | [GRAFTS.md](../GRAFTS.md) | [ORGANS.md](../ORGANS.md) |

Both are written in Blood, the language of the game itself.

![Four pictures: a garden in snow, a wolf that attacks the hero, two shining drops to gather, and the menu page Mods with its switches](../grafts.webp)

*One game, `start_top`, with three grafts, and the page of its menu where players switch them.*

**You need** a working checkout: [README, Quick start](../../README.md#quick-start), steps 1 and 2. Run everything from its folder. Players of a finished game need nothing.

## Write a graft

`start_top` is a garden at night with jellies that climb out of wells. It takes grafts.
```sh
tools/bones graft new my_first start_top
tools/bones graft build my_first
tools/bones graft test my_first
```
The last one plays twenty seconds without a window, with somebody fighting, and leaves a picture, `build/grafts/my_first.png`. In its corner stands what this graft did: "6 fallen, and an imp
for each". Where a jelly falls, an imp climbs out.
On a busy Mac building took 15 to 45 s the first time and the test one and a half to three and a half minutes, most of it for the first build of the game.
Without a graphics card, build as above and test with `BONES_DRAW=0 tools/bones graft test my_first`; the picture then stays empty.

What it does stands in `grafts/my_first/my_first.blood`. The game calls `on` when something happens, and `garden.World` holds all that a graft may do.
`garden` is the name that the maker of `start_top` gave to the list of what its grafts hear and may do. The list is a small package of its own beside the game, `games/start_top_api`; every
game that takes grafts has one, `games/GAME_api`. Keep the game open while you work: `tools/bones graft play my_first`
shows it, and each new `graft build` arrives in the open game.

To give it away, pack it. The one file that comes out, some 30 KB, goes onto the window of the game. Its version is the line `version` in `grafts/my_first/graft.toml`; the name of the file
is up to you, and without one you get `my_first-1.0.graft`:
```sh
tools/bones graft pack my_first build/my_first-1.0.graft
```
[Your first graft in ten minutes](../GRAFTS.md#your-first-graft-in-ten-minutes) goes on from here, with a model of your own. Before you write one for another game, read its list of events
and wishes, `games/GAME_api/api.blood`:
**what is not in it, no graft can do.**

## Open your own game to grafts

You decide what others may do. Four steps, all in `games/start_top/grafts.blood` to copy from:
1. **A list**: a small package `games/my_game_api` with one `enum Event` (what the game tells) and one `service World` (what a graft may ask for). Your comments in it are the manual for others.
2. **Tell and answer**: each tick, hand out the events, then answer each wish or refuse it with a reason.
3. **A page in the menu** that lists the grafts and switches them. `kit` draws it. Leave its line `graft.TRUST` there: it tells players whom to trust.
4. **A beginning**: a file `new.txt`, which `tools/bones graft new` copies for whoever starts.

Begin with few wishes, and check every number that comes in. You can add events and wishes at any time; taking one away breaks the grafts that use it.
The code for each step: [Let your own game take grafts](../GRAFTS.md#let-your-own-game-take-grafts).

## Put an organ into your game

```sh
tools/bones new my_lake --kind third
tools/bones organ list
tools/bones organ add weather my_lake          # shows what it brings and may touch
tools/bones organ add weather my_lake --yes    # does it
tools/bones check
```
That is all the code it needs: `add` has written the organ into `package.blood` and `my_lake.blood`. The weather now changes every few minutes by itself. To have rain from the start and for good, say so
in the scene, `games/my_lake/assets/village.scene`, with these two lines, and look after a while:
```
entity rainy at=0,0,0
  weather first=rain minutes=0
```
```sh
tools/bones screenshot my_lake --play "wait 25s" --out build/rain.png
```
It rains. `tools/bones organ undo` takes the organ out again; then take its two lines out of the scene as well. One from somebody else comes the same way, from its address:
`tools/bones organ add github:owner/tide@v0.1.0 my_lake`. Look at what it shows, and at the source, before you say `--yes`.

## Write an organ

```sh
tools/bones organ new glow             # organs/glow: works already, with tests and a demo
tools/blood test organs/glow
tools/bones organ demo glow            # games/glow_demo, to play it
```
It is a struct with the moments you need (`tick`, `show`, `interface`, …), and it can listen to other organs without knowing the game: [Your first organ, in ten
minutes](../ORGANS.md#your-first-organ-in-ten-minutes).
To publish it, push it to a public repository with a tag; that is all.

## What else is possible

- **Several players with grafts.** Everybody in a round needs the same ones. A room checks that at its door, names the difference, and the host can lend its own after the guest has agreed:
  [Several players](../GRAFTS.md#several-players).
- **Grafts beside a game on the web.** Put them into the game's folder, and a link switches them on: `index.html?BONES_GRAFTS=grafts/ghost_wolf.graft`. A link cannot bring files from
  anywhere else, for anybody can write one.
- **A graft without code**: `grafts/frost_garden` only replaces files of the game and turns summer into winter.
- **From one to the other**: both are Blood, so a graft that proves itself can become an organ, or part of the game.
- **A world for many** runs grafts on its server only, for now; players see what they do.

## Limits

- A graft's code is about 25 times slower than the game's own. That is plenty for rules and some hundred things, not for pictures or physics.
- By default a graft gets up to 3 million instructions a tick and 1 MB of memory. All grafts together share 6 million instructions a tick. Calls to the game and work done before a timeout count toward that limit. When a graft runs out, the game goes on without it.
- Never make shaders from text that came from a player, a graft or a room.
- Grafts cannot talk to each other or bring sounds as code. There is no catalogue to download from.
- The box has been tested with thousands of damaged and hostile files. What a graft says or shows may still be rude.
- An organ is somebody else's code in your game. Read it before you build it, above all functions that ask for `rhi.Host` or `plat.Plat`: when your game calls them, they reach files and the network. No organ by others is listed yet.
