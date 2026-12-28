# The trial games of the interface critic

Nine interfaces built on 28 December 2026 with Bones as it stood on `join/0.9` (923ea3e73), by a newcomer's rules: read were only `AGENTS.md`, `bones guide third`, `bones guide interface`, `engine/ui/README.md` and `bones api`. The verdict is in `notes/next/ui/verdict.md`.

They lie here and not under `games/`, so that no suite counts them. To run one, copy its folder into `games/`:

```sh
cp -r tools/research/ui/t_shop games/ && tools/bones screenshot t_shop --size 1280x720
```

Each is the empty third-person starter (`bones new NAME --kind third --empty`) with its `hud` taken out, a file `screen.blood` (`hud.blood` in `t_hud`) put in, and `probe.blood`, which only serves the critic's pictures: `--env THEME=Timber` puts on a theme, `--env TEXT=1` sets text to 150 %. `t_talk` takes `--env DONE=1` (the line fully typed) and `--env READY=1` (the ready `dialogue` instead of mine); `t_lobby` takes `--env SCORES=1`.

`screens/` holds the four games of the parts (bar and wheel, marks, bag, tree) once more as text files: `NAME.ui` goes into the game's `assets/`, `NAME.blood` in the place of `screen.blood`. `Game` gets the field `screens: kit.Screens = kit.Screens {}`, `frame` calls `screen(mut g)` always, `t_world` calls `signs(mut g)` in `step`, and `t_bag` and `t_tree` open their window once.

## What each cost

Lines are those of the screen's file alone, without the starter's 86. "Builds" are pictures taken until it looked right; a check took 4 to 25 s and a picture 28 to 40 s on a busy machine. I stopped at the first picture that was right in its parts and did not polish: what the art director says of them is in the verdict. "Refused" are answers of the compiler or the tools; "silent" are tries that built and showed nothing.

| # | Screen | Folder | Lines | Checks | Builds | Refused | Silent | Minutes | Ready parts used | Drawn by hand |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | display | `t_hud` | 48 + 5 | 3 | 2 | 1 | 1 | 3 | `bar`, `minimap`, `panel`, `icon` | the map's picture, point by point |
| 2 | bag | `t_bag` | 97 | 5 | 2 | 6 | 1 | 2.5 | `slot`, `grid`, `hint`, `panel` | all of the dragging |
| 3 | shop | `t_shop` | 55 | 1 | 1 | 0 | 0 | 1 | `tabs`, `option`, `slot`, `button_as`, `toast` | nothing |
| 4 | skill tree | `t_tree` | 62 | 7 | 6 | 0 | 3 | 3.5 | `slot`, `grid`, `button_as` | the panel itself and the links |
| 5 | ability bar, wheel | `t_bar` | 70 + 5 | 2 | 1 | 1 | 0 | 1.5 | `prompt` | everything else |
| 6 | in the world | `t_world` | 82 + 1 | 2 | 1 | 1 | 0 | 1.5 | `prompt` | bars, numbers, marker |
| 7 | talk | `t_talk` | 64 | 2 | 2 | 1 | 0 | 2 | `panel`, `picture`, `styled`, `option` | the face, point by point |
| 8 | lobby, scores | `t_lobby` | 85 | 1 | 2 | 0 | 0 | 1.5 | `panel`, `swatch`, `button_as`, `label` | a table out of boxes |
| 9 | own theme | `t_theme` | 27 of theme | 1 | 3 | 3 (while running) | 2 | 1.5 | the whole of the shop | nothing |

Together 618 lines, 24 checks, 20 builds and 18 minutes by the clock (02:48 to 03:06), of the 90 allowed. These are the minutes of a model that writes a screen in one go and waits only for the tools: read them against each other, not as what a person needs. The split is from the clock at the end of each trial, to half a minute. Dear in tries were the two that needed something drawn over a panel (bag, tree); the cheapest (shop, lobby, theme) needed nothing drawn by hand.

## The refusals, word for word

1. `hud.blood:15 type_mismatch: expected u8, found u32: convert it with .to_u8()`. Clear, mended in one step.
2. `bones check t_bag` answered with 14 faults **in seven other games** (`games/t_bar/t_bar.blood:27:9 unbound_name: St is not bound …`) and none of `t_bag`. `AGENTS.md` says that `check GAME` keeps "nobody else's fault in the way".
3. `screen.blood:7:22 view_escapes: borrowed view (borrowed at expr 0)` for `const NAMES: [str] = ["", "Iron sword", …]`. No mend is named; a list of words as a constant is the first thing an inventory wants. I turned the lists into `match` functions.
4. `dot_call: no method .max on i32`. Clear.
5. `syntax_error: expected comma, newline or }` for `match i { 0 => "" 1 => "Iron sword" … }`. Clear.
6. `"mouse" is not a key. Do: use letters, digits, Space, …` for `--play "down mouse, move 800 400"`. `click` exists, holding a button does not, so no tool can try a drag.
7. `unbound_name: kit.PAD_RB is not bound; did you mean ui.PAD_RB?` Clear; but `kit.PAD_A` and `kit.PAD_X` exist, the shoulders only in `ui`.
8. `untyped_literal: type variable ?2 is still open here` for `let side = if … { 1.0 } else { -1.0 }`, with the mend. Clear.
9. `service_wiring: this call needs plat.Plat …` for `app.env`. Clear.
10. `PROBLEM mistake: theme line 1: cannot set name to Deep; see the fields of ui.Theme`, then on the next run `theme line 18: cannot set button to outline`. One fault a run, only once the game runs (`check` reads the theme not), the choices want capitals (`Outline`) which no page says, and `name`, the first field of `ui.Theme`, cannot be set.

## Where I had to guess

- Whether what the canvas draws lies over or under the widgets. The README says "pixels, on top of the widgets" after `finish`; with kit `show` finishes, so everything drawn before lies **under** every panel. Found by three builds.
- `rect_of`: the page says "where the named container or widget was drawn last frame". Called before the widget is made in this frame it answers nothing. Found only in the source (`engine/ui/kit.blood:649`), the one place where I had to open it.
- The unit of `TextStyle.spacing` (2.0 tore the word apart; it is in letter sizes), of `reveal` (letters) and of `dialogue`'s `shown` (seconds: the sentence that says so is cut off by `bones api`).
- Which colour to give an icon in a `slot`: the cell is always dark, `theme.text` is dark in light themes, and no name says "the colour for things on a well".
- Where the mouse is: `g.k.app.input.mouse_x` in pixels, to be divided by `g.k.ui.scale`. `api --find "where the mouse pointer is"` answers with a ray into the world.
- The text of a theme: no page shows one. I wrote the fields of `ui.Theme` as `key value` and was right, but for the capitals.
- That `TextStyle {}` is white whatever the theme: on a light panel the number was invisible (the check said so).
- That a screen's own clock must not stand behind `k.drawing()`: `screenshot --frame 400` then shows the words of a talk half typed.

## What I gave up

- 1: marks on the small map (player, goals), a bar that lags behind a blow, a pulse at low health.
- 2: the dragged thing drawn by the canvas (it is a second widget now); halving a stack; a tooltip with more than one line of text; dragging with a gamepad or a finger; trying the drag with a tool.
- 3: an amount to buy, a comparison with what is worn, a coin beside each price (`option` takes only text at the right).
- 4: the theme's own panel behind the links (mine is a plain box: the wood of Timber and the corners of Relay are lost), bent links, a field that scrolls.
- 5: focus, gamepad stick and touch for the wheel, the theme's look for the cells (colours are written into the code), a cool-down over a real `slot`.
- 6: hiding behind walls, numbers that do not cover each other, bars only after a blow.
- 7: a face from the game's own figure (no call found), a sharp small picture (it is smoothed), a face in the ready `dialogue`.
- 8: a table (cells are boxes of fixed widths; the head does not stand over the rows where one row has a well), scrolling, teams.
- 9: `cut true` changed nothing I could see.
