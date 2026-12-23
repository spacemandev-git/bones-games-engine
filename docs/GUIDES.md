# Guides by topic

`tools/bones guide TOPIC` prints one of these with the README of the package behind it. Each section is a loop: make, look, change one thing, look again.

## start
packages: kit
about: a new game, and the loop of making it
New game: `bones new NAME --kind third` copies a small complete game; `bones help new` lists the kinds (`bones new NAME` alone gives the bare starter). It holds a `kit.Kit` (window, sky, camera,
input, sound, menus) and a `kit.Level` read from `assets/NAME.scene`.
1. Change the world in the scene file (`bones guide scenes`); a running game follows it.
2. Change the rules in `NAME.blood`: `step` runs 60 times a second, `hud` draws the interface.
3. `bones check`, `bones screenshot NAME`, `bones playtest NAME`, at the end `bones preflight NAME`.
`bones docs WORDS` finds signatures, `bones docs gfx.Batch` explains one type.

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
For files from elsewhere: `bones assets check|info|convert FILE.glb`. To add your own: the file under `library/KIND/`, a line in `library/words/KIND.txt`, `bones assets index`.

## models
packages: model
about: shapes from text recipes
A recipe is a short text that becomes a mesh with materials. `bones model guide` teaches the language, `bones model guide TOPIC` one part of it.
```
bones model look games/NAME/assets/chair.txt    turntable and report: open seams, floating parts, triangles
bones model view FILE --view "35 20" --zoom 2   one closer picture
bones model compare FILE --ref photo.png        what differs, in words
bones model lods FILE                           how it looks with fewer triangles
```
In a scene: `model file=chair.txt with="height=0.9"`. For other programs, or for levels of detail in a big world: `bones model export FILE --lods 1,0.3,0.08 --save build/chair.glb`.

## materials
packages: mat
about: textures from words or recipes
```
bones mat show "old mossy brick, wet"           what the words gave: a ball, a slab, the textures
bones mat refine brick --say "darker, cracked" --save games/NAME/assets/wall.mat
bones mat list                                  names of the library; bones mat print NAME shows a recipe
```
In a scene: `material say="old mossy brick"` or `material file=wall.mat` beside a `mesh` or the `terrain`. In code: `kit.Skin.make("planks", "", 256)`, then `on(mesh, tint)`.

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
`bones town look "timber river village with a chapel and a market"`. Single houses in a scene: `building kind=inn style=timber`; people can walk in.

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

## playing
packages: agent
about: driving a game, and letting it be tested
`bones run GAME` keeps a game open; `play "hold W 2s, press Space"`, `state`, `look --camera …`, `time step 60`, `stop`. `bones playtest GAME` plays by itself.
Tell it what matters with `agent.goal`, `agent.marker`, `agent.probe`; `docs/AGENTS_GUIDE.md` lists every call.

## grafts
packages: graft, nerve
about: mods for a finished game: write one, or let a game take them
A graft is a mod: a player adds it to a finished game, and it runs in a closed box with only what the game offers. `docs/GRAFTS.md` has both sides step by step.
```
bones graft new my_first start_top              grafts/my_first, which already does something
bones graft build my_first                      build/grafts/my_first.graft
bones graft test my_first                       20 s of the game without a window; build/grafts/my_first.png
bones graft play my_first                       in a window; build it again and the open game takes the new one
bones graft pack my_first                       one file for players to drop on the game
```
`games/GAME_api/api.blood` lists what grafts of a game hear and may ask for. What is not there cannot be done: add a function to its `World`, and answer it in the game.
Which grafts are on: `BONES_GRAFTS=path,path`. The log has a line `[graft]` for each file they replace and for each graft that was let go, with the reason.

## speed
packages: gfx
about: measuring, and the budget
`bones profile GAME --save` measures CPU zones and GPU passes and names the worst; the next run compares. Goal: 16 ms for a whole frame at 1080p on an M4.
Measure only while the machine is quiet; the report says when it is not.

## browser
packages: rhi
about: what the web build needs
`bones screenshot GAME --web` builds and films the browser version and fails on any GPU error. Browsers allow 8 storage buffers per stage and 4 bind groups, want
`(a & b) << c` with its parentheses, and may run only one thread, always so on a first visit: keep loading light.
