# land: what stood still, and what was done about it

## Finding: the two stops of `start_world` are people, not land

`start_world` stood still for 283 and 217 ms after play begins (0.5.0 the same; the merger's figures). The brief took that for land. It is not:

- The merger's own files put both gaps into the zone `simulate`, with 188 to 412 buffers made. The land is there by then: frame 0 builds it, before the first picture.
- Profile of the untouched starter, frame by frame: frames 33 to 39 each make one person, `Game.see` → `Game.dress` → `Kit.actor` → `cast.build_with`, nine tenths of each of those frames.
- The game dresses one person in a tick. A frame that was slow owes more ticks, and so dresses more people: that is how one gap grows to 283 ms.

## What was done

**1. Less work, same bits.** `Rig.set_pads` reckoned its sixty directions again for every point; hats asked every triangle of the hair; every person painted its own pictures of cloth. Now once each (`cast.Swatches` shares the pictures). `Actor` carried 2 MB of its model along and no longer does. Fingerprints of 29 characters (shapes, materials, pictures, measures) are the same before and after.

**2. The close-up shape comes later.** Two thirds of a person's work is level 0, and nothing the rules read needs it: every measure of `Cast` comes from levels 1 and 2. So `Kit.actor` gives the person at once with level 1 standing in for level 0, and `Kit.begin` finishes level 0 in steps: `par.Later` with `Kit.spare`, the types and the one share of `live` (`notes/live.md`). There is no second budget.
- `Kit.at_once()` (no window, films, a tool playing): all at once, as before.
- `look painted` needs level 0 for its measures: whole at once, as before.
- The stand-in goes into a number of `Batch.reserve`, and `Batch.fill` puts the finished model there: `live`'s functions. My own `Batch.replace` is gone again.
- The work goes on where a scene ends, behind `held.dressing`: called at the start of a frame it brought the maker of people into flat games, and at the end of a scene into those that never name anybody. A browser build leaves it out when no file says `.actor(` or `npc`; then `Kit.actor` makes everybody whole at once.

## Measured

Untouched starters in Chrome on SpaceSpark, quality ultra, base (dd421acc) and branch in turn, five rounds, less than 15 % of the machine busy before each run. Medians, least and most.

| | base | branch |
| --- | --- | --- |
| start_world, longest pause in play | 283 ms (267 to 283) | 150 ms (150 to 167) |
| start_world, all pauses by the game | 633 ms (600 to 667) | 333 ms (300 to 383) |
| start_world, usual time of the game in a frame | 3.0 ms (2.8 to 3.1) | 1.6 ms (1.5 to 1.6) |
| start_party, longest pause at the start | 117 ms (117 to 133) | 83 ms (83 to 100) |
| start_party, work of the game in those pauses | 191 ms (190 to 193) | 128 ms (125 to 129) |

`game.wasm` grows: start_tiles 3 KB, start_side 21 KB, start_party and start_top 30 KB. No demo was measured.

## What still stands still

The first person of a page still takes a long frame: the browser compiles that code on first use, the pictures of cloth are painted once, and the game makes its own `anim` clips there.

## Left alone, and why

- **Land, plants, `blocks`.** Only `start_boat`, `start_flight`, `start_race`, `start_third` and `start_world` use land or plants, and they build it before the first picture. No starter ships a ktx texture, so `blocks` has nothing to do there. The merger's run on `join/0.5.1` shows no stops in start_blocks, boat, first, flight, race, tiles and starter. It shows a single one of about 50 ms in coop, side, third and top, whose cause was not looked into.
- **`terrain.World.follow`** makes whole fine tiles in one tick when a player flies fast (`terrain_demo`, `TILES=1`), and **`kit.Level`** opens another level in one frame. Both are real, but no starter does either, so nothing here was built for them.

## A fault in the base (`join/0.5.1` at dd421acc), not touched here

`games/gputest/live_tests.blood`, "a hundred models are made during play without a stop, and are those made at once", needs 83 s of computing on SpaceSpark and is stopped after 30 s. It fails there with and without this branch, and passes with `--timeout`. It belongs to `live`: fewer models, or a time limit of its own.
