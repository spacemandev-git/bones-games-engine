# The parts that game interfaces are made of: what stands, measured

Built after [the critic's verdict](verdict.md): the traps 1, 2, 3, 4 and 8, and the parts 9, 10, 11, 18 and 21, tooltip page, wheel and ability row. How to use them: `tools/bones guide interface`, `engine/ui/README.md`. All of them at every size, theme and language: `games/ui_demo` with `UI_PAGE=parts`, `marks` or `wheel`.

| Mark | Measured on 28 December 2026 | |
| --- | --- | --- |
| today's calls keep every pixel | the drawing lists of 14 pages of `ui_demo` in 14 themes, 3 sizes and 2 letter sizes, 1176 in all, are the same word for word as before; the painter is untouched | met |
| 3 and 4 change on purpose | `parts/colours_old_above_new_below.jpg` | met |
| a game that uses none grows by nothing | `start_tiles` 1681.4 kB, before all this 1686.9; `start_third` 8357.7 kB, before 8360.3 (`v09/ui-ways` saved more than the parts cost: against it alone −0.8 and +0.8 kB). Marks add 34 kB to a game that calls them | met |
| a full display under 50 us | median at 1920x1080, native, busy machine: display 12.8, one with all marks and abilities 14.8, a bag of 24 cells 22.7, the wheel 3.5 | met |
| mouse, finger, keys, gamepad; seen by the check | each played in tests of `engine/ui`, which also call `check` on the way; dragging by mouse in Chromium too | met |
| the critic's four games in a third of the lines | see below: 109 of 311 lines, 35 % | **bag and tree missed** |

| Screen file | Before | After | |
| --- | --- | --- | --- |
| bar and wheel | 70 | 21 | 30 % |
| marks in the world | 82 | 22 | 27 %, with walls that hide them |
| bag | 97 | 35 | 36 %; 7 of them are the list of things |
| skill tree | 62 | 31 | 50 %; as a text file (`ui add GAME skills`) it takes no line by hand |

The files stand beside the critic's: `tools/research/ui/parts/`, each to be put in the place of `screen.blood` of its game; `world` is called by `signs(mut g)` in `step`.

Pictures in `parts/`: `cells`, `marks`, `bag_and_tree`, `wheel_and_marks`, `phones`, `split` (two players, each with their own keys, metres and arrow), `in_a_browser`.

## Known, small
- A mark does not know of walls. `Level.sees` asks with a ray, for those who want it; it looks at the place itself, so a tall thing behind a low wall may lose its mark too early.
- The wheel is for one player: in a split screen all would aim at it together.
- A prompt appears in the tick after the player comes near, because the nearest of all is known only then.
- Not tried: real phones, gamepads in the hand, and marks through the lens of a film.
