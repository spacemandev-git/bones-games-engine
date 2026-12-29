# dungeon

Levels under a roof from a few lines or a sentence: rooms, corridors and stairs on one to six storeys, locked doors whose keys can always be had, foes, chests and lamps,
furnished in five styles: `crypt` `sewer` `mine` `bunker` `station`. Rooms you draw by hand stand among them, a gate leads in from outside, and it can be made in steps while a game
goes on. The result is plain data; pictures and collision are asked for separately.
A dungeon of a 2D game, seen from above, comes from `gen`: `tools/bones guide levels`, `tools/bones new my_crypt --kind rogue`.

```blood
let r = dungeon.Recipe.describe("a small dark crypt on two storeys with three locked doors")   // never fails; r.unknown lists words it did not know
let d = dungeon.Recipe { style: "station", rooms: 20, storeys: 2, locks: 3, seed: 7 }.build()  // or from fields; r.text() and Recipe.parse keep it in a file

let s = d.shape(dungeon.Look {})                       // s.model: walls; s.parts: furniture; s.solid: one mesh for phys and nav
for p in d.placed { batch.push_tinted(ids[p.part], p.at, p.tint) }        // ids: what batch.add gave for each of s.parts
for q in d.doors {
    for p in q.leaves(open) { ... }                    // where to draw the leaves of a door that is open 0..1
    for b in q.solids(open) { ... }                    // boxes in the way; also d.boxes for furniture
}                                                      // q.lock is the number of the key that opens it, or -1
for l in d.lamps { lights.push(gfx.Light { pos: l.pos, color: l.color, range: l.range, room: gfx.Room { centre: l.centre, half: l.half } }) }

d.start  d.goal  d.keys  d.foes  d.chests              // Spot { pos, yaw, area }
d.area_at(p)                                           // d.areas[i]: kind, role ("tomb", "barracks", "treasury"), storey, size, depth in metres, links
d.solve()                                              // order in which the keys can be taken; d.check() for levels changed by hand; d.map(0) prints letters; d.loops() counts ways round
```

| Field | | |
| --- | --- | --- |
| `rooms` `storeys` | 14, 1 | 3 to 80 over all storeys, 1 to 6 storeys |
| `plan` | by the seed | the whole level: `ring` `wings` `hub` `court` (a walk round the goal's hall) `hall` (a long one with rooms along it); with `grand` also `citadel` (a ring round one great hall) `cloister` (round a court) `nave` (a long hall with rooms on both sides) `rotunda` (a round hall with a walk about it) |
| `grand` | false | round halls and towers, courts open to the sky, galleries over high halls with a stair up, chapels, colonnades, and a great hall as the goal |
| `locks` | 2 | 0 to 6 keys; one opens all doors of a hall. What cannot be had is told in `d.notes` |
| `loops` | 0.35 | 0: one way to every room. Above: a way round through entrance and goal, and more the nearer to 1 |
| `doors` | 0.6 | share of the ways with a door; the others stand open |
| `danger` `loot` `light` | 0.5, 0.5, 1 | 0..1 |

The seed is one of `engine/seed`: the same recipe gives the same level on every machine and in every browser, and changing one wish leaves the draws of the others alone.

**Grand levels**: "a grand crypt with 14 rooms", or `grand yes` in the text; `tools/bones world many "grand crypt with 14 rooms" --seeds 6` shows six. Rules and maps of your own then ask `Area.round`, `Area.open` (no ceiling; its role is `court`), `Dungeon.decks` (the galleries) and
`Dungeon.blocks` (what stands lower than a ceiling). With a gate, and in the style `station`, courts are roofed. Walls take a third more triangles, 10 to 33 thousand. Without the word a recipe gives the level that it always gave.

`Look { cut: 1.5, storey: 0 }` draws one storey cut open at 1.5 m, for cameras that look from above. `d.tiles` is the plan on a grid of a metre, for maps, fog of war or your own meshes.
`games/together/dungeon_tests.blood` wires it to `phys` and `nav`; [`dungeon_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/dungeon_demo) of v0.4.0 is a game in one.

## Rooms drawn by hand
A sign is a metre, `#` rock, `.` floor, `+` a place where a way may come in. In fields a `dungeon.Piece`, in the text of a recipe a line `room` with the drawing set in below it:

```
dungeon The Undercroft
style crypt
gate stair up=6 turn=20
room vault for=treasury behind=26,9 A=altar o=pillar
  #########
  #A.....$#
  #..o.o..#
  +.......#
  +..o.o..#
  #k.....!#
  ####++###
room hall for=goal far turns o=pillar
  ###########
  #.o..*..o.#
  #.........#
  #.o.....o.#
  ####++#####
```

`$` a chest, `!` a foe, `k` where a key lies if the room gets one, `*` the goal, `@` the start; letters are furniture (`dungeon.furniture(style)` lists it), the same letter side by side is one
thing. Where: anywhere, `far` or `near` (among the third of the rooms farthest from or nearest to the entrance, on foot), `at=x,z` (tile of the first sign), `behind=in,right` (metres from
the gate). An empty line in a drawing begins another one: the seed picks. `d.area_named("vault")` finds the room.

The text can come from a player: it is limited (12 rooms, 32 by 32 signs, 8 drawings each), and `Recipe.parse` says line, row and column of a mistake. What cannot be had, such as two rooms on one spot
or a way nobody can dig, is left out and told in `d.notes`; the rest is built.

## A gate
`gate: .Some(dungeon.GateDesc { kind: .Door, up: 2.0, yaw: 0.6 })` opens the level to a slope, `.Stair` with `up` of 4.6 or more to flat ground above it. `d.start` is then on its sill.

```blood
if d.mouth is .Some(m) {
    let at = m.put(p)                                  // where the whole level goes, so that its gate stands at p and looks along yaw
    let o = d.opening(at) { x, z => land.height(x, z) }    // what the land leaves open: o.hole, four corners from above, and o.frame, the stones that hide its edge
    for w in o.problems { ... }                        // "The slope is too gentle for this gate…", "The land lies 0.8 m too low over 'the tomb'…"
}
```
`shape` draws the way in and its stones, also in `s.solid`. To cut the hole into the ground is up to the land.

## In steps
`r.build()` takes 6 to 50 ms, or more. While a game goes on, let a `par.Later` do it: a `Builder` makes the same level in steps.

```blood
let row: par.Later<dungeon.Builder> = par.Later.new()
let _ = row.add(r.builder())
while row.turn(mut k.spare, { => plat.Plat.now_ms() }, { _t, mut b => if b.step() { par.Go.On } else { par.Go.Done } }) is .Some(done) { next = done.1.finish() }
```
`shape` still comes in one go: ask for it while a picture hides it, or on another thread.

## How
The gate and what has an exact place come first, then stairs (two flights where there are loops), then drawn rooms, then the plan: large and small rooms, some cross-shaped, bent or with piers, and the
goal's hall, the largest and highest. What finds no room is thrown again on more ground, and given up after eight throws. Corridors follow the round of the plan, then the shortest
tree (Kruskal), then some pairs with no third room nearer to both. Every spot on the way to the goal is blocked in turn: if one cuts it off, or a corridor is
longer than 36 m, all is thrown again. In a dead end waits a key or, with `loot`, a chest.

A lock goes where a gate, or all gates of a hall or to the next storey together, cut something off. Keys are laid by playing: the nearest lock one can stand before gets its key into a room
already reached, preferably new and out of the way; then it opens, and the next follows. So nobody gets stuck.
Foes stand where one must pass, more the farther in; every third room is calm, and so is the one before the goal.

Walls are outlines along the rim of the floor, mitred at corners; the mine bends its own with noise. Pictures are painted from code; nothing solid cuts a room in two or stands before a gate.

## Numbers
WebAssembly on one thread (Node, Ryzen, best of five; middle and worst of 15 to 40 seeds):

| | whole | steps | longest step |
| --- | --- | --- | --- |
| 14 rooms | 7, 23 ms | 222 | 1.8 ms |
| 16 rooms on 2 storeys | 9, 45 ms | 287 | 1.8 ms |
| 12 rooms, two drawn, a gate | 6, 17 ms | 217 | 1.9 ms |
| 80 rooms on 6 storeys | 40, 135 ms | 1,098 | 1.9 ms |
| 80 rooms on 1 storey | 52, 607 ms | 1,248 | 1.9 ms |

M4, 16 rooms on 2 storeys: 50 to 100 ms for `shape`, mostly painting; 7 to 24 thousand triangles of wall, 150 to 270 parts, 40 to 90 lamps.
Tests play 1,000 levels with gates and drawn rooms tile by tile: every key is had before its door, every tile reached. In 18 `nav` and a body in `phys` walk to every key, chest and the goal.
Rays from the walker's eye find no gap to the sky. `games/same` compares levels to the bit, native and in WebAssembly.

## Limits
- Walls run along two directions. Storeys are 4.6 m apart, and stairs are straight and 8 m long. No ladders, pits, bridges or slopes.
- One gate, into the uppermost storey. The level keeps to quarter turns; `Mouth.put` turns it as a whole.
- Drawn rooms have one floor and one height, and no walls thinner than a metre.
- Foes and chests are places. What stands there is up to the game.
- Lamps stay in their room or their straight piece of corridor, so light does not fall far through an open door. Without `gi` turn up the sky's ambient light a little: rooms far from a lamp
  are black.
- `light` leaves lamps out; it does not dim them.

## Papers
Hart, Nilsson and Raphael 1968 (A*), Kruskal 1956 (shortest tree), Toussaint 1980 (relative neighbours). Dormans 2010 has the idea of laying out locks and keys as a mission first; here
they are laid into a finished plan. Rooms drawn by hand between made ones are best known from Spelunky (Derek Yu 2008).
