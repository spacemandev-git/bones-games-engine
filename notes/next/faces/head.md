# The head of low-poly people in 0.9

Chosen by the user on 27 December 2026 out of four heads on trial: the carved figure (C2) with the jaws of the measured head (D). The trial heads, their pictures and rounds are in the
history of this repository (`git show 9aa15479f:notes/next/faces/tries.md`). What comes from D: how wide a jaw is against the cheekbone for a man, a woman and a child, and the clean edge from
the ear to the chin.

Each pair of rows is 0.8 above and 0.9 below, out of the same recipe:

![Ready people and villagers before and after](head.jpg)

## How it is made
- `engine/figure/face_carved.blood`: one table of corners (`POINTS_NEAR`), three tables of planes, one for each level, and one table of what makes a person (`PERSON`): a row says what
  drives it, how far, and which corners go. Another number for a face is another row.
- `engine/figure/face_cage.blood`: `Kin` bends the space of the head (skull, cheekbone, jaw, chin, lengths). Head, hair, hats and beards all go through `Kin.warp`, so they fit each other.
- `Cage.calm` lays groups of corners into one plane for every person, whatever the numbers did. That keeps the planes few and the light clean; age loosens the groups, and folds come of it.
- Age is form from 45 on, by steps (`Kin.bag`, `Kin.sag`): first bags under the eyes and a fold beside the nose, then sunken cheeks and jowls that break the edge of the jaw, all the
  while thinner lips, lower brows and outer lids, a longer nose and longer ears. A test holds each step from 30 to 45, 60 and 75 to a mean of over 1 mm over the whole head.
- Beyond the usual range `nose`, `eye` and `age` count for less (`eased`), so that the ends are caricatures and no accidents.
- A recipe that says nothing of the sex, but has `bust=`, is a woman's. Many recipes older than 0.9 say it only so.

## Triangles
Head and neck without hair, the same for everybody:

| | near | middle, from 5 body heights | far, from 13 |
| --- | --- | --- | --- |
| 0.9 | 806 | 338 | 108 |

A test holds them to 900, 400 and 120, and another one the skin to 450 and both eyes to 200. What nobody sees (behind the balls of the eyes and the mouth, the ends of the neck) closes the
surface for the tests and is not drawn.

From far the head of 0.8 had about 50 triangles. So the limits for a whole person in the far level went up by what the head may have more: from 400 to 470 (highest found: 464), and with all
the gear of a fighter from 900 to 950 (936). Near and in the middle the limits are those of 0.8. In crowds (`body bones=few`) the head moves with the 36 joints of 0.8.

## Looked at
Eight people and 24 dealt ones from the front, three quarters and the side; three levels large and at heads of 40, 24 and 12 pixels; sixteen faces (moods, speech, blink, a look aside);
thirty numbers of a face at both ends on three people; eight ready people and eight villagers, with five kinds of hat. `drawn as=0.8` was laid over the program from before: no pixel differs
in 40 pictures.

## Weak
- In far heads the mouth is a bar and the eye a patch: they are made for 20 pixels and less.
- A dark skin keeps little of the drawing on the shadow side.
- A scar drawn by `scar` was made for the planes of 0.8 and shows in pieces.
- At `eye=2.2` the lower lid is a dark ring.
- Men of 45 still look somewhat young.
- Strangers judged 24 dealt people before the round on age, the plane under the nose and the necks; what they say of the state after it is not known here.
- The body of a person with a carved head is 1.8 % larger than in 0.8 at the same height, because the skull is flatter. Five pairs of garments thereby go over their
  limits in some moves; they are in `known_tests.blood` with their numbers and the reason.
