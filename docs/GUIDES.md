# Guides by topic

`tools/bones guide TOPIC` prints one of these with the README of the package behind it. `3d`, `2d` and `many` say where to begin; the others are about one thing. Each section is a loop: make, look, change one thing, look again.

## start
packages: kit
about: a new game, and the loop of making it
New game: `bones new NAME --kind third` copies a small complete game; `bones help new` lists the kinds (`bones new NAME` alone gives the bare starter). For an idea of your own add `--empty`: the same kind with nothing in it yet, short enough to read whole. It holds a `kit.Kit` (window, sky, camera,
input, sound, menus) and a `kit.Level` read from `assets/NAME.scene`.
1. Change the world in the scene file (`bones guide scenes`); a running game follows it.
2. Change the rules in `NAME.blood`: `step` runs 60 times a second, `hud` draws the interface.
3. `bones check`, `bones screenshot NAME`, `bones playtest NAME`, at the end `bones preflight NAME`.
`bones docs WORDS` finds signatures, `bones docs gfx.Batch` explains one type.

## gameplay
packages: logic, sprite
about: turn game ideas into mechanics, engine calls and tests
Start with `bones guide --idea "a forgiving platformer with heavy hits but no shake"`. Pick the techniques that serve the request.
Inspect signatures with `bones docs sprite.Feel`, implement the smallest playable rule, then `bones test NAME` and `bones playtest NAME`.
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
`docs/uses/games-in-2d.md` is this path with what each step prints. `tiles` is a finished pixel-art game with menus. A platform game to copy is [a recipe](RECIPES.md#a-platform-game-in-pixels). `side`, `top` and `click` are played flat, in a world modelled in 3D.
```
bones new my_tiles --kind tiles
bones screenshot my_tiles --play "hold D 1s"
bones check
```
The level is text in the code, a sign for each cell. Rules live in a struct without graphics: test them with `tools/blood test games/my_tiles`. `bones scene` is for 3D worlds only.
Your own art, from .png, .aseprite or Tiled maps: `bones sprite show FILE` pictures every clip, `bones sprite check GAME` says what is wrong; `art.Shelf` plays it and follows the files while the game runs.
Cards, icons and other stills in one sheet: `bones sprite pack A.png,B.png --with static --save games/NAME/assets/cards.png`. Without `static`, `ruby-1` and `ruby-3` become a clip `ruby`.
Cards, badges, icons and tiles from a text recipe: `bones guide drawings`.

## drawings
packages: draw
about: transparent 2D pictures and sheets from text recipes: cards, badges, icons
Write a recipe, draw it, look, read the notes, change one line, draw again. `bones sprite guide example` prints a pack of 52 cards to begin with.
```
bones sprite guide recipes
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
In your recipes, name colours by their role: `ground paper ink main second accent light dark`. What must stay, such as the red of hearts, keeps a colour of its own.
For the game, write `games/NAME/assets/styles.txt`, then draw and export again with `--save`:
```
default low-poly
cards/* cut-paper
units/red/* comic-ink main=#bc3541
units/blue/* comic-ink main=#2f6fd0
```
Look at small things at the size they have in the game: `--with size=38`. A .glb cannot hold outlines and steps of light; the command says what your game needs a shader for. `bones style guide make` leads to a style of your own.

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
bones run my_world                                                        its server and a player; again: another player; --window to play
bones run my_world --crowd 100                                            simulated players
bones stop my_world
```
Say how many players it carries only with numbers you measured, and say how.

## scenes
packages: scene
about: the world as a text file: check, map, view, edit, undo
A scene file lists entities and their blocks: models, houses, lights, effects, sounds, people, cars, triggers. `bones scene blocks` prints every block with its fields.
```
bones scene check GAME                          layout, reachability, missing files, with a map
bones scene view GAME --camera 8,6,8,0,1,0      the real picture
bones scene near GAME --name well               what stands around it
bones scene edit GAME --say "move well by 2,0,0; set lamp light.power=8"
bones scene undo GAME
```
Bare ground and the same tree twenty times look unfinished. Beside `terrain` write `cover meadow` (or grass, lawn, dry, forest, sand, snow, stones) and `vary`; give a `path` something to be laid with: `path points=0,20;0,-8 width=2 of=stones` (cobbles, planks).

Every block at work: `games/scene_view/assets/yard.scene`. `bones scene guide` prints the edit and place commands. Give places as relations ("place along the street, every 6 m"), not as numbers: the rules keep them true.

## library
packages: asset
about: ready models, materials, decals, effects and sounds, found by words
Look here before you make something. Everything is small text you may change after copying.
```
bones assets search "something to sit on"       names, sizes and a picture
bones assets show chair                         one entry closely
bones assets use chair GAME                     copies it into games/GAME/assets, with the line for a scene
bones assets sheet models                       everything of a kind; also materials, decals, effects, sounds
```
For files from elsewhere: `bones assets check|info|convert FILE`, with .fbx, .glb, .gltf, .obj, .stl or .ply. To add your own: the file under `library/KIND/`, a line in `library/words/KIND.txt`, `bones assets index`.

## models
packages: model
about: shapes from text recipes
A recipe is a short text that becomes a mesh with materials. `bones model guide` teaches the language, `bones model guide TOPIC` one part of it.
```
bones model look games/NAME/assets/chair.txt    turntable and report: open seams, floating parts, triangles; --draft is quicker
bones model view FILE --view "35 20" --zoom 2   one closer picture
bones model compare FILE --ref photo.png        what differs, in words
bones model check A.txt,B.txt               one line when all are sound, else each fault with its line and the way out; --long: every place
bones model params FILE                      what --with can set, with the values it has
bones model lods FILE --lods 0.3,0.1            how it looks with fewer triangles, and what every part costs
bones model view FILE --variants LIST --save games/NAME/assets/all.png   one recipe, many versions in one sheet
```
Recipes share a body with a line `use parts/body.txt`, and `use barrel` brings a model of the library: `bones model guide use`. In a scene: `model file=chair.txt with="height=0.9"`; what the recipe uses and prints lies in the assets too. For other programs, or for levels of detail in a big world: `bones model export FILE --lods 1,0.3,0.08 --save build/chair.glb`. Every part is a node there, with its name and pivot; `--list` prints them, `bones model guide export` says more. Rims, inlays and other thin trim that break in a level get the mark `keep` on their line.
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
bones character film hero --move wave                 a move from start to end
bones character list haircuts --look facet            what there is, with pictures: wardrobe, gear, poses, moods, moves
bones character words face                            looks a word up
```
Change a line of the recipe and draw again: nothing is built. A slip is answered with its line and the nearest word.
The player: `kit.Hero.cast(mut k, mut world, "knight", cast.Options { height: 1.75, without: ["sword"] }, at, yaw)`. Your own text goes through `cast.from_text`. In code without kit: `cast.make`, then `cast.Actor`. All moves of `anim` work on all of them.
From the first figure to a hero, step by step: `docs/CHARACTERS.md`; every word with its range: `docs/CHARACTER_WORDS.md`.

## effects
packages: vfx
about: particles from words, compared with reference pictures
```
bones vfx describe --say "blue magic explosion with sparks" --save games/NAME/assets/spell.vfx
bones vfx refine games/NAME/assets/spell.vfx --say "smaller, longer sparks"
bones vfx review explosion                      frames, brightness and size over time, complaints
bones vfx compare NAME --ref sheet.png --grid 4,2
```
In code: `k.effect("hit", "small burst of golden sparks")`, then `k.burst("hit", pos)`. In a scene: `effect name=fire`.

## sounds
packages: mixer
about: sounds from words, and what is wrong with a sound file
```
bones sound render "heavy wooden door slams" --save build/door.wav    report and spectrogram
bones sound analyse games/NAME/assets/theme.qoa                       loudness, clicks, silence
bones sound list                                                      presets
```
In code: `k.sound("coin", "coin")`, then `k.hear("coin")` or `k.hear_at("coin", pos)`. In a scene: `sound say="crackling camp fire"`.

## terrain
packages: terrain
about: land from words
`bones terrain look "alpine valley with a lake and snowy peaks"`, `terrain map` for rivers and heights from above, `terrain print` for the recipe to tune by hand.

## towns
packages: town
about: houses, villages, cities
`bones town look "timber river village with a chapel and a market"`. Single houses in a scene: `building kind=inn style=timber`; people can walk in. With `breaks=yes` it can be shot to pieces, blown up and burnt down.

## films
packages: seq
about: shots, moves and words in a scene, with a critic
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

## interface
packages: ui
about: widgets that fit every screen
`k.ui` draws widgets by name, sized in units that fit every screen. `bones state` shows a note `interface` with clipped, overlapping, off-screen, too small or
low-contrast widgets of the present frame; `bones preflight GAME --only interface` looks at every screen at five sizes.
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
Measure only while the machine is quiet; the report says when it is not.

## browser
packages: rhi, plat
about: what the web build needs
`bones screenshot GAME --web` builds and films the browser version and fails on any GPU error. Browsers allow 8 storage buffers per stage and 4 bind groups, want
`(a & b) << c` with its parentheses, and may run only one thread, on hosts like GitHub Pages always so on a first visit: keep loading light.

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
The language, with a whole example: `skills/bones/references/figures.md`. In code: `puppet.figure(TEXT)`, see `engine/puppet/README.md` and the recipe "A 2D figure that walks and changes clothes".
