# art

Your own 2D art, straight from the files a painter saves, for `sprite`: pictures and sheets, `.aseprite` files, packed sheets, Tiled maps. Nothing has to be exported or converted, and a file that is saved while the game runs is on the screen a moment later.

```blood
let shelf = art.Shelf.new()                              // once
let hero = shelf.look(k.path("hero.aseprite"))           // numbers in shelf.looks and shelf.maps
let cave = shelf.map(k.path("cave.tmx"))
let me = sprite.Actor.new("idle")

if !shelf.tick(mut batch.sheet) { return }               // every frame; false until all is there
me.play(if walks { "run" } else { "idle" })              // every tick: the names are the tags of the file
me.tick(shelf.looks[hero], 1.0 / 60.0)
for c in me.cues { if c == "step" { … } }                // events on the frames, for sounds
walker.step(shelf.maps[cave].rules, [], sprite.Feel {}, wish, 1.0 / 60.0)

shelf.maps[cave].draw(mut batch, 0, seconds)             // every picture: layer 0 is layer 0 of the map
batch.put(sprite.Sprite { x: walker.x, y: walker.y, layer: 5, ..me.sprite(shelf.looks[hero]) })
```

`tools/bones sprite show FILE` pictures every clip with its events, or a map with what is solid; `check GAME` says what is wrong with any of its files, also with the pictures and sheets they name; `pack A,B --save games/NAME/assets/all.png` makes one sheet that keeps clips, events and slices, of several files as `hero/run`.

**Stills.** Files whose names differ only in a number, `ruby-1.png` and `ruby-3.png`, become a clip `ruby`. When they are cards, icons or tiles, say so: `pack ruby-1.png,ruby-3.png --with static --save games/NAME/assets/cards.png`. The sheet's JSON then says `"static": true`, and every picture is a still under its full name:
```blood
let cards = shelf.look(k.path("cards.json"))
batch.put(sprite.Sprite { x, y, layer: 3, ..sprite.Actor.new("ruby-3").sprite(shelf.looks[cards]) })
```
No two pictures may share a name. With `static`, `pack` also takes the other words, such as `pivot=0.5,0.5`. In code: `Options { static: true }`. `pack` and `check` hint at the word when the numbers in a clip have gaps.

**Lists of variants.** `art.variants(file, bytes, keys)` reads the text behind `--variants FILE` of `bones model` and `bones sprite draw`: one variant a line, `NAME key=value …`. Values with spaces stand in quotes or brackets. Every wrong line is told with its number and its name.

| File | What is taken from it |
| --- | --- |
| `.png` `.webp` `.jpg` `.gif` `.bmp` `.qoi` | one picture, or a grid: from the name (`hero_32x48.png`, `walk_strip8.png`), from `Options { w, h, gap, margin }`, or guessed from empty rows and columns, which it says. GIFs keep their times |
| `.aseprite` `.ase` | layers, groups, blend modes, opacity, linked cels, palettes, tile maps; tags as clips with direction and repeats; slices with pivot and nine parts. A slice named `pivot` is where the figure stands |
| `.json` | the export of the same program, and packed sheets as list or by names, turned and trimmed |
| `.atlas` | packed sheets as text. `art.regions(name, bytes)` gives the pieces of either by name, with offset and turn |
| `.clips` | our own text beside a plain picture, below |
| `.tmx` `.tmj` with `.tsx` `.tsj` | square, isometric, staggered and hexagonal maps, endless ones, groups, turned and moving tiles, objects, pictures; csv, base64, zlib, gzip, zstd |

**Events**: the user data of a cel, each word one, or `step@2` in that of its tag, counted from 0. There also `once`, `times=2`, `next=idle`, `speed=1.5`. In a `.clips` file they stand behind the clip:
```
picture hero.png
grid 32x32 gap 1 margin 1        # left out: guessed
pivot 0.5 1
run 0-7 12 fps step@2 step@6
jump 8-10 11 11 10 fps once next=run
```

**Words on tiles and layers** (custom properties): `solid`, `plank` (carries from above only), `opaque` (stops light), `cost` (for paths; 0: nobody walks there), `glow`, `light` (reach in pixels) with `light_color` and `light_power`; on a layer also `sorted`. A collision shape over most of a tile counts as `solid`. Objects: `map.find("door")`, `map.of_class("coin")`, `object.foot()`, `object.props.number("speed", 1.0)`. One tile as a sprite of its own: `map.sprite_at(layer, x, y, seconds)`.

- **Without a window**: `art.read(name, bytes, Options {})` and `read_map`; `depends` names the files they need. `Set.place` and `Map.place` put them into a sheet, `lift` takes them out again.
- **Layers of a map** are put once and then drawn from the graphics card, as [sprite](../sprite/README.md) says, until their tint, place or a turning tile changes.
- **Layers as variants**: `shelf.look_with(name, art.Options { without: ["hat"] })`; `split: true` gives each layer as a picture of its own.
- **Clean edges**: pictures are cut to what can be seen, kept one pixel apart with their edges repeated, and multiplied by alpha once. `premultiplied: true` for files that already are.
- **Writing**: `AseOut` writes `.aseprite` files, `pack` sheets, `png` pictures. `games/show_sprites_art` paints everything in `games/show_sprites` with them.

## Numbers

M4, least of 30, other builds running. Reading and placing in the sheet:

| File | read | place |
| --- | --- | --- |
| courier, 23 pictures of 56 x 56, 9 layers, 41 KB | 2.1 ms | 0.3 ms |
| fox, 14 pictures of 44 x 32, 5 KB | 0.4 ms | 0.2 ms |
| village, 120 x 17 cells in 9 layers, with all its pictures | 1.3 ms | 6.0 ms |

1,000,000 broken files, 100,000 for each of ten readers: none crashed or hung, the slowest took 17 ms by itself (20 MB of text), the most memory was 66 MB (`games/fuzz`, targets `art/…`). A game that does not use `art` does not carry it.

## Limits

- A small file can use one picture, tile, name or template over and over. That ends at sums no drawn game reaches: 4 million pictures and events in all clips of a file, 64 MB of repeated names, 256 MB of what tiles and templates give to objects, 64 million pixels of tiles in one map. A file above them is refused, or read without the rest and `notes` says so.
- A file may unpack to 67 million pixels, all frames and their layers together: about 250 frames of 640 x 360, or 25 of 1920 x 1080. More needs a larger `Options.max_pixels`, and memory.
- A sheet that `pack` writes is at most 8192 pixels wide and high (`SHEET_SIDE`), what every graphics card takes, and wider before it is higher than that. `check` tells of larger ones from elsewhere; they are read all the same.
- One picture is at most 2046 x 2046; a sheet in memory has up to 8 pages of that size (`sheet.most`), 16 MB each.
- Animated WebP and PNG files give their first picture. Take `.gif` or `.aseprite`.
- Files are watched natively only, not in browsers. Files inside an `asset` pack are not found: leave them loose in `assets`.
- A file may name others beside it, below it and up to two folders above. Anything further away, or an address, is not read.
- A grid is guessed only where empty rows and columns part the pictures. Sheets with gaps are often guessed wrong: say it, with `Options { w: 16, h: 16, gap: 1, margin: 1 }`, `--with "16x16 gap=1 margin=1"`, or in a `.clips` file.
- Blend modes over paint that is half clear follow the W3C text and can differ a little from what Aseprite shows.
- Of Tiled maps, text objects are not drawn (`object.text` has the words), and the blend mode of a layer is ignored.
- LDtk and oblique maps are not read. Hexagons in columns are drawn, but have no rules. Whole cells are solid or not: slopes and small shapes come from `map.shapes()`, for you to use.
- Tile maps inside `.aseprite` files become pictures, not maps.

Written from the published descriptions of the formats: the file specification of Aseprite, the TMX and JSON map format of Tiled, and W3C *Compositing and Blending* for the blend modes.
