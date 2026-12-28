# Drawn Worlds

One small world in twenty-four hands: the light of the engine and 23 of the 24 looks of [`engine/style`](../../engine/style/README.md#the-drawn-looks), all but `early-console`.

**Play.** W A S D or the left stick walk, Shift runs; left alone, the hero walks a circle. Q and E change the look, 1 to 4 the place: a yard with a pond, a valley with a lake, a hall with lamps, and eight people in a row to look in the face.

| | |
| --- | --- |
| `BONES_STYLE="pencil line=3"` | begins with a look, and with other numbers; in a browser `?BONES_STYLE=…` |
| `SHOW_PLACE=0` | begins in the yard, 1 in the valley, 2 in the hall, 3 with the eight people |
| `SHOW_SHOT="who=0,3,4,7 turn=35"` | in the fourth place: films these four close, turned by 35 degrees; also `gaze= face=happy far=1 level=2`, in browsers too |
| `SHOW_NIGHT=1` | in the fourth place: deep in the night between a warm and a cold lamp |
| `SHOW_PEOPLE=FILE` | in the fourth place: recipes of your own, each behind a line `=== NAME`; animals too, whose recipe begins with `beast` |
| `SHOW_HEAD="hood=1"` | in the fourth place: more words for the line `face` of each recipe in `assets/portraits.txt` |

## How it is made

The places are scene files in `assets/`, and none of them knows of looks. The people of the fourth are recipes in `assets/portraits.txt`, stood in a row by `portraits.blood`, which also draws whole lists of pictures (`SHOW_SHEET`). `show_styles.blood` calls `k.draw_as(name)` when a key is pressed, and that is all. A game that keeps one look needs a line in its scene instead: `style art=pencil`.

## Limits

- A change of look makes all shaders anew: natively a short halt.
- What looks poor in which look stands in [the README of `engine/style`](../../engine/style/README.md#the-drawn-looks).
