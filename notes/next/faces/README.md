# Judging faces

One fixed set of people, one script, one list of questions. It draws the same sheet from any state of the engine in about a minute, so that old and new faces are judged on the same pictures.

- [verdict-0.8.md](verdict-0.8.md): what good low-poly faces do, the measure with its points, the verdict on 0.8, and the ranked list of faults.
- [round-2-remarks.md](round-2-remarks.md): what in the brief of the second round may lead the makers wrong.
- `people.txt`: the 24 people. Do not change them; add below.
- `sheet.mjs`: draws the sheets.

## Draw

```sh
node notes/next/faces/sheet.mjs                      # look facet, into build/faces/facet, a new order every run
node notes/next/faces/sheet.mjs --look all --jpg     # facet, painted and real; jpg beside the png
node notes/next/faces/sheet.mjs --only match,moods   # some sheets: who close match age moods shapes motion
node notes/next/faces/sheet.mjs --shuffle 7          # a fixed order, to draw the same sheet twice
node notes/next/faces/sheet.mjs --out build/faces-new
```

A checkout just made needs `sh tools/fetch-native.sh`, `npm ci` and `tools/blood pkg fetch` once.

## Ask

Give a viewer who has not seen `key.md` one picture and its question. A fresh agent with nothing but the picture will do. Nobody answers for their own work. Write the answers down, then open the key and count.

| Sheet | What it shows | Question |
| --- | --- | --- |
| `1-who.png` | 24 people as a game would show them: front, three quarters, side, head 150 px | "One word for this person's character." (four viewers, each alone) |
| `1-who-40.png` | the same at 40 px, and level 1 at 26 px | "Where does this person look? Is the mouth open? Friendly or not?" |
| `2-close.png` | six of them at 400 px | "Mark every dark or light patch that you cannot name as a form." "Which part seems to come from another model?" |
| `3-match.png` | twelve adults with one skin, one haircut, one shirt; fronts numbered, three quarters lettered | "Which letter is which number?" |
| `4-age.png`, `4-age-40.png` | all 24, made equal in the same way | "How old? Man or woman?" |
| `5-moods.png`, `5-moods-40.png` | two people, twelve moods each | "Which is neutral, happy, sad, angry, proud, tired, scared, sneaky, laugh, surprise, disgust, wink?" Better: cut the cells apart and show one at a time. |
| `6-shapes.png` | the six words of `face shape=` on one body | "Which is oval, round, long, square, heart, broad?" |
| `7-motion.png` | a blink, a sentence, a look to the right, sixteen moves | "Is the eye shut in any frame?" "Point to a shut, a round, a stretched and a wide open mouth." "Where does she look at the end?" |

What the answers are worth in points stands in [the measure](verdict-0.8.md#2-the-measure).

## What 0.8 got

| | facet | painted | real |
| --- | --- | --- | --- |
| match, of 12 (chance 1) | 2 | 3 | 0 |
| shapes, of 6 (chance 1) | 2 | 1 | 3 |
| age, mean error in years | 12.7 | 16.2 | 6.1 |
| sex from the face, of 24 (chance 12) | 15 | 14 | 10 |
| moods side by side, of 24 | 18 | 13 | 15 |

## What the script uses

`tools/bones character sheet FILE --view face:0,quarter:0,profile:0 --size WxH --cols N --bare`, and in the place of a move `face.NAME`, `blink`, `gaze.YAW.PITCH` and `say.Some_words`. See `tools/bones help character`.
