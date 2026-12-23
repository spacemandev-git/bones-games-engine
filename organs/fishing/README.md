# fishing

An organ, a module that extends the engine ([what is that?](../../docs/ORGANS.md)): rods at the water, seven kinds of fish, a line that can break, and a book of what was caught. It comes with the engine.

```sh
tools/bones organ add fishing my_game        # shows what it brings and changes nothing
tools/bones organ add fishing my_game --yes  # adds it
```

![An eel on the line, in the rain](../../games/lakeside/eel.webp)

Put a spot at the water. It stands where the angler stands and looks along its -z, out over the water:

```
entity jetty_end at=0.4,0.14,-1.7
  fishing_spot out=8 water=-0.6 fish="perch, pike, eel"
```

`reach` is how near one has to stand, `out` how far the float lands, `water` the height of the water over the entity, `fish` what lives here (left out: everything).

**To fish**: F casts. The float nods twice, then goes under: F within a second strikes. Hold F to reel, let go when the fish pulls and the upper bar fills: full, the line breaks.

| | |
| --- | --- |
| Says | `fishing.Catch { name, kg, first, record }`: hear it with `organ.Hear<fishing.Catch>`, or read `g.organs.all.fishing.caught.said` after the tick |
| Asks | `weather.Report`. In rain fish bite sooner, and eels bite at all. Without `weather` in the game the rest works the same |
| For the game | `stage`, so the hero can stand still; `strain` and `line`, 0..1; `count(name)`, `book`; `fish`, a list of your own to fish for boots or stars |
| Settings | easy fishing: one press casts, and the rest happens by itself. A game can set `easy` too |
| Keys | F and B, or two gamepad buttons; the player can change them |
| Saves | the book, and the fish on the line |
| Touches | nothing outside the game |

## Limits

- One angler: the first player.
- The rod stands in its rest until the game says where a hand is: `fist` (`hero.grip(k.alpha())`) puts it there, `toward` is where to look. The arms are the game's; `games/lakeside` has a gesture of three lines for them.
- All fish share one model in different colours and sizes.

Tests: `tools/blood test organs/fishing`.
