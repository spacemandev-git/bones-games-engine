# 0.9, part 9: interfaces for games, very easy to make

Wanted by the user on 28 December 2026: "a very nice UI toolkit for building UI within games. Make that super easy to do with templates or some kind of SDK or just in general, something very easy."

## What is there (seen by the coordinator, not yet the verdict)
`engine/ui` draws well and cheaply: widgets, 14 themes with letters, frames, movement and sounds, ready screens (title, pause, settings, results, loading, dialogue), gamepad, touch, 51 languages, `check_screen` at many sizes. A display of a game costs 10 us.

What a game maker lacks:
- **Ready game screens**: inventory, shop, crafting, skill tree, quest log, map, character sheet, chat, scoreboard, lobby, level choice, radial menu, build menu, card hand, combo and ability bar with cool-downs. There is a single `slot`.
- **Things that happen**: dragging and dropping, tooltips beside a thing, long press, reorder, counting up, a bar that lags behind the blow, shake, a list that comes in one after the other.
- **In the world**: a bar over a head, damage numbers, a marker at the screen's edge, an "E to open" at a thing, speech bubbles. Today each is projected by hand.
- **A way in**: every screen is code (`u.open("coins", ui.Area { anchor: .TopLeft, dx: 22.0 ... })`), one builds, starts the game and looks. No file to change while it runs, no preview without a game, no gallery to choose from.

## The goal, in three steps of ease
1. **Take a ready one**: one command or one call puts a finished screen into the game, in the game's own theme, with sample data, playing at once; a gallery shows them all with pictures.
2. **Change it without code**: place, size, words, colours, order, which value a bar shows; seen at once in the running game and in a preview without a game.
3. **Make your own**: a part of one's own is as short as a ready one and gets focus, gamepad, touch, themes, languages and the check for free.

**Two ways to write one and the same thing** (the user, 28 December: "maybe blood-based native UI as well?"): a text file, and views in Blood itself in the form of Blood's own toolkit `pkg/ui` (`blood guide ui`), with its words where they mean the same. Whether that package can also draw inside a game, or only windows around it (gallery, preview, tools), is measured, not assumed.

## Marks, set before the work
- An inventory with dragging, a shop, a display with health, stamina, ammunition and a map, a skill tree: each in the user's game in **at most 10 lines** of the game's code and one command, and looking good without a further touch.
- A small model (Haiku) puts a given screen into a fresh starter in at most 8 calls, a large one in at most 5, without reading engine source; at least 9 of 10 finish.
- From a change in the file to the picture: under 1 s in the running game, under 2 s in the preview.
- Mouse, touch, keys and gamepad reach everything in every ready screen; `check_screen` is clean at all its sizes, phones upright and across, in every theme, text at 150 %, and from right to left.
- A blind judge shown our screens among those of well-known games, both without names, takes ours for a real game's at least half of the time; nobody has to be told what a button does.
- A game that uses none of it grows by nothing (the starters are close to their limit); one that takes a screen grows by what it uses, under 15 kB for the first. A full display stays under 50 us on the page's thread.
- Old games keep every pixel: today's calls and themes stay.

## Pieces
| Branch | Who | What |
| --- | --- | --- |
| `v09/ui-critic` | Fable 5.2 | builds real interfaces with today's Bones as a newcomer, counts what it cost, judges the pictures beside the best games; the verdict and the list |
| `v09/ui-ways` | Opus 5.6 | the form: the same three screens written in two or three ways, tried on models and by hand; one recommendation with a working small version; then builds it |
| `v09/ui-parts` | Opus 5.6 | what no form changes: dragging, tooltips, radial menu, bars and numbers in the world, ability bar with cool-downs, edge markers |
| `v09/ui-screens` | after these | the ready screens, gallery, command, guide |

## Rules
- No HTML or CSS on top of the game: one interface natively, in browsers and on phones, drawn by `engine/ui`.
- A file for a screen, if there is to be one, reads like the other texts of Bones (`.scene`, `.vfx`, themes): lines with words, checked by `bones check` with line, reason and mend. Data flows from the game by names; a name that does not exist is found by `check`, not by the player.
- Few new words; what can be a sensible default is one.
- Nothing taken from others: looks and ideas may be named, pictures and code of others never enter the repository.
