# Bodies for low-poly people

`look facet` has new bodies: the planes, head, hands and feet of the first trial, the builds of the third. Everybody gets them; `drawn as=0.8` and `drawn as=0.7` keep the body of 0.8. The code is `engine/figure/facet_build.blood` (new) and `facet_form_08.blood` (old, only in games that ask for it).

- A trunk is eleven rows of seven corners a side, mixed from a man's, a woman's and a child's. Weight and muscle are forms of their own on top. No edge runs level round the body, so no stripe.
- Limbs are rows that reach forward, back, out and in: a thick end, a thin one, and a bend where muscles are. The shoulder grows out of the trunk and lies over the joint.
- Words (`build=strong`, `age=9`) are pushed further apart than plain numbers (`chest=1.14`), which mean nearly what they say. Ready-made people and villagers are written in numbers.
- From 58 on the back bends. Children have a large head, short arms and legs, a flat chest and no waist; at thirteen they are long and thin.
- A shirt falls straight from the hips; with a belt, a harness or a jerkin over it it follows the waist.

## Pictures

0.8 above, now below. `1-builds-front`, `2-builds-side`, `3-dressed`: average, woman, strong, slim, lanky, heavy, stout, curvy, 5, 9, 13 and 75 years. `4-ready-made`: fighter, archer, mender, veteran, wayfarer, wanderer, rambler, smith-3, baker-1, guard-2, elder-1, child-2. `5-villagers`: folk-3, 6, 8, 11, 14, 17, 20, 23, trader-1, farmer-2, weaver-1, smith-1. `6-clothes` (only now): coat, jacket, tunic, jerkin; standing, walking, running, sitting, middle, far.

    node notes/next/bodies/sheet.mjs --only line,near,film,outline         old over new
    node notes/next/bodies/sheet.mjs --only bare,dressed,walk,run,moves,far,close,stride,wear --trial 1 --who heavy,boy9
    node notes/next/bodies/sheet.mjs --only named --names fighter,smith-3 --views three,side
    node notes/next/bodies/sheet.mjs --only look --views chest,three:0:climb:0.6 --size 400x400 --wear coat --who strong

## Faults found that are older than this

- `trousers` with low `shoes`: from the middle distance on the shins were missing. Mended for everybody, with a test; `drawn as=0.8` keeps it.
- On Windows `bones character` links the studio again for every picture, and fails when another picture runs at the same time ("native link failed", errno 13): `build` in `tools/agent/build.mjs` looks for `bin/character`, the file is `bin/character.exe`. Not mended here.

## What changes for a game that exists

Total height, feet, recipes and joints by name are the same, and the engine's hit shapes come from the height alone. Millimetres for people of 1.8 m, against 0.8:

| who | hips, belt | chest | head | shoulder outwards | hand, what it holds |
|---|---|---|---|---|---|
| average, woman, old | 23 up | 20 up | 15 up (old: 27 forward) | 4 out to 2 in | 24 up |
| strong | 24 up | 21 up | 16 up | 59 out | 24 up, 54 out |
| heavy | 24 up | 21 up | 16 up | 38 out | 24 up, farther out |
| slim, curvy, stout | 23 up | 19 up | 15 up | 8 in to 9 out | 22 up |
| lanky | 58 up | 43 up | 26 up | 19 in | up with the shoulder |
| 5 and 9 years | 37 and 28 down | 36, 26 down | 35, 24 down | 5 out, 4 in | arms shorter |
| 13 years | 26 up | 20 up | 14 up | 3 out | 24 up |

What sits at a socket (`grip_r`, `on_belt`, `on_back`) goes along by itself. Only a game that wrote down such places as numbers sees a difference.

Looked at with eight people at play distance: twelve looks by day, the engine's own light, `cel` and `pencil` by night. Nothing breaks.
## Limits of tests that were changed

What comes through what is listed in `known_tests.blood`, with a line for each case that says how it looks. 27 cases of the old body are repaired and out, seven more have shrunk. What came in was looked at in film strips; none of it shows while somebody walks, runs or sits:

| case | was allowed | now | why |
|---|---|---|---|
| fighter, cloak through shirt and pouch, `death` | 5 mm | 45, 12 | the cloak lies under the back of somebody on the ground |
| mender, cloak through robe, `death` | 22 | 52 | the same |
| archer, trousers through the panels, `cower`, `ride`, `death_front` | 15, 5, 5 | 32, 11, 13 | in the groin, under the panels |
| fighter, trousers through the panels, `get_up_front` | 40 | 51 | in the groin |
| smith, trousers through the apron, `get_up_back`; at the middle level `stand_up`, `get_up_front`, `sit_down` | 49; 28, 14, 5 | 52; 31, 16, 10 | under the lap; in `get_up_back` a small dark spot from close up |
| rambler, boots through the tunic, `get_up_back` | 5 | 11 | not seen |
| veteran, tunic: `roll` with trousers, `kneel` and `death_front` with boots | 5, 21, 5 | 11, 24, 6 | not seen |
| creases: smith's hip (`squat`, `kick`, `knee_up`) | 86 | 286, 311, 317 | under the apron |
| creases: rambler's knee (`squat`, `heel_up`) | 10 | 85 | behind the knee, in the cuff of the boot |
| creases: elbows of fighter and mender in `arm_roll`, fists of smith and veteran | 117, 82, 46, 15 | 139, 110, 62, 42 | not seen |
| turns in one tick: archer's legs `sideways`, fighter's arms `get_up_back`, rambler's arms and legs `roll` | 25, 25, 34, 33 degrees | 29, 27, 50, 39 | longer legs, and shorter arms of a child, on the same way |
| triangles of folk, middle and far level | 1,500 and 470 | 1,540 and 475 | one ring more in the trunk, which carries the line of the hips |
| folds: cloth and trousers of wayfarer and fighter in the groin (`squat`) | 10 mm of edge | 1,310 | shirt and trousers now go with a raised thigh and bend between it and the belly, where they used to be pierced |
| folds: the same at the side of the hip (`squat`, `kick`) | 10 | 830 | the same |
| folds: sleeve in the armpit (`bend`), wayfarer; fighter | 160 | 200; 450 | the sleeve lies over the joint; the fighter's is under plates and cloak |
| how far the chest of a grown woman leads, at least | 30 mm | 22 | a chest of large planes instead of a ledge |
| the same of a grown man in a shirt or dress, at least | 15 | 9 | the shirt falls straight from the chest; bare it is still 15 |
| where the hidden part of trousers may begin under a shirt (`layer_tests`) | 1.12 | 1.16 | they end higher on longer legs; still not seen |

The groin was looked at in squat, kick, walk, run and sit, from six sides: nothing is torn and no cloth comes through cloth there.

The test of an undershirt below a gown asked for fixed heights and now asks that it ends 1.5 cm higher than below a coat, whatever the build. The lantern at the belt keeps its old limits (1.5 cm into cloth, 7 cm off), and the apron now counts as cloth: it keeps 8 mm more off a robe, and no longer hangs in the air beside somebody who only wears an apron.

The test of hard poses no longer asks for three cuts at the veteran's shoulder and hip: his sleeves begin inside the trunk, and tunic and panels hide the thigh. The smith, the mender, the rambler and painted people were left out in that way before.

`build_tests.blood` is new, so its limits are no old ones loosened. Deepest is a thigh under a shirt: 6.5 cm on foot and 10.5 cm in moves, in the groin behind a belly, where nobody sees it. Skin through shorts: 4 mm and 1 cm. Plates of one harness may slide 2.5 cm farther into each other.

## What is still weak

- A fighter's cloak: after a fall its corner stands up beside the hand, and in a deep squat it comes through the panels. The sheath swings up when he falls.
- A plait whips round the face while somebody rides. It did so in 0.8.
- The smith's apron stands out like a board over raised thighs.
- Tassets of a full harness stand off like wings in a deep climb.
