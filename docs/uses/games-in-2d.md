# Games in 2D

Pixel art or smooth sprites, tile maps, lights that throw shadows, and platform movement that feels right. The rules of a 2D game need no window, so tests can play it in a second.

![An isometric island at night with glowing stars, and a platform game at sunset](games-in-2d.webp)

*Left: what the first two commands below give. Right: [`sprite_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/sprite_demo), a platform game of v0.4.0. All pictures in both are made in code.*

**You need** a working checkout: [README, Quick start](../../README.md#quick-start), steps 1 and 2. Run everything from its folder.
**No graphics card?** Skip the windows and the pictures, those with `--web` too, and add `--draw=false` to `playtest`.

## Levels that are new every time

`tools/bones new my_crypt --kind rogue` is a roguelike seen from above, `tools/bones new my_ridge --kind platform` a platformer. Both make their levels from a short text in `assets` and a number, and each level is proved: it can be won. `tools/bones guide levels` says how to change the text and how to look at a hundred levels at once.

## From nothing to a game you can play

**1. Make it.** `tiles` is a small complete game: cross three islands at night, gather fallen stars, light the beacon.
```sh
tools/bones new my_tiles --kind tiles
tools/bones screenshot my_tiles --play "hold D 1s" --out build/my_tiles.png
```
```
made games/my_tiles
build/my_tiles.png: my_tiles at frame 67
values: hearts 2, stars 0
goals: star 1 open, star 2 open, … star 8 open, beacon open
controls: forward W, back S, left A, right D, dash Space
```
Open the picture. One heart is gone already: walking right leads into the first gloom. `tools/dev.sh my_tiles` opens the game in a window, and it takes every change you save.

Dash into a gloom to feel a two-tick pause on impact. Set `HIT_STOP` to zero for uninterrupted movement or `SHAKE` to zero for a steady camera.
The pause affects the round alone. Input, the camera and menus keep updating. The dash test checks that the sound plays only once.

**2. Change the level.** It is a text at the top of `games/my_tiles/my_tiles.blood`, one sign for each cell. `*` is a star, `T` a tree, `g` a gloom, `@` the start. Put a star beside the start, and give the hero five hearts:
```
~*.@..*..T~~~~~~~~~~~~~~~~~~~~        (this line was  ~..@..*..T~~~…)
const HEARTS: u32 = 5                 (this line was  … = 3)
```
Keep every line of the map as long as it was.

**A sign of your own**, say `C` for a stone, stands in four places of the same file:
1. in `MAP`, where the thing is;
2. in `Run.new`, in the list for `fill_text`, which says what kind of ground the sign means: `("C", LOW)` blocks the way and lets light over it;
3. in `Run.new`, in the `match` below it, which makes a thing of the sign: `'T' | 'P' | 'R' | 'L' | 'C' => …`;
4. in `draw`, in `match p.what`, which picture it gets: `'C' => put(mut b, l.rocks[0], x, y, 0.0, 1.0)`.

**3. Look again.** The file has a `struct Run` with all rules and no graphics; `my_tiles_tests.blood` beside it plays them.
Run both, `check` and `test`: the tests build only the rules, so they can be green while the game does not compile.
```sh
tools/bones check
tools/blood test games/my_tiles
tools/bones screenshot my_tiles --play "hold A 0.4s" --out build/my_tiles.png
```
```
ok: everything type checks (1.7 s)
ok listed=0 picked=4 executed=4 passed=4 failed=0 skipped=0 refused=0
values: hearts 5, stars 0
goals: star 1 open, … star 9 open, beacon open
```

**4. Change the pictures.** They are in `art.blood`: small solids (boxes, balls, cones) that the engine lights and turns into pixels, so that a tree, a lamp and the hero in eight directions all have the same light.
Flat pictures can be written as text, or come from an image file:
```blood
let hero = b.sheet.add(sprite.Art.from_text([".r.", "rrr"], [("r", 0xd04040)]))
```
Trees, walls, machines and figures that walk need no drawing at all: `sprite.Art` paints them from a few colours, `sprite.Doll` gives a figure with eight movements. [Painted pixel art](../RECIPES.md#painted-pixel-art) is the smallest example, [sprite](../../engine/sprite/README.md#painting-pixel-art) has them all, and [`show_pixels`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.9.0/games/show_pixels) of 0.9.0 shows ten looks from four tones to 3D.

**5. Let it be tested.** `tools/bones playtest my_tiles` walks to every star. It cannot flee from glooms, though: it loses its hearts on the way, begins again without its stars, and then reports that the beacon was not reached.
Offer it a calm world. In `frame`, near the end of the file, write this in the place of `while g.k.tick() { g.step() }`:
```blood
let calm = app.env("CALM") is .Some(_)
while g.k.tick() {
    if calm { g.run.hearts = HEARTS }
    g.step()
}
```
```sh
tools/bones playtest my_tiles --env CALM=1
```
```
PASS my_tiles
goals 10/10: star 1 at 11.1 s, star 2 at 57.5 s, … beacon at 102.0 s; controls 5/5 work; gamepad 6/6 work
```

**6. In a browser, and to others.** The same as for every game: `tools/bones screenshot my_tiles --web`, then `tools/pack.sh my_tiles "My Tiles"`. On slow machines a game whose camera glides draws fewer pixels by itself when `camera.share` gets `k.quality.scale`; the art stays as sharp.

## A platform game

The smallest one is 25 lines, with its pictures and its map: [a platform game in pixels](../RECIPES.md#a-platform-game-in-pixels). It shows what every 2D game is made of: an atlas of small
pictures, a layer of tiles, a body that runs and jumps, a camera.

To grow it into a whole one, give it more of the same: `=` planks to jump through, a lift, coins to count, slimes that turn round at an edge. How the hero runs and jumps is `sprite.Feel`: late and early jumps,
short hops and slipping round corners are in it. [`sprite_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/sprite_demo) of v0.4.0 has all of that, thirty coins and a flag, to read.
The recipe does not stand on `kit`: it has no menus and tells the playtester nothing. For those, begin with `tiles`.

## Your own pictures and maps

`games/show_sprites` is a small game, Last Post, whose code holds no picture, no clip and no level: they are files in its `assets`, as a painter saves them. `tools/play.sh show_sprites` opens it.

**1. Look at a file**, before you write any code for it:
```sh
tools/bones sprite show games/show_sprites/assets/hero.aseprite --out build/hero.png
```
```
games/show_sprites/assets/hero.aseprite: 23 pictures of 56 x 56, layers outline, courier, far leg, …
  clip idle: 6 pictures, 1.02 s, round and round
  clip run: 8 pictures, 0.60 s, round and round; events: step@3 step@7
  …
build/hero.png
```
The picture shows every clip, picture by picture, with its events and the point the figure stands on. The clips are the tags of the file; the words in the user data of a cel are events.
It reads `.png`, `.gif`, `.webp`, `.jpg`, `.aseprite`, packed sheets as `.json` or `.atlas`, and maps from Tiled as `.tmx` or `.tmj`.
A plain sheet needs its size, `--with "32x32"`, or a name such as `hero_32x32.png`; else it is guessed from its empty rows, and you are told. Its background has to be transparent. With gaps: `--with "16x16 gap=1 margin=1"`. The tool reads only files inside the checkout, so copy yours into `games/NAME/assets` first.
To name its moves, write a text beside it, `knight.clips`, and load that in the place of the picture:
```
picture knight_32x48.png
grid 32x48
pivot 0.5 1
idle 0-1 2 fps
run 2-7 12 fps step@1 step@4
```
A new `--kind tiles` game names no folder yet: write `assets: "games/NAME/assets"` into its `kit.KitDesc`, then `k.path("hero.aseprite")` finds the file.

**2. Say what the tiles are**, in Tiled, with custom properties on a tile or a whole layer: `solid`, `plank` (carries from above only), `light` (how far a lamp reaches, in pixels). Objects are found by name or class.
```sh
tools/bones sprite check games/show_sprites/assets/village.tmx
```
```
games/show_sprites/assets/village.tmx: 120 x 17 cells of 16.0 x 16.0, 1920.0 x 272.0 pixels
  layer 0 sky: a picture, moves by 0.0
  …
  rules: 506 solid cells, 39 planks, 0 where nobody walks; 26 lights
  objects: oak (oak), birch (birch), …, start (start), door (goal), fox (fox), …
```

**3. Play it.** [A hero and a level from your own files](../RECIPES.md#a-hero-and-a-level-from-your-own-files) is the whole code, 25 lines: load both, walk, change the clip, draw. In a game made with `tools/bones new`, put the files into its `assets`
and add `Dep { name: "art", allow_ffi: true }` to `package.blood`. Or begin with a copy of the whole game, and change its files one after the other:
```sh
cp -r games/show_sprites games/my_post
mv games/my_post/show_sprites.blood games/my_post/my_post.blood
perl -pi -e 's/show_sprites(?!_art)/my_post/g' games/my_post/*.blood
tools/bones check
```

`tools/bones sprite check my_post` looks at all pictures and maps of the game at once, and says what is wrong and what to do.

**Cards, icons, miniatures: stills, not clips.** Pictures whose names differ only in a number, `ruby-1.png` and `ruby-3.png`, become a clip `ruby`. The word `static` keeps each a picture of its own:
`tools/bones sprite pack games/NAME/assets/ruby-1.png,games/NAME/assets/ruby-3.png --with static --save games/NAME/assets/cards.png`. Load `cards.json`; `sprite.Actor.new("ruby-3").sprite(look)` is the card.
Many versions of one 3D recipe come into such a sheet from a list, one variant a line. This is `build/lanterns.txt`:
```
# name      what differs from the recipe
iron-6      sides=6
iron-4      sides=4                  # a square one
red-6       frame=#a03028
red-side    frame=#a03028 view="90 5"
green-8     sides=8 frame=#2f6b45 trim=#c8ccd4
```
```sh
tools/bones model view lantern --variants build/lanterns.txt --size 200x280 --save build/lanterns.png
```
```
5 variants, 4 models built from 3 shapes, 200 x 280 each, all in one scale, in a static sheet of 1024 x 282: iron-6, iron-4, red-6, red-side, green-8
saved build/lanterns.png
```
All pictures have one scale and one ground line, so a tall figure is taller than a small one; `--fit each` fits every picture to its own model. For pieces on a board: `--base 38 --transparent --view "35 11; map=35 54" --out build/board.png` makes the widest base 38 pixels wide, gives two views of each, and shows them on light and dark ground. `tools/bones model check lantern --variants build/lanterns.txt` says which are sound.
`tools/bones model guide variants` says what may stand in a list.

**4. Leave the game running and save.** Pictures and maps change in the open window a moment after you save them. A file that is broken or half written keeps the last good one, and the log says what is wrong with it.

## Pictures from text

Cards, badges, icons and tiles need no painting program. A recipe in a text file says what is on them, and one command makes a picture with a clear ground:
```sh
tools/bones sprite guide example > build/cards.draw
tools/bones sprite draw build/cards.draw --with "only=1 suit=spades rank=12 size=500"
tools/bones sprite draw build/cards.draw --save build/cards.png
```
The first line gives you a recipe for 52 playing cards. The second draws the queen of spades to look at. The third draws all of them into one sheet, `build/cards.png`, with `build/cards.json` beside it. For a game, save it into `games/NAME/assets`: `art.Shelf` loads the `.json`, and every card is a clip with its name, such as `hearts-7`.
Change a colour of the palette or a number, draw again, and all cards follow. For a painted picture try `palette=orchard finish=gouache light=(-1,-2)` on the picture line. Put `use brush` on a separate line for parts like `spark: flame at=(50,50) hot=main glow=accent`. Draw at the size you will show. Enlarging the PNG with nearest sampling gives steps and smoothing can blur a fine line. [draw](../../engine/draw/README.md) explains a card line by line.

## Flat play in a 3D world

Three more kinds are played like 2D games, but their world is modelled in 3D, with the engine's light and sky. They are changed as [Games in 3D](games-in-3d.md) says: a scene file, not a text of tiles.

| Kind | What you get |
| --- | --- |
| `side` | a harbour in fog: run and jump past swinging crates to the lighthouse |
| `top` | a garden at night with jellies that come in waves; it also takes mods, but switch on only those from authors you trust: [Worlds that others change](worlds-that-others-change.md) |
| `click` | a tower with floating stones, played with the mouse |

## What else is possible

| You want | Take | More |
| --- | --- | --- |
| the game in several languages, with a choice in the settings | `k.texts(TABLE)`, `tools/bones words my_game --lang ar`; `tools/bones guide interface` | [ui](../../engine/ui/README.md#every-language) |
| square, isometric or hexagonal maps; edges that join by themselves | `sprite.Tiles` | [sprite](../../engine/sprite/README.md) |
| lamps, torches, sunlight that falls into caves | `sprite.Light`, `sprite.Field` | the same |
| crates that stack, balls that bounce | `sprite.World` | the same |
| enemies that find their way | `tiles.path` | the same |
| menus, bars, text, touch controls | `ui`, or `kit` which has them ready | [ui](../../engine/ui/README.md) |
| sounds and music from words | `tools/bones guide sounds` | [mixer](../../engine/mixer/README.md) |
| two players over the network | `net`: rules without clocks and chance, as in `Run`, are what it needs | [Worlds for many](worlds-for-many.md) |
| a hero, a beast or a crowd with bones: smooth walks, clothes that change, a tail that swings | `puppet`: `tools/bones puppet show knight walk` paints one | [puppet](../../engine/puppet/README.md), [the language](../../skills/bones/references/figures.md) |
| a flat picture of your own that bends: a flag, a fish, a plant, a paper figure | `puppet.bent` with a line for each pin | [puppet](../../engine/puppet/README.md), the recipe "A picture that bends where its pins move it" |
| your own pictures, `.aseprite` files, Tiled maps | `art.Shelf`; [above](#your-own-pictures-and-maps) | [art](../../engine/art/README.md) |

## Speed and limits

- 20,152 sprites at 1920 × 1080 take 0.67 ms of the processor and 0.33 ms of the graphics card (M4, the least of 300 pictures, other builds running). All sprites are one draw.
- Up to eight sheets of 2,048 × 2,048 pixels, filled by themselves, 255 kinds of tile, 256 lights on the screen.
- No slopes. Only tiles throw shadows, and walls that change in every picture are too slow.
- Sprites are placed in code: there is no scene file for them, and `tools/bones scene` does not see them.
