# Blind viewers: prompt and answers

Pictures: `python3 tools/research/effects/viewers.py build/fx-sheet OUT OTHERS`, key in `viewers-key.txt`. Three fresh model calls, each alone, none saw the key or any name. The pictures of other engines in part C were looked at and deleted; they are not in this repository.

## The prompt (the same for all three)

> You are a viewer who judges pictures of special effects for video games. You know nothing about where they come from, and you must not look for that: open ONLY the files named below with the Read tool, nothing else in that folder or anywhere, run no commands, start no agents. Judge only what you see.
>
> PART A. Files a_01.png to a_16.png. Each shows ONE effect at eight moments, left to right, top row first; the time in seconds is printed in each corner. For each file answer on one line: `a_NN | what it is, at most four words | mark 1-10 as a finished game effect | fault: none, or the one technical fault you see in a few words`. A technical fault means something broken in how it plays over time or in its colour, not a matter of taste. Some of the sixteen are broken on purpose, most are not. Do not guess a fault where you see none.
>
> PART B. Files b_01.png to b_12.png. Each shows ONE effect as a black outline on white at six moments. For each: `b_NN | what it is, at most four words | how sure: sure, fairly, guess`
>
> PART C. Files c_01.png to c_22.png. Each is a single still of an effect. For each: `c_NN | what it is, at most four words | mark 1-10 for how well made it looks | one thing that is best or worst about it`. Then, for part C only: name the five you would pay for and the five you would not, and say in two sentences what the good ones have that the weak ones lack.

## Viewer 1 (Sonnet): found 4 of 4 planted faults, no false alarm. Used.

```
a_01 | blue sword slash | 8 | fault: none
a_02 | campfire with logs | 7 | fault: none
a_03 | rising smoke column | 7 | fault: none
a_04 | impact hit flash | 6 | fault: none
a_05 | scattering debris chips | 3 | fault: none
a_06 | fiery explosion | 3 | fault: far too slow, still bursting after 6 s
a_07 | ground dust cloud | 3 | fault: frozen, no change over time
a_08 | lightning strike | 8 | fault: none
a_09 | purple magic burst | 2 | fault: blown out to flat white
a_10 | fireball explosion | 8 | fault: none
a_11 | ice explosion | 7 | fault: none
a_12 | blue swirling portal | 8 | fault: none
a_13 | water splash | 5 | fault: none
a_14 | green healing circle | 8 | fault: none
a_15 | ground fire | 6 | fault: none
a_16 | white smoke puff | 3 | fault: smoke vanishes and reappears (0.27 s, 2.00 s)
b_01 | ground blast shockwave | fairly
b_02 | magic circle pillar | fairly
b_03 | ground dust trail | guess
b_04 | slashes with impact | fairly
b_05 | crackling electric orb | fairly
b_06 | charging spell orb | sure
b_07 | ring of fire | sure
b_08 | orbiting magic shield | guess
b_09 | spray of sparks | guess
b_10 | waterfall with foam | fairly
b_11 | meteor impact explosion | fairly
b_12 | firework rocket burst | sure
c_01 | golden summoning circle | 7 | best: crisp rune circle; the beam is plain and soft
c_02 | dark smoke column | 3 | worst: flat black mass with no light or volume
c_03 | campfire with logs | 7 | best: warm light ties flames, logs and ground together
c_04 | burning fire, smoke | 4 | worst: smoke is separate hard blobs, flames are thin scraps
c_05 | golden energy beam | 6 | best: bright hot core; the glare and dots are cluttered
c_06 | fiery vortex portal | 6 | worst: the plain white ring looks pasted on
c_07 | cartoon muzzle flashes | 7 | best: clear, consistent stylised shapes
c_08 | soft glow orb | 2 | worst: only concentric blurred circles, no detail
c_09 | ground flames, embers | 6 | worst: flame cards show hard flat edges
c_10 | purple energy sphere | 8 | best: layered shell, core and light spill
c_11 | burning sun | 7 | best: rich surface texture; the corona is plain
c_12 | plasma energy orb | 8 | best: strong contrast between hot core, blue halo and streaks
c_13 | grey smoke puffs | 4 | worst: repeated ring-like shapes that read as bubbles
c_14 | billowing smoke column | 7 | best: convincing volume, shading and cast shadow
c_15 | fire storm, orb | 8 | best: dense detail and scale, though very busy
c_16 | fireball explosion | 9 | best: full volume with sparks, ground dust and light
c_17 | small soft fire | 5 | worst: core is a blurry white blob
c_18 | muzzle flash | 5 | worst: a flat star sprite with little body
c_19 | purple magic orb | 6 | best: clean focal orb; the wisps are thin and sparse
c_20 | blue water portal | 8 | best: readable swirl with a clean glowing rim
c_21 | bright small explosion | 6 | worst: pale and washed out against the daylight
c_22 | explosion with shockwave | 4 | worst: the black ring and stiff streaks look artificial
```
I would pay for c_16, c_12, c_10, c_20 and c_15, and I would not pay for c_08, c_02, c_04, c_13 and c_22. The good ones layer a hot core, mid-scale shapes and fine sparks or streaks with a clear value contrast and light that affects their surroundings, while the weak ones are a single blurred or repeated shape with flat shading or hard edges that show how they were built.

## Viewer 2 (Opus): found 4 of 4, no false alarm. Used.

```
a_01 | blue sword slash | 8 | fault: none
a_02 | campfire | 8 | fault: none
a_03 | burning smoke column | 8 | fault: none
a_04 | white impact burst | 6 | fault: none
a_05 | scattering white debris chunks | 4 | fault: none
a_06 | fiery explosion | 4 | fault: plays far too slowly, still a fireball after six seconds
a_07 | sandy dust cloud | 3 | fault: frozen, does not change over time
a_08 | lightning strike | 8 | fault: none
a_09 | purple magic explosion | 1 | fault: brightness blown out to flat white, colour and shape lost
a_10 | big fiery explosion | 9 | fault: none
a_11 | ice explosion | 7 | fault: none
a_12 | blue swirling portal | 8 | fault: none
a_13 | water splash | 6 | fault: none
a_14 | green magic circle | 8 | fault: none
a_15 | open flame | 7 | fault: none
a_16 | white smoke cloud | 3 | fault: flickers, vanishes completely at some moments and returns
b_01 | ground slam shockwave | fairly
b_02 | magic circle light pillar | sure
b_03 | flamethrower jet | fairly
b_04 | sword slashes with impact | sure
b_05 | crackling electric orb | sure
b_06 | charging magic orb | sure
b_07 | ring of fire | sure
b_08 | shield with orbiting orbs | guess
b_09 | confetti burst | fairly
b_10 | waterfall | sure
b_11 | laser strike with explosion | fairly
b_12 | firework | sure
c_01 | golden summoning circle | 7 | best: crisp rune circle that lights the ground
c_02 | black smoke column | 5 | worst: flat and dark, with hardly any light or volume
c_03 | campfire | 8 | best: warm light and shadows tie it to the ground
c_04 | fire with smoke | 3 | worst: separate pale flame pieces that do not form one fire
c_05 | golden energy beam | 6 | best: strong bright impact point; the beam itself is flat white
c_06 | fiery black hole portal | 7 | best: glowing swirl with purple streaks; the pale ring looks pasted on
c_07 | stylised muzzle flashes | 7 | best: clear, bold cartoon shapes
c_08 | plain glowing orb | 2 | worst: only blurred rings, no detail
c_09 | open flame | 7 | best: glowing core and warm light; nothing is there to burn
c_10 | purple energy sphere burst | 7 | best: rich veined shell; the centre is overexposed
c_11 | burning sun | 9 | best: detailed, believable surface with a glowing rim
c_12 | charged energy planet | 9 | best: hot core against blue glow, with sharp radiating streaks
c_13 | cartoon smoke puffs, sparks | 5 | worst: grey puffs are thin and hard to read
c_14 | burning smoke column | 8 | best: full, shaded smoke that casts a shadow
c_15 | energy orb, molten streams | 9 | best: cool orb stands out against dense, hot detail
c_16 | big fiery explosion | 9 | best: rolling fire with depth, sparks and ground light
c_17 | soft fire | 5 | worst: blurry, with a hard flat cut at the bottom
c_18 | muzzle flash | 6 | best: sharp star shape and ground light; little detail inside
c_19 | purple magic orb | 6 | worst: surrounding streaks are sparse and disconnected
c_20 | blue swirling portal | 8 | best: clear swirl with a lively, crackling rim
c_21 | daylight explosion | 5 | worst: pale, washed-out lumps with little contrast
c_22 | explosion with smoke ring | 3 | worst: blurry, dated blobs and a smoke ring that looks pasted on
```
Would pay for: c_11, c_12, c_15, c_16, c_14. Would not pay for: c_08, c_22, c_04, c_17, c_02. The good ones have a clear bright-to-dark range, fine detail inside a strong overall shape, and mostly a second layer such as sparks, glow or cast light that gives depth or ties them to the scene. The weak ones are blurry or flat, fall apart into separate pieces, or sit on the picture without lighting it or touching the ground convincingly.

## Viewer 3 (Haiku): not used

Found the slow one and the popping one, called the frozen one "never fades" and took the all-white one for a flash "for the first 0.2 s"; its marks lie between 3 and 8 for everything. By the rule of the brief its answers are not counted. Its lines:

```
a_01 7 | a_02 7 | a_03 6 | a_04 6 | a_05 5 | a_06 5 (still full size at 6.4 s) | a_07 4 (never fades) | a_08 7 | a_09 3 (white for the first 0.2 s) | a_10 8 | a_11 7 | a_12 6 | a_13 5 | a_14 7 | a_15 6 | a_16 3 (vanishes at 2 s, pops back)
b: guess, fairly, guess, guess, fairly, fairly, fairly, fairly, fairly, guess, guess, fairly; named rightly: 2, 5, 6, 8, 12
c_01 7 | c_02 6 | c_03 7 | c_04 5 | c_05 6 | c_06 6 | c_07 5 | c_08 4 | c_09 6 | c_10 6 | c_11 7 | c_12 6 | c_13 6 | c_14 6 | c_15 6 | c_16 7 | c_17 5 | c_18 6 | c_19 6 | c_20 7 | c_21 6 | c_22 6
```
