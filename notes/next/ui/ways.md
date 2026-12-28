# How a game's interface is written: the decision

**A screen is a text file, `assets/bag.ui`. Ready ones are taken with one command and changed. What a text cannot say is written in Blood with the same parts, on the same screen.** (way C: one base, text first, Blood calls beside it.)

## The four ways
The same three screens (display, inventory of 40, shop) were written in each on the engine's own `ui`, so themes, letters, languages, gamepad, touch and `check_screen` are the same everywhere. Lines are for all three.

| | A text | B Blood calls | C text, from a ready one | D Blood views (`pkg/ui`'s form) |
| --- | --- | --- | --- | --- |
| lines by hand | 47 + about 8 of code | 86 | 1 command + what is changed + about 8 | 93 |
| cost a picture, display / inventory / shop, all of it | 9 / 24 / 21 µs | 4 / 13 / 13 µs | as A | 5 / 14 / 13 µs |
| a wrong name | told with line and nearest right one | told by the compiler | as A | told by the compiler |
| change while the game runs | yes | no, a build | yes | no, a build |
| panes on a phone | stand one below the other by themselves | the maker has to ask `narrow()` | as A | the maker has to ask |
| lists, conditions | the list's name on a box, `if=`, `where=` | `for`, `if` | as A | `for`, `if` |

## The trial
24 calls: three screens nobody had seen (quest log, race display, forge), each way explained on one page of about 500 words, Haiku 5.5 and Sonnet 5.6, one try, nothing could be run. All answers are in `trial/answers`, the pictures in `trial/sheet1..3.jpg`, the judge is `trial/judge.mjs`.

| of 6 answers each | A | B | C | D |
| --- | --- | --- | --- | --- |
| ran as written | 6 | 4 | 6 | 3 |
| makers' mistakes | 5 (4 are one: `size=small`) | 5 | 2 | 8 |
| lines on average | 34 | 51 | 30 | 62 |
| lines of Blood in them | 6 | 51 | 6 | 62 |

Everything that ran also did the right thing when it was clicked. B and D failed on the language (`let mut`, a number without a type, an empty `enum`, `.Col` for `.Column`) and on layout: speed in the middle instead of the corner, powers in a column, materials as buttons, panes too narrow on a phone. `size=small` was a good guess, so it is now right. A field without a default in B and D (three times) is not counted: a game with a constructor would have taken it.

One round of six for each way is little: the order A, C before B before D is clear, A against C is not. C wins there because it contains A.

## Blood itself, as a full way in
- **It stays one, as calls (B).** `u.window`, `u.spot`, `u.cell`, `u.meter`, `u.tip_box` make today's calls a good deal shorter, and every part of a text is one of them.
- **Both on one screen works** (tested): `draw wheel w=200 h=200` leaves room in a text, and `if g.screens.room("wheel") { … }` fills it with Blood. A text can stand in a box that Blood opened, too.
- **Views with messages (D) are not taken into the engine.** They cost the most lines and mistakes, and a second form in Blood beside the calls would have to be learnt and kept. The code (90 lines) lies in `ways/view.blood.txt`.
- **The package `ui` of Blood 0.0.25 does not fit inside a game.** Its core compiles for browsers and could be given a painter of ours, but: 596 kB (219 kB packed) for a small shop where the mark is 15; no focus by gamepad or arrow keys; its own themes, letters and layout beside ours; its name is the same as our package's, which a manifest refuses; on each system it wants libraries of its own (on Linux FreeType, HarfBuzz, Fontconfig, Wayland, xkbcommon). For a window *around* a game, such as a level tool or a launcher, it is right, as a program of its own. Our preview does not need it.

## Three finds
- `motion` (springs, easing): not taken. Every part already comes in, slides and counts with what `ui` has; it would be a second set of curves.
- `svg`: yes, but only while building: `.svg` becomes an icon in the game's sheet. For `v09/ui-parts`; no game carries the reader.
- Screen readers: every line of a text has a role (its first word), a name (its words) and a value, and `Ui.dump` already gives that tree. They can be added without changing a screen.
