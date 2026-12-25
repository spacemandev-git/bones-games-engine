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

**Who uses it**: `kit.Level` looks for SCENE.scene.baked beside a scene. `tools/build-web.sh` and `tools/pack.sh` write it: what the recipes of the scene had to work out for longest (`model.make`), as far as that takes longer than its bytes at 50 Mbit/s. Without the file, or after a change to a recipe, the level works it out as before, with the same picture.
`BONES_BAKE=0` leaves the files out of a build.
