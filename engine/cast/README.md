# cast

Finished characters from text recipes: bodies with faces that blink, hands with fingers, hair in locks, clothes with
thickness and hems, gear that is worn at its edges. No files are loaded: every surface is a function of (u, v), and
the skeleton is the one `anim` uses, so every move, gait and clip of `anim` works on them.

```blood
let hero = cast.Actor.new(mut batch, cast.make("ranger", cast.Options {})?)      // cast.names() lists them
let friend = cast.make("explorer", cast.Options { colours: [("main", red)], height: 1.3, without: ["scarf"], seed: 4 })?

// Each 60th of a second. `go` walks, runs and turns; `look` is a point in the world; the rest happens by itself.
hero.tick(cast.Act { go: anim.Move { forward: 1.4 }, look: .Some(there) }, 1.0 / 60.0) { x, z => ground(x, z) }
hero.play("wave", true)?        // any of anim.move_names(); true: chest and arms only, the legs go on walking
hero.stop()                     // ends a looping move
hero.walker.at, hero.walker.yaw // where it stands: set them to place it
hero.joint("hand_r")            // a joint in the world
hero.draw(mut batch, eye)       // between batch.clear() and batch.upload(); picks the level by distance
```

Built over several frames: `let job = cast.begin("ranger", …)?`, each frame `if job.step()? { let c = job.finish()? }`, and
`job.progress()` for a loading picture. `Actor.share(a)` makes a second one with the same models.

**Recipes.** `cast.recipe("ranger")` is the text: one part a line, `part key=value`. `cast.from_text(name, text, options)`
builds your own. `Options.extra` adds lines, `Options.without` leaves parts out, `cast.colours(name)` lists the colours to
change. `games/cast_view` takes pictures: `WHO=ranger AT=face|chest|hands|feet TURN=30 MOVE=wave LEVEL=0`;
`MOVE=stress` goes through hard poses, `WHO=adult|woman|child|stout|thin` shows bodies without clothes over them, and
`WHO=wayfarer,wayfarer AT=face EXTRA="-hair;hair cut=bun|beard"` tries lines.

`hero.repaint(mut batch, other)` dresses an actor in the colours of the same character made again, without new GPU memory.

| | triangles near / middle / far | made in |
| --- | --- | --- |
| ranger | 69,782 / 22,892 / 8,392 | 18 ms |
| explorer | 51,924 / 15,546 / 5,558 | 15 ms |
| knight | 82,756 / 26,992 / 10,068 | 20 ms |
| witch | 67,060 / 21,780 / 8,120 | 18 ms |
| robot | 19,124 / 6,610 / 2,786 | 6 ms |
| fox | 54,872 / 19,378 / 8,816 | 17 ms |
| giant | 50,536 / 16,962 / 8,532 | 17 ms |
| keeper | 60,492 / 18,396 / 6,752 | 16 ms |
| nora | 46,220 / 13,132 / 4,572 | 14 ms |
| tomas | 47,552 / 13,132 / 4,572 | 14 ms |

Measured natively with all three levels together, best of twelve runs; `step` cuts it into small pieces. Levels change at `hero.levels`, in heights of the character.

**Joints.** Every character has these, whatever its look; more hang below them for skirts, cloaks, hair and tails. `_l` stands for `_r` too.

| joint | parent | what it does |
| --- | --- | --- |
| `hips` `spine` `chest` `neck` `head` | in this order | the trunk |
| `clavicle_l` `arm_l` `fore_l` `hand_l` | `chest`, then in this order | the arm |
| `thigh_l` `shin_l` `foot_l` `toe_l` | `hips`, then in this order | the leg |
| `thumb_base_l` `thumb_l` `thumb_tip_l` | `hand_l`, then in this order | the thumb, from the wrist out |
| `index_l` `index_mid_l` `index_tip_l` | `hand_l`, … | the index finger; also `ring…`, `pinky…` |
| `fingers_l` `curl_l` `fingers_tip_l` | `hand_l`, … | the middle finger: its first two joints once moved all four |
| `arm_twist_l` `thigh_twist_l` | `arm_l`, `thigh_l` | top of the limb: swings with it, does not turn about its length |
| `fore_twist_l` | `fore_l` | the forearm at the wrist: turned as far as the hand |
| `jaw` `eye_l` `lid_l` `lid_fold_l` `lid_low_l` | `head` | jaw, eyeballs, upper lid, the skin that folds over it, lower lid |
| `brow_l` `brow_tail_l` `cheek_l` `nose_l` | `head` | inner and outer half of a brow, cheek, wing of the nose |
| `lip_up` `lip_high_l` `lip_l` | `head` | upper lip: middle, beside it, corner of the mouth |
| `lip_down` `lip_deep_l` `tongue` | `jaw` | lower lip: middle and beside it, the tongue |

Nobody poses the twist joints: `Rig.palette` works them out from the pose, so old moves need no change, and `Rig.place` says where one
is. Skin of a limb runs from one end to the other: `arm_twist` to `arm`, `fore` to `fore_twist`, `thigh_twist` to `thigh`; `Body.arm_bones`,
`leg_bones` and `trunk_bones` give the shares of any point. That makes 83 joints before clothes, 76 with `face joints=few`. A robot has 58: no twist joints,
lips or brows. An upper chest and a second neck joint are left out: bends spread well over the joints there are.

**Faces.** `cast.make("person:12", …)` is a believable stranger, always the same one for a number; `"person:12:woman age=70 tone=0.8"` narrows it down:
`woman`, `man`, `age=` in years from 4, `tone=` from 0 pale to 1 dark. `cast.person(12, "man")` gives the recipe without clothes. `nora` and `tomas` are two
finished by hand. The `face` line of a recipe, everything 1 unless told otherwise:

| words | what |
| --- | --- |
| `real=1` | eyes, iris and lids as large as in life; 0 (default) the larger ones of painted people. With it go `heads=7.3 crown=0.8` on the `body` line: `crown` is how much skull lies above the brows |
| `eye` `open` `slant` `iris` `lash` | size of the eyes, how far they stand open, outer corners raised, size of the iris, lashes (0.5) |
| `nose` `broad` `hump` | length and height of the nose, width of its wings, a bridge that bulges, below 0 hollow (0) |
| `mouth` `lip` `jaw` `chin` `cheeks` `wide` `brow` | width of the mouth, fullness of the lips, width of jaw, chin and cheekbones, weight of the brows |
| `age` `freckles` `stubble` `point` `odd` | 0 to 1.2 wrinkles and loose skin, freckles, stubble, pointed ears (all 0), how uneven the halves are |
| `joints=few` | leaves out the joints of nostrils, tongue and half the lips: seven less for whoever stands at the back |

Skin and eyes are shaded by `geo.Material.skin`: pores, blotches, stubble and freckles come from the shader and fade with distance; light goes on under
the skin at the edge of a shadow; the iris lies behind its cornea. `cast.Act { face: anim.Face.named("happy+brow_up:0.4") ?? … }` sets an expression, `actor.play`
brings the face of its move, and blinks, glances and lids that follow the gaze come by themselves. For other rigs see `anim.FaceRig`.

Look at faces before you trust them. This writes one picture, a row for each of `WHO`, a column for each view:
`SHEET=build/faces.png WHO=nora,person:3 VIEWS=quarter,profile,below+shade,front+laugh,mouth+say:o BONES_SIZE=600x600 build/cast_view`.
`VIEWS=looks`, `moods` and `talk` are ready lists; `games/cast_view/sheet.blood` names all words.

**Hands** take one word in a move, `hand_r fist` (also `relaxed`, `point`, `spread`, `grasp`, `thumb_up`; `grip 0.6` is anything between
open and closed), or `anim.shape_hand(rig, mut pose, side, anim.Hand { close: 0.7 })` before `finish`.

**Sockets** are places with fixed names for gear, on top of what is worn there. `hero.joint("grip_r")` gives one in the world, `Cast.sockets` all:
`grip_l` `grip_r` (+Y out of the fist on the thumb's side, where a blade goes; -Z the way it punches), `on_hip_l` `on_hip_r` `on_back` `on_chest`
`on_head` `on_shoulder_l` `on_shoulder_r` `on_thigh_l` `on_thigh_r` (+Y up, -Z away from the body).

**Proportions**, on the `body` line: `height`, `heads` (how many heads tall, 7 to 7.5 for adults, instead of `head`), `legs`, `chest`, `shoulders`, `waist`,
`hips`, `limbs`, `belly`, `hands`, `feet`, `neck`, `bust`, `baby`.

**Low-poly people.** The line `look facet` in a recipe builds body, face, hair, hands, clothes and boots from few large planes, on the
same skeleton and with the same moves. `wayfarer` and `wanderer` are such people without gear, to start from.
`hair` then reads a cut: `hair cut=crop|swept|parted|long|ponytail|braid|bun|curls|shaved color= tip= volume= length= parting= front= temple= side= nape=`.
`beard full=0.008 length=0.02 droop=0.012 moustache=no jaw=no cheeks=no` lies on the jaw and moves with it. `face anger=1` draws the brows down, below 0 lifts
them; `face smile=0.6` lifts the corners of the mouth.

To make gear or a haircut in this look, write a function on `Sculpt` with these pieces (`facet.blood`, `facet_hair.blood`):

| call | makes |
| --- | --- |
| `body.form(.Trunk, 0, level)`, also `.Neck`, `.Arm`, `.Leg` with side 0 or 1 | the planes of a part, on which everything lies: angle 0 in front, rising to the right; a place along it |
| `s.wrap(mat, form, [(place, ease), …], thick, c0, c1)` | a ring round a limb or the trunk: sleeve, belt, cuff, bracer |
| `s.shell(mat, form, angles, [(place, ease), …], thick, c0, c1)` | a piece of a ring: vest, half a bracer, breastplate; `form.arc(a0, a1)` gives the angles |
| `s.plate(mat, form, angle, place, outline, ease, thick, crown, c)` | a flat outline on one point: badge, knee cap, shoulder plate |
| `s.sling(mat, form, [(angle, place), …], wide, ease, thick, c)` | a strap over the form |
| `s.buckle(form, …)`, `s.stud(form, …)` | a frame with its tongue, a rivet |
| `s.solid(mat, rings)`, `s.strip(…)`, `s.wedge(…)` | free in space: a closed body through rings, a flat band, a ridged lock that ends in a point |
| `form.spot(angle, place, ease)`, `spot.pt(across, along, out, c)` | a point of the body as a small table to build on |
| `s.hair_cap`, `s.hair_comb`, `s.lock` | the ground of a haircut, hair combed to one place, a broad lock through (degrees, height 0..1, lift) |

`ease` is the distance from the skin in metres: shirt 0.010, belt 0.022, armour 0.030 and more. All surfaces are shaded flat at the end.

**Cloth.** Cloaks and the skirts of tunics, robes, vests and coats are grids of joints (`cloak_{column}_{row}`,
`skirt_{column}_{row}`) that hang, trail in the wind of walking, and then open until they are clear of legs, trunk, arms, sword
and pack. `drape_tests.blood` skins cloth and body through every way of walking and every move, and measures the deepest crossing:

| mm, on foot / any move | joints swinging on springs | now |
| --- | --- | --- |
| ranger's cloak, tunic | 16 / 88, 6 / 31 | 4 / 3, 0 / 9 |
| knight's cloak, tunic | 21 / 86, 27 / 52 | 4 / 7, 0 / 24 |
| witch's cloak, robe | 13 / 21, 33 / 33 | 3 / 3, 0 / 0 |
| keeper's coat, explorer's coat, fox's vest | 20 / 42, 22 / 22, 2 / 19 | 0 / 7, 0 / 2, 0 / 3 |
| giant's kilt | 136 / 139 | 56 / 121 |

A whole tick takes 47 µs for the ranger, 66 µs for the knight and 74 µs for the witch (native, best of three runs).

**Limits.** A thigh drawn up to the chest, as in getting up, still goes 12 cm into the giant's kilt under the belt, and in a sprint his hand dips into it. Cloth does not meet the ground, other characters or itself. Hair swings on springs
and may pass through cloth. Colours are per vertex, so patterns finer than the mesh are not possible.

Parts: body face hair hands torso arms legs feet; ears braids fur tail horns; shirt tunic vest coat robe cloak scarf cowl
trousers boots gloves; belt strap pouch pack flask lantern hat sword; helmet cuirass pauldrons plates; robot.

Source: S. Worley, "A Cellular Texture Basis Function" (1996), for the grain of leather and horn.
