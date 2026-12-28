# The effects before 0.9, judged a second time

**Not yet "really well done" throughout, but much nearer: the big effects (blasts, fire, smoke, magic) now are, the small everyday ones (landing dust, hits, water on land, rain) are not.**

State judged: `join/0.9-untested` at `f6fd43624`, against the first verdict's state `12ba1e53c` ([`../verdict.md`](../verdict.md)). No engine code was changed.

| | Before | Now |
| --- | --- | --- |
| mean mark of the 76 effects, my blind marks | 6.3 | 7.3 |
| effects at 8 or more | 8 | 23 |
| effects under 7 | 49 | 16 |
| rose · same · fell | | 65 · 6 · 5 |
| in a real scene | 4 of 10 | 6.5 of 10 |
| in drawn styles | 2 of 10 | 7 of 10 |
| wishes in plain words that got an effect | 6 of 12 | 12 of 13 |

## How it was judged

1. **Sheets, blind.** `tools/research/effects/sheet.mjs` (the first verdict's tool, the same copy for both states) drew each of the 76 effects at both states: up to 24 moments near by, outlines, play distance by day, play distance by night. `tools/blind.mjs` copied the 152 sheets under random numbers, in four batches. I wrote a mark and the worst fault for every number (`rows/marks-b*.tsv`) and opened the key (`rows/key-b*.tsv`) only then.
   The blinding is not perfect: the first verdict describes the old faults, so a white screen or a needle splash gives the old state away. It still caught five effects that got worse, which I would not have expected.
   "First verdict" in the table is the first critic's mark; "before, blind" is mine for the same old state. Mine are 0.1 higher on average and differ by up to 2 for single effects (`critical_hit`, `chimney_smoke`).
2. **Numbers.** `tools/measure.mjs` counts from the raw frames how much of the picture an effect covers in its first and last frame and how much of it is burnt out to white (`rows/measure-*.tsv`).
3. **Motion.** Twelve effects frame by frame, 24 frames each (`tools/films.sh`).
4. **Real scenes.** The stage game of the first verdict (grass, people, trees) with eight effects by day and by moonlight, 8 m and 22 m from the camera; five drawn styles with six effects each; seven shipped games played with keys.
5. **Browser.** Ten moments of seven effects with WebGPU and WebGL2 through `tools/test/webgl.mjs`, compared in numbers and by eye.
6. **Wishes.** Thirteen sentences to `tools/bones vfx describe --say`.

Comparison with well-made games is from what I know of them, not from pictures: no picture or file of others is in here.

## The table

Sorted by the mark now, worst first.

| Effect | First verdict | Before, blind | Now, blind | The one thing against it now |
| --- | --- | --- | --- | --- |
| `water_fountain` | 4 | 6.5 | 5.5 | sparse white hairs |
| `hit_impact` | 5 | 7 | 6 | white sticks, little else; puff afterthought |
| `landing_dust` | 6 | 6.5 | 6 | ring of small balls |
| `snow_step` | 5 | 5 | 6 | a low white lump without a spray |
| `blizzard` | 5 | 5.5 | 6.5 | fog in torn grey patches |
| `candle_flame` | 6 | 5.5 | 6.5 | three pixels wide at 12 m; the glow still many times the flame |
| `critical_hit` | 8 | 6 | 6.5 | white sticks burnt out; ring a flat ellipse |
| `dust_devil` | 5 | 5.5 | 6.5 | streaky column, no whirl |
| `ground_slam` | 5 | 7 | 6.5 | ring of cotton balls; show over at 0.4 s |
| `lava_bubbles` | 5 | 6 | 6.5 | flat patch, bubbles thin circles |
| `rain` | 5 | 5 | 6.5 | near by at dusk almost invisible; even dashes like static; no splash where it lands |
| `sandstorm` | 4 | 4 | 6.5 | the haze is still soft patches, not one wall |
| `sparks` | 6 | 5.5 | 6.5 | an orange pool on the floor beside the sparks, not under them; the first tenth of a second is one dot |
| `stardust_trail` | 5 | 5.5 | 6.5 | small; reads as sparkler, not a trail |
| `water_splash` | 3 | 3.5 | 6.5 | the crown reads as glass blades, not water; faint at 12 m |
| `wood_chips` | 5 | 6 | 6.5 | small at 12 m; nothing by night |
| `acid_splash` | 6 | 5.5 | 7 | the puddle is a flat neon blot that does not fade |
| `autumn_leaf_fall` | 6 | 6 | 7 | one leaf passes before the camera and fills a tenth of the picture |
| `cherry_petals` | 6 | 6 | 7 | pale specks |
| `ember_drift` | 6 | 6 | 7 | embers all one length; grey haze patch on floor |
| `footstep_dust` | 6 | 6 | 7 | a blurred lump without an edge; dark dots of shadow beside it |
| `glass_shards` | 4 | 4 | 7 | 25 pixels at 12 m, over in 0.4 s |
| `gold_burst` | 7 | 6.5 | 7 | tiny at 12 m, dim by night |
| `hit_flash` | 5 | 5 | 7 | the pool of light on the floor is three times the hit and outlasts it |
| `house_fire` | 4 | 4 | 7 | the flame is a flat cut-out with a row of teeth at its foot; no light on the ground by night |
| `laser_hit` | 5 | 5.5 | 7 | weak first frame at 12 m by day |
| `leaves` | 6 | 6 | 7 | now and then a leaf fills a corner of the picture |
| `masonry_puff` | 6 | 6.5 | 7 | small and soft |
| `pickup_glint` | 6 | 6 | 7 | plain flat ring; over in 0.35 s |
| `poison_cloud` | 6 | 6.5 | 7 | a shapeless soft blur; little motion |
| `rising_bubbles` | 6 | 5.5 | 7 | bubbles one size class; faint by night |
| `snow` | 6 | 5.5 | 7 | near flakes are dark soft blobs at dusk |
| `splinters` | 6 | 6 | 7 | all splinters one orange; small at 12 m |
| `steam_vent` | 7 | 7 | 7 | slow start; lumps |
| `waterfall_mist` | 6 | 6 | 7 | soft, little motion |
| `campfire_out` | 7 | 7 | 7.5 | smoke in lumps |
| `chimney_smoke` | 8 | 6.5 | 7.5 | one colour, soft lumps |
| `confetti_burst` | 7 | 7 | 7.5 | puff at the mouth a white lump |
| `dust_billow` | 7 | 7 | 7.5 | faint for the first tenth of a second; ends while still thick |
| `dust_puff` | 7 | 6.5 | 7.5 | a straight edge in the outline at 1.1 s as the haze fades |
| `electric_sparks` | 6 | 6 | 7.5 | small at 12 m by day |
| `frost_burst` | 5 | 5 | 7.5 | frame 1 a white squarish star |
| `glass_shatter` | 5 | 6 | 7.5 | no pane before the break; small |
| `jet_exhaust` | 7 | 6.5 | 7.5 | no bright knots; the heat haze warps the ball behind it into a blob |
| `level_up_beam` | 8 | 8 | 7.5 | floods floor yellow-white |
| `muzzle_flash` | 7 | 6.5 | 7.5 | a pool of light on the floor three times the flash, by night |
| `rocket_trail` | 7 | 7 | 7.5 | stands still in the studio, so the trail is a column |
| `slime_burst` | 6 | 7 | 7.5 | puddle a flat dark blot |
| `stone_shatter` | 7 | 7.5 | 7.5 | chunks all one grey |
| `teleport_flash` | 7 | 7 | 7.5 | first 0.3 s still thin |
| `tyre_smoke` | 7 | 7 | 7.5 | lumpy at the foot |
| `wall_torch_fire` | 4 | 5 | 7.5 | small at 12 m |
| `waterfall` | 4 | 4 | 7.5 | still threads of hair rather than sheets; the top edge is straight |
| `black_hole` | 8 | 7.5 | 8 | bright streaks cross the dark disc after one second |
| `blast_small` | 6 | 6 | 8 | the first frame's pool of light by night is four times the blast |
| `campfire` | 6 | 6 | 8 | flame a little thin; the logs throw black shapes |
| `fire` | 5 | 5 | 8 | a narrow single tongue; pool of light under it wider than the flame |
| `fire_ring` | 6 | 7 | 8 | flames all one height and rhythm |
| `fire_slash` | 8 | 8 | 8 | trailing sparks tiny |
| `fireflies` | 8 | 8 | 8 | still clearly lit by day |
| `fireworks` | 8 | 7.5 | 8 | bursts are flat discs of straight spokes |
| `healing_aura` | 7 | 7 | 8 | none worth a line |
| `magic_burst` | 7 | 6.5 | 8 | frame one is a white star that hides the shell |
| `magic_charge` | 8 | 8 | 8 | ends in a white flash and then nothing |
| `plasma_orb` | 6 | 6 | 8 | orbiting streaks thin |
| `shield_bubble` | 6 | 6.5 | 8 | rings inside very regular |
| `shockwave` | 6 | 6 | 8 | the bending ring warps the ball behind it into a blob at 0.13 s |
| `spirit_fire` | 6 | 6.5 | 8 | sparks are long straight needles |
| `summoning_circle` | 8 | 8 | 8 | stands complete in frame 1 |
| `tesla_arcs` | 7 | 7.5 | 8 | arcs a little thin at 12 m |
| `lightning` | 8 | 7.5 | 8.5 | the bolt keeps one shape through all re-strikes |
| `meteor_impact` | 8 | 7 | 8.5 | little light on the ground at the strike |
| `smoke_column` | 8 | 8 | 8.5 | a nine-metre column stands in the first frame |
| `sword_slash` | 8 | 8 | 8.5 | a faint pool on the floor still there |
| `explosion` | 8 | 7 | 9 | smoke nearly gone against the night sky at 1 s |
| `portal` | 9 | 8.5 | 9 | none worth a line |

`ground_slam`, `hit_impact` and `pickup_glint`: their new sheets end early, see fault 5. Their first frames are stronger than before; the mark fell for what follows, as far as it can be seen.

## What is good now

- **No whiteout any more.** The explosion covered the whole near picture in its first frame and now a third of it; the burnt-out share fell from 11.3 % to 1.6 % (`magic_burst` 11.3 to 3.4, `hit_flash` 6 to 1, `blast_small` 7.3 to 0.9, `frost_burst` 4.8 to 0.5). The flash has spikes and a shape. `img/pair-explosion.jpg`.
- **Fire is one body of flame** with a core, not a comb in a halo: `fire` 5 to 8, `campfire` 6 to 8, `spirit_fire` 6.5 to 8, `wall_torch_fire` 5 to 7.5. `img/pair-fire.jpg`.
- **Water is water**: `waterfall` 4 to 7.5 (bands, mist at the foot, no glow by night), `water_splash` 3.5 to 6.5 (a crown that opens, rings, drops). `img/pair-waterfall.jpg`.
- **Loops begin filled**: rain, snow, leaves, petals, smoke, sandstorm stand in the first frame (first frame against fullest: 0 before, 0.7 to 0.95 now).
- **Pools of light shrank** for `electric_sparks`, `laser_hit`, `pickup_glint`, `plasma_orb`, `tesla_arcs`, `stardust_trail` (first-frame cover 18 to 58 % before, 0 to 16 % now).
- **Things open**: `portal`, `black_hole`, `shield_bubble` grow from a point instead of standing complete.
- In the stage game the explosion and the fire are well done by day and by moonlight, near and far (`img/stage-explosion-moonlit-near.jpg`).

## The five worst faults

### 1. Dust on the ground is still a ring of balls, and at play distance next to nothing

`landing_dust` 6, `ground_slam` 6.5, `footstep_dust` 7, `snow_step` 6, `dust_devil` 6.5.
Pictures: `img/pair-landing_dust.jpg`, `img/pair-ground_slam.jpg`, `img/film-ground_slam.jpg`, `img/film-landing_dust.jpg`, `img/stage-landing_dust-fair-near.jpg`, `img/game-third-land.jpg` (frames 2.1 to 2.4 s), `img/game-side-land.jpg` (frame 1.9 s: nothing).

What one sees: each sprite is a separate round puff; they fly out side by side and never join. In `start_third` a landing shows a few specks at the feet, in `start_side` nothing.

What should change:
- `library/effects/ground_slam.vfx`, `layer wall`: 72 sprites of `size 0.32..0.52` on a ring of radius 0.8 leave a gap between neighbours from the start. Make it one low wall: about 36 sprites of `size 0.8..1.2`, `soft 0.6`, peak alpha 0.35, `offset 0 0.12 0`, look of haze (`dust`) instead of `smoke`; over it 10 to 14 of the present lumps for the broken upper rim. The wall must be lower than it is wide: at 0.2 s about 0.5 m high and 4 m across.
- `library/effects/landing_dust.vfx`, `layer dust`: `burst 18`, `size 0.1..0.18` is 6 pixels a puff at 12 m. One flat sheet instead: `burst 8`, `size 0.4..0.6`, `grow 0:0.6 1:2.4`, alpha peak 0.4, `out 2.5..4`, and it should scale with the fall: a jump of one metre deserves half of it, a fall of four all of it.
- `footstep_dust` (`engine/vfx/presets.blood:582`) and `snow_step`: one wisp that leans backwards against the step, not a lump.

### 2. Water on land: the splash reads as glass, and vanishes on grass; the fountain got thinner

`water_splash` 6.5, `water_fountain` 5.5 (fell from 6.5), `rain` 6.5, `acid_splash` 7.
Pictures: `img/pair-water_splash.jpg`, `img/film-water_splash.jpg`, `img/stage-water_splash-fair-near.jpg`, `img/pair-water_fountain.jpg`, `img/pair-rain.jpg`, `img/stage-rain-moonlit-near.jpg`, and the splash in every style sheet (`img/style-*.jpg`, upper right).

What one sees: the crown is clear blades with hard dark rims, like broken glass; it takes 12 frames to reach its size, so there is no moment of impact; on grass, 8 m away, one hardly finds it. The fountain is a column of single hairs. Rain is even dashes, long white sticks near the camera even by moonlight, and nothing happens where it lands.

What should change:
- `engine/vfx/presets.blood:1699`, `layer crown`: `size 0.08..0.14`, alpha 0.62. Water in games is read by its white: make the crown thicker and paler (`size 0.2..0.3`, alpha 0.85, colour near `#eaf4ff`, a little glow so that it holds against dark grass) and let it start at half its full size in frame 1. `layer foam` (`:1685`) should be the brightest thing in the first three frames.
- `layer drops` (`:1733`): `size 0.013..0.034` is under a pixel at 12 m; 0.03 to 0.06.
- `library/effects/water_fountain.vfx`: the rewrite made it sparser. A column of 5 to 7 overlapping wide sprites that breaks into drops at the top, not threads.
- `rain` (`presets.blood:619`): three depths with different length and brightness; streaks near the camera no brighter than the sky behind them; the `hit` rings (`:644`) are not visible in any picture I have, by day or night.

### 3. A pool of light on the ground that is larger than the effect and outlives it

`hit_flash` 7, `muzzle_flash` 7.5, `sparks` 6.5, `level_up_beam` 7.5 (fell from 8), `candle_flame` 6.5, also `blast_small` in its first frame by night.
Pictures: `img/pair-hit_flash.jpg`, `img/web-4.jpg` (lower row), `img/wish-01.jpg`, `img/pair-level_up_beam.jpg`.

What one sees: a hit one metre above the floor throws a heart-shaped pool three times its own width on the floor in front of it; the pool is still there when the hit is gone. With `sparks` the pool lies beside the sparks.

What should change:
- `engine/vfx/presets.blood:791`, `layer lamp` of `hit_flash`: `reach 3`, `glow ×14`, `life 0.14` against a core of `life 0.09` and `size 0.45`. Reach no more than twice the effect (1.0), glow about ×5, life equal to the core's.
- `:536`, `layer lamp` of `sparks`: `offset 0 0.7 0`, `reach 1.9`, `life 0.7`. Put it where the sparks start (`offset 0 0.1 0`), `reach 1`, `life 0.25`.
- A rule worth a line in `vfx faults`: a `light` layer whose reach is more than twice the largest sprite, or whose life is longer than the brightest layer's, is a fault.
- `library/effects/level_up_beam.vfx`: the four changed lines made the floor light stronger; the pillar is still a blur. Take the light back and give the pillar a hard inner column.

### 4. `house_fire`: a flat cut-out flame beside good smoke, and no light

`house_fire` 7 (from 4). Pictures: `img/pair-house_fire.jpg`, `img/film-house_fire.jpg`.

What one sees: the smoke rolls and is lit; the flame under it is one flat shape with a hard edge and a row of teeth at its foot, and it hardly changes over 24 frames. By night the ground beside a burning house stays dark.

What should change, `engine/vfx/presets.blood:2400`:
- `layer body` (`:2405`, `size 0.72..0.95`) is too few, too large sprites. Five to seven of `size 0.45..0.7` with different rise speeds and `erode`, so that the outline changes every few frames.
- The foot: fade the lowest fifth in (alpha 0 at the base) or sink the emitter 0.2 m, so that no saw edge stands on the ground.
- There is no `light` layer at all. Add one as `fire` has (`:10`): warm, `reach` about 6, `flicker 0.5`.

### 5. Hits are still weak, and their makers cannot see how they end

`hit_impact` 6 (fell from 7), `critical_hit` 6.5, `magic_charge` 8 (unchanged: ends in a white flash and then nothing).
Pictures: `img/pair-hit_impact.jpg`, `img/pair-magic_charge.jpg`, `img/stage-hit_impact-fair-far.jpg`.

What one sees: `hit_impact` is now a bundle of white sticks and a small ring; the sticks are burnt out to white, there is no colour, no direction, and at 22 m it is 8 pixels. `critical_hit` likewise.

And the tool: `show` was shortened in `library/effects/ground_slam.vfx` (1.5 to 0.4 s), `hit_impact.vfx` (0.8 to 0.3) and `pickup_glint.vfx` (1.1 to 0.2). `vfx review` and the sheets stop there. For `ground_slam` the last picture is the fullest one (last frame against fullest: 1.00), so nobody, maker or judge, sees how the dust ends.

What should change:
- `show` at least as long as the longest `life` in the file; `vfx faults` should say so when it is shorter.
- `hit_impact.vfx`: sticks warm, not white (glow about ×4 of `#ffd890`), and thrown as a cone along `Place.dir` instead of a round bundle; a short puff of the struck stuff behind it.
- `magic_charge` (`presets.blood:908`): the release should throw the ribbons outward for 0.3 s, as the first verdict said.

## In real scenes

| Where | What one sees | Mark |
| --- | --- | --- |
| stage game, explosion, day and moonlight, 8 m and 22 m | flash with spikes, fireball, rolling smoke, debris, scorch; no whiteout | 9 |
| stage game, fire | reads everywhere, lights the grass | 8 |
| stage game, magic burst | clear shell, a little small at 22 m | 7.5 |
| stage game, hit_impact, sparks | 30 pixels near, 8 pixels far | 6 |
| stage game, rain | a local patch; long white sticks near the camera | 5.5 |
| stage game, water_splash, landing_dust | nearly invisible near, invisible far | 4 |
| `start_top`, sword strikes | the arc reads at once, slimes burst into green bits, a fan of sparks at the hit | 8 |
| `start_third`, landing after a jump | a few specks at the feet | 4 |
| `start_side`, landing | nothing to see | 3 |
| `start_click`, braziers | a bowl of glow without a flame shape at that distance | 6 |
| `start_first`, the torch in the hand | one smooth pale teardrop, nearly white, that keeps its shape: reads as a glass bulb, not a flame | 5 |
| `start_party`, running and dashing | no effect at all in nine pictures | none |
| `lakeside`, walking to the shore | no effect at all in nine pictures | none |

`start_party` and `lakeside` may simply play none on these keys; I did not read their code. Whether the torch of `start_first` is a `.vfx` or a model I did not check either; it is the weakest fire I saw.

## In five drawn styles

Before, every style showed the effect as a soft photo-real cloud or lost it. Now the effects are redrawn with the style: outlines, flat colour steps, hatching.

| Style | Explosion | Fire | Smoke | Magic burst | Hit, splash | Belongs |
| --- | --- | --- | --- | --- | --- | --- |
| `cel` | outlined, three flat colours, speed lines | small flat flame with outline | outlined rolls | outlined shell | tiny | 8 |
| `comic-ink` | the same, very good | the same | the same | the same | tiny | 8 |
| `woodcut` | cut shapes with hatching | **a black hatched column, no flame** | hatched black, good | outline | nearly nothing | 7 |
| `one-bit` | outlines, dithered smoke | **a black column, no flame** | solid black | outline | nearly nothing | 6.5 |
| `old-rpg` | as `cel`: smooth outlines, **not on the pixel grid** | as `cel` | as `cel` | as `cel` | tiny | 6 |

Pictures: `img/style-cel.jpg`, `style-comic-ink.jpg`, `style-woodcut.jpg`, `style-one-bit.jpg`, `style-old-rpg.jpg`; in each, from the left: explosion, fire, water splash above; hit, smoke column, magic burst below.

To change: in styles without colour a flame must be the light shape (paper-white with a contour), not the dark one; `old-rpg` should snap effects to its grid and step them at a few pictures a second; `water_splash` and `hit_impact` need a contour and a minimum size in every style.

## In a browser

`tools/test/webgl.mjs --played`, 1280x720, WebGPU against WebGL2 (`rows/web.log`):

| Moment | Pixels that differ | By eye |
| --- | --- | --- |
| fire, frame 90 | 82 | the same |
| explosion, frame 14 | 15565 (largest step 72) | the same; shadows of debris chips differ |
| explosion, frame 40 | passes | the same |
| water_splash, frame 14 | passes | the same |
| smoke_column, frame 180 | 1330 | the same |
| magic_burst, frame 10 | 8087 | the same |
| rain, frame 120 | 55753 | **thinner on WebGL2** |
| hit_flash, frame 5 | passes | the same |
| sparks, frame 20 | passes | the same |
| waterfall, frame 120 | 3013 (largest step 17) | the same |

Pictures: `img/web-1.jpg` to `web-4.jpg`, WebGPU left, WebGL2 right. Only rain looks different, and that is the known limit on particles there. The colour bands in these small pictures come from making them small; the originals step by at most 2 of 255.

## Thirteen wishes

`tools/bones vfx describe --say "…"`; full answers in `rows/wishes.log`.

| Wish | What came | Fits |
| --- | --- | --- |
| sparks when a sword hits stone | `sparks` | 7.5: right, with the pool of light of fault 3 |
| a healing spell | `healing_aura`, green now | 8 |
| a truck throws up dust on a dirt road | `dust_puff`, larger | 6.5: a good cloud in one place; nothing that trails behind a moving thing |
| a ghost fades away | put together: pale mist that rises and thins | 7 |
| blood splatter when the zombie is shot | put together: drops and a stain | 6.5: the drops are pale pink, the stain is right |
| a frog jumps into a pond | `water_splash` | 7: large for a frog |
| the fireball hits a castle wall | `explosion` | 6.5: on the ground, round; no wall, no stone |
| a treasure chest opens | **nothing**, with advice on what to say | honest, but a glow and glints were to be expected |
| a grenade goes off in mud | `explosion` plus spurt, stain, puff | 6: the mud cannot be told from the plain explosion |
| a torch on a dungeon wall | `fire` with a column of black smoke | 6.5: `wall_torch_fire` is in the library and would fit better |
| the boss lands | `ground_slam` | 7.5 |
| a cartoon explosion | `explosion` with more colour, fewer parts | 4: looks like the real one |
| the hero picks up a coin | `pickup_glint` | 8 |

Pictures: `img/wish-01.jpg` to `wish-13.jpg` (none for the chest). Before, 6 of 12 such sentences gave nothing; now one of 13.

## Before 0.9, and later

**Before 0.9** (each is a change of numbers in one file, no new machinery):
1. `show` back to the full life in `ground_slam`, `hit_impact`, `pickup_glint` (fault 5): otherwise the tools hide the end.
2. The dust wall of `ground_slam` and the sheet of `landing_dust` (fault 1): every third-person and side starter plays the landing.
3. The lamps of `hit_flash` and `sparks` (fault 3).
4. `water_fountain` and `hit_impact` back to at least what they were: they are the two that clearly got worse.
5. A `light` layer and a softer foot for `house_fire` (fault 4).
6. A flame that is light, not dark, in `woodcut` and `one-bit`.

**Can wait:** a thicker, whiter `water_splash` and rain with depth and landing rings; direction for hits; the ending of `magic_charge`; `old-rpg` on its grid; a real cartoon look for "cartoon"; a trail for moving dust; `wall_torch_fire` found by the word "torch"; the treasure chest; `lava_bubbles`, `candle_flame`, `blizzard`, `dust_devil`, `sandstorm`, `stardust_trail`, `critical_hit` (all 6.5).

## What I did not do

- Of seven shipped games played, two showed no effect on my keys, so five and the stage game are judged; `start_coop` was not played.
- Day and night in the shipped starters: each was seen only in its own light; day against moonlight was judged in the stage game.
- The tool's own fault list (`vfx faults`) over all 76 was not run.
- `rocket_trail` stands still in the studio, as before: its trail is not judged in motion.
- Sound, gamepad and camera of hits were not looked at again.
