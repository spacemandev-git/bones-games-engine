# Characters

People, animals that walk upright and creatures, made of lines of text. No files, no editor: you write a recipe, look at a picture, change a line.
A picture takes two to ten seconds, and nothing is built after an edit.

![A scout in flat planes, a beekeeper painted, a walker in the real look](characters.jpg)

- [Your first figure](#your-first-figure) · [The loop](#the-loop) · [How a recipe is read](#how-a-recipe-is-read)
- [Proportions: a person of 7 to 7.5 heads](#proportions-a-person-of-7-to-75-heads)
- [From figure to hero](#from-figure-to-hero): [facet](#flat-planes-look-facet) · [painted](#painted-look-painted) · [real](#real-look-real)
- [From a sentence](#from-a-sentence) · [Judging](#judging) · [Into the game](#into-the-game)
- [Your own garment, haircut, pose, part](#your-own-garment-haircut-pose-part) · [Creatures](#creatures)
- Every word with its range: [CHARACTER_WORDS.md](CHARACTER_WORDS.md)

## Your first figure

```
tools/bones character new hero --look facet
tools/bones character sheet hero
```

The first line makes a small game, `games/hero`: a figure on a floor that you can walk, turn round and bring near. Its recipe is the text in
`games/hero/hero.blood`. The second line draws the recipe from all sides into one picture. Change a line, draw again.

This is a whole recipe:

```recipe
look facet
hair crop
wear tunic color=teal sleeves=1
wear hose
wear long_boots
```

Three looks draw the same words in three ways. Choose one and keep to it for all people of a game.

| `look` | what it is | good for |
| --- | --- | --- |
| `facet` | clear flat planes, 6,000 to 13,000 triangles | many people, small screens, a graphic style |
| `painted` | smooth clay forms, light as if brushed on, thin outlines, 45,000 | adventure and fairy tale, faces with large eyes |
| `real` | cloth with weave, strands of hair, 45,000 to 70,000 | present day, close cameras |

## The loop

| do | command |
| --- | --- |
| see all of it | `tools/bones character sheet hero` |
| see one thing larger | `… sheet hero --view portrait,nape,hands` |
| see a moment of a move | `… sheet hero --view three:0:run:0.4,side:0:sit:1.5` (view : level : move : seconds) |
| see a move from start to end | `… film hero --move wave` |
| see what the face does | `… film hero --view face --move face.laugh` (a mood, `frown`, `laugh`, `wink`, or shapes as `smile*0.5+look_x*-1`), `--move blink`, `--move gaze.-40.10` (degrees to its right and up), `--move say.Good_morning_my_friend` |
| judge faces at the size of a game | `… sheet people.txt --view face,quarter,profile --size 68x68 --cols 12 --bare`: pixels of one picture (the head is 1/1.7 of the height in `face` and `quarter`), pictures in a row, no captions |
| let the engine look for faults | `… check hero` |
| see what there is, with pictures | `… list haircuts`, `beards`, `wardrobe`, `gear`, `poses`, `moods`, `faces`, `moves`, each with `--look facet\|painted\|real` |
| look a word up | `… words face` |
| get ideas | `… random 12 --look real --style city` (or `folk`, `sport`, `work`, `fantasy`) |
| a face as in life for every number | `… sheet person:12`, `"person:12:woman age=70 tone=0.8"`; `… text person:12` gives its recipe to go on from |
| read a ready character | `… text ranger` |

Two kinds of people come from a number: `seed 12` in a recipe (and `random`) dresses somebody in the look, style and clothes you ask for; `person:12` is a face as in life in plain clothes. The same number is not the same person.

Views are `front side back other three portrait face profile nape chest hands feet`. In place of `hero` you may give a text file, the recipe itself,
or a ready character. A file holds several recipes with a line `=== name` before each: draw five variants side by side and keep the best.

## From a sentence

```sh
tools/bones character describe "old blacksmith with a grey beard and a limp"          # four of that sort, and the recipe of the first
tools/bones character describe "tall elf in a green cloak|fat ginger cat" --look real  # one of each
tools/bones character describe "pirate captain, scar, one gold tooth" --save build/pirates.txt
```

People and animals both. You get a picture, the recipe, and the words it had no use for. Take the recipe that comes nearest and change its lines; `--seed 5` deals others.
Beings are made as well ("stone golem with moss", "frog man in a cloak"), and `small and round` before anybody gives a figure under three heads tall with large eyes, best with `--look painted`.
In a game `cast.described(text, look, seed).recipe` is the same text, for a player who describes their own hero.

## How a recipe is read

**One thing a line**: a word, often a name, then `key=value`. `#` begins a remark. Only `look` must be there; body, head, hands and skin come by
themselves, and whoever wears nothing gets plain underwear.

**Clothes lie over each other in the order you write them.** Shirt, jerkin, cloak, belt. Trousers before boots are tucked in; after them, they
hang over the boots.

**Words set numbers, and your numbers win.** `body build=strong` sets chest, limbs, neck and more; `body build=strong neck=1.1` keeps all but the neck.

**Colours** are `#8c3b1e`, a plain word such as `navy`, or a name from the line `colours`; `*0.7` makes any of them darker, `*1.3` lighter. Put
the palette into `colours` and the clothes take it by themselves: most garments wear `main`, trousers `second`, borders `trim`, belts and boots
`leather`, cloaks `cloak`, buckles `metal`. Skin, hair, eyes and lips are named so too.

**A slip is answered with its line**, what is allowed, and the nearest word: `line 3, "hair bobb": no cut called "bobb"; did you mean "bob"?`

**The numbers of a named thing can be changed on its line**: `wear tunic low=0.6 flare=0.3`, `hair bob length=0.12 fringe=0.19`. Lengths are
metres on a person of 1.86; the whole figure is scaled afterwards, so clothes always fit. `low` is a share: 1 at the hip, 0 at the sole; for
trousers and boots of the knee. `ease` is the distance from the skin: write `ease=+0.01` to lie that much over what is below.

**Collars, buttons, pockets.** Any shirt or coat in `painted` and `real` takes `collar=crew|collar|stand|lapels`, `front=buttons|zip`, `pockets=chest|hips|both|pouch`,
`rib=0.05` (knitted ends), `hang=1` (falls straight, not to the waist) and `tuck=yes`: `wear longsleeve collar=collar front=buttons pockets=chest` is a work shirt.

**An earlier look**: `drawn as=0.7` keeps the broad, level shoulders, narrow cloaks and wide arms people had before 0.8. `drawn as=0.8` keeps the face, the hair and the body of low-poly people before 0.9, and gives `seed` and `person:N` the very people they had.

**By chance**: `seed 12` fills in whatever the recipe does not mention. `look real`, `seed 12` is already somebody. In `look facet` the age and the sex you write rule what is dealt:
`body age=70 sex=female`, `seed 12` has the face, the grey and the cut of an old woman.

## Proportions: a person of 7 to 7.5 heads

Bodies look like dolls when the head is too large, and that is the first thing people see. Grown people are 7 to 7.5 heads tall, from chin to crown
without hair. `check` says how many heads yours is. Begin here:

```recipe
look real
body age=30 sex=female build=athletic height=1.72 heads=7.3
hair layers
wear longsleeve
wear jeans
wear shoes
```

| | natural | what to write |
| --- | --- | --- |
| height in heads | women 7.2, men 7.4, heroes to 7.8, a child of six 5.5, a toy 3.5, small and round 2.9 | `heads=`; `age` and `proportions` set it too |
| the middle | the fork of the legs is at half the height | leave `legs` alone (1.10); 1.15 looks like fashion, 1.0 stocky |
| shoulders | two heads and a bit wide for men, two for women | `shoulders=` 0.95 to 1.1, `chest=` for the trunk with it |
| waist against hips | clearly narrower for women, little for men | `waist=` 0.9 to 1, `hips=` 0.95 to 1.1 |
| hand | from the chin to the hairline | `hands=1`; 1.1 at most in `painted` and `facet` |
| foot | as long as the forearm | `feet=1` |
| limbs | wrists hang at the fork of the legs | `limbs=` 0.9 slim, 1.15 strong |
| eyes | one eye fits between the two; they lie at half the head | `eye=` 0.8 to 0.9 in `real`, 1 to 1.2 in the other looks |

Hair adds to the head: a full cut on `heads=7.4` looks like 7. Broad clothes hide shoulders and waist; judge the body in a T-shirt first, then dress it.

## From figure to hero

The same order serves every look. Draw after each step, and do not go on while something is wrong.

1. **Body.** Age, sex, build, height, heads. Look at `front` and `side`. Is it a person you could know?
2. **Palette.** Five or six colours: one main, one quiet second, one accent for a small place, leather, skin, hair. Light against dark where you want eyes to go: the face.
3. **Head.** Face shape first, then two or three numbers that make it somebody: nose, jaw, brow. Then the hair. Look at `portrait` and `profile`.
4. **Clothes** from inside to outside. Close layers below, one loose or long layer above: that makes the outline.
5. **One big shape** nobody else has: a cloak, a hat, a rucksack, a bow. At `three:2`, the farthest level, you must still know who it is.
6. **Small things** that tell a story: a pouch, bracers, a scarf. Three are enough, not on both sides alike.
7. **Pose and mood.** `pose relaxed` rather than `straight`: nobody stands evenly on both feet.
8. `check`, then a film of walk and run.

### Flat planes: `look facet`

```recipe
look facet
colours skin=#b9825c hair=#2a1c18 eyes=#5a7d4a main=#3f5a4c second=#4a4038 trim=#c9a45c cloak=#7a2f2a leather=#5a3d28
body age=28 sex=female build=athletic height=1.72 heads=7.3
face shape=heart jaw=0.95 nose=0.95 brow=1.1
hair ponytail
wear longsleeve color=cream low=1.05 ease=0.004
wear hose
wear long_boots
wear jerkin ease=0.04
wear bracers
wear hooded_cloak
wear sword_belt
gear bow
gear quiver at=hip
pose relaxed
```

- There is no texture, so colour does all the work. Neighbours must differ in lightness, not only in hue: cream sleeve, brown leather, red cloak.
- `trim` draws thin light borders that make edges readable. Use it on two or three garments, not on all.
- Faces: `anger=0.3` or `-0.3` tilts the brows, `smile=0.4` lifts the mouth; `beard full`, `scar only=l`, `face age=1` for old people.
- Made for it: `jerkin panels shoulders bracers gauntlets harness tabard apron hood`, and weapons a `Fighter` draws and uses: `sword axe hammer bow staff shield`.

### Painted: `look painted`

```recipe
look painted
colours skin=#c98f6a hair=#8c3b1e eyes=#4a7a8c main=#7a3b4a second=#3b3f52 trim=#e0b866 cloak=#d9a13c leather=#5b3a26 metal=#c9a86a
body age=24 sex=female build=athletic height=1.70 heads=7.2 hands=1.1 feet=1.1
face eye=1.15 lash=0.8 lip=1.1 freckles=0.6 cheeks=1.1
hair bun
wear tunic low=0.66 hem=0.014
wear trousers
wear long_boots
wraps on=both to=0.16 turns=6
wear sash color=cloak
scarf
dagger side=-1.3
pose relaxed
mood happy
```

- Large simple forms and full colours. Two warm and one cool colour are enough; let the scarf or the sash be the brightest.
- Its own cuts are `swept side crop tousled back quiff curls bob bun`, in broad locks. The other cuts work too, drawn in fine strands: next to painted people with broad locks they look like another hand.
- Its own tops are `tunic`, `dress`, `bodice` and `tanktop`, without sleeves, over arm and trunk in one piece: dress such arms with `wraps` and `ring`. Tops with sleeves (`tshirt`, `hoodie`,
  `uniform_shirt`) fit as well. Leave out `jerkin` and `apron`, whose shoulders come out ragged here; `bodice` and `tunic of=leather` do their work.
- Eyes may be larger here (`eye=1.2`), hands and feet a tenth larger.

### Real: `look real`

```recipe
look real
colours skin=#d8a585 hair=#6b4a30 eyes=#51687a main=#5b6e58 second=#3a3f46 trim=#d9cfba leather=#5a3f2c
body age=32 sex=female build=average height=1.69 heads=7.3
face shape=heart jaw=0.88 nose=0.88 brow=0.85 eye=1.05 lash=0.6 age=0.1 lip=1.15
hair bob
wear longsleeve color=trim ease=0.004
wear jerkin color=main ease=0.03
wear trousers
wear long_boots
gear rucksack
pose relaxed
```

- Colours of life are dull. Take clothes from the plain words (`charcoal navy olive sand denim`), and one garment with a clear colour.
- Faces: a `shape`, then two or three numbers. In every look `jaw chin nose cheeks brow lip eye`; in `real` and `facet` also `mouth` (its width), `broad` (the nose) and `hump` (the bridge of the nose, below 0
  bent in). In `real` and `facet`: `wide` (cheekbones), `slant` and `open` (the eyes), `corners` (of the mouth), `long` (the lower face).
  Only in `facet`: `temple back slope` (the skull), `middle fore` (the profile), `apart hood high` (eyes and brows), `tip` (the nose), `round` (full cheeks), `smile`, `anger`. Only in `real`: `grin curl bare` for its own smile. `check` names every number the look does not draw.
- Unshaven in `real` is `face stubble=0.7`; `beard stubble` sets single tufts, for a figure seen from some way off.
- Lips take their colour from the skin; `colours lips=` is for paint on them. Leave `eye cheeks nose` out for children: `age=9` sets them, with the larger skull.
- Hair: `hair NAME` with any of the cuts, and numbers on the same line. `hair bald` is a bare scalp, `hair balding` (`facet`) leaves a wreath from temple to temple. `length`, `volume`, `part`, `fringe` first; then `layers` (steps in the length), `rough` (uncombed), `wisps` (loose hairs),
  `short` (the sides), `over` (over the ears), `open` (how far the fringe parts). `ponytail`, `bun` and `braid` are drawn back: `tied` is the height of the knot (0.04 at the nape, 0.2 at the crown), `tie`
  the colour of the band. `ring` makes ringlets of that radius (0.004 to 0.008; larger ones show the scalp), `puff` a round head of tight coils of that depth.
- Skin between `#5a3a28` and `#e3b596`; hair is darker than you think: blond is `#a5834f`.
- Eyes that show white all round look frightened. `eye=0.8` to `0.9`, `lash` below 0.6, `age=0.2` from thirty on.
- Something over something: a T-shirt alone looks bare; an open jacket over it does not.

## Judging

Look at the picture as somebody who has not made it. In this order:

1. **Small** (`--view three:2`): does the outline say who it is? Are the arms free of the trunk?
2. **Front and side**: head size, long enough legs, a body that stands over its feet.
3. **Portrait**: do the eyes look at something, does the hairline sit, does the neck come out of the collar without a gap?
4. **Back and nape**: forgotten places. Players see the back most of the time.
5. **In motion** (`film --move walk`, `run`, `sit`): does cloth hang, does a leg come through?

`check` finds what eyes miss. It ends with an error when a line says `fault`; `look` marks what may be fine: look at it.

| it says | do |
| --- | --- |
| `level 0 has 95000 triangles and should stay under 90000` | `hair … locks=80`, fewer `pleats`, take off what other clothes hide |
| `181 joints; at most 170` | fewer things that swing: one of cloak, robe, braids, scarf ends |
| `trousers comes 41 mm through the coat during sit` | more room for the outer one (`ease=+0.02`, `flare=0.3`), or a closer inner one |
| `shirt comes 36 mm through the vest during sit` | tuck it in: `wear longsleeve low=1.05`, or make it closer: `ease=0.004` |
| `skin … and shirt … lie in one plane` | move one of them out: `ease=+0.002` |
| `… hangs in the air` | its `at` or `side` names a place this body does not have; pick another socket |

`check hero --move all` goes through every move there is. It takes a minute.

## Into the game

`character new` writes all of this. In a game of your own, a character is made once and drawn every frame:

```blood
/// Once, when the game begins.
fn arrive(mut batch: gfx.Batch, text: str) -> cast.Actor needs { rhi.Host } fails { cast.Bad } { cast.Actor.new(mut batch, cast.build("scout", text, cast.Options {})?) }
/// Sixty times a second: where to, what to look at, and the ground below.
fn live(mut a: cast.Actor, forward: f32, there: math.Vec3) {
    a.tick(cast.Act { go: anim.Move { forward }, look: .Some(there) }, 1.0 / 60.0) { _x, _z => 0.0 }
}
/// Every picture, between `batch.clear()` and `batch.upload()`. The level of detail follows from the distance.
fn show(a: cast.Actor, mut batch: gfx.Batch, eye: math.Vec3) { a.draw(mut batch, eye) }
fn greet(mut a: cast.Actor) fails { cast.Bad } { a.play("wave", true)? }          // true: arms and head only, the legs walk on
fn hand(a: cast.Actor) -> math.Vec3 { a.joint("grip_r").p }                        // a joint or socket in the world
fn twin(a: cast.Actor) -> cast.Actor { a.share() }                                 // another one with the same models
/// The same recipe for a crowd: other colours, no cloak, another size, another rhythm.
fn another(text: str, n: u32) -> cast.Cast fails { cast.Bad } {
    cast.build("guard", text, cast.Options { seed: n, height: 1.66 + 0.04 * (n % 5).to_f32(), without: ["cloak", "hood"], colours: [("main", cast.paint("olive")?)] })?
}
```

A character takes 10 to 50 ms to make. While a game runs, spread it: `let job = cast.from_text(name, text, options)?`, then `if job.step()? { let c = job.finish()? }` once a
frame. Fighting with drawn weapons is `cast.Fighter` ([README of cast](../engine/cast/README.md)).

## Your own garment, haircut, pose, part

Try it in the recipe first: any garment, cut or thing is only a name for a few lines with numbers. `tools/bones character words shirt` says what
the numbers mean.

**A garment**: begin with the part that is nearest (`shirt tunic vest coat robe` for the trunk, `trousers`, `boots`, `cloak`), set its length, room and folds:

```recipe
look real
hair crop
wear undershirt low=1.05
wear hose
vest of=wool color=rust trim=rust*0.6 top=1.0 low=0.55 open=0 flare=0.55 pleats=16 depth=0.03 ease=+0.015
wear long_boots
```

**A haircut**: begin with the nearest cut, then change length, volume, parting and fringe. `hair plain` is the ground for numbers alone.

```recipe
look real
hair side length=0.13 volume=1.2 part=0.7 over=1 layers=1.2 rough=0.6 color=#5a2f1a
wear tshirt
wear jeans
```

When it is right, give it a name, and all people of the game can wear it. `@color:rust` takes what somebody writes as `color=`, or else rust.

```blood
const MINE: [(str, str, str); 3] = [
    ("garment", "kilt", "vest of=wool color=@color:rust trim=@trim:rust*0.6 top=1.0 low=0.55 open=0 flare=0.55 pleats=16 depth=0.03 ease=+0.015")
    ("cut", "shaggy", "hair cut=side length=0.13 volume=1.2 part=0.7 over=1 layers=1.2 rough=0.6")
    ("pose", "waiting", "loop; breathe 3; 0 idle hips right 0.04 hand_l fist; 2 idle hips right 0.05 hand_l relaxed")
]
fn wishes() -> cast.Options { cast.Options { own: [cast.Ready { kind: m.0.clone(), name: m.1.clone(), says: "", lines: m.2.clone() } for m in MINE] } }
fn piper() -> cast.Cast fails { cast.Bad } { cast.build("piper", "look real\nhair shaggy\nwear undershirt low=1.05\nwear kilt color=forest\nwear long_boots\npose waiting", wishes())? }
```

**A mesh of your own** goes to a [socket](CHARACTER_WORDS.md#names): `mesh lamp at=grip_l size=0.3`.

```blood
fn lamplighter(lamp: geo.Mesh) -> cast.Cast fails { cast.Bad } { cast.build("lighter", "look real\nwear tshirt\nwear jeans\nmesh lamp at=grip_l size=0.3", cast.Options { meshes: [("lamp", lamp.clone())] })? }
```

**A new part**, drawn by a function. It gets every line; it answers true for those it has drawn, so it can also replace a part the engine has. A
surface is a function from (u, v), both 0 to 1, to a point with its colour and its bones. Its word goes into `Options.words`, so that slips in it are found too.

```blood
fn banner(mut j: cast.Job, mut s: cast.Sculpt, l: cast.Line) -> bool fails { cast.Bad } {
    if l.part != "banner" { return false }
    let back = j.socket("on_back")?
    let top = back.at.point(math.Vec3.new(0.0, 0.5, -0.05))
    let tip = j.joint("banner_tip", "chest", top)?                                 // a joint of its own, which swings
    j.spring("banner_tip", 0.05, anim.SpringDesc { hertz: 2.0, damping: 0.3, gravity: 1.0, bend: 40.0 })
    let c = j.color(l, "color", "main")?
    s.sheet(cast.LINEN, 6, 8, false, 0.004) { u, v =>
        cast.Pt { p: top.add(math.Vec3.new((u - 0.5) * 0.4, -v * 0.6, 0.05)), c, b: back.bones.mix(cast.Bones.one(tip), 1.0 - v) }
    }
    true
}
fn bearer(text: str) -> cast.Cast fails { cast.Bad } {
    let o = cast.Options { words: [cast.Word { part: "banner", group: "gear", says: "A flag on the back.", keys: "color colour" }] }
    cast.build_with("bearer", "$text\nbanner color=red", o) { j, s, l => banner(mut j, mut s, l)? }?
}
```

**A move** is text as well: `anim.Recipe.parse("0; 0.3 hand_r fist arm_r up 80; 1.0 rest")`, see the [README of anim](../engine/anim/README.md), then `actor.play_clip`.

## Creatures

Animals on two legs are people with other parts: `text fox` and `text giant` show `ears`, `tail`, `fur on=…`, `horns`, `face snout=0.09`.

Animals on four legs, birds and dragons come from `beast form=…` and a few lines more, in the looks facet, painted and real. Ready ones are `wolf`, `horse`, `cat`, `bear`, `dragon`,
`songbird` and a dozen others (`character list animals` shows them); the [README of cast](../engine/cast/README.md) lists forms and lines.

The loop is the one of people. In place of a name you may write what you want in words, or give the file that `describe --save` wrote:

```sh
tools/bones character describe "a brown cow" --save build/cow.txt      # the recipe: change its lines
tools/bones character sheet build/cow.txt                              # from all sides, its levels, a walk, a gallop, and as it looks at 40 pixels
tools/bones character sheet "red fox, wolf, a black cat" --view three,side
tools/bones character check build/cow.txt                              # triangles, how thick legs are when it is small, what goes into the ground
tools/bones character film "a wolf" --move uphill                      # walk run gallop turn uphill, or a move of its own: attack, eat, rest …
tools/bones character export build/cow.txt --save build/cow.glb        # with the clips stand, walk and run; others with --move
```

A colour in the name of a kind belongs to it: `red fox`, `black bear`, `grey wolf`, `brown cow`, `white tiger`, `blue tit` have the coat of that kind, `a purple fox` is dyed. Seed 1 is the kind as the book has it;
every other seed has a build, ears, tail and coat of its own, all written in the recipe: `describe "a cat" --seed 2` shows four. `giant spider`, `crab`, `scorpion` and the names below are made too.
What there is not (`snake`, `shark`, `gorilla`, an unknown word alone) is refused, with the nearest that there is. In a program the same stands in `cast.described(…).refused`; `cast.animal_kinds()` lists all kinds.

Views of an animal are `three side front back other behind top portrait face profile nape feet`. A name that is a person too, as `fox`, gives the person: `"a fox"` is the animal.

Since 0.9 legs and heads are larger, a fox, a cat and an eagle have bodies of their own, and ruffs, manes and tails are masses of hair with a torn hem. Animals of older games get this by themselves;
`drawn as=0.8` in the recipe keeps what was. If `check` says that a leg is under two pixels when the animal is small, `legs thick=1.2` is the cure.

Bodies with another skeleton have recipes of their own kind, and their own walk: `thornback` (four to twelve legs, armoured), `gustling` (a feathered young beast), `grumm` (a brute on its knuckles).
Change one by its lines, or begin with its text: `cast.creature_recipe("thornback")`.

```blood
fn beast(mut batch: gfx.Batch) -> cast.Being needs { rhi.Host } fails { cast.Bad } {
    cast.Being.new(mut batch, cast.creature("thornback", cast.Options { height: 1.2, extra: "shell spikes=1" })?)
}
fn prowl(mut b: cast.Being, prey: math.Vec3) fails { cast.Bad } {
    if b.doing() == "" { b.play("notice")? }
    b.tick(cast.Act { go: anim.Move { forward: 1.0 }, look: .Some(prey) }, 1.0 / 60.0) { _x, _z => 0.0 }
}
```

A new kind of body is one file; [the README of cast](../engine/cast/README.md) names the pieces, and `engine/figure/crawler.blood` is the one to copy.

## A model from elsewhere

A figure made in another program walks, looks, talks and holds things like ours once its skin hangs on our skeleton. It needs joints and weights, and comes as `.glb` or `.fbx`.

```sh
bones character adopt games/mine/assets/hero.glb            # which joint is which, what is missing, how heavy its maps are, and a picture near, moving and from afar
bones character sheet games/mine/assets/hero.glb            # as any other; film too, with its own clips by their names
```

What each line of the report means: `bones guide "figures from files"`; what to switch on in Blender, Maya and the shops: `bones guide "exporting figures"`.

Joints are found by their names in the usual spellings, then by where they are. Rest pose, joint axes, centimetres, front and proportions do not matter: the skin is moved once
into the stance of our people. What is missing (spine, neck, toes, fingers, joints that spread a turn) is added and gets its share of the skin. Look at hands, elbows and feet in the picture, and
read the notes. A joint in the wrong place is a line in a table beside the model, `hero.map`; `adopt … --save games/mine/assets/hero.map` writes it whole:

```text
arm_l = LeftUpperArm
toe_l = none                 # not there: ours is used
shape blink_l = Wink_Left    # shapes of the face: jaw smile wide round press blink_l blink_r stare brow_up brow_angry brow_sad look_x look_y
skin = Body, Head            # materials that are living skin; hair = and eyes = in the same way
robe = none                  # its robe goes with the legs; without this line it hangs on joints of its own
```

**Robes and stiff parts.** A robe, a coat or a long skirt that reaches the knees and is closed in front and behind is found by its shape, hangs on joints of its own and falls over the knees; a note says so. If something else was taken for one, write `robe = none`.
A figure without a skin, made of stiff parts, is taken when its parts hang on each other in the file: shins on thighs, hands on forearms, all of it on the hips. Each part then follows one joint and does not bend. When all parts hang on one root there is nothing to go by, and `adopt` says what to change.

**Skin, hair and eyes.** No file says which of its materials is skin, so all of them look like plastic until the table has a line for it. `skin = auto` goes by the usual names (`Skin`, `Std_Skin_Head`, `Hair`, `eyebrow001`, `Eye_L`) and covers hair and eyes too;
a name or several, a number from 0 for a material without a name, or `none` decide by hand, and what one line leaves out stays `auto`. A material called `Body` or `Head` is only taken when another is called skin, for many wear their clothes in that picture; a note says so.
Then light enters the skin, hair shines along its strands as they are painted, and eyes are wet. Colours, normal maps and shapes of the face stay those of the file.
In a scene the same three words stand in the block: `model file=bust.glb skin=auto` or `skin=Head hair="Hair, Lashes" eyes=none`. In code it is `m.enliven(geo.Living { skin: "auto" })?` on a `geo.Model`.

- Hair made of cards is cut out where it was blended, for blended cards hide each other in the wrong order: its edges are a little harder. Cards want strands that are painted dark and light; without a picture the shine follows `v`.
- Shapes of a face are known by our names and by those of face capture (`mouthSmileLeft`); others, such as `mouthSmile`, need their `shape` line.
- An eye needs its iris in its picture. An eye of one plain colour gets a wet surface and no more, and a clear shell called `Cornea` in front stays glass.
- Skin with a picture lets less sun through than that of our people, for hair close to a forehead would count as flesh and glow red: ears against the light glow less.

```blood
fn guest(bytes: [u8], map: str) -> cast.Adopted fails { cast.Bad, gltf.Error } {
    cast.adopt(gltf.read_any("guest.fbx", bytes, gltf.Options {})?.model, "guest", cast.Adopt { map: map.clone(), height: 1.75 })?
}
fn dance(mut a: cast.Actor, g: cast.Adopted) { if g.moves.len() > 0 { a.play_clip(g.moves[0].clone(), false) } }    // the clips of the file
```

**Only the moves.** A file with moves, made for any other figure and with or without a skin, teaches them to one of ours: `bones character film archer --move dance.fbx` shows it,
`--move dance.fbx:NAME` one of several; `.glb` is as good. `Cast.learn` finds the joints as `adopt` does, with the same table, and carries turns and travel over to other proportions:

```blood
fn taught(mut a: cast.Actor, bytes: [u8]) fails { cast.Bad, gltf.Error } {
    let got = a.cast.learn(gltf.read_any("dance.fbx", bytes, gltf.Options {})?.model, "")?
    a.play_clip(got.moves[0].clone(), false)
}
```

**Motion capture** as `.bvh` goes the same way: put `dance.bvh` into the `assets` of your game, look with `bones character film ranger --move games/my_game/assets/dance.bvh`, and with `kit` two lines are all (a browser game grows by 200 KB for it, 90 KB packed, and by the file):

```blood
fn begin(mut h: kit.Hero, mut k: kit.Kit) needs { plat.Plat } {
    h.learn_file(mut k, "dance", "dance.bvh", kit.Take { from: 2.0, to: 9.5, looped: true })    // where the game begins; seconds of the recording
}
fn party(mut h: kit.Hero, on: bool) { if on { h.act("dance") } else { h.stop() } }
```

It is a move like any other: it blends in and out, carries the hero along, and gives `step_l` and `step_r` for sounds. The skeletons of the CMU collection, of Mixamo and of Blender are known, others by their names or their shape; the unit, the way up
and the front are found out, and what was guessed or is wrong stands in the log with its line. A foot that stood in the recording stands still here too, on level ground. `looped` looks for the two moments between `from` and `to` that fit together best, so give it more than you need:
a few steps of a walk, a figure of a dance twice. Left out: fingers one by one, the face, two people who touch each other, and stairs. For somebody who is not a hero, `k.recorded(file, actor.rig, how)` gives a number and `k.take(number)` the `anim.Anim` once it is there;
without `kit`, `gltf.read_any` and `learn` as above, then `clip.part(rig, 2.0, 9.5).looping(rig)?`. **Where to get some:** the [CMU collection](http://mocap.cs.cmu.edu) may be used in games, also in those that are sold; the recordings themselves may not be sold on. Read the terms of every other collection first.

`cast.Actor.new(mut batch, g.cast)` makes it live. It has every [socket](CHARACTER_WORDS.md#names), measured on its own skin. Hair, tails, ears and capes swing if their joints are
called so. It has one level of detail, a short skirt swings but does not feel the legs, and recipes cannot dress it.

The other way, `bones character export ranger --move wave,jump --save build/ranger.glb` writes skin, skeleton and clips for other programs. The file faces +Z, as glTF wants it; `cast.adopt`, `learn` and a level read it as it is. In code `Cast.export` gives the model as the engine has it, facing -Z: for other programs call `gltf.turn(mut m)` before `gltf.write(m)`. Cloaks and hair hang still there,
and the paint of `painted` and the shine of hair are the engine's own.

## What it cannot do

Colours belong to corners of the mesh: no printed patterns, no text on shirts. Fingers do not feel what they touch, cloth does not meet the
ground or other people. `painted` has few garments of its own yet; the others are those of `real`, smoothed. No character looks like a certain living person, and none should.
