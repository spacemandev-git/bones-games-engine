# Screens as text: what stands, measured

Way C of [the decision](ways.md) is built: `assets/bag.ui`, `kit.Screens`, `tools/bones ui list|add|look|check`, four ready screens. The page to read: `tools/bones guide screens`. Pictures: display and inventory in five themes on desktop and phone (`built_1.jpg`), shop and skills (`built_2.jpg`), a phone at 100 % and 150 % letters (`built_phone.jpg`), in a running game with a thing in the hand (`built_game.jpg`).

| Mark | Measured on 28 December 2026 | |
| --- | --- | --- |
| each screen at most 10 lines of game code and one command | one command (`ui add GAME bag`) and nothing by hand: it opens and works with sample things; what it writes into the game is a function of 1 to 10 lines beside the structs | met |
| file changed, picture in under 1 s in the game | browser on this machine: median 114 ms, longest 1146 ms of 7, on a page drawn by software; natively a file is looked at four times a second, whole way not timed | met but for one |
| preview in under 2 s | 0.9 to 1.2 s | met |
| mouse, touch, keys and gamepad reach everything | choosing, using, buying, learning, dragging, throwing away: played in the game or in tests | met |
| no fault at all sizes, themes, 150 %, right to left | `ui check`: 14 themes, 6 sizes, 150 %, right to left, empty lists; four screens in order | met |
| a wrong name is told | line, reason, nearest right word, all at once | met |
| no byte in a game without screens | none of it; each game of the kit is 20 kB smaller than before (10 kB gzip) | met |
| first screen under 15 kB | **+171 kB, +73 kB gzip, +63 kB brotli** in the third-person starter; each further screen next to nothing | **missed** |
| display under 50 µs a picture | 15.5 µs in WebAssembly, before the cell, tips and drags of `v09/ui-parts` came in; not measured again | met |
| old games keep every pixel | 88 pictures of `ui_demo` the same byte for byte before `v09/ui-parts` came in, which changes some on purpose; not compared again | met for this part |
| small model in 8 calls, large one in 5, 9 of 10 finish | not tried: the calls for the trial were used for the decision | open |
| a judge who does not know the makers | not asked, for the same reason | open |

## Why the bytes are missed
Of the 171 kB about 85 are the reader (it reads the text, looks values up, follows the files), about 30 cells and carrying, the rest parts that this starter did not use before (table, gauge, map, window, tips). What a text may name is known only when the game runs, so all of it has to be there; only text input (30 kB) already stays out when no file has a `field`. A reader cannot come to 15 kB. What could come near: turning the `.ui` files into Blood while a game for players is built, so that no reader goes in and only the parts in use do. The reader then stays with the maker's builds, where files change while the game runs; texts and calls stay as they are. Not begun, and its size is not known.

## Known, small
- The display of `ui add GAME hud` lies over a starter's own counters until they are taken out of `Game.hud`; `add` says so.
- With forty things in an inventory a phone scrolls to the card below them.
- The help of a chosen thing covers its neighbours while the pointer rests on it.
