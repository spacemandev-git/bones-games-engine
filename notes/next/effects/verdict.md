# The special effects of Bones 0.8: the critic's verdict

28 December 2026, on `join/0.9` at `12ba1e53c`, SpaceSpark (Linux arm64, NVIDIA GB10). For `v09/fx-make`. The critic changed nothing in the engine. Tools: [`tools/research/effects`](../../../tools/research/effects/README.md). Rows, prompts and answers: [`rows/`](rows/).

## 1. How good are we really

**In its own studio, near by: 6 of 10.** The 30 presets average 6.4, the 46 files of `library/effects` 6.1 (the brief says 43; there are 46). **In a real game at play distance, for the effects a game uses every minute (hit, pick-up, landing, fire): 4 of 10.** **In the drawn art styles: 2 of 10**, because there they are partly broken, not only foreign.

What is good, and should not be touched:

- **Magic and energy** are the best we have: `portal` (9), `magic_charge`, `summoning_circle`, `level_up_beam`, `black_hole`, `tesla_arcs` (8 or 7). They have a clear shape, three values and a story. Two blind viewers named 10 of 12 such effects from their black outline alone.
- **The big blast and the smoke**: `explosion` got 9 and 9 from the two viewers, above every picture of another engine it stood beside; `smoke_column` and `chimney_smoke` have volume, wind and a shadow.
- **Slashes**: `sword_slash`, `fire_slash`, `critical_hit` are quick, tapered and end in time.
- **It costs almost nothing.** A dozen explosions at once add 2.3 ms on the card at 1920x1080; a dozen of any other of the ten most used effects add under 1.4 ms.
- **The base**: effects as text, same seed same picture, light on the scene, smoke that is lit and throws shadow. No other engine I looked at shows that in its examples.

What is not good, in one sentence each (the list in section 6 has pictures, lines and what to do):

1. **In five of seven drawn styles an explosion paints the ground black and puts a dark square beside itself**, a fire loses its glow and becomes a thin streak, and in `one-bit` and `woodcut` both vanish or become a blot.
2. **A hit has no force.** `hit_flash` and `hit_impact` are a white star and a lens ring without direction; in the game they are a 20-pixel light bulb over a foe who does not move. Nothing stops, nothing flashes on the body, no sound belongs to it.
3. **The effect that the starters use most is nearly invisible.** "small burst of golden sparks" in daylight is an 8-pixel star and a yellow stain on the grass that is larger than the sparks.
4. **Blasts blind the player.** `explosion`, `magic_burst`, `frost_burst`, `blast_small`, `meteor_impact` and `lightning` paint 30 to 100 % of the screen white for three to six frames, at 12 to 19 m, by day too.
5. **Water is white needles, fire is a comb of thin tongues, dust and ice are separate lumps.** These three looks carry 19 of the 76 effects.
6. **`describe` gives nothing for 18 of 32 everyday sentences** ("a hit", "the boss lands", "the hero picks up a coin"), and something wrong for 5 more ("a healing spell" is violet, "blood splatter when the zombie is shot" is a muzzle flash).

![good](img/good.jpg)
![weak](img/weak.jpg)

Taste, named as such: I mark `frost_burst` 5 (five white frames, then lumps like meringue, no shard), the viewers gave it 7 and 7. I mark `water_splash` 3, they gave 5 and 6. On everything else we are within one point.

## 2. The sheet, and what `bones vfx review` should learn from it

`node tools/research/effects/sheet.mjs --all --raw` draws one picture for each effect (76 in about 12 minutes on a busy machine):

![sheet](img/sheet-explosion.jpg)

| Rows | What | Why |
| --- | --- | --- |
| 1 to 4 | up to 24 moments near by, every frame or two in the first 0.35 s, then the whole life | the first six frames decide whether a blow is felt; `review` has 12 moments, and of an explosion the first is at 0.05 s, after the flash |
| 5 | six moments as a black outline on white, from the effect without its `light`, `flash` and `shake` layers | "does one know it from the outline"; with the lights left in, every outline is the lit floor |
| 6 | three moments at play distance (12 to 34 m) by day, cut from a 960x540 picture without scaling | effects are tuned at 4 m and played at 12 |
| 7 | the same by night | every effect has one `stage` line and is only ever seen in its best light |

What `bones vfx review` should take over, best first:

1. **Both lights and both distances in one sheet**, whatever `stage` and `view` say. It found the whiteouts, the light pools, the glowing rain and the invisible small ones.
2. **The first frames one by one** (ticks 1 to 6), then the life.
3. **A true outline**: draw the particles alone into a matte. Mine is a difference picture: dark smoke on a dark floor is missed.
4. **Complaints from numbers it already has** (`coverage`, `strength`): near-white on more than a quarter of the picture at play distance for more than two frames; the first frame already at over half of the widest coverage (pops in); under 20 pixels at play distance; light on the floor wider than three times the particles; nothing to see by night, or as bright by night as by day; a loop that needs over a second to fill.
5. **`review --game` and `--style NAME`**: the same effect beside a figure in a kit scene, in a style. Today only a game shows that, and nobody looks (section 4).
6. **A film** (`--film out.avi`, the reader for AVI is already in `footage.blood`): flicker, flutter and stutter cannot be judged from stills. I did not judge them either.

## 3. All 76, one line each

Mark 1 to 10 from the sheets. "Night" in the fault column means: seen by night at play distance.

### The 30 presets (mean 6.4)

| Effect | Mark | The one worst fault | What a good one does |
| --- | --- | --- | --- |
| `portal` | 9 | stands fully formed in frame 1 | opens from a point in 0.25 s, rim first |
| `explosion` | 8 | the whole screen is white for 6 frames at 19 m | flash of 2 frames, no larger than 1.5 fireballs, with spikes |
| `smoke_column` | 8 | by night a black hole without a rim | takes sky light: a grey rim towards the moon |
| `magic_charge` | 8 | ends in a white flash and then nothing | the release throws the ribbons outward for 0.3 s |
| `sword_slash` | 8 | a blue pool of light on the floor, apart from the blade, 4 m wide | light as wide as the blade, gone with it |
| `lightning` | 8 | by day the whole picture turns blue-white for 2 frames | the bolt changes shape at each re-strike, the sky flash only by night |
| `fireworks` | 8 | bursts are flat discs of straight spokes | spokes droop under gravity, tips crackle |
| `fireflies` | 8 | as bright by day as by night | fade with daylight |
| `dust_puff` | 7 | a square corner of a sprite shows (picture in 6.1) | rims fade to nothing inside the quad |
| `muzzle_flash` | 7 | a white blob, no cone; light pool three times its size | a cross of gas with a forward cone, 2 frames |
| `magic_burst` | 7 | first 4 frames white over half the screen | the shell is the first frame, it is good |
| `healing_aura` | 7 | an even green fog ball hides who is healed | rings and ribbons only, body stays clear |
| `tyre_smoke` | 7 | Night: gone | lit by sky and lamps |
| `jet_exhaust` | 7 | a string of fire balls, no cone, no diamonds | a hard blue-white cone with 3 or 4 bright knots |
| `dust_billow` | 7 | nothing to see for 0.15 s, ends while still thick | a first kick at frame 1, a tail that thins |
| `campfire` | 6 | glow dome 3 times the flame; by day a pink haze | see effect 3 in section 7 |
| `sparks` | 6 | the pool of light is larger than the sparks; a second burst nobody asked for | sparks first, light as wide as they fly |
| `footstep_dust` | 6 | 15 px at 12 m, lasts a second | half the life, one clear wisp backwards |
| `snow` | 6 | 9 s until it is full; glows white by night | starts filled, lit by the sky |
| `shockwave` | 6 | dust as a ring of balls; by night a glowing white ring | one continuous low wall of dust |
| `leaves` | 6 | 5-pixel specks, empty for 0.5 s | fewer, larger leaves that turn |
| `masonry_puff` | 6 | small and soft | bits first, dust after |
| `splinters` | 6 | no dust, gone in 0.5 s | a few long splinters that stay |
| `fire` | 5 | thin tongues side by side, even halo of 2.6 m round flames of 0.4 m | see effect 3 |
| `rain` | 5 | sparse hairs; glow in the dark; nothing where they land | sheets at three depths, rings and mist on the ground |
| `hit_flash` | 5 | a white ball larger than a head, no direction | see effect 1 |
| `waterfall` | 4 | a curtain of white hair with a straight top edge; glows by night | bands of water with gaps that travel down, mist at the foot |
| `glass_shards` | 4 | both viewers called it "debris chips": white crumbs | flat shards that flash once as they turn |
| `house_fire` | 4 | three tongues 1.5 m high and red blobs; no light on the ground by night | a body of fire as wide as the house part, rolling smoke |
| `water_splash` | 3 | a tuft of white needles, complete in frame 1 | see effect 4 |

### The 46 of `library/effects` (mean 6.1)

| Effect | Mark | The one worst fault | What a good one does |
| --- | --- | --- | --- |
| `black_hole` | 8 | the hole is a white ring, not dark | a black disc that bends what is behind it |
| `chimney_smoke` | 8 | Night: gone | a pale rim from the sky |
| `critical_hit` | 8 | the star is 1.5 m wide and not where the slash ends | impact at the tip of the blade, as large as a head |
| `fire_slash` | 8 | none worth a line | |
| `level_up_beam` | 8 | the pillar is a blur without an edge | a hard inner column in a soft one |
| `meteor_impact` | 8 | 4 white frames; the streak is a ruler without a head | a round head, a tail that breaks up |
| `summoning_circle` | 8 | stands complete in frame 1 | draws itself in 0.4 s |
| `campfire_out` | 7 | smoke in lumps | one rising wisp |
| `confetti_burst` | 7 | by night the streamers glow, the confetti is gone | both lit alike |
| `gold_burst` | 7 | by night each coin throws a black shadow a metre long | no shadow from specks |
| `rocket_trail` | 7 | not judged in motion (stands still in the studio) | |
| `steam_vent` | 7 | white lumps | a hard jet at the mouth, soft above |
| `stone_shatter` | 7 | little dust | |
| `teleport_flash` | 7 | the first 0.3 s are almost invisible | gathering streaks twice as bright |
| `tesla_arcs` | 7 | the ball is a flat white disc | a core with a dark rim |
| `acid_splash` | 6 | a tuft of needles; a light pool 5 m wide | thick drops, light as wide as the puddle |
| `autumn_leaf_fall` | 6 | empty for a second | starts filled |
| `candle_flame` | 6 | glow 20 times the flame | a small sharp halo |
| `cherry_petals` | 6 | pale specks, slow start | |
| `electric_sparks` | 6 | floods 6 m of floor white-blue at each crack | |
| `ember_drift` | 6 | faint | |
| `fire_ring` | 6 | separate candle flames | one wall of fire |
| `landing_dust` | 6 | ring of small balls | see effect 5 |
| `pickup_glint` | 6 | the pool of light is 5 times the glint | see effect 2 |
| `plasma_orb` | 6 | a flat white disc after 0.2 s | keeps its veins |
| `poison_cloud` | 6 | nothing for 0.4 s; neon by night (taste: it reads "toxic") | |
| `rising_bubbles` | 6 | gone at play distance | |
| `shield_bubble` | 6 | two soft dots inside that belong to nothing; pops in | a hex or wave on the shell where it is hit |
| `slime_burst` | 6 | cotton lumps | strings and drops |
| `spirit_fire` | 6 | the same comb as `fire`, in blue | |
| `waterfall_mist` | 6 | lumps | |
| `blast_small` | 6 | 3 white frames without shape | |
| `blizzard` | 5 | fog as torn grey patches; glows by night | a haze of many small sprites |
| `dust_devil` | 5 | curls of popcorn, no funnel | a narrow foot, a wide leaning top, turning |
| `frost_burst` | 5 | 5 white frames, then lumps like meringue; black blades of shadow on the floor | hard shards and a low mist |
| `glass_shatter` | 5 | a white star, then specks | panes that break into shards |
| `ground_slam` | 5 | popcorn ring, no moment of impact | see effect 5 |
| `hit_impact` | 5 | star and lens ring | see effect 1 |
| `laser_hit` | 5 | 4 m of floor turn red; the hit itself is small | a hot point, molten sparks, a glowing mark |
| `lava_bubbles` | 5 | a flat orange patch; bubbles are thin circles | domes that swell and burst |
| `snow_step` | 5 | nearly invisible | |
| `stardust_trail` | 5 | a small fountain over a large pool of light | |
| `wood_chips` | 5 | tiny | |
| `sandstorm` | 4 | separate orange cauliflowers | a wall of haze (the README says how) |
| `wall_torch_fire` | 4 | one thin spike in a dome of glow | see effect 3 |
| `water_fountain` | 4 | sparse white hairs | a column that falls apart into drops |

By kind: magic and energy 7.4 · slashes 8 · blasts 6.8 · smoke and dust 6.4 · weather 5.6 · hits 5.3 · fire 5.2 · liquids 4.6.

### Ten and twenty-two sentences through `describe`

Rows in [`rows/describe.txt`](rows/describe.txt). Of 32 sentences, **18 gave nothing** ("no thing named"), 5 gave something wrong, 9 were right.

| Sentence | What came | Not understood |
| --- | --- | --- |
| a healing spell | `healing_aura`, but **violet**: "spell" made it arcane | nothing reported |
| a tyre burns | tyre smoke, no fire | burns |
| the boss lands | **nothing** | boss, lands |
| rain hits a tin roof | plain rain | hits, tin, roof |
| a sword hits a wooden shield | **nothing** | sword, hits, wooden, shield |
| the hero picks up a coin | **nothing** | hero, picks, coin |
| a grenade goes off in mud | **nothing** | grenade, goes, mud |
| poison gas leaks from a pipe | a green cloud with bubbles: right | leaks, pipe |
| a ghost fades away | **nothing** | ghost, fades, away |
| a torch on a castle wall at night | `fire`: right | castle, wall |
| blood splatter when the zombie is shot | **a muzzle flash** ("shot") | blood, splatter, when, zombie |
| the car drifts on gravel | **nothing** | car, drifts, gravel |

Of the 20 short ones: nothing for "a hit", "a landing", "a pickup", "blood", "a death", "a punch", "level up", "bullet hits metal", "an arrow sticks in wood", "the door breaks", "a fuse burns", "a shield blocks a blow". "footsteps in snow" is snowfall. "a wave crashes on rocks" is rocks and a dust column, no water. "a coin sparkle" and "water drips from the ceiling" answer "almost nothing shows". "a cartoon explosion" gives the real one and says nothing about "cartoon".

## 4. In a real game

`tools/research/effects/fx_stage` is the empty third-person starter with three people as foes; an effect plays at a place and a tick given by the caller. Camera 5.2 m behind the hero, foes 6 to 10 m away, 960x540.

![play](img/play.jpg)

Top: golden sparks at 0 s and 0.2 s (the pick-up of `start_third`), `hit_flash` on a foe, `hit_impact` on a foe. Bottom: `ground_slam` 9 m away, `healing_aura`, `sword_slash`, `landing_dust`.

- **Can one still read the play?** Yes for all the small ones, because they are too small to hide anything. `healing_aura` leaves the hero readable. `magic_burst` and `explosion` hide the foe and the hero's head for three to six frames in white (picture below); after that the fireball is fine and the foes show through the smoke.
- **Hits**: a white dot of 12 to 20 pixels above the foe. He does not move, flash or sound. Nobody would know he was hit.
- **Pick-up**: the star is 8 pixels; what one sees is a yellow stain on the grass.
- **Landings**: `landing_dust` at the hero's feet reads. `ground_slam` at 9 m is a few brown dots: "the boss lands" would not be seen.
- **Sizes**: `sword_slash` draws an arc of 2 m radius beside a hero of 1.7 m.
- **Nothing answers**: grass does not bend, people do not flinch, an explosion leaves them standing in it.

![whiteout](img/whiteout.jpg)

### In seven styles

`BONES_STYLE=NAME`, the same fire at 3 s and explosion at 0.3 s. Row 1: default, `gouache`. Row 2: `comic-ink`, `cel`. Row 3: `old-rpg`, `woodcut`. Row 4: `one-bit`, `watercolour`. (`low-poly` is a style for models only: the default look stands for it.)

![styles](img/styles.jpg)
![cel close](img/style-cel-close.jpg)

| Style | The fire | The explosion | If it belonged there |
| --- | --- | --- | --- |
| default (low-poly people) | glows, soft, real | real, good; far more real than the people beside it | three nested stretched shapes with facets, in yellow, orange, red, that wobble; smoke as a few faceted lumps |
| `gouache`, `watercolour` (painted) | a thin orange streak, the glow is gone | fireball above, **the ground black below, a dark square to the right** | few large strokes with a ragged brush rim, colour steps you can count, paper showing through the smoke |
| `comic-ink` (ink) | almost gone | the same black ground | a black contour round flat yellow and orange, speed lines, a white core, smoke as outlined clouds |
| `cel` (cartoon) | a streak | the same; the people in it turn flat orange (good) | three flat colours with hard rims, shapes that change eight times a second, not sixty |
| `old-rpg` (pixels) | a few pixels | the same, and dark blocks in the sky | snapped to the style's pixel grid, a ramp of three colours, six pictures a second |
| `woodcut` | gone | a black blot | paper-white flame cut out of black, hatch lines that follow the flame upward |
| `one-bit` | gone | **gone** | white shape with a dithered rim on black, or the reverse |

In `engine/vfx` no line knows of styles (`grep -n style engine/vfx/*.blood`: none). The words "cartoon", "pixel art" and "low-poly" in a sentence change nothing.

## 5. The hit as a whole

What a game must do today for a blow, from the code:

| Part | Today | Where |
| --- | --- | --- |
| the effect | `k.effect("hit", …)` once, `k.burst("hit", pos)`; presets and words only, a library effect by name is not found | `engine/kit/kit.blood:907` |
| direction of the blow | `k.burst_as(name, vfx.Place { pos, dir })`; the hit effects ignore `dir`: they are round | `engine/vfx/play.blood:19` |
| its sound | a second call, `k.hear_at`; a `.vfx` has no `sound` line | |
| gamepad | a third call, `k.shake("hit", 0.6)` | `engine/kit/kit.blood:899` |
| camera | only if the effect has a `shake` layer (the kit applies it, `kit.blood:960`); round trembling, no push along the blow, none in `hit_flash` or `hit_impact` | |
| short stop | **nothing**. `bones api --find "freeze the game for a moment on a hit"` finds nothing; a game must skip its own steps | |
| flash on what was hit | **nothing** for a `Hero`, an `npc` or a model | |
| the one hit moves | `anim.Doll.hit(bone, push, going)` for a doll; nothing in the kit | |
| debris of its own stuff | `Place.tint` colours the whole effect; no word for "of wood", "of stone", "of flesh" | `engine/vfx/play.blood:27` |
| a mark that stays | decals in `explosion`, `ground_slam`, `frost_burst`: good | |

So a blow is three calls and three things a game writes itself, and no starter does: `start_third` plays sparks and a coin sound and nothing else. An explosion near by: the effect brings light, shake and a scorch, which is more than most; no stop, no push on bodies, no sound. A pick-up: effect and sound, two calls; nothing flies to the counter. A landing: `hero.body.landed > 3.0` then dust; no squash, no camera dip, no sound in the starter.

What the best do (from talks and writings I know; I did not look them up again today, and kept no picture): Nijman, "The art of screenshake" (2013): a sleep of 20 to 100 ms at the hit, a camera kick against the shot, a hit flash on the enemy, knockback, bigger impact shapes, things that stay (shells, corpses), more bass, all at the same frame. Jonasson and Purho, "Juice it or lose it" (2012): the same for every event, however small. Sakurai on hit stop (2022): the stop grows with the damage, and only the one hit shakes, sideways. Riot's style guide for effects: three values, the gameplay shape (what can hurt me) brightest and hard-edged, the rest quieter, short. Hades and Dead Cells: every blow has a white frame on the body, a stop of 3 to 6 frames for heavy ones, and bits in the enemy's colour.

Missing here, best first: **the short stop**, **the flash on the body**, **one call that fires effect, sound, pad, camera and stop together at one frame**, **direction** (shape, camera push and debris along the blow), **debris of the hit thing's stuff**, **the answer of the one hit** (flinch, push).

## 6. The list: fault or gap, best first

Gain against effort: ●●● much for little, ●● worth it, ● later.

### 6.1 Looks and presets

| # | Fault | How often | Picture | File and line | What a good one does | |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Whiteout**: 3 to 6 frames of white over 30 to 100 % of the screen at play distance | 6 of 76, all the blasts | `whiteout.jpg` | `presets.blood:242` (`flash`: size 5.5, glow ×20, life 0.14; `lamp`), `:940`, `library/effects/frost_burst.vfx`, `blast_small.vfx`, `meteor_impact.vfx` | at most 2 frames, at most 1.5 times the fireball, a shape in frame 1 (spikes, ring), light on the scene limited so that white stays under a quarter of the picture | ●●● |
| 2 | **The pool of light is larger and brighter than the effect**, with a streak towards the camera | at least 12: `sparks`, `pickup_glint`, `laser_hit`, `electric_sparks`, `plasma_orb`, `acid_splash`, `stardust_trail`, `candle_flame`, `wall_torch_fire`, `sword_slash`, `muzzle_flash`, golden sparks from words | `light-pool.jpg` | `effect.blood:182` (`reach` 8 m by default), the `lamp` layers of each | reach 2 to 3 times the bright core, strength that falls with the flash, none for specks | ●●● |
| 3 | **Hits without direction or force**: white star, lens ring | 4, and the star of `critical_hit` | `weak.jpg`, `play.jpg` | `presets.blood:657`, `library/effects/hit_impact.vfx`, `laser_hit.vfx` | effect 1 in section 7 | ●●● |
| 4 | **Small effects vanish at play distance** (under 20 px at 12 m in 960x540) | 8: `footstep_dust`, `snow_step`, `wood_chips`, `glass_shards`, `splinters`, `leaves`, `rising_bubbles`, golden sparks | `play.jpg` | `presets.blood:409`, `:515`, `:2211`, `:2242` | fewer, larger shapes; additive specks get a solid core so that they show on a bright ground | ●●● |
| 5 | **Fire as a comb of tongues in an even halo** | 6: `fire`, `house_fire`, `wall_torch_fire`, `spirit_fire`, `fire_ring`, `candle_flame` | `weak.jpg` | `presets.blood:10` (halo `size 2..2.6` at `:19`, flames `size 0.26..0.42` at `:30`), `:2262` | effect 3 | ●● |
| 6 | **Liquids as white needles** | 4: `water_splash`, `waterfall`, `water_fountain`, `acid_splash` | `weak.jpg` | `presets.blood:1607`, `:1698`, looks `splash` and `drop` | effect 4 | ●● |
| 7 | **Dust, smoke and ice as separate lumps** ("popcorn", "cotton") | 9: `ground_slam`, `landing_dust`, `shockwave`, `sandstorm`, `dust_devil`, `frost_burst`, `slime_burst`, `blizzard`, smoke of `house_fire` | `weak.jpg` | `presets.blood:1349`, `library/effects/ground_slam.vfx`, `sandstorm.vfx` | many overlapping soft sprites that form one mass; rings without gaps; see effect 5 | ●● |
| 8 | **By night unlit things glow or vanish**: rain, snow, blizzard and waterfall are white in the dark; smoke and dust are gone; `smoke_column` is a black hole | at least 15 | `night.jpg` | `presets.blood:552`, `:614`, `:1698` | take the sky's light and the lamps'; nothing shines that is not a light | ●● |
| 9 | **Pops in or out**: complete in frame 1, or ends in a cut | 6: `portal`, `black_hole`, `shield_bubble`, `summoning_circle`, `water_splash`, end of `magic_charge` | `good.jpg` | `presets.blood:1056`, `:834` | 0.15 to 0.4 s of opening; a tail | ●● |
| 10 | **Loops begin empty**: `snow` needs 9 s, leaves and petals 1 s, `poison_cloud` 0.4 s | 6 | | `presets.blood:614`, `:1788` | a line `warm SECONDS`: begin as if it had run | ●● |
| 11 | A **square corner of a sprite** shows in `dust_puff` | 1 seen | `light-pool.jpg`, right | look `smoke` | rim fades to nothing inside the quad | ●● |
| 12 | **Sizes for a giant**: `sword_slash` 2 m radius | 2 | `play.jpg` | `presets.blood:1138` | default for a human; `scale` for the rest | ● |
| 13 | Specks throw **shadows like black blades** at low light | 3: `frost_burst`, `meteor_impact`, `gold_burst` | sheets | | no shadow from particles under 10 cm | ● |
| 14 | **Glass is white crumbs** | 2 | `weak.jpg` | `presets.blood:2242`, look `shard` | flat, see-through, one flash as it turns | ● |

![light pool](img/light-pool.jpg)
![night](img/night.jpg)

### 6.2 Styles

| # | Fault or gap | How often | Picture | Where | What a good one does | |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Ground lit by an explosion turns black, and a dark square stands beside it** | 5 of 7 styles: `gouache`, `watercolour`, `comic-ink`, `cel`, `old-rpg` | `styles.jpg`, `style-cel-close.jpg` | cause not searched; the square is where the `shock` or `heat` sprite is, the black where `lamp` and `flash` light the ground | the same picture as without a style, then styled | ●●● |
| 2 | **Glow is lost**: a fire is a thin streak | 7 of 7 | `styles.jpg` | | | ●●● |
| 3 | **Gone**: in `one-bit` both, in `woodcut` the fire | 2 | `styles.jpg` | | effects pass through the style like everything else | ●●● |
| 4 | **One look for all**: no style reaches an effect | all | | `engine/vfx`, no line | a style gives the effect its colours steps, its rim (hard, brushed, outlined), its picture rate and its pixel grid; the table in section 4 | ●● |
| 5 | "cartoon", "pixel art", "low-poly" in a sentence do nothing; "cartoon" is not even reported | 3 of 3 | | `engine/vfx/words.blood` | name the style, or say that it is not understood | ●● |

### 6.3 The whole hit

| # | Gap | Where | What a good one does | |
| --- | --- | --- | --- | --- |
| 1 | **No short stop** | kit | `k.hit(...)` holds the two bodies for 0.05 to 0.12 s, by weight | ●●● |
| 2 | **No flash on what was hit** | kit, `cast` | white for one frame, back in 0.1 s | ●●● |
| 3 | **Five things in five places**: effect, sound, pad, camera, stop | `kit.blood:899`, `:907`, `:917` | one call, one frame: `k.hit(name, at, dir, weight, what)`; a `.vfx` may carry `sound` and `pad` lines | ●●● |
| 4 | **No direction**: round effects, round shake | `presets.blood:657` | shape, debris and camera push along `dir` | ●● |
| 5 | **No debris of its own stuff** | `play.blood:27` | `of wood|stone|metal|flesh|glass|cloth|earth` picks bits and colour; the scene knows the material | ●● |
| 6 | **Nobody answers**: people stand in an explosion | kit | a push and a flinch for bodies within reach | ●● |
| 7 | Pick-ups and landings of the starters are bare | `games/start_third/start_third.blood:61`, `:66` | the starters use the whole hit, so that every game copies it | ●● |

### 6.4 Words that `describe` misses

| # | Gap | How often | What to teach | |
| --- | --- | --- | --- | --- |
| 1 | **Events**: hit, blow, punch, landing, lands, pickup, picks up, death, dies, level up, breaks, blocks | 12 of 32 sentences | each to an effect; the library has `hit_impact`, `pickup_glint`, `landing_dust`, `ground_slam`, `level_up_beam` and `describe` does not know them | ●●● |
| 2 | **The library is out of reach**: `k.effect("hit", "hit_impact")` and `describe` find presets only | always | search `library/effects` by name and by the words in its files | ●●● |
| 3 | **Wrong without a warning**: "spell" turns healing violet; "shot" turns blood into a muzzle flash; "footsteps in snow" is weather; "wave" is a shock wave | 5 of 32 | the thing named last wins over a by-word; say what was guessed | ●● |
| 4 | **Stuff**: blood, mud, gravel, metal, tin, wood, stone, glass, flesh, coin | 8 | as `of STUFF` (6.3, 5) | ●● |
| 5 | **Verbs of motion**: burns, leaks, drips, fades, drifts, crashes, sticks | 7 | "X burns" adds fire to X; "leaks", "drips" set rate and direction; "fades" the tail | ●● |
| 6 | **Things**: grenade, ghost, sword, arrow, bullet, fuse, door, shield | 8 | to the nearest effect | ● |
| 7 | "almost nothing shows" for "a coin sparkle" and "water drips" | 2 | never hand out an effect with that warning: enlarge it first | ●● |

### 6.5 Tools

| # | Gap | Where | |
| --- | --- | --- | --- |
| 1 | `review` shows 12 moments, near by, in one light; of a long one-shot the first frames are not among them | `games/vfx_demo/tools.blood:114`, `engine/vfx/studio.blood:107` | ●●● |
| 2 | No complaint for whiteout, light pool, popping, too small, dark by night, slow start; the numbers are there | `engine/vfx/measure.blood` | ●●● |
| 3 | No look at an effect in a game or in a style | | ●●● |
| 4 | No outline, no film | | ●● |
| 5 | `gallery` shows four moments, none of the first tenth of a second | `tools.blood:143` | ● |
| 6 | The guide page `bones guide effects` shows no good and bad example and no rule of size, time and value | `tools/bones guide effects` | ●● |

### 6.6 Cost

`build/fx_stage` at 1920x1080 without a window, medians of the 60 frames after the effect began, median of three runs, under the measuring lock, 2 minutes 23 seconds. **The machine was not calm** (11 to 28 % of the processor free, other agents at work; the card at 6 %), so the processor column and everything under 0.2 ms is noise. Rows: [`rows/cost.tsv`](rows/cost.tsv).

| ms on the card, more than the empty scene (1.11) | one | twelve at once | particles, twelve |
| --- | --- | --- | --- |
| "small burst of golden sparks" | 0.17 | 0.14 | 13,104 |
| `fire` | 0.13 | 0.92 | 1,500 |
| "small puff of brown dust" | 0.33 | 0.11 | 408 |
| `landing_dust` | 0.08 | 0.44 | |
| `chimney_smoke` | 0.11 | 0.36 | 648 |
| `sparks` | 0.11 | 0.57 | 8,784 |
| `rain` | 0.51 | 1.33 | **260,525** |
| `fireworks` | 0.28 | 0.88 | 12,135 |
| `explosion` | 0.56 | 2.32 | 3,372 |
| `dust_puff` | 0.14 | 0.15 | 408 |

Simulate, light and sort together never passed 0.33 ms. The frame on the processor: about 1.1 to 1.7 ms with or without effects. `landing_dust` reports no particle count.

- **Does the first one make a picture wait?** Natively I cannot tell for a single effect: the slowest of the twelve frames from the first play was 9 to 38 ms, but 9.5 to 18 ms with no effect at all, on a busy machine. Twelve explosions (21, 21, 22 ms) and twelve rains (32, 32, 26 ms) do wait about one picture.
- **Twelve rains are 260,525 particles; the limit is 262,144** (`VfxDesc.particles`). A thirteenth is left out.
- Not measured: a Mac mini M4 and a phone, which the brief names as the measure, and any browser, where the README says a new look appears a tenth of a second late.

### What the others show

Looked at, nothing kept: the pictures in the particle pages of Babylon.js, the landing picture of three.quarks, three pictures of Effekseer's site, the title picture of Unity's VFX Graph manual, Godot's particle tutorial. Not found in the time: an example picture of PlayCanvas (its page has an editor screenshot only) and of Unreal (its pages load by script). Unreal's and Unity's best work is in sample projects I did not open, so this compares with what they **show first**, not with their best.

Blind, as single stills of 256 pixels, 12 of ours among 10 of theirs, marks of the two viewers who passed the test with planted faults (4 of 4 found, no false alarm; the third found 2 and is not counted):

| | Viewer 1 | Viewer 2 |
| --- | --- | --- |
| ours, mean of 12 | 6.6 | 6.8 |
| theirs, mean of 10 | 5.4 | 6.0 |
| our best | `explosion` 9, 9 · `portal` 8, 8 · `magic_burst` 8, 7 | |
| their best | Effekseer's energy orb 8, 9 · Unity's fire storm 8, 9 · Babylon's sun 7, 9 | |
| our worst | `house_fire` 4, 3 · `muzzle_flash` 5, 6 · `blast_small` 6, 5 | |
| their worst | Babylon's flare 2, 2 · explosion 4, 3 · smoke 3, 5 | |

Both viewers put `explosion` among the five they would pay for; one each `portal`, `magic_burst`, `smoke_column`. Both would not pay for `house_fire`.

What theirs have that ours lack, as I see it: Effekseer's orb has **rays and streaks of different length round a core with a pattern**, so it has three scales of detail where our `plasma_orb` has a disc and four wisps. three.quarks' muzzle flashes are **drawn shapes** (a spiked star, a tongue, smoke as curled rings): a style, on purpose; ours is a white blob. Unity's swirl has **a cool orb inside hot streams**: two colours against each other; ours are of one hue each. Babylon's and Godot's pictures are plainer than ours.

Not tested: all of them in motion; any of them in their own editor; how long an artist needs for the same effect there.

## 7. The five effects to make first

Metres, seconds, +Y of the `Place` as said. 60 pictures a second: one frame is 0.0167 s. Each must pass the sheet: named from the outline by a stranger, at least 30 pixels at 12 m in 960x540, three values, white on under a tenth of the picture, readable by day on grass and by night.

### 1. A blow lands (`hit`), 0.32 s

Placed at the point of contact, +Y pointing **the way the blow goes**. Size for a sword on a person; `scale` 2 for a hammer on a boss.

| When | What | Shape and size | Colour and value | Motion |
| --- | --- | --- | --- | --- |
| frames 1 and 2 (0 to 0.033) | the impact | a fan that opens along +Y: 0.45 long, 0.08 wide at the point of contact, 0.25 at the far end, with 3 or 4 uneven spikes; never wider than 0.5 (a head is 0.25) | core `#fff4d0` 8 times white in frame 1, `#ffd060` 4 times in frame 2 | none; gone by 0.07 |
| 0 to 0.14 | streaks | 6 to 9 lines within 35° of +Y, 0.25 long at birth, 0.02 wide | white at birth, the colour of what was hit (`tint`) by 0.10 | 9 to 14 m/s, drag 6, length shrinks to 0.05 |
| 0.02 to 0.14 | a ring | one thin ring across +Y, radius 0.10 to 0.45 easing out, 0.03 thick to 0.005 | `#ffe9b0` at alpha 0.7 to 0; no bending of the background | grows only |
| 0 to 0.32 | bits of what was hit | 5 to 8 pieces of 0.02 to 0.05: chips for wood, sparks for metal, crumbs for stone, drops for flesh or slime, scraps for cloth | the `tint`, 20 % darker than the body; the darkest thing in the effect | 2 to 5 m/s within 50° of +Y, gravity 9.8, turning; stay where they fall for 2 s |
| 0.03 to 0.30 | a wisp | one soft puff, 0.15 growing to 0.35 | `tint` mixed half with grey, alpha 0.35 to 0, lit, no glow | drifts 0.3 m/s along +Y |
| 0 to 0.08 | light | reach 2 | `#ffd9a0`, 3 times at frame 1, 0 at 0.08 | |

With it, in the same frame, from one call: both bodies hold for 0.05 s (0.10 for heavy); the one hit is white for a frame and back in 0.10; the camera moves 0.03 to 0.06 along +Y and back in 0.12 with two fading swings; pad `hit`; the sound. Three values: bits dark, ring and wisp middle, fan bright for two frames only.

### 2. A pick-up (`pickup`), 0.45 s

Must show on sunlit grass, so its main shapes are **solid, not added light**.

| When | What | Shape and size | Colour and value | Motion |
| --- | --- | --- | --- | --- |
| 0 to 0.18 | a ring | flat ring facing the camera, radius 0.12 to 0.50 easing out, 0.06 thick to 0.01 | `#ffd24a`, cover 0.9, with a rim of `#a86a10` on the outside so that it shows on bright and on dark | grows only |
| 0 to 0.12 | an upward streak | 0.5 high, 0.04 wide, pointed at both ends | `#fff6c0`, cover 0.8 | rises 0.3 |
| 0 to 0.30 | stars | 8 four-pointed stars, 0.10 across shrinking to 0 | core `#fff6c0`, points `#ffb020`, cover 0.6 | up and outward 1.5 to 3 m/s, drag 4, on a half turn of a spiral |
| 0.05 to 0.45 | three glints | "+" shapes of 0.06 | white, added light, 2 times | rise 0.6 m/s to head height; the last one blinks at 0.40 |
| 0 to 0.10 | light | reach 1.5 | `#ffe08a`, 2 times to 0 | |

No pool of light beyond 0.6 on the ground. The colour comes from `tint`: gold for coins, the item's own for others. Wanted with it: the last three stars fly to the counter on the screen in 0.25 s, and the counter bumps as they arrive.

### 3. A fire (`fire`, 1 m), a loop

One body, not tongues. The outline must be a single leaf with two or three points, about half as wide as high.

| Layer | Shape and size | Colour and value | Motion |
| --- | --- | --- | --- |
| core | a drop 0.35 wide, 0.6 high, its foot on the ground, never leaves it | `#fff3c4`, 6 times | sways 0.03 at 3 Hz |
| body | 5 to 7 flame shapes that overlap, each 0.45 wide and 0.9 high, born within 0.2 of the middle; wide in the lower third, drawn to a tip that leans with the wind and bends in an S of 0.25 at 2 Hz | by height and age: `#ffd56a` 6 times at the foot, `#ff8a1e` 4 times at 0.4, `#d63a06` 2 times at 0.8, `#5a0c02` half at the tip | rise 1.2 m/s, live 0.6 to 0.8 s; eaten away from the tip downward |
| licks | 3 a second break off the tips, 0.1 to 0.2 high | orange to dark red | rise 2 m/s, live 0.15 s |
| sparks | 6 a second, 0.012 | orange to dark red | 1.5 to 2.5 m/s up, curling, 0.8 to 1.4 s |
| smoke | thin, begins 0.9 above the foot | `#2a2622`, alpha 0.25, lit from below by the fire | rises, bends with the wind |
| halo | at most 1.2 times the height of the flame (today 2.6 against 0.4); **none by day** | `#ff7a20`, 1.5 times | flickers with the light |
| light | at 0.4 above the ground, reach 6 | `#ff9a40` | flickers ±15 % at 8 to 12 Hz and ±10 % at 1 Hz |

In the styles: as in the table of section 4. Cartoon: three flat colours, hard rims, eight shapes a second. Ink and woodcut: a contour, paper inside, hatching that follows the flame. Pixels: the grid of the style, three colours, six pictures a second. Low-poly: three nested stretched solids in yellow, orange and red. Painted: few strokes with a ragged rim.

### 4. A splash in water (`water_splash`), 0.9 s, for a stone of 0.2 or a foot

Mostly middle values: water is `#7fb4c8` at alpha 0.35, white only on rims that face the light. Lit by the scene, dark by night.

| When | What | Shape and size | Motion |
| --- | --- | --- | --- |
| 0 to 0.05 | the entry | a flat ring of foam, radius 0.1 to 0.3, white, alpha 0.8 | grows |
| 0.03 to 0.35 | the crown | a thin wall on a ring: 14 to 18 pieces, each 0.18 wide and 0.30 high, leaning outward by 20 to 30°; its top edge breaks into 10 to 14 beads | rises to 0.45 while the ring widens from 0.25 to 0.40; falls back from 0.20 on |
| 0.08 to 0.55 | the middle jet | a column 0.06 wide | rises to 0.5 by 0.25, pinches off one or two round drops at the top, all back down by 0.55 |
| 0.05 to 0.80 | drops | 20 to 30 round drops of 0.015 to 0.04, never stretched beyond 3 to 1 | thrown at 55 to 75° upward, 2 to 3.5 m/s, gravity 9.8; each leaves a ring of 0.05 to 0.15 where it lands |
| 0 to 0.90 | ripples | three rings on the surface out to 1.2 (the ones there are good: keep) | |
| 0.05 to 0.35 | mist | a haze 0.4 wide, alpha 0.1 | |

### 5. Something heavy lands (`slam`), 1.2 s, for a creature of 2 m; must show at 15 m

No white. The brightest value is sunlit dust.

| When | What | Shape and size | Colour and value | Motion |
| --- | --- | --- | --- | --- |
| -0.30 to 0 | warning (if the game knows the fall) | a dark ring on the ground, radius 2.0 shrinking to 1.2 | ground colour 40 % darker, alpha 0.5 | |
| 0 to 0.08 | the moment | 12 streaks flat on the ground, 1.5 to 2.5 long, 0.05 wide, from a ring of 0.6 | the ground's colour 30 % lighter | shoot out at 25 m/s |
| 0 to 0.25 | the ring | a flat ring on the ground, radius 0.6 to 3.5 easing out, 0.5 wide to 0.15; bends what is behind it a little | a lighter rim | grows only |
| 0 to 1.2 | the wall of dust | **one low ring without gaps**: 40 to 60 soft sprites that overlap, 0.5 growing to 1.3, from radius 0.8 to 3.0, 0.3 to 0.9 high | the ground's colour (`tint`), lit: 20 % lighter towards the sun, 30 % darker away; alpha 0.55, falling from 0.3 on; thinner towards the middle, so that the one who landed is clear by 0.3 | outward 6 m/s, drag 5, rolling |
| 0 to 0.7 | clods | 10 to 16 pieces of 0.06 to 0.2 | the ground's colour, darker | thrown 3 to 6 m/s at 40 to 70°, bounce once, lie 5 s |
| 0 to 20 | cracks | the decal that is there, radius 2.5 (good: keep) | | |

With it, in the same frame: the camera dips 0.12 and is back in 0.25, then shakes 0.35 s at 0.05, less with distance, nothing beyond 25 m; the one who lands holds for 0.07 s; pad `land`; a low thump.

## 8. Not tested, and what is weak in this verdict

- **Motion.** I judged sheets of stills, 24 moments each. Flicker, flutter, the roll of smoke and stutter are not judged. No film was made.
- **Sound** not at all.
- **Browsers**, WebGL2, phones, the Mac mini: nothing. All pictures are native on one card.
- **The machine was busy** during the cost measurement; see 6.6.
- **Other engines**: stills from their front pages only, ten pictures, of uneven size and age.
- **The viewers** are models, two of three counted, one sitting each. They marked stills.
- **The outline** of the sheet is a difference picture, not a matte.
- **The cause of the black ground in styles** was not searched; `low-poly` could not be tried as a game style.
- **The pictures of rows 6 and 7** of the sheet miss short peaks: `fireworks` by play distance shows only the rocket.
