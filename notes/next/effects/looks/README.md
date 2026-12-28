# The looks after the critic: old beside new

Branch `v09/fx-looks`. In each picture an effect has two rows: above as it was in `join/0.9`, below as it is now. Six moments near by in the light of the effect's own stage, then one moment by day and by night at play distance (12 m or more). Marks are my own, on the critic's scale of 10, with his mark before. Nobody else has looked yet.

| picture | effects, mark before -> after |
| --- | --- |
| [blasts](blasts.jpg) | `explosion` 8 -> 8.5, `magic_burst` 7 -> 8, `blast_small` 6 -> 8, `meteor_impact` 8 -> 8, `lightning` 8 -> 8.5, `frost_burst` 5 -> 7.5, `teleport_flash` 7 -> 7.5 |
| [fire](fire.jpg) | `fire` 5 -> 8, `campfire` 6 -> 7.5, `house_fire` 4 -> 7.5, `wall_torch_fire` 4 -> 7.5, `candle_flame` 6 -> 8, `spirit_fire` 6 -> 8, `fire_ring` 6 -> 7.5 |
| [light](light.jpg) | `sparks` 6 -> 7.5, `laser_hit` 5 -> 7, `electric_sparks` 6 -> 7, `plasma_orb` 6 -> 8, `stardust_trail` 5 -> 6.5, `sword_slash` 8 -> 8.5, `muzzle_flash` 7 -> 8, `jet_exhaust` 7 -> 7.5, `gold_burst` 7 -> 7.5, `tesla_arcs` 7 -> 7.5, `black_hole` 8 -> 8.5 |
| [water](water.jpg) | `water_splash` 3 -> 8, `waterfall` 4 -> 7.5, `water_fountain` 4 -> 7, `acid_splash` 6 -> 7.5, `waterfall_mist` 6 -> 7, `rain` 5 -> 7 |
| [dust](dust.jpg) | `shockwave` 6 -> 7.5, `sandstorm` 4 -> 7, `dust_devil` 5 -> 7, `dust_puff` 7 -> 8, `dust_billow` 7 -> 7.5, `stone_shatter` 7 -> 7, `slime_burst` 6 -> 7, `glass_shards` 4 -> 7, `glass_shatter` 5 -> 7, `blizzard` 5 -> 7 |
| [small](small.jpg) | `footstep_dust` 6 -> 7.5, `snow_step` 5 -> 7, `wood_chips` 5 -> 6.5, `splinters` 6 -> 7, `rising_bubbles` 6 -> 7, `leaves` 6 -> 7, `autumn_leaf_fall` 6 -> 7, `cherry_petals` 6 -> 7, `snow` 6 -> 7 |
| [rest](rest.jpg) | `smoke_column` 8 -> 8, `chimney_smoke` 8 -> 8.5, `poison_cloud` 6 -> 7, `lava_bubbles` 5 -> 7, `shield_bubble` 6 -> 7.5, `healing_aura` 7 -> 8, `fire_slash` 8 -> 8, `rocket_trail` 7 -> 7, `ember_drift` 6 -> 7, `confetti_burst` 7 -> 7.5, `fireflies` 8 -> 8, `portal` only opens |

`bones vfx faults` over all 76 at the end complains about three: `candle_flame` (see below) and `hit_flash`, `pickup_glint` (their lamps are the work of `v09/fx-hit`).

## Still weak
- `candle_flame` is 3 pixels wide from 12 m, for it has the size of a real candle: a game that shows it from there needs it larger.
- `meteor_impact`: head and tail are in the picture for four frames only, for it falls 72 m a second.
- `sandstorm`, `blizzard`: one mass, but thinner than a real wall of sand or snow. More sprites cost more than before.
- `leaves`, `autumn_leaf_fall`: now and then one passes right before the camera and fills a tenth of the picture, as before.
- `snow` at dusk: flakes stand dark before the bright sky. That is right for the light, but does not look like snow.

## Cost
Graphics card in ms at 1920x1080, twelve at once, SpaceSpark, under the lock, other programs running; median of three, old and new text by turns in the same build.

| effect | old | new |
| --- | --- | --- |
| rain | 2.85 | 2.84 |
| waterfall | 3.37 | 3.51 |
| water_fountain | 1.73 | 1.69 |
| acid_splash | 1.83 | 1.70 |
| shockwave | 2.31 | 2.28 |
| sandstorm | 3.09 | 3.00 |
| blizzard | 2.28 | 2.32 |
| dust_devil | 1.91 | 1.90 |
| poison_cloud | 1.83 | 1.87 |
| house_fire | 1.98 | 2.04 (a little more in every round) |
| footstep_dust | 1.31 | 1.33 |
| snow_step | 1.29 | 1.25 |
| glass_shards | 1.50 | 1.44 |
| wall_torch_fire | 1.76 | 1.36 |

## Second round
[round-2](round-2.jpg): for each effect the old one above, the new one below, in the stage game: four moments by day and two by night from 7 m, two by day from 20 m. `hit:` is a word of `k.hit`, which games use for blows; `one-bit:` is that style. `VFX_HIT` and `VFX_FAR` of `games/vfx_stage` show the same.
Old rows of `hit:` come from the program as it was, which chose other moments; those of `one-bit:` and `woodcut:` have the old style and the old effect.

My own marks, before and after. They are the maker's, not a judge's:

| effect | before | after | still weak |
| --- | --- | --- | --- |
| hit_impact, `k.hit` light, heavy | 6 | 7.5 | at 20 m it is a spark of a dozen pixels |
| landing_dust, `k.hit("land")` | 6 (in games 4) | 7.5 | the same size after a hop as after a fall |
| ground_slam, `k.hit("slam")` | 6.5 | 8 | hides who stands in it for half a second |
| sparks | 6.5 | 7 | the first tenth of a second is one point |
| stardust_trail | 6.5 | 7.5 | |
| candle_flame | 6.5 | 6.5 | as large as a real candle: three pixels from 12 m |
| critical_hit | 6.5 | 7 | the blade is most of it |
| sandstorm | 6.5 | 7.5 | |
| dust_devil | 6.5 | 7 | little to see by night |
| hit_flash, muzzle_flash | 7, 7.5 | 8, 7.5 | |
| magic_charge | 8 | 8.5 | its new end, from 2.2 s on, is not on the sheet, whose moments miss it |
| level_up_beam | 7.5 | 8 | |
| house_fire | 7 | 8 | |
| fire in one-bit, woodcut | 5 | 7 | small flames from 20 m are a few pixels; `house_fire` is busier there than the old one, whose large flat flames suited a woodcut |
| torch of start_first | 5 | 8 | on quick turns it follows a sixtieth of a second late |

Cost as above, but two to three rounds, on a busy machine: hit_impact 1.09 to 1.11, landing_dust 1.10 to 1.20, ground_slam 1.97 to 1.94, sparks 1.19 to 1.20, stardust_trail 1.07 to 1.14, sandstorm 2.15 to 2.32, dust_devil 1.56 to 1.70, candle_flame 1.10 to 1.10, critical_hit 1.15 to 1.16, hit_flash 1.06 to 1.12, muzzle_flash 1.13 to 1.12, level_up_beam 1.40 to 1.38, house_fire 1.65 to 1.77, magic_charge 1.38 to 1.41.
Water, rain, snow and lava were left to `v09/fx-water`.
