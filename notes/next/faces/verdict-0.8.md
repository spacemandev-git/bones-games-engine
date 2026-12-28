# The faces of Bones 0.8: a verdict

Written by the critic of 0.9 before any maker changed a face. State judged: `join/0.9` as it stood when this branch was cut.
All pictures here are our own renders. Examples of other people's work are named in words with a link and are not in the repository.

**In one paragraph.** The faces fail, and not because they are rough. With hair, skin and clothes made equal, twelve adults of look `facet` could be matched from front to three quarters in 2 of 12 cases (chance gives 1); `painted` gave 3, `real` gave 0. Everybody is one head. That head scowls at rest, is lit by rules that put a seam down its middle and dark shards on its cheeks, cannot smile, blinks without shutting its eyes, and says nothing at the size of play. Three times as many triangles sit in the two eyeballs as in the whole skin of the head. The cure is not more triangles. It is a face designed as a few bold marks on a few true planes, with people who differ in proportion, and it is direction B in part 6.

Parts: [1 what good looks like](#1-what-good-looks-like) · [2 the measure](#2-the-measure) · [3 the verdict](#3-the-verdict-on-08) · [4 motion](#4-motion) · [5 the sheet](#5-the-sheet) · [6 the ranked list, three things, three directions](#6-the-ranked-list)

---

## 1. What good looks like

What follows is what skilled makers of low-poly heads agree on, from their own writing and from looking at their work. The range meant is 150 to 3,000 triangles a head, flat-shaded or hand-painted.

**The outline comes first.** A head is read by its outline before anything inside it: skull, hair mass, brow, nose, lips, chin, jaw corner, neck. Valve built every class of Team Fortress 2 to be told apart as a black shape and ordered what the eye meets first: outline, then value, then colour, then detail ([Illustrative Rendering in Team Fortress 2](https://www.cs.princeton.edu/courses/archive/fall07/cos597B/papers/mitchell-team-fortress.pdf), [Stylization with a Purpose](https://cdn.fastly.steamstatic.com/apps/valve/2008/GDC2008_StylizationWithAPurpose_TF2.pdf)). Unity's guide says the same with shape language: round reads friendly, square steady, pointed sharp ([Design recognizable characters](https://unity.com/blog/design-recognizable-video-game-characters)). Triangles spent on the profile line pay; triangles spent inside a flat cheek do not.

**The planes of the head.** A flat-shaded head is a planes-of-the-head study (Asaro's head, Loomis's block): forehead front and two temple planes, brow ridge, the socket as a bowl that is dark, nose as top, two sides and an under plane, cheek front and cheek side split at the cheekbone, the muzzle as a barrel carrying the mouth, chin as a box, jaw as a strip that turns under. Each plane takes one tone, and the tone changes only where the form turns. A dark facet that no form explains is a fault the eye finds at once.

**Loops where it moves.** Where a head has to act by geometry, the edges run in rings round each eye and round the mouth, and a line runs from the nose wing round the mouth corner; without rings the mouth can only hinge ([Polycount: FaceTopology](http://wiki.polycount.com/wiki/FaceTopology), [the head topology thread](https://polycount.com/discussion/91387/head-topology)). Rings cost: eight edges round the mouth and eight round each eye are the least that smile and blink, and that head has 500 triangles or more.

**Or no geometry at all for the features.** Below that budget the good heads do not model eyes and mouths; they draw them. The Wind Waker's hero has a nearly bare head and a set of drawn eyes, brows and mouths that are swapped: seven eye shapes, six brows, nine mouths give every expression in the game ([Link's expressions](https://medium.com/@gordonnl/links-expressions-eb7beae2c62c)). Fear Effect did speech and moods on heads of the first PlayStation by swapping the face texture ([how it was done](https://tedwarnock.blogspot.com/2023/12/original-fear-effect-facial-animation.html)). Synty's flat-shaded people today carry eyes, brows and mouths as plates set on the face ([Polygon face plates](https://syntystore.com/products/polygon-adult-face-plates)). What these share: the feature is a flat, dark, simple shape with a clean edge, and it is larger than in life.

**Colour instead of geometry.** A flat-shaded face may give each facet its own colour. Good ones use that: a darker tone in the socket, lips and brows as coloured facets, warmth across cheeks, nose and ears, a cooler lower face on men, a lighter plane on the nose top. A beard, a hairline, a blush are colours on the same planes and cost nothing ([a low-poly portrait without lights](https://sketchfab.com/blogs/community/tutorial-creating-realistic-unshaded-low-poly-portrait); [the soul of low-poly characters](https://80.lv/articles/the-soul-of-low-poly-characters/)).

**Eyes and brows carry the person.** The resting upper lid covers the top of the iris; white above or below the iris reads as fright or illness. The white of the eye is never white: it lies in the shadow of lid and brow and is a light grey of the skin's warmth. Brows at rest sit a clear gap above the lid, thick at the nose, thin and lower at the temple. Brow angle is the strongest single sign of mood, mouth corners the second, lid opening the third.

**Proportion makes the person, and the age.** Adult: eyes on the middle of the head's height, one eye's width apart, the head five eyes wide; hairline to brow, brow to nose base and nose base to chin are thirds; the mouth lies a third of the way from nose to chin; ears reach from brow to nose base. A child of five has the eye line clearly below the middle, a cranium that is most of the head, a short lower face, a small upturned nose, a full cheek that hides the jaw, a thin short neck. From sixty on, nose and ears are longer and hang, lips thin, the jaw line breaks into jowl, temples and cheeks hollow, eyes sink, the neck comes forward. Men and women differ on average in brow ridge, jaw width and angle, chin, neck, brow thickness and height, lip fullness; stylised work pushes these. Ancestry is not skin tone: nose bridge and wing width, lip fullness, eye fold and tilt, cheekbone width, how far the jaw comes forward and hair texture all vary, widely inside every group, and good generators deal them as separate levers that only lean with ancestry. All of these are changes of outline and proportion. None needs one triangle more.

**How far to push.** Caricature finds what departs from the average and doubles it. Makers of stylised heads choose two or three things per person and move them by a fifth to a half, never ten things by a twentieth ([Sprite Fright: the illusion of simplicity](https://studio.blender.org/blog/sprite-fright-the-illusion-of-simplicity)). Small changes on many levers give the average face again.

**At 40 pixels.** With a face 40 pixels high and life's proportions an eye is six pixels wide and a shut mouth one pixel high. Only marks of contrast survive: two dark eyes, two brow strokes, a mouth that is dark when open, the hair mass, the outline. Games that are played at this size design for it: in a screenshot of The Wind Waker the eyes are about a third of the face's height and nearly black, and the head is a third of the body. In a screenshot of [Virginia](https://80.lv/articles/virginia-telling-a-story-without-telling-a-word) a head of 45 pixels reads by a clean profile, a dark hair mass and large flat planes with no small detail; its people never speak, and brows and posture carry the story.

**Expression and speech with few triangles.** A smile is not an open jaw: the corners go up and out, the cheek rises, the lower lid rises and narrows the eye. A blink shuts the eye wholly for two or three frames, in the colour of the skin. For speech, stylised work gets by with five mouths: shut, a little open, wide open, round, stretched; teeth showing is a sixth. Timing matters more than the count. Gaze leads: eyes first, head after.

## 2. The measure

Ten criteria. Each is tested on the sheet of part 5, by a viewer who does not hold the key: a fresh agent or a person who is given only the picture and the question. A maker does not answer for their own work. Each run is drawn with `--shuffle random`, so no order is ever seen twice.

| # | Criterion | Sheet and question | 1 point | 3 points | 5 points |
| --- | --- | --- | --- | --- | --- |
| 1 | **Who.** People differ in the face itself. | `3-match`: twelve adults with one skin, one haircut, one shirt. "Which letter (three quarters) is which number (front)?" Chance is 1. | 3 or fewer of 12 | 6 to 8 | 10 or more |
| 2 | **Named shapes.** A word in a recipe gives a face one can see. | `6-shapes`: "which is oval, round, long, square, heart, broad?" Chance is 1. | 2 or fewer of 6 | 4 | 6 |
| 3 | **Age and sex** from the face alone. | `4-age`: 24 people, made equal as above. "How old? Man or woman?" | mean error over 12 years, or sex right for 16 or fewer | 7 to 9 years and 19 to 20 | 5 years or less, 22 or more, and no child under ten read as over thirteen. |
| 4 | **The face at rest.** Neutral reads as neutral. | The neutral cell of `5-moods`, cut out and shown alone, and `2-close`. "What does this person feel?", open answer. | most answers name ill will or pride | mixed | calm or nothing for 10 of 12 people |
| 5 | **Moods.** | `5-moods`, cells shown one at a time in a new order, closed list of twelve. Then six of them (neutral, happy, sad, angry, scared, surprise) from `5-moods-40`. | 6 or fewer of 12 at 150 px; 2 or fewer of 6 at 40 px | 8 to 9; 4 | 11 or more; 6 |
| 6 | **At the size of play.** | `1-who-40` and the last column (level 1, 26 px). "Where does this person look? Is the mouth open? Friendly or not?" And by looking: are eyes, brows and mouth each a mark one can point to? | none of the three | two of three; marks only at level 0 | all three for 10 of 12, and level 1 shows the same face as level 0 |
| 7 | **Planes and light.** | `2-close`. "Mark every dark or light patch that you cannot name as a form." Then the picture shrunk to 20 px: are brow shadow, nose and mouth still there, in this order of strength? | more than 4 patches a face, or a seam on the middle line | 1 to 2 | none; each large plane one tone; the profile shows brow, nose, lips, chin and jaw corner |
| 8 | **One hand.** Eyes, brows, mouth, hair and skin are made of the same kind of shape. | `2-close`, and the count of triangles by part. "Which part seems to come from another model?" | a part is named by every viewer, or one feature holds more triangles than the head's skin | named by some | nobody can name one |
| 9 | **Motion.** | `7-motion`. Blink: is the eye wholly shut for two frames, in skin colour? Smile and laugh: do corners, cheek and lower lid move? Speech: "point to a shut, a round, a stretched and a wide open mouth." Gaze: "left, right, up, down or at me?" | two or more of the four fail | one fails | none; and blink, mood and speech still show at 40 px and at level 1 |
| 10 | **Somebody is at home.** | `1-who`, four viewers, each alone: "one word for this person's character." | no words, or words that scatter | viewers agree for half the people | three of four viewers give kindred words for 8 of 12 people, and the words differ between people |

Rules for scoring.

- **A clean face can fail.** Criteria 1, 4 and 10 are there for that. A head with perfect planes that is the same head on everybody gets 1 on *Who*; one that looks at nobody gets 1 on the last.
- **Pass** for 0.9: no criterion under 3; *Who*, *At rest* and *At the size of play* at 4 or more.
- Where a criterion has two tests (3, 5), age and sex take the lower, and moods the mean of the two sizes, rounded down.
- A number counts only with its sheet and key beside it, drawn from the state judged. A blind test decides, not a feeling.
- **Old and new are compared on the same people.** `notes/next/faces/people.txt` is not changed; new people are added below.
- Criteria 1 to 3 are harsh on purpose: in a game, hair and skin help. They ask what the *face* gives, which is the thing under repair.

What 0.8 scores (details in part 3):

| # | Criterion | facet | painted | real |
| --- | --- | --- | --- | --- |
| 1 | Who | **1** (2 of 12) | **1** (3 of 12) | **1** (0 of 12) |
| 2 | Named shapes | **1** (2 of 6) | **1** (1 of 6) | **2** (3 of 6) |
| 3 | Age and sex | **1** (12.7 years; 15 of 24) | **1** (16.2 years; 14 of 24) | **1** (6.1 years, but 10 of 24) |
| 4 | At rest | **1** (scowl) | **2** (the same half smile on all) | **2** (the same faint smile on all) |
| 5 | Moods | **2** (18 of 24 side by side; about 3 of 12 at 40 px) | **1** (13 of 24) | **2** (15 of 24) |
| 6 | At the size of play | **2** | **3** | **2** |
| 7 | Planes and light | **1** (seam, shards) | **2** (wedge beside the mouth) | **3** |
| 8 | One hand | **1** (eyes) | **3** | **3** |
| 9 | Motion | **1** | **2** | **3** |
| 10 | Somebody is at home | **1** | **2** | **2** |

Criteria 4, 7, 8 and 10 were judged by me looking, not by four viewers; the first makers' round should have them answered blind.

## 3. The verdict on 0.8

How it was tested: 24 people (`people.txt`): twelve by `seed 1` to `seed 12` with ages 5 to 80, alternating female and male, seven skins, twelve haircuts, three beards; twelve by `person:N` with a wish for age, sex and tone. Each at 400, 150 and 40 pixels of head height, front, three quarters and side, level 0 and level 1. I made the sheets, answered them without the key, and only then opened it.

### Facet

![All 24](img/facet-who.jpg)

*Sheet `1-who`: the 24 people as a game shows them, each from the front, three quarters and the side.*

![Four people close](img/facet-close.jpg)

*Four of the 24 at 400 pixels. Cover hair and skin: it is one face, four times.*

**Everybody is one head.** With skin, hair and shirt made equal, I matched 2 of 12 fronts to their three-quarter views, and named 2 of 6 `face shape=` words. Both are chance.

![The match sheet](img/facet-match.jpg)

*Sheet `3-match`: twelve different adults. Fronts carry numbers, three quarters letters.*

![The six shapes](img/facet-shapes.jpg)

*Sheet `6-shapes`: oval, round, long, square, heart and broad, in an order the key holds.*

![The engine's own list](img/list-faces.jpg)

*`tools/bones character list faces` in facet, painted and real, with the names on: the engine's own catalogue of its six face shapes.*

Causes, three, each enough alone:

1. The dealer gives facet and painted people no face. `engine/figure/persons.blood:243` writes `face shape=X freckles=…` and adds the numbers of `features()` (nose, lip, brow, jaw, chin, cheeks, mouth, slant) only `if look == "real"`.
2. A shape is three or four numbers (`TRAITS`, `persons.blood:19`), and in facet a number moves two to six corners by millimetres (`Looks.features`, `engine/figure/facet_body.blood:62`).
3. The levers that make a person do not exist: nothing moves how far apart the eyes are, their size and tilt, how high the brows and the mouth sit, how long the nose is against the upper lip, the width of the skull, the ears, the neck.

*Second look.* I tried to refute this with six faces at numbers far outside what is ever dealt:

![Extreme numbers](img/facet-extremes.jpg)

*Plain, big (jaw 1.5, chin 2.2, nose 2.2, cheeks 2.5, brow 2.5), small (jaw 0.6, chin 0.3, nose 0.4, eye 1.6), "kind" (anger −1, smile 0.8, round 1), old (`age=1`), child.*

So the eye can tell heads apart when they differ, and the test is fair. But the levers reach a different head only at values that break the planes (the cheek of "small"), `age=1` does next to nothing, and "kind" reads as worried. Both the dealer and the reach of the levers are at fault.

**The face at rest scowls.** Brows are heavy dark bars lying on the eyes. In the pictures the gap between the open lid and the brow is under half the height of the eye; in life it is once to one and a half times that height. The cause is the table of the brow in `facet_eye` (`facet_body.blood:196-208`): at rest its rings stand at heights 0.104 to 0.1145 over an eye whose middle is at 0.0825 and whose ball has a radius of 0.0195, and it is 10 to 14 millimetres thick on a grown head, the brow of a heavy man, for a girl of five as for him. Its thin outer end turns round the temple, so from the front one sees a thick bar that rises outward: the slope of anger. Line 202 (`low = 0.0062 * (k.anger - 0.9)`) already lifts the inner end at rest by 5.6 millimetres; it is not enough. The upper lid is a black line, the iris sits high with white under it, and the eyeball is the brightest thing in the picture. A girl of five and a woman of 72 give the same hard stare.

**The light is wrong.** A hard seam runs down forehead and nose, and dark triangles lie on the cheek, beside the nose and at the mouth, where no form turns. The head is not lit by its planes: `calm`, `calm_side` and `calm_way` (`facet_body.blood:89-106`) hand out made-up normals by where a corner lies (front within 9°, cheek at 40°, side at 52° and 74°), so two facets that touch can get light from different rules. Planes of kind 5 at the inner eye corner are skin times 0.8, 0.7 and 0.68 and show as dark slivers.

**Triangles are spent where they do not pay.** Counted on an exported plain person of 5,634 triangles (by place, so about ±10 %):

| Part of the head | Triangles |
| --- | --- |
| Skin of the whole head (`PLANES`: 60 planes a half) | 216 |
| of these, the face: forehead 32, cheeks and upper lip 44, nose 24, chin and jaw 24, sockets 18, **lips and mouth 12** | 154 |
| of these, back, crown and sides (mostly under hair) | 62 |
| **Two eyes**: ball 10×6, three discs, a light, two lid sheets each | about 700 |
| Hair (a crop) | about 800 |
| Ears, brows, inside of the mouth | about 200 |

The eyes are smooth round balls with iris, pupil, rim and highlight, set into a head of 154 flat triangles: two styles in one face, and three times the triangles of the whole skin. The mouth, which has to speak and smile, has twelve.

**The single forms.** The nose is a pyramid with no wings and reads as a beak from three quarters. The mouth is a small pout with a dark block under the lower lip. The chin is small and flat. The neck is thin, long and set back, so the head sits on a stalk in profile. Nothing in the face says man or woman.

**Age** shows as more facets, larger eyes on a child and a smaller body, and nothing else. From the face alone my mean error was 12.7 years; children of five and six read as nine and fourteen. With all cues it was *worse*, 14.2 years, for a reason outside the face: `seed N` (`engine/figure/recipe.blood:291`) deals a whole person with their own age and sex and passes on no wish, and lines whose part the recipe already has are dropped whole. `seed 3` with `body age=14 sex=female` keeps the dealt grey hair; a man of 72 keeps red. This is the plan's "age 9 with grey hair".

![The age sheet](img/facet-age.jpg)

*Sheet `4-age`: all 24 with one skin, one haircut and one shirt. How old is each, and is it a man or a woman?*

**Sex** from the face alone: 15 of 24. With all cues 19 of 24; the misses are women by `person:N`, whose hair comes out in facet as a short man's cut.

**At 40 pixels and at level 1.**

![Forty pixels](img/facet-who-40-x3.jpg)

*Sheet `1-who-40`, enlarged three times: front, three quarters, side at level 0, then level 1 as a game shows it from nine metres.*

![Level 1](img/facet-far.jpg)

*One woman at level 1 from three sides, at level 2, and then at level 1 asked to be happy, to be angry, to blink and to speak: four times the same picture.*

At 40 pixels people are told apart by hair and skin only. The eyes are two pale dots under a dark bar, so everybody frowns. The level-1 head (`far_head`, `facet_body.blood:232`) draws square eye marks, brow bars, a nose and a mouth mark: it is a bolder and more honest low-poly face than level 0. It is also a different face, and it is dead: no blink, no mood, no speech. Level 2 has no face.

**Moods.**

![Moods](img/facet-moods.jpg)

*Sheet `5-moods`: two people, twelve moods each, in an order the key holds.*

![Moods at 40 pixels](img/facet-moods-40-x2.jpg)

*Sheet `5-moods-40`, enlarged twice.*

![Moods close](img/facet-moods-close.jpg)

*One woman at 520 pixels: at rest, the blink at the moment it should be shut, happy, laugh, sad, angry, surprise, a spoken syllable.*

18 of 24 with all twelve side by side, where ruling out helps; one at a time it would be less. Neutral was read as disgust and as pride. At 40 pixels only the open mouths, the wink and "tired" can be told: about 3 of 12.

### Painted

![Painted close](img/painted-close.jpg)

- *Who*: 3 of 12. *Shapes*: 1 of 6. *Moods*: 13 of 24, the worst of the three looks.
- *Age* from the face alone: a mean error of 16.2 years, the worst of the three. Nothing in a painted face grows old: people of 72, 80 and 80 read as 25, 25 and 40. Children are told by their size and large eyes. *Sex*: 14 of 24, which is chance.
- Everybody wears the same lopsided half smile, also while speaking and when "angry".
- A dark wedge runs from the nose to the mouth corner on the shadow side.
- The nose has no bridge from the front and a long sharp tip from three quarters; lips are tiny; the chin is weak.
- With her own hair and clothes a girl of 14 looks 40.
- People by `person:N` get a broken cone for a neck (`body neck=0.42`). Not a matter of the face, but it is in every picture.
- Its large eyes with lashes are the best designed feature of any look, and they hold at 40 pixels.

![Painted, the match sheet](img/painted-match.jpg)

![Painted moods](img/painted-moods.jpg)

### Real

![Real close](img/real-close.jpg)

- *Who*: 0 of 12, though this look is dealt all the numbers of `features()`. More numbers of the same small reach do not make a person.
- *Moods*: 15 of 24. Neutral, proud, disgust and angry run together; so do scared and surprise.
- The skin shines like wax; skin tones lean to a lacquer orange.
- Eyes are small and pale with white all round: a stare.
- Forehead wrinkles are even ripples, like a washboard. The hairline is a hard stair.
- **Age works here, and only here:** from the face alone a mean error of 6.1 years, 18 of 24 within ten years, all four children right. Folds and hollows are dealt by age, and they read. This also shows that the test is fair: where age is in the face, the same viewer finds it.
- *Sex* from the face alone: 10 of 24, under chance. A woman of 28 reads as a man, and so does one of 56.
- *Shapes*: 3 of 6.

![Real, the age sheet](img/real-age.jpg)

*Sheet `4-age` in look real: here age can be read.*

![Real, the match sheet](img/real-match.jpg)

![Real moods](img/real-moods.jpg)

![Painted and real at 40 pixels](img/painted-real-who-40-x3.jpg)

*Painted (top) and real at 40 pixels, enlarged three times. Painted keeps its eyes; real keeps a smear.*

## 4. Motion

![Motion, facet](img/facet-motion.jpg)

*Sheet `7-motion`, facet: a blink in eight frames, a sentence in sixteen, a look to the right in eight, sixteen moves.*

- **Blink.** The timing is right: 0.08 s down, 0.03 s shut, 0.18 s up, one in each slot of 3.7 s, a quarter of them double (`Face.blinking`, `engine/anim/face.blood:110`). The shape in facet is wrong: at the moment the eye should be shut, iris and white still show above a dark red-brown band, like a bruise. The lid is one stiff sheet of three rows on the lid joint (`facet_eye`, `facet_body.blood:152`); turned down it cuts through the ball, and its rows are the colour of lashes and of skin times 0.74, 0.60 and 0.58. Painted and real shut cleanly. The shut phase is two ticks; a film at 30 pictures a second can miss it.
- **Smile and laugh.** In facet "happy" is a slightly open mouth and "laugh" a black diamond. Corners do not rise, the cheek does not move, the eye does not narrow. The skin follows only jaw, lip corners, upper lip and brow (`flat_bones`, `facet_body.blood:46`); the joints for fold, pouch, cheek and wing that the other looks use are folded away.
- **Sad** reads by the brow tilt, **surprise** by brow and jaw. **Angry** is the neutral face.
- **Speech.** `anim.speak` makes mouth shapes from the spelling, and they are timed plausibly. In facet they are one diamond of changing height with brow beats; in painted the mouth is so small that speech is nearly invisible; real shows open, round and shut. And **no game speaks**: outside the studio nothing calls `anim.speak` or `anim.Talk`, and the dialogue of `kit` shows text beside a still face.
- **Gaze** is the best part: eyes first, head after, a blink before a long turn. At 40 pixels in facet the gaze cannot be seen, for the iris is too small and too pale.
- **Moves.** Hit and cheer show a face; laugh shuts the eyes in painted and real. Wave, talk, think, shrug, nod and salute run with the resting face. Death keeps the eyes as they were.
- **Missing altogether:** a face at level 1; breath or any life at rest besides the blink; a mouth for b, m, p that is seen to shut; teeth or tongue in facet; eyes that narrow in a smile; a brow that moves alone; a mood that comes on over time rather than at once; a link from what a game says to the mouth.

![Motion, painted](img/painted-motion.jpg)

![Motion, real](img/real-motion.jpg)

## 5. The sheet

```sh
node notes/next/faces/sheet.mjs                    # look facet, a new order every run
node notes/next/faces/sheet.mjs --look all --jpg   # all three looks
node notes/next/faces/sheet.mjs --only match,moods --shuffle 7
```

It draws into `build/faces/LOOK/`: `1-who`, `1-who-40`, `2-close`, `3-match`, `4-age`, `4-age-40`, `5-moods`, `5-moods-40`, `6-shapes`, `7-motion` and `key.md`. Facet takes 26 seconds here, painted 42, real 33. The pictures carry only numbers and letters; the key says who is who. [README.md](README.md) holds the questions.

What `tools/bones character` lacked for this, and what I added (to the tool and the studio, not to a face):

| Lacked | Added |
| --- | --- |
| a head from three quarters, framed as `face` | view `quarter` |
| a face at a chosen size; cells in a chosen grid; a grid without captions | `sheet --view … --size WxH --cols N --bare` |
| any way to see a named face, a blink, a gaze or speech (the studio skipped blinks, and no tool spoke) | `face.NAME`, `blink`, `gaze.YAW.PITCH`, `say.Some_words` in the place of a move, for `sheet --view` and `film --move` |

Still missing, for whoever owns the tool:

- The studio keeps only about 1,000 characters of its list of cells and cuts the rest without a word; the sheet works round it with strips of eight.
- `character export` of a `look painted` recipe fails with `mesh "part": loose must hold one value per vertex`.
- An exported facet figure is one primitive with unnamed materials, so triangles by part can only be counted by place.
- No view shows a black outline; criterion 7 would gain from one.
- `list moods` shows whole figures, where the face is twenty pixels.

## 6. The ranked list

Pictures are named as they lie in `img/`. Size of the work: **S** a day or less, **M** a few days, **L** a week or more, for one maker. Place and cause are for look facet unless said.

| # | Fault | Picture | Place and cause | What a good one does | Size |
| --- | --- | --- | --- | --- | --- |
| 1 | **Everybody has one face.** Match 2 of 12, shapes 2 of 6; painted 3, real 0. | `facet-match`, `facet-shapes` | `persons.blood:243` deals facet and painted only a shape; `TRAITS` `persons.blood:19`; `Looks.features` `facet_body.blood:62` moves few corners by millimetres; no lever for eye distance, size and tilt, brow and mouth height, nose length, skull width, ears, neck | Two or three traits a person, pushed by a fifth to a half; variation in proportion and outline | L |
| 2 | **The resting face is hostile.** | `facet-close` | Brow table in `facet_eye`, `facet_body.blood:196-208`: too near the lid and too thick, for everybody; iris high, black lid line, white eyeball | Brow a full eye's height above the lid, thinner, and by age and sex; lid over the top of the iris; eye white a light warm grey | S |
| 3 | **No smile, no cheek, no narrowed eye.** Happy and laugh are an open jaw. | `facet-moods`, `facet-motion` | `flat_bones` `facet_body.blood:46` binds only jaw, lip corners, upper lip, brow; the mouth is 12 triangles | Corners up and out, cheek up, lower lid up; or drawn mouths that are swapped | M |
| 4 | **Light by rule of place.** Seam on the middle line, dark shards on cheek, nose side, mouth and inner eye corner. | `facet-close` | `calm`, `calm_side`, `calm_way` `facet_body.blood:89-106`; planes of kind 5 | Each plane lit by its own true direction; planes cut so that this looks right; any softening is one smooth rule for the whole head | M |
| 5 | **Nothing at the size of play.** At 40 px a frown under hair; level 1 has no blink, mood or speech and is another face. | `facet-who-40-x3` | Eye marks too small and pale at level 0; `far_head` `facet_body.blood:232` has no bones for the face | The face is designed at 40 px first: eyes a quarter to a third of the face's height and dark, brow strokes, a mouth mark; the same marks at every level | M |
| 6 | **The blink does not shut the eye** and leaves a bruise. | `facet-motion`, first row | Stiff lid sheet through the ball, lash and shade colours, `facet_eye` `facet_body.blood:152` | The whole eye covered in skin colour for two or three frames | S |
| 7 | **Triangles in the wrong place, and two styles.** About 700 in two smooth eyeballs, 154 on the face, 12 on the mouth. | `facet-close` | `facet_eye`; `PLANES` `facet_body.blood:26` | Eyes of the same make as the head; the budget on outline, mouth and lids | with 3 and 5 |
| 8 | **Age is not in the face.** Error 12.7 years (painted 16.2, real 6.1); children read five to eight years older; `age=1` does next to nothing. | `facet-age`, `facet-extremes` | `Looks.features`: age only lowers the lean of the made-up normals and adds facets | Child: low eye line, big cranium, short lower face, full cheek, short neck. Old: long nose and ears, thin lips, jowl, hollow temple, neck forward | M |
| 9 | **`seed N` ignores the wish.** A girl of 14 with grey hair, a man of 72 with red, a beard where none belongs. | `facet-who` | `recipe.blood:291`: `random(n, …)` without `Wished`; parts skipped whole | Age and sex of the recipe go into the deal | S |
| 10 | **Sex is not in the face.** 15 of 24; painted 14, real 10. Chance is 12. | `facet-age` | No lever; women by `person:N` get a short man's cut in facet | Brow ridge, jaw and chin, neck, brows, lips, pushed | S, with 1 |
| 11 | **Nose, mouth, chin, neck.** Beak, pout with a dark block, flat chin, stalk. | `facet-close`, profile | `CORNERS` and `PLANES`, `facet_body.blood:7-34` | Nose with wings and an under plane; mouth on a muzzle barrel; chin as a box; neck from under the ear | M |
| 12 | **Nobody speaks.** No game calls `anim.speak`; in facet speech is one diamond. | `facet-motion`, rows 2 and 3 | `engine/kit`: dialogue is text only; `anim/face.blood:243` | A spoken line moves the mouth of who says it, with five clear mouths | S to wire, M for the mouths |
| 13 | **Neutral, proud, disgust and angry run together; scared and surprise too,** in all looks. | `facet-moods`, `painted-moods`, `real-moods` | `Face.of`, `anim/face.blood:48`; `mood X` at amount 0.6 by default, 0.2 to 0.6 when dealt | Each mood one clear change of brow and mouth, held at full strength | S after 3 |
| 14 | **Ancestry is a skin tone.** | `facet-who` | No lever; `features()` takes the skin but is dealt for `real` only | Separate levers that lean with ancestry, never one type for a tone | with 1 |
| 15 | **Painted:** one lopsided smile on all, wedge beside the mouth, nose, a girl of 14 who looks 40. | `painted-close` | `engine/figure/face.blood` | – | M |
| 16 | **Real:** wax, washboard wrinkles, stair hairline, pale staring eyes. | `real-close` | `engine/figure/face.blood` | – | M |

**What must not be lost.** How `real` shows age. The order of a look (eyes, then head, a blink before a long turn). The blink's timing and its doubles. The beard as a clean coloured mass. The hair as a few large facets, which is what reads at 40 pixels. The ears. The brow tilt of sad. The level-1 head's square eye marks. The painted eyes. That every face comes from a line of text and a number, the same on every machine.

### If only three things could be changed

1. **Give people different faces** (faults 1, 8, 10, 14, and 9 beside them). Six to eight levers that move whole regions, each with a reach one can see across a room: eye distance and size, the three heights of the face, skull width, jaw width and angle, nose length and width, mouth width and lips, brow weight, neck. A dealer that gives every look two or three of them pushed far, and that takes age and sex from the recipe. Test: `3-match` at 8 of 12 or more.
2. **Mend the face at rest and its light** (2, 4, 6, 11). Brows up and thinner, lid over the iris, a toned eye white, a lid that shuts; the planes lit as planes. Test: criteria 4 and 7 at 4.
3. **Make it act, at every size** (3, 5, 12, 13). A smile with corners, cheek and lid; five mouths for speech; the same face at level 1; `kit`'s dialogue moves the mouth. Test: six basic moods at 40 pixels, 5 of 6.

### Three directions

**A. The planes head.** Keep geometry for everything and do it properly: a true planes-of-the-head mesh of 350 to 450 triangles with rings round eyes and mouth, eyes as faceted insets and not balls, real normals. Expressions by joints as now, on more of them.
*For:* closest to 0.8, so least to rewrite; the best close portrait. *Against:* it needs a sculptor's eye in a table of corners, which is where 0.8 failed; flat facets flicker when corners move, so every expression has to be checked for broken light; nothing in it helps at 40 pixels; many levers on a mesh with rings break as they did in the extremes test.

**B. Marks on planes.** A plain, well-proportioned head of 120 to 200 triangles whose only job is outline and large planes, carrying its features as bold flat shapes: eyes, brows and mouth as their own small flat pieces in few colours, lying on the face (standing a little proud of it at level 0), chosen from sets and moved, stretched and swapped. This is the Wind Waker's way, the way of Synty's plates and of the level-1 head we already have.
*For:* a person is a head shape plus where and how large the marks are, a space the eye is keenest in and one that cannot break a plane; a mood is a choice of brow, eye and mouth shape; speech is five mouth marks; the same marks serve at every level, so the face no longer changes or dies at nine metres; it is designed for 40 pixels; it costs under 300 triangles for a head that acts. *Against:* marks on a face can look like stickers in profile and in a portrait at 400 pixels; it is less of a sculpture; old recipes change most, so the word that keeps the earlier face (`drawn as=0.8`) carries more weight.

**C. The carved mask.** Push the sculpture to caricature and drop the eyeball: deep sockets as dark bowls with a small glint, big noses, heavy brows, strong jaws, as in Virginia's key art or a woodcut. A person is a skull, a nose and a jaw; a mood is brow mass, mouth line and the carriage of the head.
*For:* the strongest outline, great at 40 pixels, cheap, a look of its own. *Against:* gaze and blink nearly vanish, friendly and young faces are hard, and a child with dark sockets is a horror.

**My pick: B, on a head built with A's discipline.** The tests say the faces fail at being read: who, what mood, at what size. They do not fail for lack of triangles. B answers each failed test directly and with the least risk for an engine that makes faces from numbers, since marks stay whole however far a number is pushed. From A it takes the true planes and real normals for the head itself, and at level 0 a little depth for lids, brow and lips so that a portrait is not flat. C stays as a style a game may ask for later.

Before B is built, prove it cheaply: one head, one set of marks, drawn through this sheet, against 0.8 on criteria 1, 5 and 6.

---

## How sure this is

Each main finding got a second look meant to break it.

- *One face.* Could it be that I cannot match faces? Six heads at extreme numbers are told apart at a glance. The finding holds.
- *Age.* Could the age test be too hard for anybody? In look real the same viewer came within 6.1 years. The test can be passed; facet and painted do not pass it.
- *The scowl.* I first blamed line 202 of the brow for pulling the inner end down. The numbers say it lifts it. The cause is the height and the thickness of the whole brow; the text above says so.
- *Age with all cues worse than without.* That looked like an error of mine. It is `seed N` dealing hair by its own age.
- *The seam.* Could it be the studio's light? It lies on the middle line in the front view and in three quarters, on every person, and the code hands out directions by place. It holds.

What stays uncertain:

- One viewer answered, and that viewer made the list of people. I did not know the order, but I knew who was in it. A fresh viewer may do a little better or worse; chance-level results will not become good ones.
- The moods were answered side by side, which flatters them.
- One light, one background, one camera lens.
- The triangle counts by part are counts by place on an export.
- Scores for criteria 4, 7, 8 and 10 are my own look, not four blind viewers.

## Not looked at

- Animals, beings and faces under helmets, hoods and hats.
- Faces in a running game, in a browser, on a phone, or under a game's own light.
- Glasses, scars, make-up, tattoos.
- More than one sentence of speech, and no speech with sound.
- Frame times: nothing was measured.
