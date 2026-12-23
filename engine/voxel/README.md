# voxel – worlds of cells to dig, build and break

Land from a sentence that loads as one walks, or buildings from a sketch; cells of 1 m for a world of blocks, of 12 cm for a house in fine
detail. What is dug is gone, what nothing holds falls, sand runs, lamps and daylight go round corners. Same cells on every machine.

```blood
let (land, odd) = voxel.describe("snowy mountains with caves and pine forest", 7)   // 11 landforms; `odd` are words it does not know
let map = voxel.Map.new(voxel.MapDesc { recipe: .Some(land) })                      // cell: 1.0 metres; without a recipe the map is empty
map.follow(eye, 8, 1)                                              // every tick: loads 8 chunks of 32 cells around, one column a time
let door = map.sketch("box brick at=0,0,0 size=8,4,6 hollow=1\nbox air at=3,1,-0.5 size=2,2,2", pos)?      // forms from text, metres

let dug = map.dig(at, 4.0, 9.0)                                    // metres, power: blocks of that hardness go in the middle, softer ones out to the rim
for p in map.loose() { }                                           // pieces that nothing holds now, taken out of the map
let hit = map.ray(eye, dir, 6.0, false)                            // cell, side, block; geo.Hit inside
map.set(x, y, z, map.palette.id("lamp")?)                          // light follows by itself
let bytes = map.save()                                             // only what was changed; map.load(bytes)? on the same recipe

let view = voxel.View.new(frame, map, voxel.ViewDesc {})
view.update(map, eye, 8)                                           // makes the faces of at most 8 chunks a frame
view.cast(mut c); view.draw(mut c); view.draw_late(mut c)          // in your shadow, opaque and late passes
```

**In a game** take [`kit.Voxels`](../kit/README.md): it draws, collides, turns loose pieces into bodies that break again where they land, and makes dust
and noise. `tools/bones new my_game --kind blocks` copies a game made with it. `voxel_demo` has a land and a yard of 12 cm cells to blow up.

**Blocks**: 54 with patterns drawn from numbers, so they stay sharp from close by. More as text, `palette.add_text("block jade color=#3f8f6a is=stone hard=4 light=#3f8f6a:0.3")`,
or `palette.paint(color)`. `hard` says what digs it, -1 nothing; `density` its weight; `falls` that it runs like sand.

**Sketches**: `box tube ball roof stairs beam`, each with `n=` and `step=` for copies; `hollow=1` keeps what is inside, so write `box air` first where land or trees may be; `part NAME … end` and `use NAME turn=90`. Errors name the line.
`voxel.read_vox(bytes, palette)?` reads MagicaVoxel files, `voxel.from_model(model, 0.125, palette, [])` turns any mesh into cells, `piece.turned(1)` and `map.stamp(piece, at)` place both.

**Balance**: with `MapDesc.balance` a tower whose foot is shot away tips, though a corner still holds it. The number is the largest thing it looks at, in cells.

## Measured

M4, native, release, other programs running (load 11).

| | |
|---|---|
| a new column of land: hills; mountains; floating islands | 2.2; 2.2; 3.0 ms, on other threads |
| all 156 columns round the start, 10 threads | 57 to 89 ms |
| one chunk: faces; light; search for loose cells after a blow; a dig of 4 m | 0.1; 0.5; 0.06; 0.04 ms |
| the search with `balance`, 300,000 cells | 2.7 ms |
| land at 1080p: 460,000 faces in 527 chunks, 46 MB | 0.9 ms CPU, 10.6 ms GPU |
| yard of 12 cm cells blown up, 170 loose pieces, with `phys` | 2.7 ms CPU; slowest tick 9.1 ms |
| `voxel_demo` in a browser | 3.7 MB |

## Limits

- A map is 256 kinds of blocks and one size of cell. A cell is a whole cube: no slopes, slabs or fences.
- `reach` of the view is 8 chunks by default, 256 m with cells of 1 m. There is no coarse picture of what lies further away: fog hides the edge.
- Water stands where the recipe put it. It does not flow into what you dig.
- Weight is not counted: a bridge of any length stands as long as it is joined. Where beams should creak and give way take [ruin](../ruin/README.md).
- Loose pieces do not become part of the land again. `kit.Voxels` lets the oldest sink away.
- Land is not made on several levels by hand: caves and overhangs come from the words, tunnels and vaults from sketches.
- `.vox`: models, colours and places; no layers, animations or materials of the file. At most 4,096 models and 268 million cells.
