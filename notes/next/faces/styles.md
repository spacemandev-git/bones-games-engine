# The faces in every art style

Question of the user: do the new faces hold in all the styles that we support? Drawn on 27 December 2026: 23 looks, 7 cameras, `cel + tape` and the light of the engine; eight people (girl 6, boy 10, woman 22, man 25, man 45, woman 50, woman 75, man 80), front and three quarters at about 200 pixels, and the row at 40 pixels.

**Three rounds.** The first on C2 with the old hair, the second on C2 with D's jaws (`9aa15479f`), the third on 28 December 2026 on the final heads (`59d004951`: faces, tied hair, beards, chests of children). Pictures and points here are those of the third, unless it says otherwise.

Pictures: [all styles, 1](styles/all-1.jpg) · [2](styles/all-2.jpg) · [the five looks mended in round 3 as pairs A and B, for eyes that shall not know which is new](styles/pairs.jpg), key in `styles/pairs.txt` · [moods in pencil, cel, halftone](styles/moods.jpg) · [night](styles/night.jpg) · [the mesh for far away](styles/levels.jpg) · [painted and lifelike people](styles/kin.jpg) · [animals](styles/beasts.jpg). Full sheets, eight heads near and at play size: `node notes/next/faces/styles.mjs`, a minute, into `build/styles/usual`.

**In one paragraph.** The head of 0.9 holds in every look that shows a face at all; no look is below 3, and those at 3 are so by design or by size. New hair, darker brows and the jaws helped everywhere. The looks that failed work with light and dark alone: `pencil`, `woodcut`, `one-bit` lifted all skin to white. In the second round heads in `one-bit` got a face at 40 pixels, `woodcut` got calm cuts and its noses back, `clay` lost its grey plates on dark skin. In the third the new beards and tied hair broke three looks, `cel`, `clay` and `vaporwave`, with one grey plate each; they are mended, and so are the hatching of `comic-ink` and the mouth of `woodcut`.

## The table

One judge, who also mended the looks, so the points after the mend need another pair of eyes. 1: no person or a fright; 3: a person, but something is broken; 5: nothing to say. "First" is C2 with the looks as they were, "round 1" the same head after the first mends, "now" the final heads after the third.

| Style | First | Round 1 | Now | What is left | Cause |
| --- | --- | --- | --- | --- | --- |
| `one-bit` | 1 | 3 | 3 | full lips on pale skin are a black blot (boy, woman of 50); at 40 px two dots and a dash (was 1, now 3); at 200 px eyes break into pixels, still the most restless | big pixels, by design |
| `security-camera` | 3 | 3 | 3 | eyes are smudges, no face at 40 px | by design |
| `flow-bands` | 3 | 3 | 3 | any colour; a dark border may cross a temple | by design |
| `tape`, `cel + tape` | 3 | 3 | 3 | a torn line may lie over the eyes for a moment | by design |
| `woodcut` | 1 | 3 | 4 | hardly a face at 40 px (3); the darkest man is restless; brown hair in the sun is as white as white hair | cuts |
| `old-phone` | 3 | 3 | 4 | pale faces burn out a little | camera |
| `vaporwave` | 2 | 3 | 4 | low contrast | by design |
| `pencil` | 1 | 4 | 4 | eyes of the dark man are weak | hatching over eyes |
| `clay` | 3 | 3 to 4 | 4 to 5 | lines of the thumb on a cheek in the shade | |
| `comic-ink` | 3 | 4 | 4 to 5 | hatching stays in hair and beard, as it should | |
| `watercolour` | 2 | 4 | 4 | mouth of the darkest man is faint, more so by night | |
| `early-console`, `haze`, `old-film`, `night-vision` | 3 | 3 | 4 | the dark man is weak at 40 px | |
| `glow-grid` | 4 | 4 | 4 | bright lines at nose and chin | engine: every fold is a line |
| `oil` | 4 | 4 | 4 | patches on cheek and beard | strokes |
| `gouache`, `cut-paper` | 4 | 4 | 4 | small things | |
| `halftone`, `leaded-glass` | 2 | 4 | 4 to 5 | | |
| `ink-wash`, `old-rpg`, `two-tints`, `yarn`, `fish-eye`, `body-camera`, plain | 4 | 4 | 4 to 5 | small things of the head, below | |
| `cel`, `clear-line`, `folded-paper` | 4 | 5, 5, 4 | 5 | | |
| `silhouette` | – | – | – | no face, as it should be; the outlines tell the eight apart | |

**At play size** the short hair of the boy (`crop`) has two points that read as ears of a cat, in every look: the cut, not the look.

**Night**, lamps left and right, in the light of the engine and the six looks that people use most: all 4 to 5, no face closes to black. `cel`, `clear-line`, `comic-ink` and `halftone` keep the bright sky and meadow of the day behind them; that is how they were, and not a matter of faces.

**Level 2.** At its own distance it holds in all nine looks drawn (4; `one-bit` and `woodcut` 3). Close, where nobody should see it, lips and underside of the nose are one large tile, like a beak.

**Painted and lifelike people, animals.** The first round had said that nothing was broken there, and that was wrong: `one-bit` had given brown skin dots and `woodcut` patches and bars round the mouth. The rules for faces now ask first whether somebody is made of planes (`look_mark_planes`). `one-bit`, `pencil`, `woodcut` and `clay` draw these people as before my work; `halftone`, `watercolour`, `leaded-glass` and `vaporwave` changed for the better (no blots, no grey shine); in `cel`, `clear-line` and `comic-ink` a painted face lost the line under the chin. Animals: the same to the bit in `cel`, `clay`, `leaded-glass`, `watercolour`, and to the eye in the others; there clouds and grass stand a frame later, since a longer text takes a frame more to load, so a bit for bit answer was not to be had.

Moods (pencil, cel, halftone): happy and angry are read on all four people. Shut eyes have a line now; on the darkest man it is still thin in `cel` and lost in `pencil`.

## Motion

A head that turns by 50 degrees and blinks, a picture every 3 frames: how much of the face changes from one to the next, against the plain light (mean of four people). It says how restless a face is, nothing about speed.

Head of 0.9, looks at the end of round 1 and now, for the girl of 6, the man of 25, the woman of 75, the man of 45:

| | round 1 | now |
| --- | --- | --- |
| `one-bit` | 5.0 · 3.7 · 2.4 · 4.5 | 5.0 · 3.7 · 2.5 · 4.5 |
| `woodcut` | 4.1 · 6.0 · 2.6 · 3.7 | 3.9 · 4.7 · 2.4 · 3.7 |
| `clay` | 1.0 · 1.1 · 0.9 · 1.1 | 1.0 · 0.8 · 0.8 · 1.1 |

All others, unchanged since round 1: `cel + tape` and `glow-grid` 1.4 to 2.5, `pencil` 1.0 to 2.7, `comic-ink` 1.3 to 2.3, `halftone` 1.1 to 1.7, the rest 0.1 to 1.8.

**`woodcut` on the darkest man is better by a fifth, not cured.** Where it comes from, by leaving things out one at a time: without cuts on his skin 3.4, without cuts, inner lines and paper grain 2.2; the grain alone nothing. The rest is black beside white, which weighs about four times as much as brown beside brown.

Round 3, the same way on the final heads, before and after its mends: `woodcut` 3.1 · 4.6 · 2.1 · 3.7 and 3.1 · 4.5 · 2.1 · 3.7; `comic-ink` 2.2 · 1.2 · 1.5 · 1.2 and 2.0 · 1.1 · 1.3 · 1.2; `cel`, `clay` and `vaporwave` 0.7 to 1.1 both times. (The table above has other hair and other films: do not compare across.)

## What was changed in the looks

| Look | Change |
| --- | --- |
| all with `strokes.wgsl` may use | new `faces.wgsl`: `look_mark_lips` (by hue, holds for the lips of all eight in both heads), `look_mark_under` (what faces the ground), `look_mark_skin` (paper left open by a skin) |
| `pencil`, `woodcut` | upper lip dark, lower lip half, a mark under nose and brow, hatching by the colour of skin; in `woodcut` skin never closes to black |
| `woodcut`, round 2 | faces in two tones, not one for each plane; level cuts whose step comes from the distance and not from the tilt of a plane; inner lines on skin from about 45 degrees; shut lids without cuts; from about 60 pixels a head downwards light skin stays open and an eye is one dark mark |
| `one-bit` | skin white, 3 of 4 or 1 of 2 dots by its colour, dots stay on the screen; one number for all skin, so tints get no outline; white hair is half open and no longer black. The size of a big pixel is as it was |
| `one-bit`, round 2 | where a big pixel covers more than 8 mm: hair is solid, there are no lines inside a head, an eye fills each big pixel that it touches and a mouth each of which it has a third, dots keep away from both. Nearer heads are the same to the bit |
| `halftone` | on skin dots of 0.45 times the size, in a darker skin and not in ink |
| `vaporwave` | the pink takes the brightness of the skin, lips are magenta, a plane of a face is no mirror |
| `leaded-glass` | one tone of glass for all skin |
| `watercolour` | paper shows only through what is pale on a person; faces are never wet |
| `comic-ink` | shade on skin is a darker tone with few wedges |
| `clay` | thumb lines in hair at 0.3; sheen on skin by its brightness; round 2: the shine of the sun too |
| `cel`, `clay`, `vaporwave`, round 3 | hair and beards of planes take no gleam of the sky or sun beyond their own colour (`look_mark_lock`): one plane is a whole lock, and all of it turned grey |
| `comic-ink`, round 3 | faces of planes have no wedges, only the darker tone |
| `woodcut`, round 3 | upper lip cut closely and not black, lower lip hardly darker than the skin |
| `cel`, `clear-line`, `comic-ink`, `halftone` | new `folds.wgsl`: `look_fold` draws an inner line on skin only where the surface 4 pixels to both sides turns by more than about 55 degrees |

Yard, valley and hall before and after both rounds: at most 0.26 % of the pixels differ, all on people but for about 25 pixels of `woodcut` on edges far behind. The six other looks that take in `strokes.wgsl` are the same to the bit; no file of the rest was touched.

Round 3 against round 2, on the final heads: at most 0.16 % of the pixels of yard, valley and hall, all on people. Painted and lifelike people are the same to the bit in all five; in `cel` and `clay` that needed a second look, for their text is longer now and clouds, grass and strands stand a frame later: the old look with the longer text alone gives the new picture to the bit.

**What holds the rules together.** Looks know people of planes by their roughness, 0.97 in `flat_materials` (`engine/figure/facet_body.blood`). `look_mark_planes` asks for more than 0.95 and `hand_person` in `hand.wgsl` for 0.97; `clay` had a third number and asks `look_mark_planes` now. The test "looks know people of planes by the roughness that engine/figure gives them" (suite `styles`, which now also runs for changes in those two files of engine/figure) reads all of them. Tried with seven changes, one at a time: body 0.94 and 1.0, looks 0.98 and 0.50, clothes 0.90, painted skin 0.96, a number of its own in `clay`; it failed each time and named both places.

**Five of the eight people were missing.** Their recipes had `hair … mass=…`, a word of the trial hair that the final hair does not know. The game leaves out who is refused and says so only on the console, and `tools/bones check show_styles` does not read `portraits.txt`. Now a test builds all eight, and `styles.mjs` stops when somebody is refused.

Browsers: all eleven run with WebGPU and with WebGL2 without an error; pencil, cel, halftone, vaporwave and one-bit were also looked at side by side and look the same. `tools/test/webgl.mjs` finds more than one pixel in a thousand off in eight of them, and does so with the old shaders as well: strokes and cuts fall a hair apart. Round 2: `one-bit` passes it, `woodcut`, `clay` and `halftone` fail by as much as with the old shaders or less. Round 3, WebGPU against WebGL2 with the shaders before and after: `cel` passes both times; `clay`, `comic-ink`, `vaporwave` and `woodcut` fail by the same number of pixels as before (within 3 %).

`style list looks` left out `comic-ink` and `cut-paper` because they are styles for drawings too, and each style was in one list only. One line in `games/style_tool`; the plain list stays at 889 characters.

## What the head should change

Its shape is closed; small things only. What the first round asked for is in, but for the lash line on dark skin.

1. Man of 80, three quarters: a thin dark slit before the ear, at the edge of the hair. Every look with lines or grain shows it as a stroke.
2. Slivers at the sides of the chin (women of 22 and 50, men of 25 and 80): short ticks in line looks.
3. Man of 45: a faint line between the brows, a black one when he is angry.
4. Lash line of shut eyes on the darkest man: nearly his skin in brightness.
5. Boy of 10: a lighter wedge on top of the hair in front.
6. Level 2: lips and underside of the nose are one tile in the colour of lips; skin for the upper half would do.

## Proposals for engine/gfx, not done

- **Say what lips are.** A fifth kind beside SKIN, or a bit in `q.mark`, would replace guessing by hue, which will be wrong for a pink pig or a green orc.
- **The threshold of inner lines by kind** in `page_lines` (0.25 to 0.5 now): 0.45 to 0.65 for skin. Then `folds.wgsl` could go and `glow-grid` would gain too.

## Not looked at

Night in the other looks · level 2 in the others · animals close · the web build for delivery (only the quick one) · Safari and Firefox · WebKit's own WebGPU.
