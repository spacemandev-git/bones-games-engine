# The words of a character

Everything a recipe can say. [CHARACTERS.md](CHARACTERS.md) shows how to use it. This page is written by `node tools/character-words.mjs` from the tables in `engine/figure`.

Numbers show the lowest and highest value that is taken. *colour*: `#a0522d`, a plain word below, or a name from the line `colours`, each also with `*0.7`. *stuff*: skin, linen, wool, leather, steel, hair, horn.
Lengths are metres on a person of 1.86.

## The person

**`look NAME`** How everything is drawn. Without this line a character keeps the look of the first ready ones; one with hair or wear but no face line is drawn as in look real.

| | | |
| --- | --- | --- |
| `name` | facet, painted, real | flat planes, smooth and painted, or as in life |

**`colours`** Names for colours: any key is a name of your own, any value #rrggbb or a plain word such as navy. skin eyes hair lips main second trim cloak leather metal have a value without this line.

**`drawn`** Draws somebody as an earlier version of Bones did: `drawn as=0.7` has the broad level shoulders, narrow cloaks, stiff skirts and wide arms of that time; `drawn as=0.8` the face and the hair of low-poly people before 0.9, and with a `seed` the very person. 0.7 has those too.

| | | |
| --- | --- | --- |
| `as` | 0.7, 0.8, now |  |

**`seed N`** A believable person by chance: fills in body, face, hair and clothes that the recipe does not mention.

| | | |
| --- | --- | --- |
| `n` | 0 to 4000000000 | another number, another person |
| `style` | folk, city, sport, work, fantasy | what kind of clothes |

**`body`** Age, build and proportions. The words set the numbers below them; a number you write yourself wins.

| | | |
| --- | --- | --- |
| `age` | 1 to 110 | years, 2 to 95 |
| `sex` | female, male, any |  |
| `build` | slim, average, athletic, strong, stout, heavy, lanky, curvy |  |
| `proportions` | natural, heroic, stylised, toy, round | `round` is small and round all over, with a large head and the face of a child |
| `height` | 0.2 to 12 | metres, soles to crown |
| `crown` | 0.6 to 1.3 | height of the skull over the brows, 0.76 to 0.8 as in life, 1 as in painted people |
| `heads` | 1.5 to 10 | how many heads tall, chin to crown without hair: 7 to 7.5 as in life, 6 stylised, 3.5 a toy |
| `head` | 0.4 to 3 | the same as a size against 1, instead of `heads` |
| `legs` | 0.4 to 1.6 | length of the legs |
| `chest` | 0.5 to 2.2 | width of chest and shoulders |
| `shoulders` | 0.5 to 2 | width of the shoulders alone |
| `slope` | 0 to 1.3 | of the shoulders up to the neck: 1 in look real, 0 under steel and without a look; not in flat planes, not in painted people |
| `waist` | 0.5 to 1.6 | width of the waist |
| `hips` | 0.5 to 2.2 | width of the hips |
| `limbs` | 0.4 to 2.4 | thickness of arms and legs |
| `belly` | -0.5 to 2 | -0.3 thin to 1 stout |
| `hands` | 0.4 to 2.5 | size |
| `feet` | 0.4 to 2.5 | size |
| `neck` | 0 to 2 | length |
| `bust` | 0 to 2 | 0 to 1.5 |
| `baby` | 0 to 1 | 0 adult to 1 small child: a short, round lower face |
| `muscle` | 0 to 1 | 0 soft to 1 cut |
| `female` | 0 to 1 | shape of the trunk, 0 a man's to 1 a woman's; `sex` sets it |
| `bones` | all, few | few for people in crowds: no twist joints, one row of fingers |

**`pose NAME`** How the character stands when nothing else moves it. The names are in `cast.ready("pose")`.

| | | |
| --- | --- | --- |
| `name` | word |  |

**`gait`** A way of walking, over what the build gives by itself. A mood comes on top.

| | | |
| --- | --- | --- |
| `age` | 1 to 110 | walks like somebody of these years |
| `load` | 0 to 1 | carries this share of the own weight |
| `tempo` | 0.6 to 1.6 | steps in the same time, against 1 |
| `swing` | 0 to 2 | how far the arms swing, against 1 |
| `bounce` | 0.2 to 2 | rise and fall, against 1 |
| `width` | 0.3 to 2.5 | space between the feet, against 1 |
| `sway` | 0 to 3 | hips and shoulders from side to side, against 1 |
| `weight` | 0.5 to 2.5 | mass of the body for its steps, against 1 |
| `lean` | -15 to 40 | back bent forward, degrees |
| `head` | -20 to 40 | head bent down, degrees |
| `open` | -4 to 30 | arms away from the body, degrees |
| `elbow` | 0 to 90 | elbows bent further, degrees |
| `shrug` | -10 to 15 | shoulders raised, degrees |
| `toes` | -8 to 20 | toes turned out, degrees |
| `crouch` | 0 to 1 | knees kept bent |
| `limp` | -1 to 1 | a leg that hurts, 1 the right, -1 the left |
| `grip` | 0 to 1 | 0 open hands, 1 fists |

**`mood NAME`** How it carries itself, walks and looks.

| | | |
| --- | --- | --- |
| `name` | neutral, happy, sad, angry, proud, tired, scared, sneaky |  |
| `weight` | 0.5 to 2.5 | mass of the body for its steps, 1 average |
| `amount` | 0 to 1 | 0 nothing to 1 all of the mood |

**`hold`** How an arm without a tool is held.

| | | |
| --- | --- | --- |
| `hand` | l, r |  |
| `way` | staff, basket, shoulder, front, hip, hang, cane, read |  |

**`stoop`** A back bent by age.

| | | |
| --- | --- | --- |
| `by` | 0 to 45 | degrees |

## Bare body

**`face`** Head, eyes, brows and ears.

| | | |
| --- | --- | --- |
| `shape` | oval, round, long, square, heart, broad |  |
| `try` | a, b, c, c2, m | another head, on trial; flat planes only |
| `show` | word | a face it makes, as in anim.Face.named: laugh, blink_l+blink_r; for pictures |
| `temple` | 0.7 to 1.3 | width of the skull; on trial |
| `middle` | 0.7 to 1.3 | length from the eyes to the foot of the nose; on trial |
| `slope` | -2 to 2 | how far the forehead leans back; on trial |
| `fore` | -2 to 2 | how far the jaw stands out; on trial |
| `back` | 0.7 to 1.3 | length of the skull behind the ears; on trial |
| `apart` | -2 to 2 | eyes farther apart; on trial |
| `hood` | -2 to 2 | lids that hang over; on trial |
| `high` | -2 to 2 | brows higher over the eyes; on trial |
| `eye_set` | round, almond, long, sleepy, drop, cat | shape of the eyes; on trial, for try=m |
| `brow_set` | straight, arch, angle, bush, thin, short | shape of the brows; on trial, for try=m |
| `mouth_set` | plain, bow, full, thin, wide, small | shape of the mouth; on trial, for try=m |
| `deal` | 0 to 4000000000 | the number that flat planes deal a face by; what the line says goes first, but not beside real=1; flat planes only |
| `years` | 0 to 130 | with deal, how old that person is when the body does not say it; flat planes only |
| `she` | 0 to 1 | with deal, 1 a woman; flat planes only |
| `tip` | -2 to 2 | tip of the nose turned up; on trial |
| `skin` | colour |  |
| `eyes` | colour |  |
| `hair` | colour | of brows and lashes |
| `lips` | colour |  |
| `eye` | 0.4 to 2.2 | size of the eyes |
| `nose` | 0.1 to 3 | size |
| `jaw` | 0.5 to 1.6 | width |
| `chin` | 0 to 2.5 | size |
| `cheeks` | 0 to 3 | fullness |
| `brow` | 0 to 3 | strength |
| `lip` | 0 to 2.5 | fullness |
| `lash` | 0 to 1.5 | length; not in flat planes |
| `anger` | -2 to 1.5 | brows drawn down, below 0 lifted; flat planes only |
| `smile` | -1 to 1.5 | corners of the mouth lifted; flat planes only |
| `round` | 0 to 2 | full cheeks and jaw; flat planes only |
| `long` | 0.8 to 1.3 | length of the lower face, against 1; not in painted people |
| `iris` | 0.4 to 1.8 | size, 1.4 for animals |
| `age` | -1 to 3 | 0 smooth to 1 wrinkled, above that deep furrows; children below 0 |
| `freckles` | 0 to 1 | 0 to 1; not in flat planes |
| `stubble` | 0 to 1 | 0 to 1 |
| `point` | 0 to 1 | 0 round to 1 pointed ears |
| `real` | 0 to 1 | 0 the larger eyes of painted people, 1 eyes as in life; natural faces only |
| `open` | 0.3 to 1.5 | how far the lids stand open, against 1; natural faces only |
| `slant` | -4 to 4 | outer corners of the eyes higher, below 0 lower; natural faces only |
| `wide` | 0.7 to 1.3 | width of the face at the cheekbones, against 1; natural faces only |
| `broad` | 0.4 to 2 | width of the nose, against 1; not in painted people |
| `hump` | -2 to 2 | a nose bent out, below 0 bent in; not in painted people |
| `mouth` | 0.5 to 1.6 | width of the mouth, against 1; not in painted people |
| `corners` | -2 to 2 | corners of the mouth higher or lower at rest; natural faces only |
| `odd` | 0 to 3 | how much the two sides differ, against 1; natural faces only |
| `grin` | 0 to 2.5 | how far a smile goes outwards, against 1 |
| `curl` | 0 to 2.5 | how far a smile goes up, against 1 |
| `bare` | 0 to 2.5 | how much of the teeth a smile shows, against 1 |
| `joints` | all, few | of the face; few leaves out the wings of the nose, the finer lips and the tongue |
| `ears` | yes, no |  |
| `snout` | 0 to 0.2 | length of a muzzle, metres; natural faces only |
| `snout_wide` | 0.01 to 0.08 | its width, metres; natural faces only |
| `pale` | colour | under the muzzle; natural faces only |
| `of` | stuff |  |

**`hands`** Bare hands.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `of` | stuff |  |

**`arms`** Bare arms.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `of` | stuff |  |
| `from` | -0.2 to 2 | metres from the shoulder |

**`torso`** A bare trunk.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `pale` | colour | of the belly |
| `of` | stuff |  |

**`legs`** Bare legs.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `of` | stuff |  |

**`feet`** Bare feet.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `nail` | colour |  |
| `of` | stuff |  |
| `toes` | 2 to 6 |  |

## Hair

**`hair CUT`** Hair by a cut, or by the numbers below. Cuts are in `cast.ready("cut")`.

| | | |
| --- | --- | --- |
| `cut` | word |  |
| `mass` | bob, mop, long, wreath, flat | hair as one solid; on trial, flat planes only |
| `color` | colour |  |
| `tips` | colour | at the ends |
| `length` | 0 to 0.8, short, chin, shoulder, long | metres, or short\|chin\|shoulder\|long |
| `part` | -1.6 to 1.6, left, middle, right | side of the parting -1 to 1, or left\|middle\|right |
| `volume` | 0 to 3 | 1 as the cut has it |
| `curl` | 0 to 2 | 0 straight, 0.3 waves, 1 curls |
| `long` | 0 to 0.8 | length of a lock, metres of the head |
| `full` | 0 to 0.1 | height over the scalp |
| `flick` | 0 to 0.1 | how far tips stand off |
| `wide` | 0.002 to 0.06 | width of a lock |
| `locks` | 0 to 600 | how many |
| `sweep` | -1 to 3 | how far the fringe goes sideways |
| `seed` | 0 to 4000000000 |  |
| `top` | 0.05 to 0.2284 | highest roots, lower under a hat |
| `front` | 0.05 to 1 | height of the hairline in front, 0.17; in flat planes also a share of the head, 0.79 |
| `temple` | 0 to 1 | the same at the temples, flat planes only |
| `side` | 0 to 1 | the same over the ears, flat planes only |
| `nape` | 0 to 1 | the same behind, flat planes only |
| `parting` | -180 to 180 | the parting in degrees, flat planes only |
| `tip` | colour | as `tips` |
| `grey` | 0 to 1 | share of white hair, first at the temples; flat planes only |
| `thin` | 0 to 1 | 0.3 recedes at the temples, from 0.65 a wreath is left; flat planes only |
| `tie` | colour | of what ties it |
| `sides` | -0.03 to 0.225 | over the ears |
| `back` | -0.03 to 0.225 | at the neck |
| `fringe` | 0 to 0.225 | the lowest hair over the brows |
| `open` | 0 to 2 | how far aside hair is drawn from the face |
| `over` | 0 to 1 | 0 leaves the ears free, 1 covers them |
| `short` | 0 to 2 | length and volume left at the sides, against the top |
| `layers` | 0 to 2 | 0 cuts all to one edge |
| `rough` | 0 to 3 | tips that stand every way; above 1 hardly more |
| `wisps` | 0 to 5 | loose hairs |
| `ring` | 0 to 0.05 | how wide a ringlet is, 0.0062; 0 none |
| `puff` | 0 to 0.1 | how deep tight coils stand, 0.044; 0 none |
| `tied` | 0 to 0.225 | height of the knot over the jaw |
| `style` | swept, back, bun, crop, quiff, curls, bob | the mass of hair, painted only |

**`braids`** Two braids that swing.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `ribbon` | colour |  |

**`beard NAME`** A beard. The names are in `cast.ready("beard")`; without one, in flat planes, by the numbers below.

| | | |
| --- | --- | --- |
| `name` | word |  |
| `color` | colour |  |
| `tip` | colour |  |
| `full` | 0 to 0.06 | how far it stands off, metres |
| `length` | 0 to 0.4 | how far it hangs from the chin, metres |
| `droop` | 0 to 0.1 | of the moustache |
| `moustache` | yes, no |  |
| `jaw` | yes, no |  |
| `cheeks` | yes, no |  |
| `long` | 0 to 0.4 | length, metres; painted only |

## Clothes

**`wear NAME`** A garment from the wardrobe, over what earlier lines put on. The names are in `cast.ready("garment")`; the parts of this group, such as boots, will do as well.

| | | |
| --- | --- | --- |
| `name` | word |  |
| `color` | colour |  |
| `trim` | colour |  |
| `of` | stuff |  |

**`shirt`** Trunk, sleeves and hem in one piece.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `of` | stuff |  |
| `ease` | -0.02 to 0.4 | room between body and cloth, metres; +0.01 is that much over what lies beneath |
| `low` | 0 to 1.6 | height of the hem, share of the hips' |
| `top` | 0 to 2 | height of the neckline |
| `sleeves` | 0 to 1 | length, share of the arm; 0 for none |
| `wide` | 0 to 0.3 | sleeves that widen, metres |
| `lining` | colour | the inside of wide sleeves |
| `flare` | 0 to 1.5 |  |
| `pleats` | 0 to 60 |  |
| `depth` | 0 to 0.15 | of the pleats |
| `open` | 0 to 1.4 | half angle open in front |
| `hem` | 0 to 0.2 | width of the border |
| `tilt` | -0.3 to 0.3 |  |
| `torn` | 0 to 0.4 |  |
| `hang` | 0 to 1 | falls straight from the chest, 0 follows the waist; not in flat planes |
| `collar` | none, crew, collar, stand, lapels | round the neck; not in flat planes |
| `front` | none, buttons, zip | that close it; not in flat planes |
| `pockets` | none, chest, hips, both, pouch | sewn on; not in flat planes |
| `rib` | 0 to 0.12 | knitted bands at hem and wrists, metres; not in flat planes |
| `metal` | colour | of buttons and zip; not in flat planes |
| `tuck` | yes, no | into the trousers; not in flat planes |
| `slits` | 0 to 3 | how many, this and the rest painted only |
| `slit` | -3.2 to 3.2 | where a single one is, radians from the front |
| `gap` | 0 to 0.3 | how wide they stand open |
| `folds` | 0 to 20 |  |
| `cap` | -0.1 to 0.3 | how far the shoulder reaches down the arm |
| `neck` | 0.3 to 2 | width of the neckline |
| `vee` | 0 to 0.3 | depth of a cut in front |
| `loose` | 0 to 0.06 | how far folds stand out |
| `blouse` | 0 to 0.1 | how far it hangs over the belt |
| `seed` | 0 to 4000000000 |  |

**`tunic`** The same, to the thigh.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `of` | stuff |  |
| `ease` | -0.02 to 0.4 | room between body and cloth, metres; +0.01 is that much over what lies beneath |
| `low` | 0 to 1.6 | height of the hem, share of the hips' |
| `top` | 0 to 2 | height of the neckline |
| `sleeves` | 0 to 1 | length, share of the arm; 0 for none |
| `wide` | 0 to 0.3 | sleeves that widen, metres |
| `lining` | colour | the inside of wide sleeves |
| `flare` | 0 to 1.5 |  |
| `pleats` | 0 to 60 |  |
| `depth` | 0 to 0.15 | of the pleats |
| `open` | 0 to 1.4 | half angle open in front |
| `hem` | 0 to 0.2 | width of the border |
| `tilt` | -0.3 to 0.3 |  |
| `torn` | 0 to 0.4 |  |
| `hang` | 0 to 1 | falls straight from the chest, 0 follows the waist; not in flat planes |
| `collar` | none, crew, collar, stand, lapels | round the neck; not in flat planes |
| `front` | none, buttons, zip | that close it; not in flat planes |
| `pockets` | none, chest, hips, both, pouch | sewn on; not in flat planes |
| `rib` | 0 to 0.12 | knitted bands at hem and wrists, metres; not in flat planes |
| `metal` | colour | of buttons and zip; not in flat planes |
| `tuck` | yes, no | into the trousers; not in flat planes |
| `slits` | 0 to 3 | how many, this and the rest painted only |
| `slit` | -3.2 to 3.2 | where a single one is, radians from the front |
| `gap` | 0 to 0.3 | how wide they stand open |
| `folds` | 0 to 20 |  |
| `cap` | -0.1 to 0.3 | how far the shoulder reaches down the arm |
| `neck` | 0.3 to 2 | width of the neckline |
| `vee` | 0 to 0.3 | depth of a cut in front |
| `loose` | 0 to 0.06 | how far folds stand out |
| `blouse` | 0 to 0.1 | how far it hangs over the belt |
| `seed` | 0 to 4000000000 |  |

**`vest`** Without sleeves.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `of` | stuff |  |
| `ease` | -0.02 to 0.4 | room between body and cloth, metres; +0.01 is that much over what lies beneath |
| `low` | 0 to 1.6 | height of the hem, share of the hips' |
| `top` | 0 to 2 | height of the neckline |
| `sleeves` | 0 to 1 | length, share of the arm; 0 for none |
| `wide` | 0 to 0.3 | sleeves that widen, metres |
| `lining` | colour | the inside of wide sleeves |
| `flare` | 0 to 1.5 |  |
| `pleats` | 0 to 60 |  |
| `depth` | 0 to 0.15 | of the pleats |
| `open` | 0 to 1.4 | half angle open in front |
| `hem` | 0 to 0.2 | width of the border |
| `tilt` | -0.3 to 0.3 |  |
| `torn` | 0 to 0.4 |  |
| `hang` | 0 to 1 | falls straight from the chest, 0 follows the waist; not in flat planes |
| `collar` | none, crew, collar, stand, lapels | round the neck; not in flat planes |
| `front` | none, buttons, zip | that close it; not in flat planes |
| `pockets` | none, chest, hips, both, pouch | sewn on; not in flat planes |
| `rib` | 0 to 0.12 | knitted bands at hem and wrists, metres; not in flat planes |
| `metal` | colour | of buttons and zip; not in flat planes |
| `tuck` | yes, no | into the trousers; not in flat planes |
| `slits` | 0 to 3 | how many, this and the rest painted only |
| `slit` | -3.2 to 3.2 | where a single one is, radians from the front |
| `gap` | 0 to 0.3 | how wide they stand open |
| `folds` | 0 to 20 |  |
| `cap` | -0.1 to 0.3 | how far the shoulder reaches down the arm |
| `neck` | 0.3 to 2 | width of the neckline |
| `vee` | 0 to 0.3 | depth of a cut in front |
| `loose` | 0 to 0.06 | how far folds stand out |
| `blouse` | 0 to 0.1 | how far it hangs over the belt |
| `seed` | 0 to 4000000000 |  |

**`coat`** Open in front.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `of` | stuff |  |
| `ease` | -0.02 to 0.4 | room between body and cloth, metres; +0.01 is that much over what lies beneath |
| `low` | 0 to 1.6 | height of the hem, share of the hips' |
| `top` | 0 to 2 | height of the neckline |
| `sleeves` | 0 to 1 | length, share of the arm; 0 for none |
| `wide` | 0 to 0.3 | sleeves that widen, metres |
| `lining` | colour | the inside of wide sleeves |
| `flare` | 0 to 1.5 |  |
| `pleats` | 0 to 60 |  |
| `depth` | 0 to 0.15 | of the pleats |
| `open` | 0 to 1.4 | half angle open in front |
| `hem` | 0 to 0.2 | width of the border |
| `tilt` | -0.3 to 0.3 |  |
| `torn` | 0 to 0.4 |  |
| `hang` | 0 to 1 | falls straight from the chest, 0 follows the waist; not in flat planes |
| `collar` | none, crew, collar, stand, lapels | round the neck; not in flat planes |
| `front` | none, buttons, zip | that close it; not in flat planes |
| `pockets` | none, chest, hips, both, pouch | sewn on; not in flat planes |
| `rib` | 0 to 0.12 | knitted bands at hem and wrists, metres; not in flat planes |
| `metal` | colour | of buttons and zip; not in flat planes |
| `tuck` | yes, no | into the trousers; not in flat planes |
| `slits` | 0 to 3 | how many, this and the rest painted only |
| `slit` | -3.2 to 3.2 | where a single one is, radians from the front |
| `gap` | 0 to 0.3 | how wide they stand open |
| `folds` | 0 to 20 |  |
| `cap` | -0.1 to 0.3 | how far the shoulder reaches down the arm |
| `neck` | 0.3 to 2 | width of the neckline |
| `vee` | 0 to 0.3 | depth of a cut in front |
| `loose` | 0 to 0.06 | how far folds stand out |
| `blouse` | 0 to 0.1 | how far it hangs over the belt |
| `seed` | 0 to 4000000000 |  |

**`robe`** To the ankles.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `of` | stuff |  |
| `ease` | -0.02 to 0.4 | room between body and cloth, metres; +0.01 is that much over what lies beneath |
| `low` | 0 to 1.6 | height of the hem, share of the hips' |
| `top` | 0 to 2 | height of the neckline |
| `sleeves` | 0 to 1 | length, share of the arm; 0 for none |
| `wide` | 0 to 0.3 | sleeves that widen, metres |
| `lining` | colour | the inside of wide sleeves |
| `flare` | 0 to 1.5 |  |
| `pleats` | 0 to 60 |  |
| `depth` | 0 to 0.15 | of the pleats |
| `open` | 0 to 1.4 | half angle open in front |
| `hem` | 0 to 0.2 | width of the border |
| `tilt` | -0.3 to 0.3 |  |
| `torn` | 0 to 0.4 |  |
| `hang` | 0 to 1 | falls straight from the chest, 0 follows the waist; not in flat planes |
| `collar` | none, crew, collar, stand, lapels | round the neck; not in flat planes |
| `front` | none, buttons, zip | that close it; not in flat planes |
| `pockets` | none, chest, hips, both, pouch | sewn on; not in flat planes |
| `rib` | 0 to 0.12 | knitted bands at hem and wrists, metres; not in flat planes |
| `metal` | colour | of buttons and zip; not in flat planes |
| `tuck` | yes, no | into the trousers; not in flat planes |
| `slits` | 0 to 3 | how many, this and the rest painted only |
| `slit` | -3.2 to 3.2 | where a single one is, radians from the front |
| `gap` | 0 to 0.3 | how wide they stand open |
| `folds` | 0 to 20 |  |
| `cap` | -0.1 to 0.3 | how far the shoulder reaches down the arm |
| `neck` | 0.3 to 2 | width of the neckline |
| `vee` | 0 to 0.3 | depth of a cut in front |
| `loose` | 0 to 0.06 | how far folds stand out |
| `blouse` | 0 to 0.1 | how far it hangs over the belt |
| `seed` | 0 to 4000000000 |  |

**`trousers`** Trousers.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `of` | stuff |  |
| `ease` | -0.02 to 0.4 | room, metres; +0.01 is that much over what lies beneath |
| `low` | 0 to 1.6 | where they end, share of the knee's height |
| `leg` | 0 to 0.08 | a straight leg that falls over low shoes: how much wider, metres; not in flat planes, not in painted people |
| `band` | yes, no | up to the waist, with a button in look real; not in flat planes |
| `metal` | colour | of that button; not in flat planes, not in painted people |
| `full` | 0 to 0.1 | how far they puff out, painted only |
| `top` | 0.8 to 1.1 | the waistband, metres; painted only |

**`boots`** Shoes and boots; of several pairs the last counts.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `of` | stuff |  |
| `top` | 0.1 to 1.4 | height, share of the knee's |
| `cuff` | 0 to 0.2 | turned down, metres |
| `point` | 0 to 1 | 0 round to 1 pointed |
| `laces` | 0 to 8 | rows of them, instead of a strap; not in flat planes, not in painted people |
| `lace` | colour | of the laces; not in flat planes, not in painted people |
| `sole` | colour | of the sole; not in flat planes, not in painted people |
| `thick` | 0 to 0.03 | how much thicker than leather the sole is, metres; not in flat planes, not in painted people |
| `under` | skirt | what hides their tops, flat planes only |
| `wrap` | 0 to 12 | turns of a strap round the shaft, painted only |

**`gloves`** Gloves with cuffs.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `long` | 0 to 0.3 | metres up the arm |

**`cloak`** A cloak that hangs from the shoulders and swings.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `of` | stuff |  |
| `low` | 0 to 1.6 | height of the hem, share of the hips' |
| `flare` | 0 to 1 |  |
| `over` | 0 to 0.2 | lies over the shoulders, metres |
| `wrap` | 0.3 to 3 | half angle round the body |
| `pleats` | 0 to 60 |  |
| `depth` | 0 to 0.15 |  |
| `torn` | 0 to 0.4 |  |
| `lining` | colour | inside, flat planes only |
| `metal` | colour |  |

**`cowl`** A wide collar that is a hood behind.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `of` | stuff |  |
| `size` | 0.2 to 4 |  |
| `back` | 0 to 2 |  |
| `up` | 0 to 1 | 1 over the head, flat planes only |
| `clasp` | 0 to 1 |  |
| `metal` | colour |  |
| `trim` | colour |  |
| `ends` | 0 to 1 | length of the ends that hang down and swing, metres; 0 for none |

**`scarf`** A scarf.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `of` | stuff |  |
| `size` | 0.2 to 4 |  |
| `turns` | 1 to 4 | how often it goes round the neck |
| `back` | 0 to 2 |  |
| `drop` | 0 to 0.3 | how low it hangs, painted only |
| `seed` | 0 to 4000000000 |  |
| `ends` | 0 to 1 | length of the ends that hang down and swing, metres; 0 for none |

**`hat`** A tall hat with a brim.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `band` | colour |  |
| `metal` | colour |  |
| `of` | stuff |  |
| `brim` | 0.05 to 0.6 |  |

**`cuirass`** Breast and back plate.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `of` | stuff |  |
| `ease` | -0.02 to 0.4 |  |
| `rust` | 0 to 1 |  |

**`pauldrons`** Plates on the shoulders.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `of` | stuff |  |
| `ease` | -0.02 to 0.4 |  |
| `rust` | 0 to 1 |  |
| `layers` | 1 to 8 |  |
| `size` | 0.6 to 4 |  |

**`plates`** Plates on arms and legs.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `of` | stuff |  |
| `ease` | -0.02 to 0.4 |  |
| `rust` | 0 to 1 |  |

**`helmet`** A helmet with a plume.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `plume` | colour |  |
| `of` | stuff |  |
| `ease` | -0.02 to 0.4 |  |
| `rust` | 0 to 1 |  |

**`belt`** A belt with a buckle.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `metal` | colour |  |
| `at` | 0.6 to 1.6 | height, metres of a person of 1.86 |
| `wide` | 0.01 to 0.2 |  |
| `ease` | 0 to 0.4 |  |
| `tilt` | -0.3 to 0.3 |  |
| `buckle` | -3.2 to 3.2, square, oval, horned | its shape in flat planes, or painted its angle from the front |
| `big` | 0.2 to 3 | size of the buckle |
| `face` | -180 to 180 | where the buckle sits, degrees from the front |
| `studs` | 0 to 40 |  |
| `tongue` | 0 to 1 | the end that hangs down |
| `trim` | colour |  |

**`strap`** A strap across the chest.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `metal` | colour |  |
| `over` | -2 to 2 | 1 right shoulder, -1 left |
| `wide` | 0.01 to 0.2 |  |
| `ease` | 0 to 0.4 |  |

**`headwear`** A hat, cap or cloth on the head.

| | | |
| --- | --- | --- |
| `kind` | straw, felt, brimmed, top, pointed, peaked, cook, beanie, knitted, flatcap, kettle, helm, kerchief, headscarf, turban, veiled, crown, hood, wreath |  |
| `color` | colour |  |
| `band` | colour |  |
| `full` | 0.5 to 2 | size of the crown |

## Things to carry

**`gear NAME`** A thing worn or held, at a socket. The names are in `cast.ready("gear")`, the sockets in `cast.sockets()`.

| | | |
| --- | --- | --- |
| `name` | word |  |
| `at` | word | a socket |
| `color` | colour |  |
| `metal` | colour |  |
| `size` | 0.2 to 4 |  |

**`mesh NAME`** A model of your own from `Options.meshes`, at a socket or in place of a part of the body.

| | | |
| --- | --- | --- |
| `name` | word |  |
| `at` | word | a socket; without one the mesh lies in the space of the body |
| `of` | stuff |  |
| `color` | colour |  |
| `size` | 0.001 to 1000 |  |
| `turn` | -360 to 360 | degrees about the socket's up |
| `tilt` | -360 to 360 | degrees outwards |
| `x` | -3 to 3 | metres to the side |
| `y` | -3 to 3 | up |
| `z` | -3 to 3 | inwards |

**`blade`** A bare sword, held or worn.

| | | |
| --- | --- | --- |
| `at` | word | a socket |
| `metal` | colour |  |
| `grip` | colour |  |
| `long` | 0.05 to 3 | metres |
| `wide` | 0.01 to 0.3 |  |

**`pole`** A staff, spear or torch.

| | | |
| --- | --- | --- |
| `at` | word | a socket |
| `color` | colour |  |
| `metal` | colour |  |
| `long` | 0.1 to 6 | metres |
| `thick` | 0.005 to 0.3 |  |
| `tip` | none, spear, knob |  |
| `below` | 0 to 1 | share below the hand |

**`buckler`** A round or long shield, worn on the arm.

| | | |
| --- | --- | --- |
| `at` | word | a socket |
| `color` | colour |  |
| `metal` | colour |  |
| `wide` | 0.1 to 2 |  |
| `long` | 0.1 to 2.5 |  |

**`sword`** A sword in its sheath at the left hip. In flat planes a `Fighter` draws it, and the keys from `at` on count.

| | | |
| --- | --- | --- |
| `metal` | colour |  |
| `grip` | colour |  |
| `color` | colour | of the sheath |
| `ease` | -0.02 to 0.4 |  |
| `at` | hip, back |  |
| `steel` | colour | of the blade |
| `trim` | colour |  |
| `long` | 0.2 to 2 | length of the blade, metres |
| `wide` | 0.01 to 0.2 |  |
| `hilt` | 0.05 to 0.6 |  |
| `guard` | 0.02 to 0.5 |  |
| `lean` | -1 to 1 |  |

**`pouch`** A pouch on the belt.

| | | |
| --- | --- | --- |
| `side` | -3.2 to 3.2 | angle from the front, radians |
| `at` | 0.6 to 1.6 | height |
| `ease` | -0.02 to 0.4 |  |
| `size` | 0.2 to 4 |  |
| `color` | colour |  |
| `metal` | colour |  |

**`flask`** A bottle that glows.

| | | |
| --- | --- | --- |
| `side` | -3.2 to 3.2 |  |
| `at` | 0.6 to 1.6 |  |
| `ease` | -0.02 to 0.4 |  |
| `glow` | colour |  |

**`pack`** A rucksack with a rolled blanket.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `roll` | colour |  |
| `metal` | colour |  |
| `size` | 0.2 to 4 |  |
| `ease` | -0.02 to 0.4 |  |

**`lantern`** A lantern that swings from a hand, or in flat planes `at` the belt.

| | | |
| --- | --- | --- |
| `hand` | l, r |  |
| `at` | belt, hand |  |
| `ease` | -0.02 to 0.4 |  |
| `color` | colour |  |
| `metal` | colour |  |
| `glow` | colour |  |
| `size` | 0.2 to 4 |  |

**`tool`** Something in one hand or both; the arms hold it.

| | | |
| --- | --- | --- |
| `kind` | spear, crook, fork, broom, rod, pinwheel, horse, cane, hammer, axe, hoe, plank, basket, bucket, fish, tray, crate, ball, book, mug, none |  |
| `hand` | l, r |  |
| `color` | colour |  |
| `metal` | colour |  |
| `fill` | colour |  |

**`glasses`** Glasses on the nose.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `glass` | colour |  |
| `size` | 0.2 to 4 |  |

## Made for flat planes

**`jerkin`** A leather shell laced in front.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `metal` | colour |  |
| `of` | stuff |  |
| `ease` | -0.02 to 0.4 |  |
| `low` | 0.5 to 1.4 |  |
| `laces` | 0 to 12 |  |

**`shoulders`** Plates on the shoulders.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `metal` | colour |  |
| `of` | stuff |  |
| `layers` | 1 to 5 |  |
| `size` | 0.2 to 4 |  |
| `quilt` | 0 to 0.05 |  |
| `ease` | -0.02 to 0.4 |  |
| `only` | both, l, r |  |
| `peak` | 0 to 1 |  |

**`panels`** Hanging panels round the hips.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `metal` | colour |  |
| `count` | 2 to 14 |  |
| `low` | 0 to 1.6 |  |
| `ease` | -0.02 to 0.4 |  |
| `flare` | 0 to 1.5 |  |
| `quilt` | 0 to 0.05 |  |
| `gap` | 0 to 1 |  |
| `point` | 0 to 0.2 |  |
| `open` | 0 to 90 | degrees open in front |

**`bracers`** Leather on the forearms.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `metal` | colour |  |
| `straps` | 0 to 6 |  |
| `ease` | -0.02 to 0.4 |  |
| `only` | both, l, r |  |

**`gauntlets`** Gloves with wide cuffs.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `metal` | colour |  |
| `long` | 0 to 0.3 |  |
| `flare` | 0 to 0.2 |  |

**`harness`** Straps over both shoulders and round the chest.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `metal` | colour |  |
| `trim` | colour |  |
| `wide` | 0.01 to 0.2 |  |
| `ease` | -0.02 to 0.4 |  |
| `band` | 0.8 to 1.5 |  |

**`tabard`** A cloth that hangs in front and behind.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `metal` | colour |  |
| `wide` | 0.02 to 0.4 |  |
| `low` | 0 to 1.6 |  |
| `ease` | -0.02 to 0.4 |  |
| `flare` | 0 to 1.5 |  |

**`apron`** An apron with a bib.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `metal` | colour |  |
| `of` | stuff |  |
| `wide` | 0.02 to 0.4 |  |
| `low` | 0 to 1.6 |  |
| `ease` | -0.02 to 0.4 |  |
| `flare` | 0 to 1.5 |  |

**`scar`** A scar across one cheek.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `only` | l, r |  |

**`hem`** A border round the end of a robe.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `metal` | colour |  |
| `low` | 0 to 1.6 |  |
| `wide` | 0.01 to 0.4 |  |
| `ease` | -0.02 to 0.4 |  |
| `flare` | 0 to 1.5 |  |

**`hood`** A hood, down or up.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `metal` | colour |  |
| `of` | stuff |  |
| `size` | 0.2 to 4 |  |
| `back` | 0 to 2 |  |
| `up` | 0 to 1 | 1 over the head |
| `clasp` | 0 to 1 |  |

**`braid`** One long braid that swings.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `tip` | colour |  |
| `tie` | colour |  |
| `thick` | 0.005 to 0.1 |  |

**`axe`** An axe at the hip.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `wood` | colour |  |
| `steel` | colour |  |
| `trim` | colour |  |
| `metal` | colour |  |
| `up` | 0.1 to 1.5 |  |
| `down` | 0.05 to 1 |  |
| `ease` | -0.02 to 0.4 |  |
| `lean` | -1 to 1 |  |

**`hammer`** A hammer at the hip.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `wood` | colour |  |
| `steel` | colour |  |
| `trim` | colour |  |
| `metal` | colour |  |
| `up` | 0.1 to 1.5 |  |
| `down` | 0.05 to 1 |  |
| `ease` | -0.02 to 0.4 |  |
| `lean` | -1 to 1 |  |

**`shield`** A shield on the back, which a `Fighter` takes in hand.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `second` | colour |  |
| `trim` | colour |  |
| `metal` | colour |  |
| `ease` | -0.02 to 0.4 |  |
| `lean` | -1 to 1 |  |
| `size` | 0.1 to 1.5 |  |

**`staff`** A staff with a light, on the back.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `wood` | colour |  |
| `trim` | colour |  |
| `metal` | colour |  |
| `glow` | colour |  |
| `bright` | 0 to 20 |  |
| `ease` | -0.02 to 0.4 |  |
| `lean` | -1 to 1 |  |

**`bow`** A bow on the back.

| | | |
| --- | --- | --- |
| `at` | back |  |
| `color` | colour |  |
| `wood` | colour |  |
| `string` | colour |  |
| `trim` | colour |  |
| `metal` | colour |  |
| `ease` | -0.02 to 0.4 |  |
| `lean` | -1 to 1 |  |

**`quiver`** Arrows at the hip or on the back.

| | | |
| --- | --- | --- |
| `at` | hip, back |  |
| `color` | colour |  |
| `wood` | colour |  |
| `vane` | colour |  |
| `trim` | colour |  |
| `metal` | colour |  |
| `ease` | -0.02 to 0.4 |  |
| `lean` | -1 to 1 |  |

**`sleeves`** Sleeves that go with a `bodice`.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `long` | 0 to 1 | length, share of the arm |
| `ease` | -0.02 to 0.4 |  |
| `wide` | 0 to 0.3 | how far they widen, metres |
| `hem` | 0 to 0.2 |  |

**`skirt`** A skirt, or the tails of a coat.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `low` | 0 to 1.6 | height of the hem, share of the hips' |
| `flare` | 0 to 1.5 |  |
| `ease` | -0.02 to 0.4 |  |
| `gap` | 0 to 1.4 | half angle open in front |
| `folds` | 4 to 12 |  |
| `hem` | 0 to 0.2 |  |

**`waistcoat`** A waistcoat or coat body, open in front.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `ease` | -0.02 to 0.4 |  |
| `open` | 0 to 1.4 | half angle open in front |
| `low` | 0.5 to 1.4 | lower edge, metres of a person of 1.86 |

**`pinafore`** The apron of a trade, tied at the back.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `low` | 0 to 1.6 | height of the hem, share of the hips' |
| `wide` | 0.1 to 1.5 | half angle round the body |
| `flare` | 0 to 1.5 |  |
| `ease` | -0.02 to 0.4 |  |
| `bib` | yes, no |  |

**`surcoat`** The cloth of a guard, in front and behind, with a badge.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `badge` | colour |  |
| `low` | 0 to 1.6 | height of the hem, share of the hips' |
| `wide` | 0.1 to 1.5 | half angle round the body |
| `flare` | 0 to 1.5 |  |
| `ease` | -0.02 to 0.4 |  |

**`shawl`** A shawl or short cape down to the upper arm, with a brooch.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `brooch` | colour |  |
| `low` | 0.9 to 1.4 | lower edge, metres of a person of 1.86 |
| `point` | 0 to 0.3 | how much lower it ends in the middle, metres |
| `gap` | 0 to 1.4 | half angle open in front |

**`bag`** A bag at the side or a load on the back.

| | | |
| --- | --- | --- |
| `kind` | satchel, sack, basket, wood |  |
| `side` | l, r |  |
| `color` | colour |  |
| `strap` | colour |  |
| `fill` | colour |  |

## Made for painted people

**`bodice`** A close top without sleeves.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `trim` | colour |  |
| `of` | stuff |  |
| `ease` | -0.02 to 0.4 |  |
| `from` | 0.8 to 1.3 | lower edge, metres of a person of 1.86 |
| `cap` | -0.1 to 0.3 | how far the shoulder reaches down the arm |
| `neck` | 0.3 to 2 | width of the neckline |
| `vee` | 0 to 0.3 | depth of a cut in front |
| `hem` | 0 to 0.2 |  |
| `loose` | 0 to 0.06 | how far folds stand out |
| `seed` | 0 to 4000000000 |  |

**`skin`** Bare arms and shoulders in one piece with the trunk.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `low` | 0.7 to 1.5 | where it begins, metres of a person of 1.86 |
| `to` | -0.2 to 0.7 | how far down the arm, metres |

**`wraps`** Strips wound round the forearms.

| | | |
| --- | --- | --- |
| `on` | both, l, r |  |
| `color` | colour |  |
| `second` | colour |  |
| `of` | stuff |  |
| `from` | 0 to 0.4 | metres above the wrist |
| `to` | 0 to 0.4 |  |
| `turns` | 1 to 20 |  |
| `thick` | 0.001 to 0.03 |  |

**`sash`** A cloth round the waist whose ends swing.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `at` | 0.6 to 1.6 |  |
| `wide` | 0.01 to 0.3 |  |
| `ease` | -0.02 to 0.4 |  |
| `side` | -3.2 to 3.2 | where it is tied, radians from the front |

**`ring`** A ring round the arm.

| | | |
| --- | --- | --- |
| `on` | both, l, r |  |
| `at` | 0 to 0.6 | metres from the shoulder |
| `size` | 0.001 to 0.05 |  |
| `color` | colour |  |
| `of` | stuff |  |

**`necklace`** A chain with a stone.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `stone` | colour |  |
| `size` | 0.2 to 4 |  |

**`targe`** A small round shield on the forearm.

| | | |
| --- | --- | --- |
| `on` | l, r |  |
| `size` | 0.05 to 0.6 |  |
| `color` | colour |  |
| `second` | colour |  |
| `metal` | colour |  |

**`dagger`** A dagger in its sheath at the belt.

| | | |
| --- | --- | --- |
| `side` | -3.2 to 3.2 | radians from the front |
| `at` | 0.6 to 1.6 |  |
| `ease` | -0.02 to 0.4 |  |
| `color` | colour |  |
| `grip` | colour |  |
| `metal` | colour |  |

## Animals and robots

**`fur`** Tufts of hair on a part of the body; `on=beard` is a beard.

| | | |
| --- | --- | --- |
| `on` | trunk, arms, legs, cheeks, brow, mane, beard, goatee, moustache |  |
| `from` | -0.2 to 2 |  |
| `to` | 0 to 2 |  |
| `n` | 0 to 4000 | how many tufts |
| `long` | 0 to 0.4 |  |
| `wide` | 0.001 to 0.06 |  |
| `color` | colour |  |
| `pale` | colour |  |

**`tail`** A bushy tail that swings.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `tip` | colour |  |
| `size` | 0.2 to 4 |  |

**`ears`** Tall ears on top of the head.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `inside` | colour |  |
| `tip` | colour |  |
| `size` | 0.5 to 4 |  |

**`animal_head`** The head of an animal on the shoulders of a person, in every look.

| | | |
| --- | --- | --- |
| `kind` | canine, feline, bear, hare, mouse, boar, cattle, deer, goat, horse, elephant, lizard, frog, bird |  |
| `color` | colour | of the coat |
| `under` | colour | of muzzle and throat |
| `mark` | colour | of nose and ears |
| `eye` | colour |  |
| `horn` | colour | of horns and beak |

**`golem`** A whole body of blocks with two lights for eyes; clothes and gear go over it.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `second` | colour | of the moss |
| `eye` | colour |  |
| `of` | stuff |  |
| `moss` | 0 to 1.5 | how much grows on it |

**`horns`** Two curled horns.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `size` | 0.5 to 4 |  |

**`robot`** A whole body of plates, hoses and lamps.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `metal` | colour |  |
| `stripe` | colour |  |
| `eye` | colour |  |
| `coil` | colour |  |
| `rust` | 0 to 1 |  |

**`crest`** Spikes along the middle of the head and back.

| | | |
| --- | --- | --- |
| `color` | colour |  |
| `size` | 0.2 to 4 |  |
| `n` | 1 to 40 |  |

## Names

A name marked with a look is built only in that look, or differs there.

### Haircuts

`hair NAME`

| name | look | what it is |
| --- | --- | --- |
| `curtain` | any | Parted in the middle, a fringe to both sides |
| `plain` | any | Straight down from the crown; a ground for numbers of your own |
| `chin` | any | One edge at the chin |
| `side` | any | Short sides, parted at the side |
| `crop` | any | Short, with a rough top |
| `buzz` | any | A few millimetres all over |
| `shaved` | any | Only a shadow on the skin |
| `back` | any | Combed back from the forehead |
| `swept` | any | Combed to the back in broad ridges |
| `quiff` | any | A side parting, short at the sides and full on top |
| `tousled` | any | Grown out and uncombed |
| `curls` | any | Loose curls round the head |
| `coils` | any | Tight coils, round and full |
| `bowl` | any | Cut straight round, as children have it |
| `bob` | any | To the chin, parted in the middle |
| `layers` | any | Layered to the shoulders |
| `long` | any | Smooth, below the shoulders |
| `waves` | any | Waves to the shoulders |
| `braids` | any | Two braids over the shoulders; they swing |
| `ponytail` | any | Tied high at the back; it swings |
| `bun` | any | Wound up behind |
| `braid` | any | One braid behind; it swings |
| `crop` | facet | Short, with a rough top |
| `shaved` | facet | A shadow of hair |
| `buzz` | facet | A few millimetres all over |
| `swept` | facet | Combed to the back in broad ridges |
| `back` | facet | Combed back from the forehead |
| `side` | facet | Parted at the side |
| `ponytail` | facet | Tied high at the back; it swings |
| `parted` | facet | Falls to the jaw on both sides of a parting |
| `curtain` | facet | Parted in the middle, to the jaw |
| `bob` | facet | To the chin, parted in the middle |
| `long` | facet | Broad locks over the shoulders |
| `layers` | facet | Parted at the side, to the shoulders |
| `braid` | facet | One braid behind; it swings |
| `bun` | facet | Pinned up behind |
| `curls` | facet | Round and full |
| `swept` | painted | Broad locks swept to one side |
| `side` | painted | Swept to one side, close to the head |
| `crop` | painted | Short and upright |
| `tousled` | painted | Broad locks, uncombed |
| `back` | painted | Combed back from the forehead |
| `quiff` | painted | Short sides, high over the brow |
| `curls` | painted | Round curls, full on top |
| `bob` | painted | To the chin, parted in the middle |
| `bun` | painted | Drawn back into a coil |

### Beards

`beard NAME`

| name | look | what it is |
| --- | --- | --- |
| `stubble` | any | Three days old |
| `short` | any | Trimmed close |
| `full` | any | Broad, down to the collar |
| `long` | any | To the chest |
| `goatee` | any | Chin and lip only |
| `moustache` | any | Lip only |
| `none` | any | No beard |
| `stubble` | facet | Three days old |
| `short` | facet | Trimmed close |
| `full` | facet | Broad, down to the collar |
| `long` | facet | To the chest |
| `goatee` | facet | Chin and lip only |
| `moustache` | facet | Lip only |
| `short` | painted | Trimmed close |
| `goatee` | painted | Chin and lip only |
| `moustache` | painted | Lip only |
| `full` | painted | Broad, down to the collar |
| `long` | painted | To the chest |

### Garments

`wear NAME color=…`; what is made for one look has its colours and lengths from there

| name | look | what it is |
| --- | --- | --- |
| `tshirt` | any | T-shirt |
| `tshirt` | painted | T-shirt |
| `longsleeve` | any | Shirt with long sleeves |
| `longsleeve` | painted | Shirt with long sleeves |
| `sweatshirt` | any | Thick jumper with ribbed hem |
| `hoodie` | any | Sweatshirt with a hood |
| `jacket` | any | Open jacket to the hips |
| `coat` | any | Winter coat to the knees |
| `jeans` | any | Denim trousers |
| `trousers` | any | Plain trousers |
| `dress` | any | Summer dress to the knees |
| `skirt` | any | Skirt to the knees |
| `shoes` | any | Low shoes |
| `tracksuit` | any | Track top and bottoms |
| `tanktop` | any | Shirt without sleeves |
| `leggings` | any | Tight trousers |
| `shorts` | any | Shorts above the knee |
| `trainers` | any | Laced running shoes |
| `uniform_shirt` | any | Shirt with a collar, tucked in |
| `overall` | any | One piece for work, with bright bands |
| `apron` | any | Leather apron |
| `doctors_coat` | any | White coat to the knees |
| `scrubs` | any | Loose shirt and trousers of a clinic |
| `work_boots` | any | Boots to the calf |
| `work_gloves` | any | Thick gloves |
| `undershirt` | any | Linen shirt worn beneath everything |
| `tunic` | any | Tunic to the thigh |
| `jerkin` | any | Leather vest |
| `gown` | any | Robe to the floor with wide sleeves |
| `hose` | any | Close trousers |
| `long_boots` | any | Boots to the knee with turned cuffs |
| `leather_gloves` | any | Gloves with cuffs |
| `cape` | any | Long cloak |
| `hooded_cloak` | any | Long cloak with a hood |
| `neckerchief` | any | Scarf round the neck |
| `sword_belt` | any | Broad belt with a buckle |
| `witch_hat` | any | Tall hat with a broad brim |
| `half_armour` | any | Breast plate and shoulders |
| `full_armour` | any | Plate from neck to feet, helmet apart |
| `plumed_helmet` | any | Helmet with a plume |
| `jerkin` | facet | Leather shell laced in front, with panels below |
| `padded_skirt` | facet | Quilted panels round the hips |
| `shoulder_plates` | facet | Layered leather on one or both shoulders |
| `bracers` | facet | Leather on the forearms |
| `harness` | facet | Straps over both shoulders |
| `tabard` | facet | Cloth that hangs in front and behind |
| `work_apron` | facet | Leather apron with a bib |
| `hooded_cloak` | facet | Long cloak with a hood |
| `sword_belt` | facet | Broad belt with a buckle |
| `tunic` | painted | Tunic to the thigh, without sleeves |
| `dress` | painted | Dress to the knees, without sleeves |
| `tanktop` | facet | Shirt without sleeves |
| `tanktop` | painted | Shirt without sleeves, tucked in |
| `bodice` | painted | Close top that leaves the waist free |
| `sash` | painted | Cloth round the waist whose ends swing |

### Things

`gear NAME at=SOCKET`

| name | look | what it is |
| --- | --- | --- |
| `sword` | any | Sword in its sheath at the left hip |
| `blade` | any | Bare sword in the hand |
| `knife` | any | Short blade |
| `staff` | any | Walking staff |
| `spear` | any | Spear |
| `round_shield` | any | Round shield on the arm |
| `long_shield` | any | Tall shield on the arm |
| `lantern` | any | Lantern that swings from the left hand |
| `rucksack` | any | Rucksack with a rolled blanket |
| `pouch` | any | Pouch on the belt |
| `potion` | any | Glowing bottle on the belt |
| `bandolier` | any | Strap across the chest |
| `glasses` | any | Glasses |
| `horns` | any | Curled horns |
| `sword` | facet | Sword in its sheath at the hip or on the back |
| `axe` | facet | Axe at the hip |
| `hammer` | facet | Hammer at the hip |
| `back_shield` | facet | Shield on the back |
| `bow` | facet | Bow on the back |
| `quiver` | facet | Quiver at the hip or on the back |
| `light_staff` | facet | Staff with a light, on the back |
| `lantern` | facet | Lantern at the belt or in the hand |

### Poses

`pose NAME`

| name | look | what it is |
| --- | --- | --- |
| `straight` | any | Weight on both feet |
| `relaxed` | any | Weight on one leg, the other knee loose |
| `hands_on_hips` | any | Both hands at the belt, chest open |
| `ready` | any | Knees bent, hands before the body |
| `heroic` | any | Broad stance, chest out, fists at the sides |
| `shy` | any | Feet together, shoulders in, looking down |
| `leaning_back` | any | Weight behind, arms folded low |

### Sockets

| name | where |
| --- | --- |
| `grip_l` | in the left fist; up is the side of the thumb |
| `grip_r` | in the right fist; up is the side of the thumb |
| `on_hip_l` | left hip, over the clothes |
| `on_hip_r` | right hip |
| `on_back` | between the shoulder blades |
| `on_chest` | breast bone |
| `on_head` | crown of the head |
| `on_shoulder_l` | outside of the left shoulder |
| `on_shoulder_r` | outside of the right shoulder |
| `on_thigh_l` | outside of the left thigh |
| `on_thigh_r` | outside of the right thigh |
| `on_fore_l` | outside of the left forearm, for shields |
| `on_fore_r` | outside of the right forearm |
| `on_belt` | front of the belt |
| `on_belt_l` | belt, left of the front |
| `on_belt_r` | belt, right of the front |
| `on_belt_back` | back of the belt |
| `on_chest_l` | left breast, for badges |
| `on_chest_r` | right breast |
| `on_back_l` | behind the left shoulder |
| `on_back_r` | behind the right shoulder |
| `on_neck` | hollow of the throat |
| `on_face` | between the eyes |
| `on_mouth` | lips |
| `on_shin_l` | front of the left shin |
| `on_shin_r` | front of the right shin |
| `on_ground` | between the feet |

### Colours

skin `#d49a78`, eyes `#5a4630`, hair `#4a3020`, lips `#b0685a`, main `#4a6078`, second `#3a3a42`, trim `#b9a070`, cloak `#3f4a3a`, leather `#5b3820`, metal `#a89a80`, steel `#9aa0a8`, shirt `#cfc6b4`, scarf `#a04a38`, horn `#b8a68a`, glow `#ffb347`, pale `#e6d2bc`, dark `#2a1e18`, hat `#5c4632`, wood `#7a5636`, porcelain `#f0c9b0`, fair `#e6b493`, light `#d9a17c`, tan `#c08560`, olive_skin `#b07d55`, bronze `#96603f`, brown_skin `#7a4a30`, deep `#54321f`, ebony `#3a2217`, black `#17161a`, white `#ece8e0`, grey `#808488`, silver `#b8bcc0`, charcoal `#33363c`, cream `#e6dcc0`, sand `#c9b48a`, beige `#c4ad8c`, khaki `#8f8460`, brown `#5a3a22`, chocolate `#3c2417`, red `#a82a2a`, crimson `#8c1f24`, rust `#9c4a26`, umber `#5e4630`, orange `#d9701e`, amber `#d9962c`, yellow `#dcb83a`, mustard `#b8902e`, lime `#8fb83a`, green `#3f7a42`, forest `#2f4a30`, olive `#5f6236`, moss `#6d6a45`, teal `#2a6e70`, cyan `#4aa8b8`, sky `#7aaad0`, blue `#2f5a9c`, navy `#1f2d48`, denim `#3a5170`, purple `#5a3a7a`, plum `#4d2a48`, pink `#d08a9c`, rose `#b8566a`, ochre `#b07a2c`, gold `#c49a3c`, copper `#a8623a`, maroon `#5a1c20`, burgundy `#64202e`, coral `#d0705a`, peach `#e0a888`, ivory `#e8e0cc`, mint `#9cc4a8`, turquoise `#3fa09a`, indigo `#322c60`, violet `#6a4c94`, lavender `#a094c0`, blond `#c9a05c`, ginger `#b4562a`, chestnut `#6a3a20`, auburn `#6e2c1c`, raven `#15131a`, hazel `#7a5a2c`, ash `#8c867c`.

### Moves, characters, creatures

Moves: `jump`, `fall`, `land`, `crouch`, `turn_l`, `climb`, `swim`, `sit_down`, `sit`, `stand_up`, `wave`, `punch`, `jab`, `kick`, `throw`, `hit`, `death`, `death_front`, `get_up_back`, `get_up_front`, `cheer`, `dance_step`, `dance_disco`, `dance_bounce`, `dance_twist`, `bow`, `pick_up`, `talk`, `salute`, `block`, `guard`, `shiver`, `roll`, `dodge`, `push`, `carry`, `crawl`, `ride`, `kneel`, `point`, `clap`, `shrug`, `think`, `beckon`, `nod`, `shake_head`, `laugh`, `cower`.

Ready characters: `ranger`, `explorer`, `knight`, `witch`, `robot`, `fox`, `giant`, `keeper`, `nora`, `tomas`, `wayfarer`, `wanderer`, `rambler`, `fighter`, `archer`, `mender`, `veteran`, `smith`, `courier`, `falconer`, `ferryman`. Creatures: `thornback`, `gustling`, `ashwarden`, `grumm`, `palemaw`, `wolf`, `fox`, `hound`, `cat`, `tiger`, `lion`, `bear`, `horse`, `stag`, `bull`, `boar`, `hare`, `elephant`, `caiman`, `dragon`, `songbird`, `heron`, `raptor`.
