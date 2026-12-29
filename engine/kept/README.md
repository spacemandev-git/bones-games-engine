# kept

Results that took long to work out, kept from an earlier run and found again by a key of everything they were made from.

```blood
let key = kept.key("land").text(recipe).number(seed)       // everything that can change the result
let old = shelf.find(key)                                  // [] when there is none, or it is damaged
let land = if old.is_empty() { work_out(recipe, seed) } else { unpack(old) }
shelf.add(key, pack(land))                                 // once for each key
let file = shelf.write()                                   // and kept.Shelf.read(file) next time
```

**The key** is the whole safeguard: nothing is ever marked as old, it is only no longer found. So tell it all inputs: words, files, settings, the style. The version of the engine is in every key. Where each part ends counts too, so "ab", "c" is another key than "a", "bc".
`key.name()` is 32 letters and digits, for a file or an entry in a store.

**A shelf** is one file with many results. Each has a sum of its bytes; a file that is cut off, damaged or something else gives an empty shelf or no result, never a wrong one or a trap. It is no safeguard against people who want two things to share a key.

**Who uses a shelf**: `kit.Level` looks for SCENE.scene.baked beside a scene. `tools/build-web.sh` and `tools/pack.sh` write it: what the recipes of the scene had to work out for longest (`model.make`), as far as that takes longer than its bytes at 50 Mbit/s. Also the textures of every `material` in it, for all of a level waits for them at the first start, and where one can walk in it (`stepped`: a twelfth of its bytes when zipped). Without the file, or after a change to a recipe, the level works it out as before, with the same picture.
`BONES_BAKE=0` leaves the files out of a build.

## The next visit
In browsers a game finds again what it made on an earlier visit: the store holds results for one page and one build of it. `kit` and `stage` use it by themselves for people (`stage`'s `Hero.new`, and `Kit.actor` before the first picture: those who first come during play are not kept, and are made again at every visit), land (`kit.land_from`, up to about 1024 samples a side), models built from recipes (each pattern of their textures once, for all models that have it), ground materials, where people of a level can walk, and where the grass of a `Stage` grows. For work of your own:

```blood
@derive(kept.Data) struct Maze { cells: Vec<u8>, way: Vec<math.Vec2> }          // and so on for each struct and enum inside

let (key, t) = (kept.key("maze").number(seed), plat.Plat.now_ms())             // everything that can change the result
let maze = app.recall<Maze>(key) ?? { dig(seed) }
app.keep(key, maze, plat.Plat.now_ms() - t)                                     // does nothing when it came from the store
```

- **What is kept**: what took longer to make than to bring back, 10 ns for each byte. Both ways give the same bits, so nothing else depends on it.
- **`@derive(kept.Data)`** writes all fields of a struct or enum as bytes and reads them back, private ones too; a field that cannot be written does not compile. Variants need names for their fields. `kept.write(x)` and `kept.read<T>(bytes)` do it by hand; `read` gives `.None` for bytes that are damaged or cut off.
- **A new build finds nothing of an old one**: the store carries the mark that `tools/build-web.sh` puts behind `host.js`. A page without that mark has no store.
- **Never in the way**: it is read while the page waits for its graphics card, and written after the start by a worker of its own. A private window, a full disk or a browser that refuses only means that everything is made again.
- **Limits**: 64 MB for a page, 256 MB for all pages of an address, and never more than a tenth and a fifth of what the browser allows. What three visits did not ask for goes, and then what was used longest ago.
- What a build makes the same each time and brings sooner than it is made lies in the build already, so the first visit finds it too. Nothing to do; `BONES_BAKE=0` leaves it out.
- `BONES_KEPT=0` in the address switches it off, and `BONES_HEADLESS=1` too. Programs outside a browser keep nothing yet.
