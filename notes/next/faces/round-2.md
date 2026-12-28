# Faces, second round: the carved figure, and clearly better

**Decided by the user on 27 December 2026**, before three directions drawn by the engine (branch `v09/face-tries`, `notes/next/faces/tries.md`): C, the carved figure, looks best, "but honestly, I think we can do even better". So the direction is settled and the quality is not. A small step from C is a failure of this round: laid beside the first C, the new one must win at a glance, for every one of the eight people.

What the user likes in C, and what must stay: flat planes that follow a real skull, eyes of natural size set under a brow, dignity, and age that can be seen (the woman of 75 and the man of 80).

## What still keeps C from being good
Seen by the coordinator in the pictures of the first round. Look for yourself, then go further.

1. **No order among the planes.** Cheek, muzzle and brow are a patchwork of small triangles of about the same size, half light, half dark. A carver sets few large calm planes and puts small ones only at the lids, the wings of the nose and the lips. On young skin the patchwork reads as wrinkles: the girl of six looks forty.
2. **Bruised eyes.** A dark wedge between the inner corner of the eye and the nose, on everybody. At 40 pixels the eyes are gone.
3. **The nose is a box put on**, with a nearly black underside; bridge, wings and tip do not grow out of the face.
4. **The mouth** has a black block under the lower lip, and one red for all. No muzzle carries it.
5. **One family.** All eight have the same proportions, the same height of eyes, nose and mouth, and the same still, slightly offended look.
6. **Neck**: a thin stalk, the same for a girl and a man of 45, with no root under ear and jaw.
7. **Hair**: a helmet of long slabs with a slit at the parting; it hides the outline of the head and weakens every portrait.
8. **Colour**: one skin tone with light and shade does all the work. Carved and painted figures have warmer cheeks, nose and ears, a cooler jaw, a lip tone taken from the skin, and a toned eye white.
9. **Expressions** are smaller than in the other directions; anger is hardly there.

## What a good one does
- Its outline alone says who it is, in front view and in profile.
- Every plane has a reason: it can be named (forehead, temple, side of the nose, cheekbone, muzzle, chin), and its edge lies where the form turns.
- The eye is read first at every size: lid line, iris and a light, in a socket that is a plane and not a hole.
- Rest is calm and awake, not stern, and each person has a rest of their own.
- A child is a child by proportion (low eyes, large skull, short lower face, full cheeks), an old person by form (hollow temple, long nose and ears, thin lips, jowls), not by more creases.
- It is nice to look at. Somebody would want to play this person.

## Limits
- Real geometry by numbers, from text, the same on every machine; no scans, no downloaded models, no picture of a real person as a template.
- Up to **1,600 triangles** for a head without hair in the near level, as a ceiling and not a goal: the skin of the face under 450, both eyes together under 200, a ring of at least eight edges round the mouth. Every maker gives the count by part and proves that it pays: near level beside level 1 at 150 pixels; if nobody can tell them apart, the near level has too many. The present C has 980, 0.8 has 1,124. Under them a level 1 of at most 400 and a level 2 of at most 120 that are the same person, with eyes, brows and mouth that still move at level 1.
- It has to move: jaw, lids, brows, lip corners, cheeks. A plane that breaks when the face smiles is a fault of the shape.
- `look facet` only. The words that recipes have today go on working.

## Decided
The user, 27 December 2026: "Go with C2 with D's jaws." C2 is the head of 0.9, with the jaw line of D; the other heads of the trial leave the code. What follows is kept as the way there.

## Agreed after the critic's remarks
From [round-2-remarks.md](round-2-remarks.md); this goes before anything above that says otherwise.

1. **Draw the 40-pixel sheet in every round, from the first.** The eye may be up to a sixth larger than life, with lid line, lashes and iris as one dark mass and the socket as a lit plane; bolder marks at levels 1 and 2.
2. **One list of levers for C2 and D**: the `face` words that exist at 608d53ca5 (`shape eye nose broad hump tip wide jaw chin lip mouth slant open hood brow cheeks temple middle slope fore back apart long age corners lash`), with the same names, meanings and ranges. Each maker sees to it that every one of them moves its region visibly and nothing breaks at the ends of its range. Who needs one more proposes it to the coordinator.
3. **The deal of a face** by `seed N` and `person:N` belongs to `v09/face-hair`, together with the hair: two or three levers a person pushed far, by age and sex, with ancestry as a leaning only. It sets the same words, so it works on either head.
4. **The word that keeps the earlier person is `drawn as=0.8`**, for face and hair together. For the blind judging each maker's last commit makes its head what `look facet` draws by itself.
5. **Judged on two sets**: the 24 dealt people of `people.txt` for the points, the eight of the first round for the user's eye.
6. **Sex can be read** from the face alone in at least 19 of 24: brow ridge, jaw and chin, neck, brows, lips.
7. **Motion as results**: the eye wholly shut in skin colour for two frames; a smile lifts lip corners, cheek and lower lid; speech has a shut, a round, a stretched and a wide mouth; no plane jumps from light to dark while a corner moves.
8. **No light by place**: neither the seam and shards of `calm`/`calm_side` nor the brow table of 0.8 may come along.
9. **In every art style** (asked for by the user the same evening): the head that wins has to be a person in all 22 drawn and painted looks and under the seven cameras of 0.8, not only in the plain light of the studio. Some looks take away the shade that shows the planes (`clear-line`, `two-tints`, `silhouette`), some draw lines on every edge, some work with big pixels: there eyes, brows and mouth have to carry the face. `v09/face-styles` builds the sheet for it and says what breaks, and whether the head or the look has to change.

## The pieces
| Branch | Where | Who | What |
| --- | --- | --- | --- |
| `v09/face-tries` | SpaceSpark | Opus 5.6 | **C2**: takes C, whose mesh it knows, as far as it goes |
| `v09/face-sculpt` | SpaceTower | Fable 5.2 | **D**: the same goal by another way, without copying C's table of corners: first the true form, then the planes laid over it |
| `v09/face-hair` | SpaceTower | Opus 5.6 | hair, brows' and beards' masses for both; and the deal of hair **and face** by `seed` and `person:N`, which must listen to age and sex |
| `v09/face-styles` | SpaceSpark | Opus 5.6 | the same people in every art style: the sheet, what breaks, mends in the looks |

C2 and D compete. They do not look at each other's pictures before both have shown a first state. The hair serves both: it holds on to the skull through the bend that C has (`face_tries.blood`), and neither head maker changes `facet_hair.blood`.

## How it is judged
The same eight people as in the first round (`notes/next/faces/tries/people.txt`) and the critic's sheet (`notes/next/faces/sheet.mjs`, branch `v09/face-critic`), in the same light, with the same hair for C, C2 and D. The critic judges blind against the ten criteria: none under 3, "Who", "At rest" and "At the size of play" at 4 or more. Then the user chooses from pictures.

Each maker works in rounds: draw, name the worst thing in the picture, mend it, draw again. Bald heads and profiles first, hair last. Do at least six such rounds and keep one picture of each, so that the way can be seen.
