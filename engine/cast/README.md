# cast

*The code is in two packages: [figure](../figure/README.md) has all that needs no graphics card, `cast` puts it there. A game depends on `cast`, and all names begin with `cast.`*

New here? [docs/CHARACTERS.md](../../docs/CHARACTERS.md) goes from the first figure to a finished hero; [every word](../../docs/CHARACTER_WORDS.md) of a recipe.

Finished characters from text recipes: bodies with faces that blink, hands with fingers, hair in fine strands, clothes with
thickness and hems, gear that is worn at its edges. No files are loaded: every surface is a function of (u, v), and
the skeleton is the one `anim` uses, so every move, gait and clip of `anim` works on them.

```blood
let hero = cast.Actor.new(mut batch, cast.make("ranger", cast.Options {})?)      // cast.names() lists them
let friend = cast.make("explorer", cast.Options { colours: [("main", red)], height: 1.3, without: ["scarf"], seed: 4 })?

// Each 60th of a second. `go` walks, runs and turns; `look` is a point in the world; the rest happens by itself.
hero.tick(cast.Act { go: anim.Move { forward: 1.4 }, look: .Some(there) }, 1.0 / 60.0) { x, z => ground(x, z) }
hero.play("wave", true)?        // any of anim.move_names(); true: chest and arms only, the legs go on walking
hero.play("carry", true)?       // arms that hold a crate, for as long as it walks; "push", "crawl" and "ride" are for the whole body (false)
hero.stop()                     // ends a looping move, and lets the fallen stand
hero.play("death", false)?      // stays down; play("get_up_back", false) starts from the ground
hero.hold("NAME", cast.Zone.ArmR, 0.9)?   // a pose for one part of the body, until hero.release(cast.Zone.ArmR)
hero.walker.at, hero.walker.yaw // where it stands: set them to place it
hero.joint("hand_r")            // a joint in the world
hero.both = .Some(cast.BothHands { … })   // something long in both hands, whoever it is; `hero.lead(path)` takes it along while a move lasts
hero.moves()                    // every move to be seen just now and how far it is, for a sound or a spark at the right moment
hero.tint("coat", red)?         // one material of this one alone; all share one model
hero.draw(mut batch, eye)       // between batch.clear() and batch.upload(); picks the level by distance
```

Built over several frames: `let job = cast.begin("ranger", …)?`, each frame `if job.step()? { let c = job.finish()? }`, and
`job.progress()` for a loading picture. `Actor.share(a)` makes a second one with the same models.

**Townspeople.** One number is a whole person: age, build, height, skin, hair or hat, clothes of a trade, a tool or a bag, colours that
go together. The same number is the same person on every machine, and neighbouring numbers are dealt from shuffled decks: 24 in a row
differ in trade, build and colours.

```blood
let c = cast.folk(7)?                       // anybody; cast.make("folk-7", …) and `npc who=folk-7` in a scene file are the same
let b = cast.folk_of("baker", 7)?           // or "baker-7"; cast.TRADES lists all: baker smith farmer fisher trader guard child herder …
let p = cast.townsperson(7)                      // who that is: trade, age, woman, build, height, recipe
let text = cast.townsfolk(7)                // the recipe, to change lines of it and give it to from_text

let street = cast.Throng {}                 // many of them, who walk along lines, stand and talk
street.fill(mut batch, lines, 4.0, 60, 0)?  // sixty along these lines (Vec<Vec<math.Vec3>>), on streets 4 m wide, from number 0 on
street.stand(mut batch, "baker-3", stall, yaw)?
street.talk(mut batch, ["trader-1", "farmer-2"], place)?    // two to five, who take turns
street.lean(mut batch, town.nooks(), 6, 100)?               // six with their backs to walls beside front doors
street.tick(eye, dt) { x, z => ground(x, z) }
street.draw(mut batch, eye)
```

`cast.make_once(name, options)` is `cast.make` for games that call it themselves: in browsers the same person is not made again on the next visit ([how](../kept/README.md#the-next-visit)). `kit` and `stage` use it already. It needs `plat.Plat`.

Who stands does it in a way of their own: `actor.stance("crossed")` keeps one of `cast.STANCES` (`hip` `crossed` `behind` `chin` `belt` `listen`
`stoop`, and `lean` and `prop` with a wall `cast.BACK` metres behind) until another one or `release(cast.Zone.All)`; `actor.gesture("point")` talks with
the hands over it (`tell` `point` `count` `shrug` `laugh` `size`) until `stop()`. A hand that carries something keeps it.

A person has at most 9,000 triangles near, 1,500 from five body heights away and 400 from thirteen, one draw each at the far levels, and 32
to 35 joints (`body bones=few`: no twist joints, one row of fingers). What tells people apart survives the far levels: outline, hat, apron,
what they carry and three or four groups of colour. Look at some with `tools/bones character random 12 --style folk`, and at one far away with `--view front:2`.

Lines for clothes of your own with `look facet`: `bodice` `sleeves long=0.5` `waistcoat open=0.4` `skirt low=0.2 gap=0.4` `pinafore bib=yes`
`surcoat badge=…` `sash` `shawl low=1.2 point=0.1` or `shawl gap=0.4`, a cape that is open below the brooch, `headwear kind=cook|straw|felt|flatcap|beanie|kerchief|hood|kettle|wreath`,
`bag kind=satchel|sack|basket|wood`, `tool kind=hammer|spear|basket|tray|book|… hand=r` (the arm holds it by itself), `hold hand=l way=hip`,
`stoop by=20`.

**Recipes.** `cast.recipe("ranger")` is the text: one part a line, `part key=value`. `cast.from_text(name, text, options)`
builds your own. `Options.without` leaves parts of it out, `Options.extra` adds lines: both together put your own part in the place of one, `cast.colours(name)` lists the colours to
change. `tools/bones character sheet ranger --view face,chest,hands,feet` takes pictures, `film ranger --move wave` a move.

**One surface.** Sleeves, bare arms and bare legs grow out of the trunk, fingers and thumb out of the palm. Skin changes joints over a long way inside a bend
and a short one outside, and the collar bone rises with the arm. `cast.folds(c, level)` lists what still folds sharper than a right angle in the
poses of `cast.STRESS`: joint, part, pose and millimetres of edge. Programs that skin a character themselves have to honour `geo.Mesh.firm` and `loose`.

**Hair.** `hair cut=NAME`: `plain`, `curtain` (parted in the middle, ears free), `side`, `crop` (short, rough top), `bowl`, `chin` or `bob` (one edge at
the chin), `layers`, `waves` and `long` (to the shoulders), `back` or `swept` (combed back), `quiff`, `tousled`, `curls` (ringlets), `coils` (tight coils),
`buzz`, `shaved`, and tied: `ponytail`, `bun`, `braid`, `braids`. The part `braids` hangs two braids under a hat. Every number of a cut can be changed, and so makes a new one:

| | |
| --- | --- |
| `long` `full` `flick` | length (0 to 0.8), volume and how far tips stand off (0 to 0.1), in metres for a head of 0.26 |
| `front` `sides` `back` | heights of the hairline over the jaw, `fringe`: the lowest hair over the brows |
| `part` `sweep` `open` | the parting as an angle from the middle of the forehead, how clear it is (below 0.35 none, hair falls from the crown; 1), how far aside hair is drawn from the face |
| `over` `short` `layers` | 0 frees the ears, 1 covers them; what is left of length and volume at the sides; 0 cuts all to one edge |
| `rough` `curl` `wisps` | tips that stand every way, waves, loose hairs |
| `ring` `puff` | how wide a ringlet is (0.0062; 0 none), how deep tight coils stand (0.044; 0 none) |
| `tied` `tie` | height of the knot over the jaw, colour of what ties it |
| `wide` `locks` `seed` | half the width of a lock, how many (120, at most 600), another throw of the same cut |

It is a cap that covers the whole scalp, broad locks in three rows, and narrow ones over them, all cut out of one computed
picture of hairs (no file); the nearest level has 320 narrow ones (200 where the hair covers the ears) and 90 single hairs, about 7,000 to 14,000 triangles, the farthest 500. Hats and helmets press it flat, and skin takes its colour under it.
It follows the shape of every head, painted ones too. A beard (`fur on=beard`) is combed ground from the cheeks to a point under the chin with narrow locks on it, single hairs where it thins out, a moustache and a tint on the skin; under `long=0.012` it is stubble; the broader the locks (`wide`), the wilder. It goes with the jaw, the moustache with the upper lip. Hair takes a sixth of the time in which a person is built.
Tails, braids and hair longer than 0.15 swing on joints (`pony1..3`, `braid_l1..3`, `braid_r1..3`, `hair_l1..2`, `hair_r1..2`, `hair_b1..2`) and are kept off chest and arms.
Fur (`fur on=beard|mane|brow|cheeks|trunk|arms|legs`) and plumes are bands of the same picture; `Root.long` shortens a tuft of your own `tufts`.

**`look painted`.** A line of its own in the recipe: smooth, strong shapes in materials that look painted by hand, without a picture file.
`courier`, `falconer` and `ferryman` are three to start from. Body, hands and trousers are modelled in clay without a seam, cloth is cut to an outline with a
thick edge, and light and shade are partly painted into the colours. Its own words, each with good defaults:

| | |
| --- | --- |
| `hands` `skin low=1.22` | five clay fingers; bare skin of trunk and arms from that height up (what clothes hide need not be there) |
| `hair style=swept` | `swept` `back` `bun` `crop` `quiff` `curls` `bob`: a few big locks. `locks` `long` `wide` `full` `flick` `sweep` (-1, 1), hairline `front` `sides` `back`, `seed` |
| `beard long=0.06` | follows the jaw, leaves the mouth free |
| `tunic` `bodice from=1.1` | without sleeves. `neck` `vee` `cap` `hem` `loose` (folds) `blouse` (how far it hangs over the belt) `ease` `seed`; a tunic also has a skirt to `low`, with `slits` (0 to 3), `gap` `folds` `depth` `flare` |
| `trousers` `boots` | gathered below the knee: `full` `low` `top`; `top` `cuff` `trim` `wrap=1` (bands wound round) |
| `wraps on=both` `scarf` `sash` | `from` `to` `turns` `second` `thick`; `size` `drop`; `at` `wide` `side`, with a loose end that swings |
| `belt` `pouch` | `at` `wide` `ease` `tilt` `buckle` (its angle); two belts are two lines |
| `ring on=l at=0.13` `necklace` `targe on=l` `dagger side=-1.3` | jewellery, a small shield, a dagger in its sheath |

Words without a painted shape (`cloak`, `fur`, `pack` …) are the usual ones.
The clay is skinned with surface nets (S. Gibson, 1998) and evened out after G. Taubin (1995).

`hero.repaint(mut batch, other)` dresses an actor in the colours of the same character made again, without new GPU memory.

| | triangles near / middle / far | made in |
| --- | --- | --- |
| ranger | 67,918 / 18,140 / 7,016 | 30 ms |
| explorer | 56,040 / 13,648 / 4,850 | 22 ms |
| knight | 80,114 / 21,228 / 8,138 | 27 ms |
| witch | 74,822 / 18,552 / 6,870 | 29 ms |
| robot | 19,948 / 6,322 / 2,506 | 8 ms |
| fox | 64,362 / 16,238 / 6,972 | 25 ms |
| giant | 65,070 / 14,252 / 6,260 | 25 ms |
| keeper | 59,692 / 13,926 / 5,036 | 26 ms |
| nora | 49,164 / 11,160 / 3,860 | 20 ms |
| tomas | 50,578 / 11,372 / 3,940 | 21 ms |
| courier | 49,740 / 19,080 / 9,126 | 47 ms |
| falconer | 45,918 / 17,594 / 8,754 | 46 ms |
| ferryman | 48,662 / 18,308 / 8,954 | 50 ms |

Measured natively with all three levels together, best of five runs with some other work on the machine, so rather too high (`curls` and `coils` take 5 ms more); `step` cuts it into small pieces. Levels change at `hero.levels`, in heights of the character.
A face that fills a picture of 1920x1080 takes 2.5 to 4 ms of the GPU, floor, shadows and finish of the picture included; the robot, who has
no skin or hair, 2.1 ms. That is the quickest frame, on the same machine; moving a character takes 0.05 to 0.12 ms a tick, the robot 0.03 ms.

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
gives its text. With `look real` lips take their colour from the skin unless `colours lips=` names one. Colours are `#a0522d`, a plain word such as `navy`, or a name of your own from the `colours` line, each with `*0.7` for darker.
`cast.words()` is the whole language as a table, `cast.ready("cut" | "beard" | "garment" | "gear" | "pose")` the ready things, `cast.sockets()` the
places for gear. A slip is answered with its line, what is allowed and the nearest word: `line 3, "hair bobb": no cut called "bobb"; did you mean "bob"?`

**How clothes are made up.** `shirt`, `coat`, `vest` and `robe` (and `tunic` in `real`) take, in looks `painted` and `real`:

| key | |
| --- | --- |
| `hang=0..1` | 1 falls straight from the chest with a few soft folds, 0 follows the waist as a belted tunic does |
| `collar=crew` `collar` `stand` `lapels` | knitted ring, folded shirt collar, upright collar, open coat front |
| `front=buttons` `zip`, `metal=silver` | a placket with buttons, or a zip; on open coats along both edges |
| `pockets=chest` `hips` `both` `pouch` | sewn on; `pouch` is the one across the belly of a hoodie |
| `rib=0.05` | knitted bands that draw in hem and wrists |
| `tuck=yes` | into the trousers |

`none` takes a collar, a closing or pockets off a ready garment. In `real`, `trousers leg=0.02 band=yes` fall straight over a low shoe and have a waistband, and `boots laces=5 sole=white thick=0.012` are trainers. Shoulders slope up to the
neck there; `body slope=0` levels them, as `cuirass` and `pauldrons` do by themselves. Everyday garments (`tshirt`, `hoodie`, `jacket`, `coat`, `jeans`, `trainers` …) are made of these keys.

**From a sentence.** `cast.described(text, look, seed)` writes the recipe for you, of a person or of an animal:

```blood
let t = cast.described("old blacksmith with a grey beard and a limp", "facet", 7)
let him = cast.build("smith", t.recipe, cast.Options {})?        // t.animal: then cast.creature_from
```

It knows some 1,600 words: 38 trades, thirteen peoples and beings (elf, dwarf, orc, goblin, giant, golem, robot, spirit, "frog man" …), 83 animals and creatures (`cast.animal_kinds()`), ages, builds, moods, clothes, hats by
their kind (brimmed, peaked, pointed, knitted, straw, top hat, turban, helmet …), colours, hair, scars, things to hold. Only who has a trade, or is said to hold something, holds something.
Colours belong to the noun beside them ("a red hat and blue boots"), `no`, `without` and `very` count, mistyped words are guessed.
It never fails: what the words leave open is dealt by the seed, and what it could not use stands in `t.missed`. A creature that is not there, such as a snake, gives the nearest one, and `t.refused` says so. The recipe is text like any other: keep it, change its lines.

**Small and round.** "small and round knight" in a sentence, or `body proportions=round` in a recipe, is a whole way to be drawn: under three heads tall, thick limbs, large eyes, a small nose and mouth.
It is made for `look painted` and good in `facet`; on the skin of `real` it looks strange.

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
`chain_bones(…)` where its surface is made; it knows joints only, so it serves every look. Arms keep clear of trunk, thighs, skirt and pouches
(`clear_arms`), calves and feet of each other (`clear_legs`).

**What lies on what.** Garments of one trunk share the joints of the shirt below them (`trunk_bones`), so layers do not part. What lies on a skirt takes
its place from `on_skirt(angle, height, room)` and its joints from `ring_bones` of the same place; cloth beside the arms asks `past_arms`. Skin and cloth that
a garment always covers is left out (`hid_trunk`, `hid_arm`, `hid_leg`); `Options.whole` keeps it.

**What comes through.** `Probe` skins any model whose parts are closed surfaces and measures how deep they cross, and which faces lie in one
plane and flicker: `let p = Probe.of(c, 1)`, then `p.look(c.models[1], actor.skin, "run")` or `p.tour(…)` for every way of going and every move,
then `p.worst()`. Three lines through every point decide what is inside, two must agree. A `Rule` looks at points on some joints (`on`, `off`) and at
parts under it on some (`but`, `only`). `Probe.new(model, joint names, surfaces, rules)` takes parts and rules of your own. All of it without a picture:
`tools/bones character check ranger`, two to ten seconds a character. `--move run,sit` looks at some moves only.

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

**What is carried** has joints of its own where the recipe names it: `pack` on the `chest` with `pack_ring` for the rope at its side, `sword` on the `hips`,
`lantern` in a hand. `tick` and `finish` move them: a pack bounces one or two centimetres and two or three frames late, rope and scabbard swing, a lantern hangs
plumb. The arm with a lantern is held out from coat and leg, further at a run, unless a move uses it. A hand never closes on the guard of a sword: a fist, however
large, stops beside it (`Weapon.guard`), and one that changes sides goes round it.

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
| `long` | length of the jaw from the lips down, 0.8 to 1.3. People made by chance or from words get what suits their chin: from nose to chin at most 1.06 times as far as up to the brows |
| `corners` `grin` `curl` `bare` | corners of the mouth at rest, -1 hanging to 1 lifted (0); how wide this one smiles, how far the corners go up, how much the upper lip bares |
| `age` `freckles` `stubble` `point` `odd` | 0 to 1.2 wrinkles and loose skin, freckles, stubble, pointed ears (all 0), how uneven the halves are |
| `joints=few` | leaves out the joints of nostrils, tongue and half the lips: seven less for whoever stands at the back |

Skin and eyes are shaded by `geo.Material.skin`: pores, blotches, stubble and freckles come from the shader and fade with distance; light goes on under
the skin at the edge of a shadow; the iris lies behind its cornea. `cast.Act { face: anim.Face.named("happy+brow_up:0.4") ?? … }` sets an expression, `actor.play`
brings the face of its move, and blinks, glances and lids that follow the gaze come by themselves. For other rigs see `anim.FaceRig`.

Look at faces before you trust them: `tools/bones character sheet nora --view face,profile,three:0:laugh --out build/faces.png`.

**Hands** take one word in a move, `hand_r fist` (also `relaxed`, `point`, `spread`, `grasp`, `thumb_up`; `grip 0.6` is anything between
open and closed), or `anim.shape_hand(rig, mut pose, side, anim.Hand { close: 0.7 })` before `finish`.

**Sockets** are places with fixed names for gear, on top of what is worn there. `hero.joint("grip_r")` gives one in the world, `Cast.sockets` all:
`grip_l` `grip_r` (+Y out of the fist on the thumb's side, where a blade goes; -Z the way it punches), `on_hip_l` `on_hip_r` `on_back` `on_chest`
`on_head` `on_shoulder_l` `on_shoulder_r` `on_thigh_l` `on_thigh_r` (+Y up, -Z away from the body).

**Proportions**, on the `body` line: `height`, `heads` (how many heads tall, 7 to 7.5 for adults, instead of `head`), `legs`, `chest`, `shoulders`, `waist`,
`hips`, `limbs`, `belly`, `hands`, `feet`, `neck`, `bust`, `baby`.

**Low-poly people.** The line `look facet` in a recipe builds body, face, hair, hands, clothes and boots from few large planes, on the
same skeleton and with the same moves. `wayfarer` and `wanderer` are such people without gear, to start from. `rambler` is a child in coat and scarf, the hero of `games/start_third`.
`hair` then reads a cut: `hair cut=crop|swept|parted|long|ponytail|braid|bun|curls|shaved color= tip= volume= length= parting= front= temple= side= nape=`.
Brows take the colour of the hair line unless `face` gets its own `hair`. Children: `body baby=1 head=1.4 neck=0.1`; old people: `face age=1`, which hollows the cheeks
and lets every plane of the skin show.
`beard full=0.008 length=0.02 droop=0.012 moustache=no jaw=no cheeks=no` lies on the jaw and moves with it. `face anger=1` draws the brows down, below 0 lifts
them; `face smile=0.6` lifts the corners of the mouth. The bones of a low-poly face: `broad=1.5` nostrils, `mouth=1.1` its width, `hump=1` a high bridge of the nose, `round=1` full
cheeks and jaw, `long=1.1` the lower face.

To make gear or a haircut in this look, write a function on `Sculpt` with these pieces (`facet.blood`, `facet_hair.blood`):

| call | makes |
| --- | --- |
| `body.form(.Trunk, 0, level)`, also `.Neck`, `.Arm`, `.Leg` with side 0 or 1 | the planes of a part, on which everything lies: angle 0 in front, rising to the right; a place along it |
| `s.wrap(mat, form, [(place, ease), …], thick, c0, c1)` | a ring round a limb or the trunk: sleeve, belt, cuff, bracer |
| `s.shell(mat, form, angles, [(place, ease), …], thick, c0, c1)` | a piece of a ring: vest, half a bracer, breastplate; `form.arc(a0, a1)` gives the angles |
| `s.plate(mat, form, angle, place, outline, ease, thick, crown, c)` | a flat outline on one point: badge, knee cap, shoulder plate |
| `s.sling(mat, form, [(angle, place), …], wide, ease, thick, c)` | a strap over the form |
| `s.taut(mat, form, [(angle, place), …], wide, ease, thick, c)` | a strap that hangs free and is pulled tight: it bends at every edge it crosses and spans what is hollow |
| `s.buckle(form, …)`, `s.stud(form, …)` | a frame with its tongue, a rivet |
| `s.solid(mat, rings)`, `s.strip(…)`, `s.wedge(…)` | free in space: a closed body through rings, a flat band, a ridged lock that ends in a point; `s.solid(mat, rings, .First)` leaves out the first end, which lies inside another part, and `wrap` and `bare` take the same word (`.First`, `.Last`, `.Both`) |
| `form.spot(angle, place, ease)`, `spot.pt(across, along, out, c)` | a point of the body as a small table to build on |
| `s.hair_cap`, `s.lock` | the ground of a haircut, a broad lock through (degrees, height 0..1, lift) |

`ease` is the distance from the skin in metres: shirt 0.010, belt 0.022, armour 0.030 and more. All surfaces are shaded flat at the end.

**Animals.** One generator for beasts, birds and dragons, in the three looks. The form gives a whole animal, every further line changes it:

```blood
let recipe = """
look name=real
beast form=canine height=0.8
colours coat=#6b6358 under=#cfc6b4 mark=#2b2723
coat kind=fur pattern=saddle
tail kind=brush
"""
let wolf = cast.creature_from("greyback", recipe, cast.Options {})?     // then a `Being`, as below
```

Forms: canine fox feline cat bear horse deer cattle boar hare lizard dragon bird eagle wader raptor elephant. Lines: `beast body neck head ears horns legs tail wings spikes coat mane colours`;
the choices of each stand at the top of `wild.blood`, and a slip names them. Ready ones: wolf fox hound cat tiger lion bear horse stag bull boar hare elephant caiman dragon songbird heron raptor.
They walk, trot and gallop by their speed. All know notice, hit, die, eat, rest, shake and attack; by their build also roar, sit, rear, pounce, fly and more (`creature.moves`).

| look | triangles near / middle / far | build | one tick |
| --- | --- | --- | --- |
| facet | 2,500–4,600 / 1,200–3,100 / 650–1,200 | 9–21 ms | 4–6 µs |
| painted | 24,000–54,000, a caiman 75,000 / 8,000–24,000 / 3,300–8,900 | 30–80 ms | the same |
| real | 24,000–89,000 / 8,000–24,000 / 3,400–9,900 | 40–140 ms | the same |

Measured on an M4 with other work running. No fish or snakes yet, and of insects and the like only a spider, a crab and a scorpion, which are crawlers; fur is strands of geometry, so a real bear is dear up close.

**Creatures.** Bodies that are not human have recipes too. The first line names the kind of body; every part takes its colours and measures.

```blood
let c = cast.creature("thornback", cast.Options { height: 1.2, extra: "shell spikes=1", colours: [("shell", moss)] })?
let beast = cast.Being.new(mut batch, move c)          // `share` makes more of them
beast.walk.at = here                                   // `walk.yaw` turns it; then `walk.reset()`
beast.strike(there, 0.6)                               // the tail touches this point of the world 0.6 s from now, to the tick
beast.tick(cast.Act { go: anim.Move { forward: 1.0 }, look: .Some(hero) }, 1.0 / 60.0) { x, z => ground(x, z) }
if beast.marks.contains("contact") { … }               // sounds, dust, damage
beast.draw(mut batch, eye)
```

| creature | what its recipe reads | moves |
| --- | --- | --- |
| `thornback`, kind `crawler` | `crawler height= legs=4..12`, `shell plates= spikes=0..3 wide=`, `head horns=`, `claws size= big=`, `legs long=`, `tail joints= long= spikes=`; colours shell rim horn belly joint eye | notice attack strike hit threat die feast |
| `gustling`, kind `fledgling` | `fledgling height=`, `body ruff=`, `head size= ears= muzzle= eyes=`, `crest plumes= long=`, `wings long= wide=`, `legs long=`, `tail long= feathers=`; colours coat breast tip dark eye | notice attack hit threat open flutter fly groom call die |
| `ashwarden`, kind `spirit` | `spirit height= hover=`, `hood deep= tail=`, `eyes size=`, `mantle rows=0..3`, `cloak folds=4..10 wide= torn=`, `sleeves long=`, `hands long=`, `cinders count=0..6`; colours cloak ember lining bone glow | notice attack hit haunt heap rise beckon mourn die |
| `grumm`, kind `brute` | `brute height=`; colours stand in the parts: `hide main= pale= deep=`, `mane root= tip=`, `paint main=`, `tusks root= tip=`, `mouth main=`, `eyes main=`, `shackle main=` | idle notice roar attack strike hit die |
| `palemaw`, kind `plant` | `plant height=`; `petals root= main= tip=`, `mouth main= deep=`, `thorns root= tip=`, `stem main= pale=`, `leaves root= tip=`, `roots main= tip=`, `glow main=` | idle notice roar attack strike lash hit die |

`play("open")` plays a move, `play_text("bow", "0; 0.4 nod -20; 0.9 rest")` one of your own out of the knobs in `creature.knobs`; `hurt(push, quiet)` knocks it
back; `joint("sting")` is a joint in the world. `play("strike")` without a target sends the tail at what lies ahead. Moves with `loop` (`fly`, `die`, `feast`, `heap`) last until `stop`.
`play("heap")` leaves the spirit as a heap of dark cloth, and `play("rise")` lifts it out of it: the eyes catch fire at the mark `eyes`. Its cloak is cloth that hangs from the
shoulders, so starts, turns and stops run down the folds.

A new kind is one file: joints and `Facets` (`planes.blood`: `loft` through sections, `limb`, `horn`, `blade` for feathers, scales and leaves, `gem`, `eye`, `shade` for
dark creases), a list of knobs, moves as text, and a function that turns knobs into a pose. `crawler.blood` is the one to copy;
`hull.blood` adds trunks and heads drawn point by point (`hull`), muscles that span two joints (`muscle`) and cuffs (`band`), and `plant_moves.blood` a vine that keeps its length (`vine`, `lay`).

| | triangles near, middle, far | joints | one tick, fast core / slow core |
| --- | --- | --- | --- |
| thornback | 5378, 3212, 1470 | 58 | 5 / 10 µs |
| gustling | 5472, 3380, 1152 | 69 | 4 / 9 µs |
| ashwarden | 2158, 1342, 874 | 118 | 16 / 32 µs |
| grumm | 4759, 3168, 1132 | 68 | 9 / 19 µs |
| palemaw | 3781, 2609, 533 | 69 | 16 / 33 µs |

Native, one thread of an arm64 desktop with two kinds of cores, walking; making one takes 10 to 20 ms. `strike` brings the brute's fists down on both sides of the target and closes the
palemaw's petals on it, as near as arms and stem reach: about 1.7 m and 2.5 m from the middle at their own size. Marks to listen for: `roar`, `growl`, `contact`, `thud` of the brute,
`hiss`, `roar`, `crack`, `contact`, `snap`, `thud` of the palemaw. The palemaw's stem is up to an eighth shorter where it winds tightly, and it creeps no faster than
its roots can step, however fast `act.go` asks (`Creature.top`). Legs do not avoid their own claws and wings.
They meet neither walls nor each other by themselves: a game adds each to an `engine/nav` `Crowd` with a `Body` as wide as the creature, ticks the crowd, and
gives the creature an `act.go` that leads to `crowd.pos(id)`.

**Gear and heroes.** With `look facet` a recipe also takes belts with buckles, `pouch`, `strap`, `harness`, `jerkin`, `shoulders`, `panels`, `bracers`,
`gauntlets`, `cloak`, `hood`, `scarf`, `tabard`, `apron`, `braid`, `scar`, and things to hold: `sword`, `axe`, `hammer`, `bow` with `quiver`, `staff`, `shield`,
`lantern`. The top of `armoury.blood` lists their settings. `fighter`, `archer`, `mender`, `veteran` and `smith` wear them; copy one and change it. They
have 7,000 to 12,500 triangles near, 1,900 to 3,000 a dozen steps away and up to 900 far off.

```blood
let hero = cast.Fighter.new(cast.Actor.new(mut batch, cast.make("fighter", cast.Options {})?))?
hero.play("draw")?                                  // hero.moves() names all
hero.tick(act, dt) { x, z => ground(x, z) }         // instead of actor.tick
for e in hero.said { if e == "hit" { … } }          // take, stow, hit, leap, block, fetch, nock, loose, gather, cast
hero.actor.draw(mut batch, eye)
```

A weapon has a joint of its own, a place where it is stowed and a way it lies in the hand (`Cast.weapons`). Each move is a recipe of `anim.describe` for the
body and a path for the weapon through space; the arms follow the weapon, so both hands stay on it. `hero.learn(name, body, path)` adds or replaces a
move, and the top of `fight.blood` explains paths. `hero.tip()` is the point of the blade or the crystal of a staff, `hero.light()` how strongly it shines,
`hero.arrow()` an arrow in the air, which `hero.stuck()` stops. Fingers do not avoid what they do not hold, and blades do not feel walls or each other.

**Cloth.** Cloaks and the skirts of tunics, robes, vests and coats are grids of joints (`cloak_{column}_{row}`,
`skirt_{column}_{row}`) that hang, trail in the wind of walking, and then open until they are clear of legs, trunk, arms, sword
and pack. `pokes.blood` skins cloth and body and measures how deep parts cross, through every way of
walking and every move. The deepest today, in millimetres; 5 are wanted:

| cloth | what comes through | depth |
| --- | --- | --- |
| giant's vest | bare thighs, in getting up, sitting and a sprint | 131 |
| keeper's coat, knight's and ranger's tunic, fox's vest | thighs, in getting up and sitting | 91, 84, 82, 67 |
| tunics of ferryman and courier | thighs, in a run | 86, 63 |
| cloaks of knight, ranger, witch, fighter, mender | elbow plates, sleeves, trunk | 65, 63, 61, 46, 40 |

**Limits of faults.** `cloth_tests`, `drape_tests`, `pierce_tests`, `limb_tests`, `bounds_tests`, `shoulder_tests` and, in `anim`, `limit_tests` hold a number for every character and move:
cloth, armour that comes out through a cloak or tunic, limbs that lose their section or crease, hands in the body, feet under the floor, joints that turn too fast, triangles, and the knees and arms of walk and run.
Every table starts at the number of the day it was written, with the wanted value beside it, and may only go down (`ledger_tests.blood` says how). They are made for optimised builds:

    tools/blood test --release engine/figure -k "inside the clothes" -k "stays under the clothes" -k "steel under the cloth" -k "in hard poses" -k "in bounds" -k "budgets of" -k "stays in shape" -k "inside the shoulders" -k "known fault" --show-output

Faults that are over a limit and wait for a repair stand in one list, `known_tests.blood`: date, unit, who and what, and for each move how far it goes now and the limit. Above each line stands its largest case and
what a picture of it shows: "seen" at the distance of a film, "close up only", or "not seen". The tests are red for a fault that is not in the list, for one that grows, and for one that is repaired and still listed: take it out then.

The largest that is seen: when the keeper gets up from the back, a whole thigh lies bare above the lap of the coat, 6.5 cm through it.
The same shows less on the courier, the ferryman, the ranger, the smith, the giant and the knight; on the middle level most of it lies within the old limits, so only the list for near the camera names it.
In the moves `roll` to `cower` are seen the witch's arms in her robe for a few ticks of `roll` (12 cm), the giant's hands (12 cm) and in `crawl` his feet (20 cm) under the floor, and thighs through the lap in `crawl` and `cower` near the camera (8 cm).
The largest that is not seen: when the giant stands up from a seat, the belt lies up to 11 cm inside the kilt, hidden in the lap.
Others that are seen: when the knight falls on the back, the breastplate comes 3 cm through the cloak, over a patch of 45 square centimetres; a boot of the witch comes through the hem of the robe in getting up; the heels of the keeper come through the hem of the coat in a run that turns.
One is seen that no test measures yet: in the first steps from standing, a boot of the first townswoman comes 2.6 cm through the back of the long skirt.

Cloth is measured on the middle level and, as "near the camera", on the nearest. `shoulder_tests` looks at plates, fur, vest, coat and cape on the shoulders as built, standing and with raised arms, and
forgives nothing that is inside the layer below already in the bind pose, as `Probe` does. What is worn over something else counts in `drape_tests`; `pierce_tests` adds up the steel that lies outside the cloth meant to cover it.
The same tests measure how much wider the flank stands under a raised arm (`FLARES`), a fault that is seen from afar and creases nowhere.
Creases count where they can be seen: `limb_tests` tells those more than 5 mm inside other cloth in lines that begin with `HIDDEN`, and does not fail for them.

`drawn_tests` counts what every line of a recipe draws, for the ready characters, for everything ready made in every look and for 60 townspeople: a part that is named and draws nothing is an error,
and so is a belt without its buckle or a pack without its straps (table `PIECES`).

A whole tick takes 47 µs for the ranger, 66 µs for the knight and 74 µs for the witch (native, best of three runs).

**From elsewhere.** `cast.adopt(model, name, cast.Adopt { map })` hangs the skin of any rigged person on this skeleton (`adopt.blood`, `mapping.blood`, `hide.blood`, `robe.blood`, `stiff.blood`): it finds the joints by a table, by
name and by shape, turns limbs, palms and feet into the bind stance, adds the joints that are missing and shares the skin out to them, measures sockets, limbs and fists on the skin, drives the file's face shapes, and
brings its clips along. `Adopted.map` is the table it used, `Adopted.notes` says what was missing. `Cast.export(moves)` is the way back. A closed robe down to the knees gets a ring of joints (`robe_ring_…`) that lies over the legs; stiff parts that hang on each other become joints. `cast.adopt_lods` takes up to three levels of detail, finest first, as `gltf.read_lods` gives them. `tools/bones character keep hero.glb` puts all of it, with moves, into one `.cast` file that opens a picture a step: `store.load("hero.cast")`, then `cast.from_store`. Its limits: short skirts and capes on springs only, two arms and two legs.
The [guide](../../docs/CHARACTERS.md#a-model-from-elsewhere) shows both with the tool.
A line `skin = auto`, or `skin`, `hair` and `eyes` with names of materials, makes those look alive (`geo.Model.enliven`); without one they stay as the file has them, and a note names those that are probably meant. `Adopted.map` then holds all three lines, `none` included, so it gives the same figure again.
`c.learn(model, map)` takes only the moves of such a file, with or without a skin in it: `got.moves` are `anim.Anim` on the skeleton of `c`, for `Actor.play_clip` and `hold_clip`. Feet that stand in the file stand still here (`anim.Anim.grounded`), on level ground. Limits: shapes of the face in a clip stay behind,
and scaling joints do nothing. `cast.learn_on(rig, model, map)` is the same for a body of which you have only the skeleton.

**Limits.** A thigh drawn up to the chest, as in getting up, still goes 12 cm into the giant's kilt under the belt, and in a sprint his hand dips into it. In the look `real` the collar of a tank top lies on an open coat worn over it. Cloth does not meet the ground, other characters or itself. Hair swings on springs
and may pass through cloth. Colours are per vertex, so patterns finer than the mesh are not possible.

Parts: body face hair hands torso arms legs feet; ears braids fur tail horns; shirt tunic vest coat robe cloak scarf cowl
trousers boots gloves; belt strap pouch pack flask lantern hat sword; helmet cuirass pauldrons plates; robot.

Sources: S. Worley, "A Cellular Texture Basis Function" (1996), for the grain of leather and horn; J. Kajiya and T. Kay, "Rendering Fur with Three
Dimensional Textures" (1989), and S. Marschner et al., "Light Scattering from Human Hair Fibers" (2003), for the light on hair.
