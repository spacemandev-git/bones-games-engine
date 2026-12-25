# sprite

2D games: sprites, tile maps, camera, lights with shadows, platformer movement, physics and paths. Only `Painter` needs a GPU, so rules can be tested. Text and menus over the game come from `ui`.

```
let b = sprite.Batch.new()                                  // once
let hero = b.sheet.add(sprite.Art.from_text([".r.", "rrr"], [("r", 0xd04040)]))   // or Art { w, h, px } from an image
let map = sprite.Tiles.new(100, 24, .Square, 16.0, 16.0)
let _ = map.add(sprite.Kind { cells: ground, auto: true, solid: .Full, opaque: true })   // becomes kind 1
map.fill_text(rows, [("#", 1)])
let paint = sprite.Painter.new()
paint.set_field(sprite.Field.new(map, true))                // again whenever walls change; true: sky comes from above

walker.step(map, [lift], sprite.Feel {}, sprite.Wish { move_x: x, jump: hit, hold: held }, 1.0 / 60.0)   // every tick
camera.follow(walker.x, walker.y, 5.0, 1.0 / 60.0)

b.begin(camera.view(app.w, app.h))                          // every frame
b.tiles(map, 0, false)
b.put(sprite.Sprite { cell: hero, x: walker.x, y: walker.y, layer: 1 })
b.lights.push(sprite.Light { x: 40.0, y: 90.0, r: 120.0 })
paint.draw(mut b, sprite.Sky {}, mut cmd)
```

- **World units** are art pixels, y down. A sprite's place is its feet. `layer`, then `order`, then the order of `put` decide who covers whom; for a view from above use `order: y` and `upright: true`.
- **Pixel mode** (`Camera.pixel`, on by default) draws one pixel per art pixel, enlarges by a whole number and still scrolls smoothly. Off, sprites are smooth at any scale.
- **Gliding** (`Camera.glide`, off by default) keeps the pixels as large and as sharp, but lets everything move by single pixels of the screen. Take it for far layers and for a camera that follows softly: without it they tremble by one art pixel against each other. Turned sprites then have finer edges than the grid of the art, and glows (`blob`) larger than 16 are smooth.
- **Slow machines**: `camera.share = quality.scale` ([app.Quality](../app/README.md#quality)) draws gliding art with fewer pixels, for a third of the time at 4K. Its pixels stay as large and as sharp; things glide in halves or thirds of an art pixel, or in whole ones, and the camera as before.
- **Tiles**: `Square`, `Diamond`, `Hex`. `auto` picks among 16 pictures by joined edges or 47 by edges and corners (`blob_masks()` lists them in order). `center`, `cell_at`, `path` work on all three.
- **Land that stays the same**: `Batch.tiles` and the maps of [art](../art/README.md) put their tiles once, a quarter of the view further than it reaches, and draw them again from the graphics card until the map changes or the camera has gone that far. For other large parts of a picture: `if batch.begin_still(id, what) { … batch.end_still() }`, where `what` holds every number that decides how the part looks.
- **Walker**: late and early jumps, short hops, one-way planks, moving platforms, corner slip, extra jumps. `landed`, `jumped`, `wall` are for effects.
- **World**: balls and boxes with stacking, friction and bounce, against square tiles. `knock` is for sounds.
- **Light**: `Sprite.glow` 0 is lit, 1 keeps its own colours, above 1 blooms. `Sky.haze` shows lit air. For the colours of the file: `Sky { open: ui.WHITE, bloom: 0.0 }` and no lamps give them exactly up to 231 of 255 in each channel; brighter ones bend softly, 255 becomes 247. There is no switch for that. `bloom` above 0 also lifts dark beside white.
- **Isometric art**: `Art.solids([sprite.Lump.box(..), sprite.Lump.ball(..)], w, h, foot, false)` paints houses, trees and people from small solids, all in one light. `games/start_tiles` shows it.
- **Leaning pictures and nets**: `Batch.lean(x, y, ax, ay, bx, by, s)` draws a picture with its two half sides anywhere, `Batch.net(at, uv, triangles, s)` triangles that bend; both are lit, sorted and drawn with the sprites. Figures of bones: `engine/puppet`.
- **Your own art**, from `.png`, `.aseprite` and Tiled maps: [art](../art/README.md). `Sheet.add_all` takes many pictures at once.
- **Clips**: `Actor` plays the clips of a `Look`: `play("run")` every tick, `then("idle")` waits for the end, `cues` has the events of this tick (steps, blows), `box` a named rectangle such as the blade.
- **Frames that stretch**: `sheet.nine(cell, 6.0, 6.0, 6.0, 6.0)` once, `batch.nine(n, rect, sprite.Sprite { layer: 3 })` for signs and boxes of any size.
- **Also**: `Anim`, `Batch.parallax`, `rect`, `blob`, `Camera.kick`, `View.to_world`, `noise`, `debug_text`, `debug_rect`, `debug_world`.

Movement, physics and paths use no clock and no random numbers: the same input gives the same game.

## Numbers (M4, least of 300 frames, machine shared with other builds)

| [`sprite_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/sprite_demo) of v0.4.0 | sprites | CPU frame | GPU sprites | GPU lights |
|---|---|---|---|---|
| platformer 1080p | 369 | 0.12 ms | 0.18 ms | 0.16 ms |
| village 1080p | 643 | 0.07 ms | 0.04 ms | 0.07 ms |
| platformer + 20 000 | 20 152 | 0.67 ms | 0.30 ms | 0.03 ms |
| the same at 4K | 20 152 | 0.87 ms | 0.32 ms | 0.03 ms |
| platformer 1080p, gliding | 137 | 0.05 ms | 0.39 ms | 0.02 ms |
| platformer 4K, gliding | 177 | 0.05 ms | 1.56 ms | 0.02 ms |
| platformer + 20 000 at 4K, gliding | 20 137 | 0.57 ms | 12.3 ms | 0.02 ms |

Enlarging to the screen adds 0.31 ms at 4K without gliding; the small bloom passes are not timed. All sprites are one draw, but for layers of a map that stay on the card. Two such layers with 16 000 tiles in view under a camera that moves take 0.06 ms a frame in Chromium on Linux instead of 0.73, and 0.007 instead of 0.32 natively; every 160th frame, when they are put anew, 2.3 and 0.9 ms. 200 stacked boxes take 1.5 ms a tick, a path across 116 x 32 cells 0.12 ms, a new `Field` for that map 7.6 ms. Timer slots 63 (lights) and 64 (sprites). Several pages of the sheet cost nothing that can be measured: sprites from 1, 3 and 5 pages take the same time and are still one draw.

The glow (seven small steps down and up again) is one compute pass, 0.011 instead of 0.021 ms at 1920x1080 on an RTX 5090 in Chromium, and is left out where `Sky.bloom` is 0. WebGL2 has no compute passes and draws the steps one by one.

## Limits

- Pictures of at most 2046 x 2046, on up to 8 pages of 2048 x 2048 (`sheet.most`; 16 MB each on the card and as much beside it; `sheet.full` tells), 255 kinds of tile, 256 lights on the screen.
- No slopes. Bodies never sleep, do not push the `Walker`, and fast small ones can pass through each other.
- Only tiles cast shadows. `Field` is made whole on the CPU, so walls that change every frame are too dear. On hex maps the sky is open everywhere.

Sources: Felzenszwalb and Huttenlocher, *Distance transforms of sampled functions* (2012); Hart, *Sphere tracing* (1996), and Aaltonen's soft-shadow estimate (GDC 2018); Hart, Nilsson, Raphael, A* (1968); Catto, *Iterative dynamics with temporal coherence* (2005); Macklin et al., *Small steps in physics simulation* (2019); Bjorge, *Bandwidth-efficient rendering* (2015) for bloom; Bayer (1973) dither.
