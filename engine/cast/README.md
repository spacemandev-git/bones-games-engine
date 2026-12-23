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
builds your own. `Options.without` leaves parts of it out, `Options.extra` adds lines: both together put your own part in the place of one, `cast.colours(name)` lists the colours to
change. `games/cast_view` takes pictures: `WHO=ranger AT=face|chest|hands|feet TURN=30 MOVE=wave LEVEL=0`;
`MOVE=stress` goes through hard poses, `WHO=adult|woman|child|stout|thin` shows bodies without clothes over them, and
`WHO=wayfarer,wayfarer AT=face EXTRA="-hair;hair cut=bun|beard"` tries lines.

**Hair.** `hair cut=NAME`: `curtain` (parted in the middle, ears free), `side` (side parting), `crop` (short, rough top), `chin` (one edge at the
chin), `layers` (to the shoulders), `back` (combed back) or `plain`. Every number of a cut can be changed, and so makes a new one:

| | |
| --- | --- |
| `long` `full` `flick` | length, volume, how far tips stand off, in metres for a head of 0.26 |
| `front` `sides` `back` | heights of the hairline over the jaw, `fringe`: the lowest hair over the brows |
| `part` `sweep` `open` | the parting as an angle from the middle of the forehead, how clear it is (0 none, 1), how far aside hair is drawn from the face |
| `over` `short` `layers` | 0 frees the ears, 1 covers them; what is left of length and volume at the sides; 0 cuts all to one edge |
| `rough` `curl` `wisps` | tips that stand every way, waves, loose hairs |
| `wide` `locks` `seed` | half the width of a lock, how many (120), another throw of the same cut |

It is a cap that covers the whole scalp, broad locks in three rows, and narrow ones over them, all cut out of one computed
picture of hairs (no file); the nearest level has 320 narrow ones and 120 single hairs, about 9,000 to 14,000 triangles, the farthest 480. Hats and helmets press it flat. Fur (`fur on=beard|mane|brow|cheeks|trunk|arms|legs`) and plumes are bands of the same picture; `Root.long` shortens a tuft of your own `tufts`.

`hero.repaint(mut batch, other)` dresses an actor in the colours of the same character made again, without new GPU memory.

| | triangles near / middle / far | made in |
| --- | --- | --- |
| ranger | 60,932 / 23,850 / 8,950 | 24 ms |
| explorer | 43,102 / 16,516 / 6,144 | 17 ms |
| knight | 72,110 / 27,950 / 10,474 | 27 ms |
| witch | 57,922 / 22,674 / 8,662 | 27 ms |
| robot | 19,832 / 7,110 / 2,612 | 14 ms |
| fox | 48,068 / 20,560 / 9,422 | 25 ms |
| giant | 40,354 / 17,904 / 9,026 | 25 ms |
| keeper | 49,806 / 19,198 / 7,326 | 22 ms |

Measured natively with all three levels together; `step` cuts it into small pieces. Levels change at `hero.levels`, in heights of the character.

**People in words.** A recipe that begins with `look facet`, `look painted` or `look real` describes a person, and the engine adds what every
person has: a head, hands, and skin wherever no garment lies.

```
look real
body age=34 sex=female build=athletic height=1.72
hair bob color=chestnut
wear tshirt color=white
wear jacket color=forest
wear jeans
wear trainers
gear staff at=grip_r
pose relaxed
mood happy
```

Lines lie over each other in the order they are written: jeans before boots go into them, after boots over them. Words set numbers, and a number
you write yourself wins: `body build=strong legs=1.05`. `seed 12 style=city` fills in a believable person by chance; `cast.random(n, look, style)`
gives its text. Colours are `#a0522d`, a plain word such as `navy`, or a name of your own from the `colours` line, each with `*0.7` for darker.
`cast.words()` is the whole language as a table, `cast.ready("cut" | "beard" | "garment" | "gear" | "pose")` the ready things, `cast.sockets()` the
places for gear. A slip is answered with its line, what is allowed and the nearest word: `line 3, "hair bobb": no cut called "bobb"; did you mean "bob"?`

**Of your own.** Three ways, all without a change in the engine:

| what | how |
| --- | --- |
| a cut, garment, thing or pose made of existing parts | `Options { own: [cast.Ready { kind: "garment", name: "kilt", lines: "tunic top=1.0 sleeves=0 color=@color:main low=0.6" }] }`, then `wear kilt color=rust` |
| a mesh | `Options { meshes: [("lamp", mesh)] }`, then the line `mesh lamp at=grip_l size=0.3` |
| a part drawn by a function, or an engine part replaced | `cast.build_with(name, text, Options { words: [cast.Word { … }] }) { j, s, l => my_part(mut j, mut s, l)? }` |

The function gets every line and answers true for those it has drawn: `s` takes surfaces, `j.color`, `l.num`, `j.socket`, `j.joint`, `j.spring`, `j.clasp`
help. A look inside the engine has the same function in `looks.blood` (`Job.facet_part`, `painted_part`, `real_part`), and what it does not draw the common
builder does. In the game, `actor.joint("grip_r")` is the place in the world.

**What dangles.** Scarf ends, belt ends, pouches and flasks are chains of joints with weight (`dangle.blood`): they trail in the air, lie on
the body and the skirt below them, and come to rest. A new one is `j.dangle(name, slot, pins, path, Swing { … })` in `Job.plan` and
`chain_bones(…)` where its surface is made; it knows joints only, so it serves every look. Arms keep clear of trunk, thighs and pouches (`clear_arms`).

**What comes through.** `Probe` skins any model whose parts are closed surfaces and measures how deep they cross, and which faces lie in one
plane and flicker: `let p = Probe.of(c, 1)`, then `p.look(c.models[1], actor.skin, "run")` or `p.tour(…)` for every way of going and every move,
then `p.worst()`. `Probe.new(model, joint names, surfaces, rules)` takes parts and rules of your own. All of it without a picture:
`BONES_HEADLESS=1 BONES_DRAW=0 POKES=1 WHO=ranger build/cast_view`, two to ten seconds a character. `POKES=run,sit` looks at some moves only.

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
| `jaw` `lip_up` `lip_l` `brow_l` `eye_l` `lid_l` | `head` | the face |

Nobody poses the twist joints: `Rig.palette` works them out from the pose, so old moves need no change, and `Rig.place` says where one
is. Skin of a limb runs from one end to the other: `arm_twist` to `arm`, `fore` to `fore_twist`, `thigh_twist` to `thigh`; `Body.arm_bones`,
`leg_bones` and `trunk_bones` give the shares of any point. That makes 67 joints instead of 37 before clothes. A robot has 58: no twist joints,
lips or brows. An upper chest and a second neck joint are left out: bends spread well over the joints there are.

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

Sources: S. Worley, "A Cellular Texture Basis Function" (1996), for the grain of leather and horn; J. Kajiya and T. Kay, "Rendering Fur with Three
Dimensional Textures" (1989), and S. Marschner et al., "Light Scattering from Human Hair Fibers" (2003), for the light on hair.
