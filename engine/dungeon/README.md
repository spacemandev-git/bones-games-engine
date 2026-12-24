# dungeon

Levels under a roof from a few lines or a sentence: rooms, corridors and stairs on one to six storeys, locked doors whose keys can always be had, foes, chests and lamps,
furnished in five styles: `crypt` `sewer` `mine` `bunker` `station`. The result is plain data; pictures and collision are asked for separately.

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
d.solve()                                              // order in which the keys can be taken; d.check() for levels changed by hand; d.map(0) prints letters
```

| Field | | |
| --- | --- | --- |
| `rooms` `storeys` | 14, 1 | 3 to 80 over all storeys, 1 to 6 storeys |
| `locks` | 2 | 0 to 6 doors with a key. What cannot be had is told in `d.notes` |
| `loops` | 0.35 | 0: one way to every room. 1: many ways round |
| `doors` | 0.6 | share of the ways with a door; the others stand open |
| `danger` `loot` `light` | 0.5, 0.5, 1 | 0..1 |

`Look { cut: 1.5, storey: 0 }` draws one storey cut open at 1.5 m, for cameras that look from above. `d.tiles` is the plan on a grid of a metre, for maps, fog of war or your own meshes.
`games/together/dungeon_tests.blood` wires it to `phys` and `nav`; [`dungeon_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/dungeon_demo) of v0.4.0 is a game in one.

## How
Stairs are placed first, through both their storeys. Rooms are thrown round them, close to others. Their pairs are joined by the shortest tree (Kruskal), then by some pairs that have no third
room nearer to both, which makes loops where a map would have them. A corridor is the cheapest way over the grid; following one that is there costs little, so ways run together.

A lock may go where a single gate cuts off part of the level: the goal, a dead end, stairs. The keys are laid by playing: from the entrance, the nearest lock one can stand before gets its
key into a room one has already reached, preferably new and out of the way. Then it opens, and the next follows. So every order of play works and nobody gets stuck.

Walls are outlines drawn along the rim of the floor, mitred at corners: plinth and vault for the crypt, a barrel for the sewer, plates and light strips for the station; the mine bends
its outline with noise. Pictures are painted once per call from code. Furniture comes from lists for each role; nothing solid may cut a room's floor in two or stand before a gate.

## Numbers
M4, busy, 16 rooms on 2 storeys: 2 to 4 ms to build, 50 to 100 ms for `shape`, most of it painting; 7 to 24 thousand triangles of wall, 150 to 270 parts, 40 to 90 lamps.
Tests build 60 levels of all styles and play them; ten are walked from the entrance past every key and chest to the goal, by `nav` and by a body in `phys`.

## Limits
- Walls run along two directions. Storeys are 4.6 m apart, and stairs are straight and 8 m long. No ladders, pits, bridges or slopes.
- Foes and chests are places. What stands there is up to the game.
- Lamps stay in their room or their straight piece of corridor, so light does not fall far through an open door. Without `gi` turn up the sky's ambient light a little: rooms far from a lamp
  are black.
- `light` leaves lamps out; it does not dim them.

## Papers
Hart, Nilsson and Raphael 1968 (A*), Kruskal 1956 (shortest tree), Toussaint 1980 (relative neighbours). Dormans 2010 has the idea of laying out locks and keys as a mission first; here
they are laid into a finished plan.
