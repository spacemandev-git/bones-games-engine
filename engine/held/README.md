# held

Which parts of the engine this build holds. A level file may name a castle, a car or an FBX model, so the code for all of them is reachable in every
game that opens levels. In a browser that is a download: the linker leaves out what no file of the game names, and `held` is what the engine asks
before it goes there. A native build holds everything.

```blood
if held.wheels() { … } else { app.log("level: $name: ${held.missing("cars")}") }
```

| Part | What it is | kB in `start_third` | Kept when a file of the game has |
| --- | --- | --- | --- |
| `houses` | buildings of `town` | 834 | `building` |
| `castles`, `ruined` | the castle and the palace; what time does to a building | 78, 37 | `castle`, `palace`; `ruined` |
| `wrecks` | buildings that break, `ruin` | 567 | `breaks`, `wreck` |
| `wheels` | `vehicle` | 78 | `vehicle` |
| `people`, `painted` | townspeople in levels; `look painted` of `cast` | 85, 189 | `npc`; `painted`, or one of its three people |
| `models` | `gltf`: glTF, FBX, OBJ, STL, PLY | 644 | a name that ends like one |
| `images`, `sounds` | PNG, JPEG, WebP as decals and as prints on models; WAV, QOA, Ogg | 6, 80 | a name that ends like one |
| `stuffs` | materials and decals from words, `mat` | 62 | `material`, `decal`, `worn`, `.mat` |
| `making` | models made over several frames during play, `live`: without it they are made at once | | `.model(`, `.build(`, `.ask(`, a scene |
| `dressing` | people of `cast` whose near model comes later: without it all at once | | `.actor(`, `.cast(`, `npc` |
| `scenes` | no code: without it the kit compiles nothing for scenes, effects and pools when it starts | 0 | `.show(`, `open_scene`, `open_view`, `gfx`, `.frame` |
| `styles` | art styles of models and drawings, `style` | 30 | `style.Choice`, `style.gather`, `art=` |
| `serif` | `ui.SERIF`, the theme Parchment | 74 | `SERIF`, `Parchment`, `strong 3`, `font: 3` or a `font:` that is worked out, `draw.pictures(` |
| `heavy` | `ui.HEAVY`, the theme Redline | 62 | `HEAVY`, `Redline`, `strong 2`, as above |

The last two are not lost: a build without them has them as files in `fonts/`, and `ui` fetches one when it is first drawn, as when a player picks that theme in the settings. Until it is there, the bold letters stand in.

Each number is what leaves when that part alone does; all of them together are 3.1 MB, for they share code. The words are in `tools/wasm/held.mjs`; `node tools/wasm/held.mjs --why GAME` shows which file asks for what. How it works, what it brings and what to
do after a new Blood: [docs/PERFORMANCE.md](../../docs/PERFORMANCE.md#size).

## A new part
Something large that only words in a file lead to. A function here, a pattern in `PARTS`, `if held.PART()` in front of **every** way into it (one left
over keeps all of it), then `node tools/wasm/held.mjs --make`, and the new numbers in `tools/test/size.mjs`. Ask in two packages at least: a function
that a single object calls never reaches the linker, and the part stays (`tools/test/size.mjs` tells).

## Limits
- Code of a game that calls `gltf`, `vehicle` or `ruin` itself keeps them in any case: only what `kit`, `town` and `cast` reach is asked for.
- Games that take grafts or belong to a realm hold everything, for what players bring may name anything.
- A word put together at run time (`"veh" + "icle"`) is not seen. The game then says in its log what is missing; `BONES_WITHOUT= tools/build-web.sh GAME` holds everything.
