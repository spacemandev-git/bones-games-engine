# asset

Loads models, pictures, text and bytes by name in the background, shares them, and packs them small for release. The same code runs natively and in browsers.

```blood
let store = asset.Store.new(asset.StoreDesc { budget: 256 * 1024 * 1024 })
let rock = store.load("rock.glb")                    // returns at once; loading it twice shares it
store.tick()                                         // once a frame
if store.version(rock) != seen { upload(store.model(rock)) }   // ready, or changed on disk
store.release(rock)                                  // may go once the budget is passed
store.progress()                                     // 0..1 for a loading bar; store.describe() for a log
```

- **Files or a pack.** With `game.pack` beside the game, names come out of it; without one, loose files are read, so development needs no packing step.
- **In a browser** a game carries the readers of what it has: a game with one JPEG has no PNG, WebP, glTF or FBX in it. `tools/wasm/held.mjs` looks through `assets` and the code when it builds ([how](../held/README.md#pictures)); what was left out and comes all the same fails with a sentence that says so.
- **Dependencies** are found for you: a `.gltf` brings its buffers and pictures, an OBJ its MTL, an FBX its pictures, also from `textures/` and other folders beside it. `level.list` names one asset per line; `members` gives their handles.
- **Hot reload** (native, loose files): save a file and its `version` goes up. A broken save keeps the last good one and logs why.
- **Budget:** assets nobody holds stay cached until it is passed; then the least recently used go. Held assets are never dropped.
- **A model you change**, for instance turn: `store.take_model(h)` hands it over instead of showing it. A copy of one with four maps of 2048 takes many milliseconds and holds the pictures twice. The store then has nothing of it; whoever asks for the file again has it read again.
- **Paths** stay inside the asset folder, including files named by models and lists. Only trusted tools should set `StoreDesc.anywhere`. A game’s file fence still applies.
- **Registration** of 10,000 distinct names took 0.72 ms on an Apple M4 in a Blood 0.0.20 release build (median of seven runs after two warmups, excluding file reads). A released slot may be reused in any order. Keep the whole handle, including its generation.

## Packing and shipping
`tools/assets.sh pack FOLDER OUT.pack [MANIFEST.json]` stores positions in 15 bits an axis, normals octahedrally, indices and rows of pixels as differences, all under zstd. It is deterministic, and unchanged assets come from a cache by content hash.
`FOLDER/pack.rules` tunes it, later lines winning: `skip raw/*`, `jpeg 85 props/*`, `texture 1024 *`, `bits 13 rock.glb`, `keep wood.png`.

`tools/assets.sh texture rock.glb rock.bc.glb bc` compresses every texture of a model for desktops (`bc`), phones and Apple devices (`astc`) or older phones (`etc2`), by what its materials use it for; textures that would suffer stay as they are, and it says which. All maps of a material get one square size, 128 to 2048 a side, so that the card keeps the blocks as they are; `1024` behind the family sets a lower limit for phones. For the way to the player the blocks are packed once more with Zstandard: a map of 2048 takes 5.3 MB on the card (plain 21) and 1.4 to 2.8 MB to download. Give it a model with PNG maps (`sculpt export --exact`): the noise of JPEG packs badly. Levels of detail and the notes of the file stay. `texture stone.png stone.bc.ktx2 bc normal` does one picture: `colour`, `normal`, `data` or `mask`. In the game: `store.load("rock.${press.family(rhi.caps())}.glb")`. A small plain copy stays inside, for bounced light and as a stand-in.

`tools/pack.sh GAME "Title"` makes the release: a signed (ad hoc) macOS app and zip, a web folder and zip with a loading bar, and `size.txt` by part. On Linux it makes a tar.gz instead of the app, with a menu entry, an icon and `install.sh`.

## Shared library
Models with tags, licence and origin in `$BONES_LIBRARY` or `~/BonesLibrary`: `tools/assets.sh add rock.obj CC0-1.0 "scanned by us" "stone,nature"`, then `find mossy stone`, `list`, and `thumbs`, which renders pictures and a sheet. `asset.Library` reads its `index.json`.

## Numbers
M4, best of five on a busy machine:

| Model | Source | In a pack | Pictures as JPEG 85 | Encode | Decode |
| --- | --- | --- | --- | --- | --- |
| walker.glb | 454 KB | 102 KB | 72 KB | 12 ms | 1.9 ms |
| swatches.glb | 559 KB | 89 KB | 58 KB | 16 ms | 2.4 ms |
| hill.glb, 1 M triangles, a smooth grid | 23,464 KB | 509 KB | | 37 ms | 26 ms |

Decode times leave out unzipping. `gltf_demo` released: macOS 9.7 MB program, 5.6 MB zip; web 1.8 MB of wasm (674 KB gzip), 878 KB zip.
Ran on macOS arm64 and Chromium. `pack.sh` ran on Linux ARM64; its tar.gz was unpacked and started in clean containers of Ubuntu 20.04, 22.04, Debian 12 and Fedora 43. It has not run on Linux x86-64.

## Limits
- Decoding runs on the main thread, `slice_ms` a frame. The pictures of a `.glb` or `.gltf` and a picture that is an asset of its own are decoded before the asset is built; a model is never there with some of its pictures. In a browser with threads four are decoded side by side and an asset is one stop as before, shorter by the time of three pictures in four. On one thread an asset is one stop as before while the game starts: until a tick finds everything that was asked for ready or failed. What is asked for after that comes one picture in a tick, so the longest stop is the largest picture, and then the building of the model. A helmet with five JPEGs of 2048 px and two more pictures beside it: 66 ms where it took about 200 (Chromium on Linux, three helpers, one trace). A character of 24,000 triangles with four maps of 2048, packed by `tools/assets.sh texture`, that comes into a running game stands there 0.13 to 0.22 s after it was asked for, and at most one picture in sixty is late (Edge 159 on Windows, WebGPU and WebGL2, Ryzen 5800X with every processor busy with other work; no piece of work over 20 ms). With the PNGs of its file it is 0.36 s, and pictures come up to 80 ms late. What else an asset is made of is never split: a very large mesh, a packed model or an FBX with its pictures can still drop a frame.
- Compressed textures are made ahead, one file for each family of graphics cards; nothing picks the right one for you. `press.family(rhi.caps())` gives the word to put into the name. `jpeg` and `texture` in `pack.rules` leave them alone.
- Files are read whole; nothing streams by detail level. Packs are not encrypted, and the macOS app is not notarised.

Normals: Meyer et al., "On Floating-Point Normal Vectors", 2010.
