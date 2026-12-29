# Games in 3D

You get a small finished game in one command, then you change it: another land, other people, other rules. There is no editor. The world is a text file, the rules are code,
and tools show you pictures, play the game for you and say what is wrong.

![A hero in a yellow coat in a village street, a coin ahead, a windmill at its end](games-in-3d.webp)

*What the first two commands below give, before any change.*

**You need** a working checkout: [README, Quick start](../../README.md#quick-start), steps 1 and 2. Run everything from its folder.
**No graphics card?** Skip the windows and the pictures, those with `--web` too, and add `--draw=false` to `playtest`.
Two words that come up all the time: a **scene** is the text file that says what stands where, a **goal** is something the player must reach.

## From nothing to a game you can play

For a platform game, `side` uses the 3D character controller. Its `COYOTE` and `JUMP_BUFFER` values set separate late and early windows in seconds.
Both default to 0.1. Zero disables a window. Use `hero.body.jumped` after stepping the hero to time a takeoff sound even for an early press.

**1. Make it.**
```sh
tools/bones new my_game --kind third
tools/bones screenshot my_game --play "hold W 1s" --out build/my_game.png
```
```
made games/my_game
build/my_game.png: my_game at frame 67
player (0, 0, 15.025) heading 0 degrees
goals: coin_1.disc open, coin_2.disc open, … mill open
controls: forward W, back S, left A, right D, jump Space, run Shift
```
Open the picture. The first start of a game took 69 seconds here, because the system compiles its shaders; later ones take seconds.

**2. Play it.** `tools/dev.sh my_game` opens a window. Leave it open: it takes every change you save from now on.

**3. Change the world.** It is `games/my_game/assets/village.scene`. Edit it by hand, or with short commands that also check the result and draw it; then add something ready-made from the library.
```sh
tools/bones scene edit my_game --say "move well by 2,0,0"
tools/bones assets search "something to sit on"
tools/bones assets use bench my_game
```
```
0 added, 0 removed, 1 moved, 0 changed: well
nothing to criticise

model bench: Park bench with wooden slats on iron legs (1.7 x 0.91 x 0.66 m, 11552 triangles)
model stool: Tall round wooden bar stool (0.36 x 0.62 x 0.36 m, 3786 triangles)

copied: games/my_game/assets/bench.txt
scene file:
  entity bench at=0,0,0
    model file=bench.txt
```
Paste the two printed lines into the scene, with a place of your own: `entity bench at=-3,0,4`. `tools/bones scene undo my_game` takes the last edit back.
The commands are few and exact: `make it night` is not one. `tools/bones scene guide` lists them; `tools/bones scene blocks` lists what a scene may contain, with all settings, such as the height of the sun.

Models from other programs go in the same way: copy `hero.glb` with its pictures into `games/my_game/assets` and write `model file=hero.glb`.
And out: `tools/bones scene export my_game --save build/level.glb` writes the whole scene for Blender, three.js or another engine, with names, pivots and lamps.
**FBX:** versions 6000 to 7700, with skeletons and moves. `tools/bones assets info FILE` says what was left out. Ship .glb: it is smaller and loads faster. **Motion capture** (`.bvh`) goes on any figure, with its feet held: [how](../CHARACTERS.md#a-model-from-elsewhere).

**4. Change the rules.** They are in `games/my_game/my_game.blood`, 120 lines. `Game.step` runs 60 times a second and decides everything; `Game.hud` writes on the screen.
`tools/bones check` says in seconds whether it still compiles, with file, line and reason.
A function has to name what it uses from outside. To read a setting with `app.env("NAME")` in `Game.step`, for example, write `plat.Plat` into its `needs`: `needs { plat.Plat, std.tasks.Tasks }`.

**5. Let it be tested.** The tester walks to every goal, tries every key and the gamepad, and reports what breaks, with a picture and a way to repeat it.
```sh
tools/bones playtest my_game
```
```
PASS my_game
goals 6/6: coin_1.disc at 4.5 s, coin_2.disc at 11.7 s, … mill at 44.9 s; controls 6/6 work; gamepad 7/7 work
```
**Can your game be lost?** The tester does not flee or fight. Give it a setting in which nobody loses, as in [Games in 2D, step 5](games-in-2d.md#from-nothing-to-a-game-you-can-play).

**6. The same game in a browser, and a release.**
```sh
tools/bones screenshot my_game --web --out build/my_game_web.png     # fails on any graphics error
tools/pack.sh my_game "My Game"                                      # an app, and a zip for any web host
```
The release is in `build/release/my_game`: here `My Game.app` with a zip of 10 MB, and `web/` with a zip of 5.4 MB. On Linux the first is a `.tar.gz` with an installer.

**On slow and fast machines.** The game finds its quality by itself: in a browser it begins low, so that it is smooth from the first second, and climbs within seconds where there is time to spare. Players can also choose it in the settings. See yourself what those on the slowest machines see:
```sh
tools/bones screenshot my_game --env BONES_QUALITY=0 --out build/my_game_low.png     # 0 low, 1 medium, 2 high, 3 ultra
```
What costs a lot in your own code can follow: `let far = g.k.quality.pick([40.0, 70.0, 110.0, 160.0])`, for the picture only, never for the rules. [How it decides](../../engine/app/README.md#quality).

**For Windows** the game is built on Linux: `tools/pack.sh my_game "My Game" windows`, after [some preparation](../WINDOWS.md#build-a-game-for-windows). This is new and was tried on one PC. Tell your players:
If Windows says that VCRUNTIME140.dll is missing, install https://aka.ms/vs/17/release/vc_redist.x64.exe once.

## Begin from another kind

`tools/bones new NAME --kind KIND`. Each is a small complete game with menus, sound and an ending.

| Kind | What you get |
| --- | --- |
| `third` | a village on foot, coins to find, people to talk to |
| `first` | first person: light three fires in a ruined temple, open its gate |
| `side`, `top`, `click` | played from the side, from above, or with the mouse: 3D worlds with flat play, see [Games in 2D](games-in-2d.md) |
| `boat`, `flight`, `race` | a speedboat before a storm; an aeroplane and rings; a circuit with two rivals |
| `blocks` | a land of blocks: dig, build, set charges, and get the crystals out of three vaults. Roofs without support come down, forests burn, lakes run into holes |
| `split` | two to four players at one screen, with a monitor, a mirror and a map: catch the crown |
| `coop` | two players over the network, see [Worlds for many](worlds-for-many.md) |
| `party` | up to sixteen who come by one link and sow a meadow against each other, see [One link for all your friends](worlds-for-many.md#one-link-for-all-your-friends) |

**Your own `third` game for two at one screen?** Set `players: 2` in its `KitDesc` and turn `hero` into `heroes: Vec<kit.Hero>`, one for each seat; then
`for p in g.k.players() { … }` with `g.k.turn_to(p)` around the steps, the camera and the display, as in [the kit's guide](../../engine/kit/MORE.md#several-players-at-one-screen).
`variant.blood` needs it too: its last function, `Game.vary`, casts `g.hero` anew, and the game does not build until it casts `g.heroes`. Do you record no data? Then delete `variant.blood` and the line with `g.vary(v)`.
The tester (`tools/bones playtest`) plays the first player and goes for the goals in the order in which your code names them with `agent.goal`: name first what must be done first.

**More cameras**, such as a monitor, a mirror or a map: [a few lines each](../../engine/kit/MORE.md#further-cameras-a-monitor-a-mirror-a-map).

**An idea of your own?** Add `--empty`: `tools/bones new my_idea --kind top --empty`. It takes every kind. You get the same camera, controls, menus, sound and ending, but nothing of the
game above: plain ground, two blocks and five points to gather. Its main file is short, and its first ten lines say where your rules go, how to place a thing, how to change a screen and how to test it.

Without `--kind` you get the bare starter: a landscape and a walking hero. To understand every line of a game instead, follow [Your first game](../FIRST_GAME.md).

## Lighting a room

Put `sun width=3 contact=0.3` on a lighting entity for soft shadows and fine detail where objects touch. Use `light rect size=2,0.4 aim=0,-1,0 up=0,0,1` for a panel, `light spot angle=30 inner=18` for a flashlight. For a low-cost interior try `sky roofs=0.9 ao=0.9 ao_radius=0.6`. The width is in degrees and the shadow and occlusion distances are in metres.

**Bake indirect light** when the walls, sun and fixed lamps are in place. Here is a native bake around the temple entrance in the first-person starter. It leaves the original game untouched.

```sh
tools/bones scene bake start_first --center 0,1.6,8 --save build/ruin.bgi
```
```
baked static instances 154, static lights 1, centre 0.0,1.6,8.0 in 6918 ms
cascades 2 at 0.75 m, at least 18 updates per probe, 12582976 bytes
saved build/ruin.bgi
```

In your own game save under `games/NAME/assets/`. Set `sky bake=ruin.bgi bounce=1` on the lighting entity or add just the fields to its existing `sky` block. Restart after replacing the file. Native and WebGPU use the same bytes. No hardware ray tracing or second UV set is required. Each cascade costs 6 MiB. The finest grid is 16 × 8 × 16 probes at `--spacing 0.75` metres. Each additional grid doubles the spacing. Set `--cascades` from 1 to 4. Walk through the room and beyond it to check the fade to sky. Missing, damaged and unsupported files leave the sky active.

**Mixed lighting** keeps direct lamps and shadows live while static surfaces and characters sample fixed bounce. The baker includes terrain, buildings and static opaque meshes. It skips movers, loose objects, pickups, flickering lamps and characters. Add `tags=no_bake` to exclude a switchable object and its children. Bake again after changing geometry or lighting. The file uses the scene's fixed sky and sun. Clouds, animated weather and moving lights do not update it. For bounce that must change at runtime or sharp reflections, see [live GI](../../engine/gi/README.md).

## What else is possible

For a sign that always faces the player, add one unit quad with `gfx.face(1.0, 1.0, false)` and push it with
`view.billboard(centre, size)` every frame. Use the current `seq.View` for each camera. The size is in metres.

| You want | Begin with | More |
| --- | --- | --- |
| the game in several languages, with a choice in the settings | `k.texts(TABLE)`, `tools/bones words my_game --lang ar`; `tools/bones guide interface` | [ui](../../engine/ui/README.md#every-language) |
| land from a sentence | `tools/bones terrain look "alpine valley with a lake and snowy peaks"` | [terrain](../../engine/terrain/README.md) |
| a village with houses to walk into | `tools/bones town look "timber river village with a chapel and a market"` | [town](../../engine/town/README.md) |
| a town, castle or station from pieces that fit, that players build on | `tools/bones pieces print harbour --save build/mine.pieces`, then `pieces check` and `pieces look` | [pieces](../../engine/pieces/README.md) |
| a ruin, a castle | `RECIPE="ruined stone village with a chapel" build/town_demo`, `HOUSES="castle plan rotunda style stone" build/town_demo` | [town](../../engine/town/README.md) |
| a dungeon, mine, bunker or space station | `dungeon.Recipe.describe("a grand dark crypt with 3 locks").build()` | `tools/bones guide dungeon`, [dungeon](../../engine/dungeon/README.md) |
| a land without an end | copy [`show_endless`](../../games/show_endless) | `tools/bones guide worlds`, [Endless](../../engine/worlds/ENDLESS.md) |
| village, road and crypt that find their places on an island | [`isle_demo`](../../games/isle_demo) | [worlds](../../engine/worlds/README.md) |
| thousands of things that all differ | `tools/bones guide "many things"` | [gfx](../../engine/gfx/README.md) |
| houses that break, collapse and burn | `building kind=house style=timber breaks=yes` in the scene | [Things that break](../../engine/kit/MORE.md#things-that-break), [ruin](../../engine/ruin/README.md) |
| your own objects | `tools/bones guide models` | [model](../../engine/model/README.md) |
| an hour, a season, rain, snow, a night to play in | `sky look=moonlit` in the scene, one of twenty | `tools/bones guide ground`, [sky](../../engine/sky/README.md) |
| grass, leaves, sand or snow on the ground, and plants | `cover leaves`, `plants say="autumn birch forest"` | `tools/bones guide ground` |
| the whole game as a cartoon, a watercolour, a pencil drawing, an old tape | `style art=cel` in the scene | `tools/bones guide styles`, [style](../../engine/style/README.md) |
| title, menus and counters in one look | `theme: "Timber"` in `KitDesc`, one of 14 | `tools/bones guide interface`, [ui](../../engine/ui/README.md) |
| forests and meadows | [a forest with a clearing](../RECIPES.md#a-forest-with-a-clearing) | [foliage](../../engine/foliage/README.md) |
| cars, boats, planes, helicopters | [a car that drives](../RECIPES.md#a-car-that-drives) | [vehicle](../../engine/vehicle/README.md) |
| things that fall, break, hang | [crates that fall over](../RECIPES.md#crates-that-fall-over-when-i-throw-something) | `tools/bones guide physics`, [phys](../../engine/phys/README.md), [cloth](../../engine/cloth/README.md) |
| characters with faces and clothes | `npc who=witch` in the scene, `kit.Hero.cast` in code; your own: `tools/bones character new hero --look facet` | [Characters](../CHARACTERS.md), [cast](../../engine/cast/README.md), [anim](../../engine/anim/README.md) |
| the sea, rivers, a tide | [a boat on the sea](../RECIPES.md#a-boat-on-the-sea) | [water](../../engine/water/README.md) |
| cutscenes, trailers | `tools/bones guide films` | [seq](../../engine/seq/README.md) |

Larger games that put it all together, each with a README of its own: [show_isle](../../games/show_isle/README.md) (islands to glide between, open to mods) and [show_worlds](../../games/show_worlds/README.md) (a street at night).
Play one with `tools/play.sh show_isle`. In v0.4.0 there are more: [`rally`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/rally) (a hill rally), [`flight`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/flight) (missions by plane and helicopter), [`voyage`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/voyage) (a sailing game with a storm), [`village`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/village) (a story in two languages) and [`low_tide`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/low_tide) (a small one with a rising sea).

## Two to four at one screen, with gamepads

```sh
tools/bones new my_party --kind split
tools/bones screenshot my_party --play "pad2 A 0.2s, wait 1s" --out build/party.png
tools/bones playtest my_party --pad
```
The picture has two halves: `pad2 A` joined. Whoever chooses Play is the first player, on what they chose it with, so one may take the keyboard and the other the only gamepad; A or Start joins, and Enter shares the keyboard. For two and no more write `players: 2` in `kit.KitDesc`. Lines, seats, monitors, mirrors and maps: [kit](../../engine/kit/README.md); signs, shakes and devices: [Controllers](../CONTROLLERS.md). No real gamepad has been tried yet.

## Limits

- Play in browsers has been tried in Chromium and in Safari's engine on a Mac. Browsers use up to four threads, and one where the host sends no headers for them, as on the first visit of a page at GitHub: keep loading light ([threads](../WEB_THREADS.md)).
- Generated people can be low-poly, painted or realistic. Realistic faces are good at the distance of a conversation, not in a close-up. Voices are babble with the melody of the sentence, not words.
- A game that draws well on your machine may be too heavy for others: `tools/bones profile my_game` says what costs time. The goal is 16 ms a picture at 1920 × 1080.
- `describe` functions know a fixed set of words. They skip the others and tell you which.
