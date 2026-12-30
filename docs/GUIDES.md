# Guides by topic

`tools/bones guide TOPIC` prints one of these with the README of the package behind it. `3d`, `2d` and `many` say where to begin; the others are about one thing. Each section is a loop: make, look, change one thing, look again.

## start
packages: kit
about: a new game, and the loop of making it
New game: `bones new NAME --kind third` copies a small complete game; `bones help new` lists the kinds (`bones new NAME` alone gives the bare starter). For an idea of your own add `--empty`: the same kind with nothing in it yet, short enough to read whole. It holds a `kit.Kit` (window, sky, camera,
input, sound, menus) and a `kit.Level` read from `assets/NAME.scene`.
1. Change the world in the scene file (`bones guide scenes`); a running game follows it.
2. Change the rules in `NAME.blood`: `step` runs 60 times a second, `hud` draws the interface.
3. `bones go NAME` after every edit: check, tests, playtest and a picture in one. It plays the way that won last time first, on quick builds. At the end `bones preflight NAME`, and `bones go NAME --web --full`: a way looked for anew, on the builds that players get.
4. Is it a game yet? `bones guide play`: a goal, somebody against you, a choice, an answer to every press.
**In a folder of its own**, with one engine for many games: stand there and call the engine by its path, `/path/to/bones/tools/bones new fox`, then in `fox` `/path/to/bones/tools/bones go`. All commands work there, the name of the game may be left out, and what they make lies in its `build/`. `bones pack fox` makes what you hand out, under `build/release/`.
**Several agents on one game**, or several features on branches: `bones feature add my_game shop` writes `games/my_game/shop.blood`. All of the feature goes in there: its state, keys, rules, picture and words, with `shop_tests.blood` beside it. Two lines in `features.blood` join it, and Git keeps those of both branches. Its things in the world go into `assets/shop.scene`, which `g.level.also("shop")` in `.Open` adds; never into `world.scene`, where two branches would meet. For games made with `--empty` for one player; the command says what to add to another. `bones ui add` then writes into `features.blood` as well: the things are in `g.features.bag`, the screens in `g.features.screens`.
**A team**: in the folder of the game, a Git repository, `bones team 5` makes five checkouts beside it. Each agent works in one and commits; `bones join` in the game's own folder merges them, and a branch whose names, keys, sounds or things of a scene the game has got meanwhile stays out, with both places. Change it there, commit, join again; `bones team --remove` clears up. A team is for features that share no thing, no key and no place on the screen. What they share goes into the game first: `bones team wishes.txt`, with a line `shop: what it does` for each, says what that is. In our one trial five agents were a third faster than one, cost twice as much and made the worse game.
`bones api --find "shake the camera"` finds a call by what it does, `bones api gfx.Batch` explains one type.

## gameplay
packages: logic, sprite
about: turn game ideas into mechanics, engine calls and tests
Start with `bones guide --idea "a forgiving platformer with heavy hits but no shake"`. Pick the techniques that serve the request.
Say a rule as you would to a friend: `bones guide "enemies only move when I move"`, `bones guide "a bear runs after me and I hide in a cook's uniform"`. The answer says how it is built, what to settle first and what two rules ask of each other. `bones guide mechanic` lists them all, `bones guide mechanic window permits` prints some whole, each with a tested example.
Inspect signatures with `bones api sprite.Feel`, implement the smallest playable rule, then `bones test NAME` and `bones playtest NAME`.
Blows, landings and pick-ups that are felt: `bones guide hits`.
The complete list follows. Use `bones guide gameplay --short` for names only.

## lighting
packages: gi, gfx
about: bake a room, combine static bounce with live lamps or trace changes in real time
For a fixed room, bake after placing the walls, lamps and emissive materials. Tag an entity `tags=no_bake` to keep it and its children out. Choose a centre at character height inside the playable space.
```
bones scene bake GAME --center 0,1.6,0 --spacing 0.75 --cascades 2 --save games/GAME/assets/room.bgi
```
Add `bake=room.bgi bounce=1` to the existing `sky` block, or put `sky bake=room.bgi bounce=1` under a lighting entity. Restart the game when replacing the bytes. Check `bones scene view GAME` and walk past the volume edge. A missing file falls back to sky. Native and WebGPU share the file. Each cascade adds 6 MiB.
For moving lamps keep direct lights and shadows live. For changing indirect light choose `gi.Gi` and measure GPU time. Use `sun width=3 contact=0.3` for softer sunlight and fine contact shadows. Try `sky roofs=0.9 ao=0.9 ao_radius=0.6` for cheaper interiors with sky lighting. Use `light rect` for panels, `light spot` for a torch, `light point lumen=800 kelvin=2700` for a warm bulb. Supply a type C profile with `ies=lamps/down.ies`. For a sprite game see `bones guide 2d`.
Lamps that the sun outshines throw no shadow by day, by themselves in a scene. For a lamp of your own in the open say `daylit: 1.0` (`gfx.Light`). `k.frame.lamps_yield = true` in `init`, as new games have it, also takes their light by day: cheaper, but the glow under them goes until evening. `k.env.cracks = true` darkens cracks and joints of bricks and rock as the sun sinks; not on phones or in WebGL2.

## 3d
packages: kit
about: games in 3D, from nothing to a game others can play
`docs/uses/games-in-3d.md` is this path with what each step prints. Kinds: `third`, `first`, `boat`, `flight`, `race`; each is a small finished game, so start from the nearest one and change it.
```
bones new my_game --kind third
bones screenshot my_game --play "hold W 1s"      open the picture and judge it
bones scene edit my_game --say "move well by 2,0,0"
bones assets search "something to sit on"
bones playtest my_game
```
Land: `bones guide terrain`. Villages: `towns`. Your own objects: `models`. People: package `cast`. Cars, boats, planes: package `vehicle`.

## 2d
packages: sprite, art
about: games in 2D: sprites, tile maps, lights, platform movement
`docs/uses/games-in-2d.md` is this path with what each step prints. `tiles` is a finished pixel-art game with menus. `rogue` and `platform` are two more, whose levels come from a text and a seed (`bones guide levels`). The shortest platform game is [a recipe](RECIPES.md#a-platform-game-in-pixels). `side`, `top` and `click` are played flat, in a world modelled in 3D.
```
bones new my_tiles --kind tiles
bones screenshot my_tiles --play "hold D 1s"
bones check
```
The level is text in the code, a sign for each cell. Rules live in a struct without graphics: test them with `tools/blood test games/my_tiles`. `bones scene` is for 3D worlds only.
Your own art, from .png, .aseprite or Tiled maps: `bones sprite show FILE` pictures every clip, `bones sprite check GAME` says what is wrong; `art.Shelf` plays it and follows the files while the game runs.
Cards, icons and other stills in one sheet: `bones sprite pack A.png,B.png --with static --save games/NAME/assets/cards.png`. Without `static`, `ruby-1` and `ruby-3` become a clip `ruby`.
Cards, badges, icons and tiles from a text recipe: `bones guide drawings`.

## levels
packages: gen
about: levels made anew from a text and a seed: roguelike, dungeon, platformer, cave, farm, island
Two small complete games to copy, or with `--empty` the same with nothing of theirs in it. `rogue`: from above, five floors, keys and gates, foes, chests. `platform`: from the side, four stages made for the jump of its own hero, checkpoints.
```
bones new my_crypt --kind rogue                       its levels: assets/crypt.level
bones new my_ridge --kind platform                    its levels: assets/ridge.level
bones level check games/my_crypt/assets/crypt.level   faults with line and closest word, and what is dull
bones level show FILE --seed 3                        one level: letters, what stands where, the way that wins it, a picture
bones level many FILE                                 hundreds of seeds: which failed, how different, how dull
bones level new cave --game my_game                   a text to begin from: crypt, cave, farm, isle, ridge, drawn
bones level guide                                     what a line can say
```
How a game reads it:
```blood
text: scene.Watch                                               // in Game; in init: scene.Watch.new(k.path("crypt.level"))
if g.text.poll() is .Some(t) { let r = gen.parse(t)?; … }       // in frame: when the file is there, and again after each edit
let level = r.make(seed.Seed.new(run).of("floor", n))           // the same run and floor make the same level on every machine
let level = r.make_for(s, sprite.Jumper.new(24.0, 24.0, FEEL, BODY))   // from the side, for this very hero
r.choose("depth", "deep")                                       // before make: the game decides a `pick` of the text itself
let map = sprite.Tiles.solids_of(level, 24.0, 24.0)             // where one can stand, for `sprite.Walker`; draw by `level.at(x, y)`
for s in level.spots { … }                                      // foes, chests, coins: what they are is up to your rules
```
- **Worth playing**: a `pick` of two or three plans, `via=hall` for the room one remembers, `place loot chest each in=treasure`, foes where one must pass; from the side ten pieces or more and a line `height`. Mend each `dull:`.
- **Save** the seed, the level's number and the `id`s of spots that are gone: `Kept` in both games.
- **No hitch**: make the next level while this one is played, some `b.step()` of `r.builder(s)` a frame: `Game.dig` in both.
- **A bot for tests**: from above walk `level.tour()`; from the side press `level.proof.presses`, a byte a tick, once the hero stands. So `bones playtest` wins any seed.
- Else: by hand in 3D `bones guide scenes`; under a roof in 3D `bones guide dungeon`; only a random number: `logic.Rng`, or `seed` for one that many places share.

## drawings
packages: draw
about: transparent 2D pictures and sheets from text recipes: cards, badges, icons
Write a recipe, draw it, look, read the notes, change one line, draw again. `bones sprite guide example` prints a pack of 52 cards to begin with.
For a painted look put `palette=orchard finish=gouache light=(-1,-2)` on the picture. `bones sprite guide paint` shows six finishes and eight parts you can recolour. Leave those words out for exact colours.
```
bones sprite guide
bones sprite draw build/card.draw --with "rank=7 size=512"      --draft: a small preview
bones sprite draw build/card.draw --save games/NAME/assets/card.png
bones sprite draw build/card.draw --variants build/cards.txt --save games/NAME/assets/cards.png
```
A block `frame NAME` makes a picture of its own; all of them come as one sheet with a `.json` that knows every name. Your game loads that with `art.Shelf`. A list for `--variants` has one variant a line, `gold-7 rank=7 ruby=#c0a020`: `bones sprite guide variants`. A frame or a symbol that many pictures share goes into a file of its own: `use parts/frame.draw` (`bones sprite guide use`).
The same pictures in another look: `bones guide styles`.

## styles
packages: style
about: one look for drawings and models: outlines, colours, shadows, light; changed in one place
A style is a small text file. See what there is, try one, then say it once for the game.
```
bones style list
bones style sheet --out build/styles.png
bones sprite draw games/NAME/art/card.draw --style cut-paper
bones model look games/NAME/art/guard.txt --style "comic-ink main=#2f6fd0"
```
For models that shall be no toys there are `used` (worn, dark, dull) and `real` (new, quiet colours).
In your recipes, name colours by their role: `ground paper ink main second accent light dark`. What must stay, such as the red of hearts, keeps a colour of its own.
For the game, write `games/NAME/assets/styles.txt`, then draw and export again with `--save`:
```
default low-poly
cards/* cut-paper
units/red/* comic-ink main=#bc3541
units/blue/* comic-ink main=#2f6fd0
```
Look at small things at the size they have in the game: `--with size=38`. A .glb cannot hold outlines and steps of light; the command says what your game needs a shader for. `bones style guide make` leads to a style of your own.

**A whole running game in a style**, with its people, ground, water and sky, natively and in browsers: one line, and nothing is made anew.
```
style art=cel line=3                              in a scene, in an entity such as `air`; a second line below it adds a camera: style art=tape
KitDesc { style: "watercolour", … }               or in code; the scene counts first
k.draw_as("watercolour + old-film")               while it runs; k.draw_as("") takes it off
bones style list --what looks                     the 24 looks: cel, pencil, ink-wash, one-bit, oil, clay, yarn …
bones style list --what cameras                   the 7 cameras that film it: tape, fish-eye, night-vision, old-film …
bones style show cel                              what it can be told
bones screenshot GAME --env BONES_STYLE=cel       a try, without a change to the game
```
Look at your game in it before you promise it: each look loses something, small red flowers or lamps for instance; the README of `style` says what. A picture whose colours must come out as written, without a look: `picture flat 1`.

## many
packages: net, lobby
about: worlds for many: two friends in a room, or strangers on a server
`docs/uses/worlds-for-many.md` has both paths. First question: do the players trust each other?
- **Friends who trust each other, 2 to 8, for a match**: a room of `net`. Everybody's machine plays the same game and only keys travel, so a changed game can cheat.
- **Strangers, or a world that goes on without them**: a server with `realm`. It decides everything and has accounts and a store. `bones guide realm` prints its README.
```
bones new my_coop --kind coop
tools/net-two.sh my_coop "120 20 5"                                       two windows, 120 ms there and back, 5 % lost
bones new my_party --kind party                                           up to sixteen on the host's machine, with a lobby
bones share my_party                                                      the game with its rooms on one port: any tunnel in front, one link for all
bones new my_world --kind world                                           a small world on a server, with accounts and saving
bones new my_town --kind world --walk click                               the same walked with clicks and taps; whoever comes back is known by a key that the machine or browser keeps
bones run my_world                                                        its server and a player; again: another player; --window to play
bones run my_world --crowd 100                                            simulated players
bones stop my_world
bones pack my_world --server                                              the server alone, one file for any Linux container, with a Dockerfile
build/realm-data say FOLDER "Update in 5 minutes"                         tells everybody who is in the running world
```
A bad line, tried at home: `BONES_LAG="120 20 5 1" bones run my_world` (ms there and back, jitter, % lost, % twice). A server of yours anywhere, full of players: `build/swarm visit url=udp://ADDRESS:PORT key=KEY game=my_world players=30` ([swarm](../tools/swarm/README.md)). A test that nothing players own is made or lost, whatever comes twice, late or in a crash: `realm.trial`.
A fault of last night on a server: start it with `--record FOLDER`; `--replay FOLDER` then plays the same again without sockets, hundreds of times as fast, and names the first tick, thing and number that come out otherwise; `--replay-thing 17` follows one thing. A recording is data about people: names and messages are in it only with `--record-words`, passwords and keys never (`bones guide realm`, "A recording, to find a fault").
Say how many players it carries only with numbers you measured, and say how.

## scenes
packages: scene
about: the world as a text file: check, map, view, edit, undo
A scene file lists entities and their blocks: models, houses, lights, effects, sounds, people, cars, triggers. `bones scene blocks` prints every block with its fields.
```
bones scene check GAME                          layout, reachability, missing files, with a map
bones scene view GAME --camera 8,6,8,0,1,0      the real picture
bones scene export GAME --save build/level.glb   all of it for Blender, three.js or another engine
bones scene near GAME --name well               what stands around it
bones scene edit GAME --say "move well by 2,0,0; set lamp light.power=8"
bones scene undo GAME
```
**By hand:** in a build for trying, F2 (or two fingers held) stops the round, and what one drags changes its own lines of the file: `entity barrel at=5.2,0,3.4` becomes `at=1.3,0,14.03`. What a rule places stays with its rule until "Set free" makes `spot at=…` lines of `place row of 3 …`. In a browser the tool that opened the page writes the file. Not in a game with several players, nor in builds for players.
The same tree twenty times looks unfinished: write `vary` beside `terrain`, and give a `path` something to be laid with: `path points=0,20;0,-8 width=2 of=stones` (cobbles, planks). What covers the ground, plants, the hour and the weather: `bones guide ground`.

Every block at work: `games/scene_view/assets/yard.scene`. `bones scene guide` prints the edit and place commands. Give places as relations ("place along the street, every 6 m"), not as numbers: the rules keep them true.

## library
packages: asset
about: ready models, materials, decals, effects, sounds and tunes, found by words
Look here before you make something. Everything is small text you may change after copying.
```
bones assets search "something to sit on"       names, sizes and a picture
bones assets show chair                         one entry closely
bones assets use chair GAME                     copies it into games/GAME/assets, with the line for a scene
bones assets sheet models                       everything of a kind; also materials, decals, effects, sounds, tunes
```
For files from elsewhere: `bones assets check|info|convert FILE`, with .fbx, .glb, .gltf, .obj, .stl or .ply, and .bvh for motion capture. `check` says whether the file is correct and whether the shape is sound: holes, faces turned inwards, two colours in one plane, a size that is a unit off. To add your own: the file under `library/KIND/`, a line in `library/words/KIND.txt`, `bones assets index`. A file that holds several things gives one of them to a scene with `model file=props.glb part=barrel`.

## models
packages: model
about: shapes from text recipes
A recipe is a short text that becomes a mesh with materials. `bones model guide` prints the one page to begin with, `bones model guide shapes,changes` single topics in full, `bones model guide lowpoly` the rule of a set with few flat faces. Finely detailed, with painted maps and a skeleton, for what is looked at closely: `bones sculpt guide`; for everyday things stay here. `dirt=#c8d2d8` on `style`, a part or a `material` is the colour of what gathers in corners.
```
bones model look games/NAME/assets/chair.txt    turntable, 40 pixels with an outline, and report: open seams, floating or too thin parts, triangles; --draft is quicker, --large shows small detail
bones model view FILE --view "35 20" --zoom 2   one closer picture
bones model view FILE --size 96 --transparent --save games/NAME/assets/chair.png   the same as a picture for a 2D game or a menu
bones model look FILE --clip "open 0.8"         that moment of a clip, from all sides; --clip open: twelve moments of it
bones model look FILE.glb                       a finished model or an exported person, from all sides; view shows it in one picture
bones model look FILE --cut x                   cut open: what is hollow, how thick walls are; --cut y=0.4 at a place in metres
bones model compare FILE --ref photo.png        what differs, in words
bones model check A.txt,B.txt               one line when all are sound, else each fault with its line and the way out; --long: every place
bones model params FILE                      what --with can set, with the values it has
bones model lods FILE --lods 0.3,0.1            how it looks with fewer triangles, and what every part costs
bones model view FILE --variants LIST --save games/NAME/assets/all.png   one recipe, many versions in one sheet
```
Few faces: `style art=low-poly` in a recipe builds it in flat faces and one material; `lods` and `export --lods` build its far levels anew from the recipe, whole and coarser, instead of thinning them out. Ten ready ones in one hand: `bones assets search "low poly barrel"`.
A line such as `must seat.top < 0.5`, `must leg on ground` or `must open clear` is a promise: `look` and `check` measure it and say when it is broken (`bones model guide promises`).
Recipes share a body with a line `use parts/body.txt`, and `use barrel` brings a model of the library: `bones model guide use`. In a scene: `model file=chair.txt with="height=0.9"`; what the recipe uses and prints lies in the assets too. For other programs, or for levels of detail in a big world: `bones model export FILE --lods 1,0.3,0.08 --save build/chair.glb`. Every part is a node there, with its name and pivot; `--list` prints them, `bones model guide export` says more. Rims, inlays and other thin trim that break in a level get the mark `keep` on their line.
For a page: `bones model export FILE --for web --save build/chair.glb`, about a third of the bytes, and it says what the file weighs and takes on the card. A kit: `bones model export barrel,crate,chest --atlas --save build/kit.glb`, each a part under its own name on one set of maps; `--no-maps` for plain colours that the game paints itself.
A list has one variant a line, `red-king body=#c02030 height=1.4`; `bones model guide variants` says more. `bones model export FILE --variants LIST --save FOLDER` writes a .glb of each, and `bones model check FILE --variants LIST` says which are sound. All pictures have one scale; `--base 38` makes them for a board on which a base is 38 pixels wide.

## materials
packages: mat
about: textures from words or recipes
```
bones mat show "old mossy brick, wet"           what the words gave: a ball, a slab, the textures
bones mat refine brick --say "darker, cracked" --save games/NAME/assets/wall.mat
bones mat list                                  names of the library; bones mat print NAME shows a recipe
```
In a scene: `material say="old mossy brick"` or `material file=wall.mat` beside a `mesh` or the `terrain`. In code: `kit.Skin.make("planks", "", 256)`, then `on(mesh, tint)`.

## characters
packages: cast
about: people and other figures: put one in, make your own, change them, make them move
In a scene file one line makes a person: `npc who=ranger color=#6a2f4a seed=5 does=stand say="Mind the well."` Ready: ranger, explorer, knight, witch, robot, fox, giant, keeper; `who=baker-7` is a townsperson from a number. Without `who` the seed chooses.
```
bones scene blocks                                    every field of npc
bones character new hero --look facet                 a game with one figure to change: games/hero/hero.blood; looks: facet, painted, real
bones character sheet hero                            the figure from all sides; --view portrait,nape,hands for parts, larger
bones character describe "tired old wizard, blue robe"   somebody from a sentence: picture and recipe
bones character check hero                            faults: what comes through clothes, budgets, flicker
bones character film hero --move wave                 a move from start to end; --move moves.txt:salute: a recipe of yours, below its line `=== salute`
bones character list haircuts --look facet            what there is, with pictures: wardrobe, gear, poses, moods, moves
bones character words face                            looks a word up
```
Not only people: "frog man in a cloak" has the head of an animal (`animal_head kind=`), "stone golem with moss on its shoulders" is built from boulders (`golem`), "small and round" has large eyes (`body proportions=round`); `headwear kind=` has nineteen hats and helmets. A cloak or a long skirt hangs and swings by itself. `face female=0..1`, `taper`, `arch` and `throat` shape a natural face (`look real`). Hair also `bald`, `balding`, `choppy`; `hair crop grey=0.4 thin=0.6` greys and recedes. Figures of pixel art in a 3D world: `standee coat=#a03840 hat=#708090 clip=walk high=1.8` in a scene.
Change a line of the recipe and draw again: nothing is built. A slip is answered with its line and the nearest word.
The player: `kit.Hero.cast(mut k, mut world, "knight", cast.Options { height: 1.75, without: ["sword"] }, at, yaw)`. Your own text goes through `cast.from_text`. In code without kit: `cast.make`, then `cast.Actor`. All moves of `anim` work on all of them.
A move that goes on until told, such as sitting: `loop FROM TO` in the head of its recipe, and `actor.stop` lets it end; `gaze off` there leaves head and eyes to the move. Something long in both hands: `a.both = .Some(cast.BothHands {})`, then `a.lead("0 at 0.1 1.1 0.3 up 0.2 0.9 0.4; 1 rest")?` while a move plays.
A person who comes later, after a title without anybody: `k.expect("witch", looks)` in `init`, and nothing stops when they come. In a game seen from above: `hero.look.behind = .Outline` shows them behind walls, with another `line` for foes, and `k.reveal(hero.at(k.alpha()), 3.0)` right after `film` opens roofs and walls round them. Give what you draw yourself a body in the level's world, or it hides people without a line.
Whoever speaks: `bones guide voices`.
From the first figure to a hero, step by step: `docs/CHARACTERS.md`; every word with its range: `docs/CHARACTER_WORDS.md`.

## effects
packages: vfx
about: particles from words, and their faults
```
bones vfx describe --say "the boss lands"   sheet, faults, line for the game
bones vfx refine NAME --say "longer sparks" --save FILE.vfx
bones vfx review hit_impact    --game, --style cel, --film x.png
```
Once `k.effect("hit", "the sword hits metal")`, then `k.burst("hit", pos)`. In a scene: `effect name=fire`.
`burst` is one event: a loop such as fire plays for its own seconds and fades. What goes on: `g.flame = g.k.emit("fire", vfx.Place { pos })`, until `g.k.fx.stop(g.flame)`.
Good: half a metre, brightest in 3 frames, over in 0.4 s, white only in the core. Bad: "huge white explosion": it hides who was hit.
A shot that flies and arrives, in a kit game: `k.shoot("bolt", from, to, 20.0)`, then each tick `for a in k.fx.arrivals() { k.burst("sparks", a.at) }`. Marks and signs: `even yes` for `meshes`, the looks `disc hoop dashes square cross arrow`, or a picture of yours (`k.fx.add_picture`, then `picture N`). `shadow no` keeps dust from throwing any. On a torch in a hand: `k.fx.carry` once a picture.
Without air, as on the Moon: `stage airless` to review it, `sky look=airless` in the scene to have it.
Browsers without WebGPU move them by the processor: at most 12,288 particles at once, and `collide scene` meets only the ground. `?gpu=webgl2` in the address shows it on any machine.
A blow, a shot, a blast, a landing or a pick-up needs more than an effect: `bones guide hits`.

## hits
packages: kit
about: blows, shots, blasts, landings and pick-ups that are felt, with one call
`k.hit(word, kit.Hit { pos, … })` plays all of it in one tick: an effect turned along the blow and scaled by its power, bits of what was hit, a lamp, a push of the camera, a sound at that place, the gamepad, a mark; weaker from afar.
```blood
k.hits("")                                         // once, before k.ready(): the first blow is not late, and the settings get their page
// A sword meets a wooden dummy.
let still = k.hit("heavy", kit.Hit { pos: at, dir: swing, of: "wood", who: d.who })
g.hero.still = still                               // both stand still for these ticks, and nobody else does
d.c.still = still
// A shot ends where its ray does: place, side and stuff come from the ray.
if g.level.world.ray(eye, ahead, 80.0, filter) is .Some(h) { let _ = k.hit("shot", kit.Hit.on(h, ahead)) }
```
| Word | For | Word | For |
| --- | --- | --- | --- |
| `light` `heavy` `critical` | blows by hand | `block` `parry` | a blow that was stopped |
| `shot` | a bullet, an arrow | `break` | a thing that comes apart |
| `blast` | near and far alike: it reaches 40 m | `pickup` `heal` | something good |
| `land` `slam` | feet and heavy things: `hero.landing()` is the `Hit` | your own | a line in `k.hits` |

- `dir` is the way of the blow. Without it nobody sees where it came from. `power` is 1; 0.5 is half of it, 4 the most.
- `of`: `stone wood metal glass ice earth grass sand snow water flesh cloth magic`, or `air` when nothing breaks off. Nothing bleeds.
- `who` is a number of yours above 0. Draw that one with `k.batch.push_tinted(m, at, k.flash(who, tint))` and add `k.flinch(who)` to its place; a `kit.Hero` does both by itself when `hero.who` is set.
- `still` goes to `Hero.still`, `Chaser.still`, or a number that you count down where you move a thing. Never stop the whole game: others play on.
- Let the blow land when the blade arrives and not with the key, or the stop feels like a late answer.
- Another table, a line each: `k.hits("heavy stop=3 push=0.8\nstomp stop=6 cloud=hit_slam\nof slime bits=slime_burst sound=squish")`. `kit.HITS` and `kit.STUFFS` are the tables with every word explained; an effect or a sound of yours by a name in them is played in place of the built-in one.
- Ten at once push the camera hardly further than one, and flashes after the first are dimmed. Players turn both down in the settings; "reduced motion" stops the shaking.
- In a game over the net call it where the event is seen, on each machine. Only `still` belongs to the rules, and it is the same everywhere.
- Look at it in slow steps: `bones sheet NAME --times "2,2.03,2.07,2.1,2.2,2.4" --play "wait 2s, click"`. Does one see where, how hard, from where and what was hit?
## sounds
packages: mixer
about: sounds from words, tunes from text, and what is wrong with a sound file
```
bones sound render "heavy wooden door slams" --save build/door.wav    report and spectrogram
bones sound analyse games/NAME/assets/theme.qoa                       loudness, clicks, silence
bones sound list                                                      presets
```
Two words that each name a sound ("sword whoosh") give one of them, and the command says which: render both and play them together.
In code: `k.sound("coin", "coin")`, then `k.hear("coin")` or `k.hear_at("coin", pos)`. In a scene: `sound say="crackling camp fire"`.
- **Never twice the same**: `"boot in dust, varied"`, or `takes 4` in an `.sfx` file, makes four versions. **Not a wall of noise**: `mixer.Play { most: 4 }` plays the four loudest of one sound at once.
- **From above**, a hero is heard where the camera looks with `KitDesc.ears: .Subject`.
- **A tune is a text** you can change: voices, key, chords, notes in letters. Copy one with `bones assets search "boss music"`, then in a scene `sound name=harbour file=harbour_morning.tune loop=no`, the last one of a scene plays; in code `k.tune("boss", text)`. Voices marked `with danger` come in at the next bar with `k.layer("danger", foes > 0)`. The grammar: [mixer](../engine/mixer/README.md).
- **Listen**: `bones sound page games/NAME/assets --save build/sounds.html` has all sounds and tunes on one page to play and mark. `bones sound level games/NAME/assets` brings tunes to one loudness and names sounds that stick out; `bones sound alike a.sfx,b.sfx` says which are taken for each other. The numbers find faults, not beauty: a person has to listen.

## voices
packages: 
about: somebody speaks: recorded sentences with moving lips, bubbles and subtitles
Put recordings (Ogg Vorbis, QOA or WAV) into the game's `assets/voices`:
```blood
k.say("voices/hello.ogg", "Good evening!", "Mira")                  // once, when it happens; `true` behind it waits until all have finished
a.face = anim.Face.of(.Happy).over(k.speaker("Mira", head))         // every tick, `head` a hand above it: voice, bubble and lips have a place
if !k.saying("Mira") { … }                                          // and k.hush("Mira")
```
The second text is what is said, a key of the game's texts, or a file of subtitles (`.srt`, `.vtt`). Without `speaker` the voice comes from nowhere and the words stand at the lower edge. The music goes down meanwhile, and "Voices" and "Subtitles" appear in the settings. Lips are guessed from the sound itself, in any language: jaw and round lips follow well, of the closed lips of m, b and p about half. `games/voices_demo` is all of it. A line of a film: `theatre.Stage.recording`. Without recordings `theatre` lets actors babble a text with its melody.

## terrain
packages: terrain
about: land from words
`bones terrain look "alpine valley with a lake and snowy peaks"`, `terrain map` for rivers and heights from above, `terrain print` for the recipe to tune by hand.

## towns
packages: town
about: houses, villages, cities
`bones town look "timber river village with a chapel and a market"`. Single houses in a scene: `building kind=inn style=timber`; people can walk in. With `breaks=yes` it can be shot to pieces, blown up and burnt down. A castle with a round great hall and a throne: `building kind=castle plan=rotunda style=stone seed=3`. The plans are court, ring, wall, gate, double, spur and rotunda; without one the seed picks among the first six.

## figures from files
packages: cast, gltf
about: take in a figure made in another program: what the report says, what to correct, what to switch on in the export
Put the file into the game's `assets` and look at it first. It may be `.glb`, `.gltf` or `.fbx`.
```
bones character adopt games/NAME/assets/hero.glb          can it have our skeleton? a report, and one picture: all round, near, in moves, moving, from afar
bones character adopt games/NAME/assets/hero.glb --own    it keeps its own skeleton and clips, whatever it is built like
bones character adopt games/NAME/assets/hero.glb --save games/NAME/assets/hero.map     the table of joints, to correct
bones assets check games/NAME/assets/hero.glb             is the file itself correct
```
**Which of the two.** With our skeleton it can do all moves of `anim`, look at things and hold them; it must be built like a person, with two arms, two legs and a head. With `--own` it can do what the clips in its file show, found by words in their names: idle, walk or move, run, attack, hit, die. An animal, a machine or a monster with four arms goes that way.

**What the report says, and what to do**

| words | what to do |
| --- | --- |
| `maps: colour 4096 x 4096, drawn at 2048` | nothing is drawn larger than 2048: make the picture smaller, the file shrinks and the look stays |
| `enlarged` | all maps of a material are kept at the size of its largest: bring them closer to each other |
| `on the graphics card` | what the maps take while the game runs. For phones and browsers without WebGPU make a packed file with the line that stands below it |
| `the file is in centimetres`, `24 units tall: made 1.75 m` | right as it is, or give `--height 2.1` |
| `not in the file, so placed by …: toe_l` | nothing, unless the file does have that joint: then a line `toe_l = ITS NAME` in the table |
| `found no joint for …; say which it is in a table` | those lines are needed; the names of the file stand behind it |
| `looked into the part … turned round` | mended for the game. In the other program recalculate the normals, so that the file is right as well |
| `skin, hair or eyes by name` | `skin = auto` in the table makes them look alive |
| `its robe or skirt hangs on joints of its own` | nothing; `robe = none` if it was no robe |
| `no jaw, lids or known shapes` | the face stays still. If it has shapes of its own, name them: `shape blink_l = NAME` |
| `mesh … is left out: it hangs on no joint` | bind it to a joint; a helmet to the head |
| `stiff parts that do not hang on each other` | shins under thighs, hands under forearms, all of it under the hips; or `--own` |
| `this is not built like a person`, `more than two arms` | `--own` |
| a picture that was not found | export with the pictures inside the file, or lay it beside the file |

Then look at the picture: elbows, wrists and feet near by; the three called `moving` for skin that stays behind; the small ones for whether one knows it from afar. A limb that turns the wrong way is nearly always one wrong line in the table.

What to switch on in the other program: `bones guide "exporting figures"`. In code: `cast.adopt` or `anim.Own`, both in `docs/CHARACTERS.md` under "A model from elsewhere".

## exporting figures
packages: cast, gltf
about: what to switch on in Blender, Maya, Substance and the shops, so that a figure comes over whole
*Tried* means that files which this program wrote were read here; we did not press the buttons ourselves. *Manual* means that its maker's documentation says so.

- **Blender**, glTF 2.0, format `.glb`. *Tried:* files of its exporter 1.2 to 3.4, and FBX of Blender 2.75 and 2.79. *[Manual](https://docs.blender.org/manual/en/4.5/addons/import_export/scene_gltf2.html):* keep UVs and Normals on; tangents are not needed, Bones works them out. `Apply Modifiers` writes the mesh as you see it, but then [no shape keys](https://docs.blender.org/api/current/bpy.ops.export_scene.html): apply by hand before if the face has some. `Use Rest Position Armature` on, `Export Deformation Bones only` on for rigs with many helpers, bone influences 4. Leave compression off: Draco and meshopt are not read here, and the report says so. A normal map is a picture with +Y up, through a `Normal Map` node. Materials show both sides unless `Backface Culling` is on; for closed bodies turn it on.
- **Maya**, FBX. *Tried:* FBX 7400 and 7700 that Maya wrote. *[Manual](https://help.autodesk.com/cloudhelp/2016/ENU/Maya/files/GUID-6B99E42D-1296-41DD-A103-899F858FBDF0.htm):* `Smoothing Groups` on, `Deformed Models` with skins and blend shapes on, `Animation` on and `Bake Animation` for constraints and IK, `Embed Media` on so that the pictures come along. `Triangulate` may stay off, for polygons are cut here.
- **Substance 3D Painter.** *Manual, from extracts only:* the template for metal and roughness with the map `Normal OpenGL`. DirectX maps are recognised and turned round, with a note, unless the picture comes packed as KTX2.
- **Sketchfab.** *[Manual](https://sketchfab.com/developers/download-api/downloading-models):* its glTF is an archive with `scene.gltf`, `scene.bin` and a folder `textures`, skins and moves included. Unpack all of it and keep it together. Not tried.
- **Fab.** *[Manual](https://dev.epicgames.com/documentation/en-us/fab/asset-file-format-and-structure-requirements-in-fab):* sells FBX, GLB, glTF and others, also formats of single engines, which Bones does not read. Look before you buy that GLB, glTF or FBX is among them. Not tried.
- **Mixamo.** Its joint names are known here. The download itself was not tried, for it needs an account.

A licence to use a model in a game is not always one to put its file on a web site where everybody can take it: read it before you publish a browser game.
Then `bones character adopt` tells what arrived: `bones guide "figures from files"`.

## detailed figures
packages: sculpt
about: an armoured figure, a ship, a gate, a rock: painted maps and a skeleton from a text of parts and plates
For what is looked at closely. Everyday things are quicker with `bones model`, people in plain clothes with `bones character`.
```
bones sculpt guide                                      the one page to begin with
bones sculpt look build/knight.txt                      eight pictures, and what is wrong with its line and the cure
bones sculpt export build/knight.txt --save build/knight.glb
bones sculpt export build/knight.txt --piece helmet --save build/helmet.glb      a line `wear helmet …` in the text says which parts
bones sculpt look build/sage.txt --face happy,talk,blink      its face in these moods; `export --shapes` adds the usual shapes for other programs
bones sculpt export build/knight.txt --exact --save build/knight.glb      maps as PNG to paint on, nearly twice the bytes
bones sculpt export build/knight.txt --for web --save build/knight.glb      for a page: a third of the bytes; --map 2048 for what is seen from within a metre
bones sculpt export build/knight.txt --piece all --save "build/knight_{piece}.glb"      every piece of armour a file
bones sculpt look build/knight.txt --view 35:30 --beside ref.png      from the place of a reference picture, both on one sheet
```
- **States in one text**: `param wreck=no`, `if wreck` with lines below it, `make crashed wreck=yes`; then `--with crashed` for `look` and `export`. `use pod` puts another text before this one.
- **What the game paints or needs to find**: `mat accent #b03418 dye` stays a material of its own, `clear=0.5` is glass, `point muzzle at=(0,1.2,-0.8) to=(0,1.2,-2) bone=hand_r` an empty node: `anim.Acting.at(own, model, "muzzle")`.
- **Faces live**: `head eyes=#54482f moves` blinks, talks and shows feelings; a creature gets eyes with lids by `eye eyes gold (0.09,0.34,-0.16) r=0.03 look=(1,0,-0.3)`. In a game, after `cast.adopt`: `a.face = anim.Face.of(.Happy)`. As a worn head it fits all but people with `bones=few`.
- **Creatures move**: `bone` lines, one `leg` line for each pair, one `gait` line; the ground passes at stride / (duty x time) metres a second. `clip attack 1.1` with moments below it is a blow: `bones sculpt look x.txt --clip "attack 0.5"`. `anim.Own` plays them by name.

Walls, windows and gates that fit each other, on one set of maps: a line `module` for each, as in `library/sculpts/masonry.txt`; a scene takes one with `model file=masonry.glb part=window`. Ground that fits itself: `tile=1.2,1.2`, as in `library/sculpts/ground.txt`.

## building from pieces
packages: pieces
about: a town, castle or station from pieces that fit, that players can build on
A set is a text: pieces, what their sides show, and a plan. Copy one of the two there are and change it:
```
bones pieces print harbour --save build/mine.pieces     or station
bones pieces check build/mine.pieces                    what fits nothing, what is missing, where one cannot walk
bones pieces sheet build/mine.pieces                    all pieces with their sides named
bones pieces look build/mine.pieces --seed 7
bones pieces guide                                      every word, and how a game uses it
```

## films
packages: seq
about: shots, moves and words in a scene, with a critic; a film from a file is `videos`
A `.film` file next to a `.scene` file: shots in camera language, moves, words, fades. Named things of the scene are its actors.
```
sequence arrival 8
shot
  0 "wide shot of the mill, slow crane down"
  4 "medium shot of elsa, slow push in"
say
  4.5 "You came back." for 2
```
```
bones seq critic games/NAME/assets/intro.film    framing, hidden subjects, walls, and words that mend a shot
bones seq sheet games/NAME/assets/intro.film --times 0,2,4,6
```
In a game: `kit.Film.open(k, "intro")`, `follow` once a frame, `show` instead of `Hero.film`.

## screens
packages: 
about: display, inventory, shop: text files
A screen of a game is a text file in its assets. It is taken anew while the game runs, as soon as you save it.
```
bones ui list                      the ready ones, with a picture
bones ui add my_game bag           puts one into the game, with the Blood it needs, working at once
bones ui look my_game/bag --all    five themes, desktop and phone, on one sheet in a second; no game needed
bones ui check my_game/bag         every theme, six sizes, letters of 150 %, right to left, empty lists
bones check my_game                a wrong word or value in a screen: its line and what exists
bones screenshot my_game --play "wait 1s, press I, wait 1s, drag 272 231 to 488 231, wait 0.5s"
```
```text
screen bag key=i pad=y                                  // a window opens with key and pad button
  window "Inventory"
    row
      grid items columns=8 cells=40                     // one for each of `items`, with empty places up to 40 (fewer on a phone)
        slot icon={icon} count={count} tone={rarity} picks=chosen moves=move drops=drop
      card w=220
        column items at=chosen empty="Choose a thing"
          heading "{name}"
          button "Use" does=use off=count<1
sample                                                  // for `ui look` only
  items name icon count rarity
    "Red potion" potion 12 uncommon
```
```blood
@derive(ui.Shown) pub struct Bag { coins: u32 = 0, items: Vec<BagItem> = [] }   // BagItem too; enums are words
g.screens.show(mut g.k, "bag", g.bag)            // every frame, after the world is drawn
if g.screens.did("use") is .Some(i) { .. }       // the row, told once
if g.screens.moved("move") is .Some(m) { .. }    // dragged from m.0 to m.1, by keys and pad with Enter or A
g.screens.open(mut g.k, "shop")                  // from your rules; also shut, is_open, num, text
```
**Where**: `top-left top top-right left center right bottom-left bottom bottom-right`, or a `window`: it stops the round and frees the mouse.
**Holders** (what is indented below): `row column grid list tree panel card tip`. With a list's name one for each row: `where="price<=coins"`, `empty="..."`, `most=5`, `at=chosen`. A box takes `w= h= gap= pad= align=`; `w=fill`, `w=40%`. On a phone rows of boxes fold.
**While playing**: abilities with cool-downs, a wheel, marks in the world, and lists of the file's own, trees: `bones guide abilities`.
**Parts**: `text small heading title number "words"` · `icon coin` · `picture map` · `bar health of=max icon=heart tone=danger` · `gauge` · `button "Buy" icon=coin does=buy off=price>coins` · `slot icon={icon} count=n badge=new|better|worse|worn locked=!open faint=used lacks=price>coins wait=left of=10 lasts=share key=1 moves=name drops=name` · `option "Row" picks=chosen` · `toggle slider choice field tabs` with `sets=name` · `table players on=me` with `col "Score" "{score}" right` · `map` · `prompt` · `spring rule space` · `draw name`: a room you fill in Blood, `if g.screens.room(mut g.k, "name") { .. g.k.ui.close() }`.
**Values**: `{coins}`, `{time:clock}`, `{time:lap}`, `{speed:1}`, `{share:%}`, `{boss.name}`, `{nr}` the row. `if=quest` shows a line only then: `if="coins>=5 and !sold"`. `tip="words"` on any part.
**Colours** `tone=`: `accent good warn danger quiet`, `common uncommon rare epic legendary`, `#ffcc00`.
**Pictures**: every `icon=` takes an icon of the engine or a file: `icon=bread` is assets/bread.png. `coin`, `heart` and the other signs of the engine go before a file of that name: call yours otherwise, or hand it over with `g.screens.picture`. Small ones keep their pixels sharp.
**Larger sets**: `slot … right=menu over=seen` tells the right button and the pointer: `did("menu")`, `g.screens.over("seen")`. `icon=things:sword` is one part of a sheet, `assets/things.png` with its `.json`. `field secret` hides a password, `field focus` has the cursor when it comes up; `g.screens.write("chat", "line", "")` empties one, `g.screens.choose("bag", "it", 0)` chooses a row. `case=as-written` keeps small letters where a theme writes capitals, `fixed` holds a form in its place.
**Drawn by you**: `look=orb` on a button, a slot, a window or any box, then `g.screens.look(mut g.k.ui, "orb") { c, own => … }`: only the drawing is yours, keys, touch and focus stay. In code `u.look_last`.
**Your own part**, used like any other: `part price` on the left edge, its lines below, then `price of=12`, where it says `{of}`.
**The look** is the theme's: `KitDesc.theme`, see bones guide interface; one of your own, before a game has it: `bones ui look my_game/bag --theme my.theme`. Texts `"@key"` come from the game's words.

## equipment
packages: logic
about: armour, clothes, weapons and tools that people put on and take off while the game runs; saving, shops, guards
**All in one command:** `bones ui add my_game wardrobe` puts a window (key I) with slots and bag beside the hero, a list of things and saving into the game. Change it from there. The command makes the hero a character of `cast`, which it must be.

**The things** are lines of `assets/gear.txt`, taken anew whenever you save it:
```text
steel helmet    armour=4 price=30     = helmet color=steel plume=red
breastplate     armour=6              = cuirass color=steel + pauldrons color=steel
wizard robe                           = robe color=blue
great sword     takes=off hand        = blade long=1.2
dagger          slot=main hand, off hand = blade long=0.3
horned helmet   slot=head armour=5    = file horned.glb
lucky charm     slot=charm luck=2     = nothing
```
Left of ` = `: the name and what your rules want to know. Right of it what it looks like: words of a character's recipe with ` + ` between them (`bones character list wardrobe`, `gear`), `file NAME` for a model of yours, or `nothing`.
Slots: `head face neck chest shoulders arms hands waist legs feet back`, `main hand`, `off hand`, and any you invent. Most words know theirs; else say `slot=`. `takes=` what else it fills, `not=` what cannot be on with it.

**In the game** (an `Actor` from `k.actor` has the same calls):
```blood
let off = g.hero.equip(mut g.k, "great sword")      // puts it on; gives back what came off for it: Vec<str>, for the bag
let off = g.hero.unequip(mut g.k, "head")           // a slot, or a thing by its name
g.hero.equip_in(mut g.k, "off hand", "dagger")      // for a thing that fits two slots
let line = g.hero.worn()                            // "head=steel helmet; main hand=great sword": save this text, send it
g.hero.wear(mut g.k, line)                          // puts on just that; "" is bare. The same line again costs nothing
let armour = g.k.gear.sum(g.hero.worn(), "armour")  // for your rules; one thing: g.k.gear.number("steel helmet", "price")
g.hero.ready(mut g.k, ["gold helmet"])              // makes it ahead: for a shop. A hero's list comes ready by itself
g.hero.act("slash")                                 // a blow, after hero.learn("slash", kit.SLASH) in init; whom it hits is for your rules
```
What is worn moves with the body, throws its shadow and hides what lies under it. Until a new thing is made, a few pictures, the old one stays.

**A new round** keeps all that is worn. To begin bare, in `restart`: `g.hero.wear(mut g.k, "")` and empty your bag; with the wardrobe `g.wardrobe_new([])` does both. Its bag is `g.wardrobe.has.bag`.

**In a scene:** `npc who=baker-3 wears="head=steel helmet; main hand=iron sword"`. A thing to find is an entity with `gear name="steel helmet"` and `pickup`: `for q in g.level.take(g.hero.body.pos, 0.7) { bag.push(q.0.clone()) }`.

**Your own model** (`file helmet.glb`): modelled round our figure with its joints (`bones model guide`), it bends with the body; without joints it sits on the head, hand or back. `hides=hair` or `hides=nothing` says what goes under it. A note `gear` in the file with `body=hips:0.172,0.110;chest:0.178,0.113` (half width, half depth in metres of the body it was made round) fits it to slim and stout people.

**Saving:** `@derive(logic.State) pub struct Kept { bag: Vec<str> = [], worn: str = "" }`, `logic.save("me", kept, 1)`, `logic.load("me", mut kept)`, then `wear`.

**Limits:** only people of `cast` wear things. Boots of leather show through a tight greave; a wide gown lets the tip of a hip plate through. `look painted` has soft edges. People of one recipe and height share a thing, others each take 0.08 MB for it; a sculpted one takes about 20 MB, once.
A slip is named in the console: `gear: there is no thing "steel helm" in the list; near it: steel helmet`.

## abilities
packages: 
about: on a screen from text while one plays: abilities with cool-downs, a wheel to choose from, marks over things, skill trees
**`bones ui add my_game abilities`** puts a ready file into the game, with its Blood and its keys: four abilities, a wheel on Q, bars over foes. Change it with these words, which stand beside those of `bones guide screens`; the kit gives them their keys, buttons and places.
```text
given                                                   // lists of the file's own, that never change; `-` is an empty place
  skills icon of act: sword 0.6 strike, flame 4 fire    // or a row on each line below. The game's `skills: Vec<f32>` adds what changes: `it`
  tools name icon: Sword sword, "Old key" key
abilities skills action={act} icon={icon} wait=it of=of does=cast     // key, click, thumb button; `did("cast")` only when it is ready
wheel tools "{name}" action=tools icon={icon} sets=tool               // open while the key is held; also says= count= locked=; `did("tool")`
mark over=chest up=1.4                                  // an entity of the scene, or over={at}, a `math.Vec3` of your struct
  prompt use "Open" reach=2.5                           // the nearest answers: `did("use")`; hold=0.8
  marker flag                                           // at the edge when out of sight; small
mark foes over="foe_{nr}" up=2                          // over each of a list
  bar health of=max text="{name}"                       // hidden while full and behind walls
  says "Halt!" who="{name}" if=angry
```
`action=` names an action of `k.bind`. Places come from the `kit.Level` that the game draws.
`slot {kind.icon} tip="{kind.name}" says="{kind.about}"`: the row of the list `kind` under `given` that begins with the word in the thing's `kind`.
Icons: `heart star coin shield sword bolt potion key map flag gem bag flame leaf skull eye target lock trophy clock user home play pause check close plus minus info`. Any other is a picture of yours: `icon=snow` is assets/snow.png (`bones sprite guide` draws one).
A skill tree: `tree skills on=learned` with the values `name x y after` (or `x=col y=line after=needs`): lines from each to what comes after it, and `open` is true where all it needs is learned; ready: `ui add my_game skills`.
A bag with places: `Vec<Option<Item>>` keeps them empty, and `ui.put_down` moves, swaps and stacks what `moved` tells.
`bones ui look my_game/play` draws all of it without the game; `bones ui check my_game/play` tries it.

## videos
packages: video
about: a film from a file in the game: an opening, a cutscene, a television, a clip in a page
Not to be mixed up with `films`: those the engine draws itself, camera and actors. This one plays what you filmed or rendered elsewhere.
```
bones video add film.mov my_game --name intro     any film becomes intro.mp4 and intro.webm in the game's assets
bones video check my_game                         which film does not play somewhere, and the command that mends it
```
In the code only `intro.mp4` is named, everywhere:
```
k.roll("intro.mp4")                                                                  // in `init`: the opening film. Any key, tap or button skips it
let tv = k.screen("news.mp4", kit.Screen { at: math.Vec3.new(0.0, 1.2, -3.0) })      // once: a television. In a scene: `video file=news.mp4 wide=1.6`
```
**Why two files.** Browsers, Macs, phones and Windows play the `.mp4` (H.264, AAC). Linux has no player that is on every machine, so a packed game brings a small one, and that reads the `.webm` (AV1, Opus). Browsers without H.264 take it as well.
**`video add` needs ffmpeg** on your machine, not on the player's; without it the command says how to get it. Of a finished film `intro.mp4` in the assets it makes only what is missing: `bones video add games/my_game/assets/intro.mp4`.
**Without the `.webm`** nothing breaks: on Linux the film plays where the player has GStreamer, else it is left out, the game goes on and the log says why. `bones check`, `bones preflight` and `tools/pack.sh` tell you before.
**What it weighs.** The player adds 0.34 MB to a packed Linux game that names a video, and nothing to any other game or system. A minute of 1920x1080 is at most about 40 MB as `.webm` and 80 MB as `.mp4`, a quiet film a small part of that. A release for one system
holds only the file it plays; the web page holds both, and each player loads one. Larger films are made 1920 pixels wide; `--whole` keeps them, for fast machines only.
**Licences.** `tools/pack.sh` puts those of dav1d and Opus into `licences/third-party.txt` of every release, so there is nothing to do. Whoever hands out a program from a plain `blood build` adds [THIRD_PARTY.md](../THIRD_PARTY.md) to it. The rights to the film and its music are yours to see to; what is said of
patents on AV1 stands with the package.

## interface
packages: ui
about: widgets that fit every screen
`k.ui` draws widgets by name, sized in units that fit every screen. `bones state` shows a note `interface` with clipped, overlapping, off-screen, too small or
low-contrast widgets of the present frame; `bones preflight GAME --only interface` looks at every screen at five sizes.
**One look for title, menus, counters and end**: `KitDesc.theme: "Timber"`, or Midnight, Parchment, Redline, Meadow, Relay, Lagoon, Brass, Neon, Chalk, Blocks, Comic, Arcade, Plain, Hush (quiet: buttons are words alone); each brings its letters, frames, buttons, movements and sounds. Without a name the game gets one that suits it, and a line of the console says which. Your own is a few lines of text in the same field. Letters set free, turned, bent or dancing: `Canvas.free`, `Canvas.letters`.
**The pause page**: a world shared with others goes on behind it with `KitDesc.pause: .Runs`; with `.Own` the page is yours: `k.actions.pressed("pause")`, `k.lay_aside(true)`, `k.show_settings()`.
**What can be done with a thing**: `KitDesc.right_button: true`, then `k.spot(id, box)` each tick for what can be pointed at, and `if k.right_clicked() { if k.under() is .Some(u) { k.offer(u.id, "Old door", ["Open", "Knock"]) } }`; `k.offered()` gives thing and line. A finger that rests half a second is the right button.
**Players who hear the screen**: in browsers screen readers read every menu made with `ui`, without a line from you. Give a button that is only a picture a name or a `tip=`, and say what only the picture shows: `k.announce("Goal! 2 to 1")`. Native games are silent for readers.
**Marks in the world**, one line each, in `step`. Each player of a split screen sees them in their part:
```blood
if g.k.prompt_at(feet, chest, "use", "Open") { .. }   // the key and "Open" over the nearest; hold: 0.8 for a long press; every tick
if g.k.prompt_else("use") { .. }                       // the same key for what has no place, when nothing in reach has it
g.k.bar_over(head, hp / most, "Wolf")                  // hidden while full
g.k.number_at(head, 27.0, .Warn, 1.4)                  // once, when it happens
g.k.marker_at(goal, .Flag)                             // with metres, and an arrow at the edge when out of sight
g.k.says_at(head, "Halt!")
```
Words that teach: `if !moved && g.k.idle() > 4.0 { .. }`, the seconds since the player last walked, pressed or touched something. Walls do not hide marks by themselves: `if g.level.sees(g.k, head) { .. }`.
**Abilities**: `g.k.abilities([("fire", ui.Cell { icon: .Flame, wait: left, of: 4.0 })])` in the display: keys, clicks, and buttons at the thumb on phones. A wheel while a key is held: `if g.k.wheel("tools", [ui.Slice { name: "Rope", cell: ui.Cell { icon: .Key } }, ..]) is .Some(n) { .. }`.
**Cells by hand**: `ui.cell("a3", ui.Cell { icon: .Potion, count: 5 })`, then `ui.tip(ui.Tip { name: "Red potion", says: "Heals 40." })`, `ui.carries("thing", 3)`, `ui.lands("thing", true)`. A whole bag is shorter as a text file: bones guide screens.
**Several languages**, in a kit game: put a table into a file `words.blood` of the game:
```blood
const MY_WORDS: str = """
[en]
find = Find {n} coin | Find {n} coins
[ar]
find = عملة {n}
ui.name = العربية
"""
```
`k.texts(MY_WORDS)` goes before `k.ready()`, `k.speak()` before `k.show()`; games of `bones new` draw with `g.organs.show(mut g.k)`: write `g.k.speak()` above that line. `u.strings.plural("find", 3)` gives the text, `"@key"` stands for one as label or title.
With more than one language the settings have a choice, which is remembered; the game starts in the player's own.
```
bones words my_game                                   how many texts each language has
bones words my_game --lang ar                         those it lacks, the menus' too: they come in English only
bones screenshot my_game --env LANG_CODE=ar           a picture in that language
```
Fonts arrive after the first frame: `bones look` at tick 0 shows boxes, `bones time step 30` first. Translations you made yourself are drafts until somebody who knows the language has read them.

## playing
packages: agent
about: driving a game, and letting it be tested
`bones run GAME` keeps a game open; `play "hold W 2s, press Space"`, `state`, `look --camera …`, `time step 60`, `stop`. `bones playtest GAME` plays by itself.
How it runs on machines of others: write `TELLS`, hand it to `KitDesc { tells: TELLS }`, and call `g.k.tell.event("died", "level=$level")`. Players are asked once, and what `TELLS` does not name is never sent. Look at it with `bones run GAME --tell out.jsonl`, then `bones telemetry read out.jsonl`: `docs/TELEMETRY.md`.
On Windows `go`, `playtest` and `screenshot` play in the browser build by themselves; a playtest takes one to eight minutes there, and `go` up to twenty.
Tag with `use` what players must click in a game seen from above: `look` and `playtest` say what the camera never shows.
Tell it what matters with `agent.goal`, `agent.marker`, `agent.probe`; `docs/AGENTS_GUIDE.md` lists every call.

## grafts
packages: graft, nerve
about: mods for a finished game: write one, or let a game take them
A graft is a mod: a player adds it to a finished game, and it runs in a closed box with only what the game offers.
Grafts run in a closed box that nobody independent has checked yet. Switch on only grafts from authors you trust. `docs/uses/worlds-that-others-change.md` is the walk from nothing, `docs/GRAFTS.md` has both sides step by step.
```
bones graft new my_first start_top              grafts/my_first, which already does something
bones graft build my_first                      build/grafts/my_first.graft
bones graft test my_first                       20 s of the game without a window; build/grafts/my_first.png
bones graft play my_first                       in a window; build it again and the open game takes the new one
bones graft pack my_first                       one file for players to drop on the game
```
`games/GAME_api/api.blood` lists what grafts of a game hear and may ask for. What is not there cannot be done: add a function to its `World`, and answer it in the game.
Which grafts are on: `BONES_GRAFTS=path,path`. The log has a line `[graft]` for each file they replace and for each graft that was let go, with the reason.

## organs
packages: organ
about: modules that a game takes in, such as weather and fishing: add one, or write one
An organ is source code that is built into your game: read it, and add only organs from authors you trust. For players of a finished game there are grafts. `docs/ORGANS.md` has every step.
```
bones organ list                                what there is, who uses it, what it may touch
bones organ add weather my_game                 shows what it brings; the same with --yes does it
bones organ undo                                takes back the last add or remove
bones organ new glow                            organs/glow, which works, with tests and a demo
bones organ demo glow                           games/glow_demo, to play it
```
`add` writes the organ into the game's code. Blocks that it brings go into the scene, for example `weather first=rain minutes=0` under an entity.

## speed
packages: gfx
about: measuring, and the budget
`bones profile GAME --save` measures CPU zones and GPU passes and names the worst; the next run compares. `bones profile GAME --web` does it in Chrome, as a player has it (`docs/PERFORMANCE.md`). Goal: 16 ms for a whole frame at 1080p on an M4.
**Other numbers**: `bones measure -- COMMAND` waits until nobody builds and keeps it so; two builds only by turns, never one after the other: `bones measure --pair A -- B`.
**Edges in motion**: `KitDesc.taa: true` keeps them calm for about half a million pixels more. `KitDesc.one_sample: true` draws one sample a pixel instead of four, with `taa` or alone (`fxaa` smooths the edges then): on phones up to half of a picture's time. Thin bright lines flicker more: not for wires and blades of grass.
**A weak card** gets a step below Low by itself, with a line in the log; `KitDesc.lean = false` forbids it: `bones guide phones`.
**Without a graphics card** the game draws plainer by itself, natively too, and one line of the console says so. To see there what players with a card see, only slowly: `BONES_GPU=card tools/shot.sh GAME build/a.png 60`, or the same word in front of the built game. `bones screenshot` hands it on too.

## many things
packages: gfx, mat
about: thousands of copies, or thousands of things that each have a shape of their own
- **Copies of one shape**: `k.batch.push_all(id, n) { … }` for what moves in every picture, `batch.place(id, places)` once for what stands. Coarser meshes for the far ones come by themselves; `batch.detail = 2.0` takes them twice as early. Your own: `model.Levels.of(m, [0.4, 0.15])` works them out, `batch.add_levels` takes them, and `batch.add_tiles` a ground in tiles, each with its own detail.
- **Different things, each with a mesh or a material of its own**: give all of them to `batch.add_mesh` or `batch.add` before the first picture and `place` them in one go; what comes by the hundred shares its buffers. Some thousands are fine; with 64,000 a start takes six seconds, so make meshes and materials shared where the eye does not see it.
- **Shaders of your own on many things**: `mat.Painter`, with `place` for what stands and `push_all` for what moves. It sends only what changed.
- **What stands stays cheap**: a shadow map that would show the same again is not drawn again.
- **Many different meshes, made by you**: `geo.Mesh.settle` before the game starts settles whether far sides may be left out, or the batch looks at each in the first half second.
Look at `bones profile GAME` before you change anything: with things that differ the thread is short first, with large ones the graphics card.

## ground
packages: kit, foliage, water
about: what covers the land, plants, the hour, the weather and water, all as words in a scene
```
entity air
  sky look=moonlit                                          fair spring golden_hour dawn blue_hour moonlit night misty_night dark_night rain storm snowfall winter autumn tropical desert …
entity ground
  terrain size=130 relief=6 color=#4f7049                   covers itself with what suits its colour, and wears ways between the places
  cover leaves                                              or meadow grass lawn dry forest earth sand snow stones; none: bare ground
  plants say="autumn birch forest" spacing=6 clear=26       or kinds="oak 2, birch, bush 0.5"; clear: metres kept free in the middle
  vary                                                      no two trees and rocks are alike
entity pond at=20,0,-10
  water size=14,10
  plants kinds=reeds spacing=0.9 shore=yes reach=12
```
Save the scene while the game runs, and it follows. `bones scene blocks` has every field.
- **Night**: things keep enough light to play in. `sky black=1` takes that away, for horror, and for lamps that shall be all there is. A `mesh` with `glow` lights the ground round it at night.
- **From code**: `KitDesc.look: "moonlit"`; while it runs `k.wear(sky.Look.named("storm") ?? sky.Look {})`. Mist, two colours of fog: `sky fog_near=#e8c8a0 fog_far=#7a90b0`.
- **The Moon, Mars**: `sky look=airless weight=0.165` is a black sky with hard shadows, dust in arcs, slow falls and people who lope; `air=` and `weight=` also stand alone (`sky look=desert air=0.01 weight=0.38`). In a land recipe `craters many=0.6 smallest=8 largest=300 worn=0.8` strews impacts, `crater` digs one, `ground kind=mud rays=0.9` lays bright rays round the young ones. `games/show_moon` is a walk there.
- **Is it any good with other seeds?** `bones world many "alpine valley with a lake"` shows 24 beside each other and says what is wrong and what is dull.
- **A land that never ends**, places by wish, roads and villages on one map: `bones guide worlds`. The land itself from a sentence: `bones guide terrain`.

## worlds
packages: worlds
about: a land without an end, or one map of an island on which places, roads and villages find each other
```
bones run show_endless --window                 walk through one; bones screenshot show_endless for a picture
```
- **Without an end**: `worlds.Endless.new(seed.Seed.new(7), worlds.Rules { height, things, plants, places, regions })`, then `follow` once a frame. `games/show_endless` is a whole game of it to copy from, `engine/worlds/ENDLESS.md` the guide: digging and felling that are saved as a short text, ground for `phys` and `nav`, several players, a server without a card.
- **One finite land**: `worlds.Chart.of(map, 4.0)` knows heights, water and claims. `find` gives a place by wish, `road` the cheapest way with bridges, `town` a village on the land as it is. A refusal is a sentence that names what to loosen. `games/isle_demo` makes an island so, with beach, village, road and crypt.
- **One seed for all of it**: `seed.Seed.new(7).of("floor", 3)`; a new part of the game changes no other.
- **Look at many seeds before you keep a recipe**, of any maker, in a sheet and in words:
```
bones world many "river village with an inn" --seeds 24   unreachable rooms, steep stairs, rivers uphill; one way only, seeds that look alike
bones world many games/my_game/assets/isle.scene          the same for a scene, a recipe, a .pieces file
bones world many my_game                                  your own maker, once it has `pub fn survey_of(n: u64) -> survey.World`: engine/survey/README.md
bones world many "river village" --seed 7 --at 12,0,-3    one in large, looking at the spot a finding names
```

## space
packages: space
about: planets, moons, rings, asteroids, nebulae and stars, from a few words
A few lines in a scene are enough; a game made with `--kind third` needs `sky: false` in its `kit.KitDesc` and no ground:
```
entity heavens
  sun azimuth=118 height=14
  stars milky_way
  nebula #a8506a #5a98b8 dense=0.5
entity home at=0,0,-900
  planet earthlike seed=4 radius=300 clouds=0.5 air #6fa8ff night_lights
  asteroids belt n=400
entity giant at=4000,300,-9000
  planet gas bands=9 storm radius=2400
  rings
```
1. Put this in, then `bones screenshot NAME`. Save the scene while the game runs and it follows.
2. Try seeds first: each is another world, and one of five is usually the one. Then the kind (`earthlike ocean desert rock ice lava gas toxic`, or `mars`, `saturn` …), then single numbers.
3. The sun makes the picture: `azimuth` to the side of the planet gives a line between day and night, behind it a glowing rim.
4. Something small in front gives the size: a ship, a moon, a belt.
[`show_space`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.9.0/games/show_space) of 0.9.0 is a whole game of it with a ship to copy; the recipes `homeworld`, `ringed`, `rocks` and `nebula` do the same from code and tell what a ship hits.

## dungeon
packages: dungeon
about: crypts, sewers, mines, bunkers and space stations in 3D, with locks, keys, foes and lamps; new ones from every seed
`dungeon.Recipe.describe("a grand crypt on two storeys with three locked doors").build()` in code. **Say `grand`**: round halls, courts under the sky, galleries with stairs and a great hall as the goal; in a recipe `grand yes`. A recipe is text too, so a level may lie in `assets` and rooms may be drawn by hand:
```
dungeon The Undercroft
style crypt
grand yes
gate stair up=6 turn=20
room vault for=treasury A=altar o=pillar
  #########
  #A.....$#
  #..o.o..#
  +.......#
  ####++###
```
A line `plan ring` (or `wings`, `hub`, `court`, `hall`, and with `grand` `citadel`, `cloister`, `nave`, `rotunda`) says what the whole level is; without it the seed picks, so levels differ in kind. `d.map(0)` prints a storey in letters, `d.notes` says which wish found no room. `r.builder()` makes the next level in steps of a millisecond while this one is played.
Twenty-four of them in one picture, with what is dull about each: `bones world many "flooded crypt"`.
Seen from above in 2D it is `bones guide levels`; its place in a land comes from `bones guide worlds`.

## physics
packages: phys
about: bodies that fall, stack, hang and roll: in a scene, or in code
In a scene: `body kind=dynamic mass=4` beside a `mesh` or `model`. In code, in a kit game `l.world`:
```blood
let crate = w.add(phys.BodyDesc { shape: w.box(math.Vec3.ONE), pos: at, density: 400.0, events: true })
w.push(crate, math.Vec3.new(0.0, 0.0, -300.0))
let motor = w.hinge(phys.WORLD, crate, at, math.Vec3.Z, -1.0, 1.0)      // also ball_joint, rope, and join for all others
let doll = w.ragdoll(phys.person(at, math.Quat.IDENTITY, 1.8), phys.RagdollDesc {})
let _ = w.add(phys.BodyDesc { shape: w.box(math.Vec3.ONE), pos: at, mass: 10.0, steady: true })     // bears a hundred times its weight
```
- **Stacks stand** by themselves. `steady: true` is for heavy loads on light things, cranes and long chains: it costs that group about twice the time. A `rope` from the first link to the last holds the length of a chain and costs next to nothing.
- **Threads**: `step` shares the work out, in browsers too where the page may share memory, with the same bits on any number. 5,000 awake bodies are a sensible most.
- **Replays and rooms** of an older version of Bones do not go on after an update: raise `RoomDesc.version`.

## browser
packages: rhi, plat
about: building for the browser, publishing, and what the web build needs
**To build it**: `bones build GAME --web` names the folder it made: `index.html`, `host.js`, `game.wasm` and the game's assets. Never call the compiler for it. In a checkout
`tools/build-web.sh GAME` always writes to `build/web/GAME`; look at it with `python3 -m http.server -d build/web/GAME 8000`, for a file opened by a double click may not load wasm.
**To publish it**: `tools/pack.sh GAME "Title"` makes `build/release/GAME`: a program for this machine, and a zip of the page for any host of plain files (itch.io, GitHub Pages).
`bones screenshot GAME --web` builds and films the browser version and fails on any GPU error. Browsers allow 8 storage buffers per stage and 4 bind groups, want
`(a & b) << c` with its parentheses, and may run only one thread, on hosts like GitHub Pages always so on a first visit: keep loading light.
**Settings in a link** count only as far as they change the look (`BONES_QUALITY`, `BONES_STYLE`, `LANG_CODE`), invite to a room, or are named by the game in a remark of its `package.blood`: `// web_settings: ["LEVEL", "SEED"]`. A server or a script never comes from a link; the page says it: `<meta name="bones-set" content="REALM_URL=wss://play.example.org">`. On `localhost` all count; `http://players.localhost:PORT` shows what players get.
**To start soon**: the first picture waits for the shaders and models that it shows, so show little first, a title before the land. What a scene does not use (lamps with shadows, fog, glass) is left out of its shaders, and what comes later is made behind the game. Pictures of a `.glb` are decoded beside it. What is new in the middle of play, such as a model with a shader of its own, appears a moment later and stops nothing. The second visit finds models, land and people in the browser's store, by itself, and what the game gives to `app.keep` is made when the game is built; `bones playtest GAME --web` and a look at the page with an empty profile show the first. A long start says on the console what it waited for.
**The loading screen** is there by itself: a drop of blood on a bone, under the word BONES. `app.App.loading("none")` as the first line of `main` leaves it out, `app.App.loading("cover.png")` shows a picture from the game's `assets`; natively too.
**Without WebGPU** a player's browser draws through WebGL2 by itself, particle effects too; fluids, bounced light and the grass of `foliage` are left out. Look at yours with `?gpu=webgl2` in the address; what it costs: `skills/bones/references/web.md`.
**To drive the page yourself** over `BONES_LINK`, build it with `BONES_AGENT=1 tools/build-web.sh GAME`: a plain build leaves the package `agent` and its link out. The tools of `bones` build their own copy with it.

## phones
packages: 
about: a game that runs well in the browser of a phone: what to do, what it costs, how to try it
A game of `kit` already has sticks and buttons for the thumbs, keeps clear of the notch, saves when the player leaves, keeps the screen on and goes on the Home Screen with `games/NAME/icon.png`: on an iPhone the only way to the whole screen. The same game as an app: `bones help phone`, [iPhone](PHONES.md), [Android](PHONES_ANDROID.md).
**The card is short first, not the processor.** Dear is what covers many pixels, not what has many triangles:
1. **Large see-through layers** are the dearest thing: glow, smoke, mist, water one behind the other. Take fewer and thicker ones, and make the glow stronger by the same factor.
2. **Ground and sky** cost, trees cost almost nothing. Let water look at the scene behind it only where one sees that.
3. **One sample a pixel**: `KitDesc.one_sample: true`. It took a flying game on an iPhone from 31 to 59 pictures a second; thin bright lines get rougher.
4. **The step below Low** comes by itself where even Low is too much: one sample, no glow, no shade in corners, coarser clouds, the short light, things, ground and blades of grass in their coarser forms sooner, and an even 30 if 60 are too many. A first visit begins with it. It says so in the log. `BONES_LEAN=1` shows it, `KitDesc.lean = false` forbids it.
5. **The short light** belongs to it: the sun's shadow stays, lamps throw none, nothing is mirrored. `BONES_SHORT=1` shows it on any card.
6. **A small first picture**: a title before the land. The first picture waits only for what it shows; the build writes down which shaders that takes (`game.first`), so build with `bones` and upload every file. On an iPhone's first visit the loading picture stays until trees and grass stand, 6.5 s at most, and the game waits. Export models with `--for web`.
7. **Save at every step that counts.** The browser may take the card away: the game gets one last frame with `app.EV_BLUR`, then the page loads anew.

| Measured on 29 December 2026, one round each, as players get it | iPhone 15 Pro Max, Safari's engine | Android of the middle class, Mali-G615, Chrome, private tab |
| --- | --- | --- |
| Pictures a second: `start_third`, a village in 3D | 60, at 1873x864 | 30, at about 1000x450 |
| `start_side`, `start_top`, `show_players` | 60 | 30 |
| `start_world`, 3D with a meadow; `starter`, with a wood | not measured | 29; 30 |
| `show_worlds`, a street drawn twice | 60 from a cool phone; a warm one falls to 45 to 55, not even, and then to 30 | 30 |
| flat: `show_sprites` | 60 | 59 |
| flat: `start_tiles` | 60 | 115 at first, then about 55 and not even |
| First picture, first visit: `start_third` | 4.6 to 5 s in eight visits | 4.7 and 5.2 s |
| `start_top`, `start_side` | 5.3, 5.3 s | 4.5, 7.2 s |
| `show_players`, `show_worlds` | 4.6, 5.5 s | 4.7, 1.6 s |
| `start_world`, `starter` | not measured | 4.8, 6.4 s |
| flat games | 0.8 to 0.9 s | 0.8 to 0.9 s |
| Later visits | 0.2 to 1.3 s | 3D 3.7 to 5.7 s, `show_worlds` 1.6, flat 0.8 to 1 s |

Without the step below Low and its light `start_third` showed 36 pictures a second on the first and 13 on the second. So a flat game runs on both, and 3D runs with small pictures on the weaker one. Do not promise a first visit under 5 s; on such an Android phone a later one to a 3D game takes about 4 s too. Other phones are untried.
**On a real phone on the cable**: `bones phone start NAME --web --system android` (or `ios`), and the same again after an edit, or `--follow` for after every save. `phone picture`, `play` and `log` take `--web` too. This is a quick build; `--full` is what players get, and what you measure.
**Try it** on the PC first: `bones screenshot NAME --web`, then the page with `?BONES_SIZE=1280x590&BONES_QUALITY=0`. By a link it has to come over https, or it draws without WebGPU: put the folder of `bones pack NAME` on any host. Look at the densest place, and at night, for five minutes: a warm phone gets slower. To compare, name a word for each switch of yours in `web_settings` and open the page with and without it.

## puppets
packages: puppet, sprite
about: figures of bones for 2D games, from text or DragonBones files
A few lines of text become a hero, a beast or a bug with painted pictures, a walk, clips and clothes that change.
```
bones puppet names                              ready figures: knight fox dragon spider imp wolf
bones puppet show knight walk attack skins=armour,sword     strips of clips as one picture; cells=12 columns=6 scale=2 set its size
bones puppet check keeper.txt                   what to mend, by line; where every bone lies; points, hit shapes and events
bones puppet sample build                       writes a small DragonBones file; show and check read such files too (figure=NAME picks one of several)
```
A flat picture of your own bends too, a flag, a fish, a plant: `puppet.bent(art, PINS)` with one line for each pin, `pin tip 94 34 on=mid stiff=0.08`; `bones puppet show flag.txt` with `flag.png` beside it.
The language, with a whole example: `skills/bones/references/figures.md`. In code: `puppet.figure(TEXT)`, see `engine/puppet/README.md` and the recipe "A 2D figure that walks and changes clothes".
