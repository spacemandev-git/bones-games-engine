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
| `models` | `gltf`: glTF, OBJ, STL, PLY, and FBX with `fbx` | 644 | a name that ends like one |
| `reliefs` | normal maps in model files, exactly as they were baked: tangents, mirrored seams, green that says down; `gltf`, `gfx` | none there; 19 in `start_top` | a `.glb` or `.gltf` with a `normalTexture`; an `.obj`, `.fbx` or `.pack`; a model that is named and does not lie there. Mods alone do not bring it |
| `squeezed` | maps of a model file that are KTX2 under Zstandard, `gltf` | none there; 6 in `start_top` | KTX2 in a model file or beside it; otherwise as `reliefs` |
| `images`, `sounds` | pictures from files as decals and as prints on models; WAV, QOA, Ogg | 6, 80 | a name that ends like one |
| `png`, `jpeg`, `webp` | what reads these pictures, in `asset`, `art`, `gltf` and wherever else one is read; `webp` is also GIF, BMP, QOI and PPM | 112, 138, 304 | a name that ends like one, or an asset that is one or has one in it |
| `fbx` | FBX in `gltf` | 228 | a name that ends like one |
| `obj`, `ply` | these two in `gltf` | 18, 16 | a name that ends like one |
| `packs` | `game.pack`: what unpacks it and reads the models and pictures in it, `asset` | none there; 104 in a small 3D page | `.pack`, `pack:`, and every release of `tools/pack.sh` |
| `stuffs` | materials and decals from words, `mat` | 62 | `material`, `decal`, `worn`, `.mat` |
| `streams` | what decodes a sound while it plays, and speech with its lips, `mixer.Mixer.add_stream` and `add_speech` | 167 | `add_stream`, `add_speech`, `k.say(`, and `.speaker(` or `.recording(` with something in the brackets |
| `tunes` | music that is written as text, `mixer.Song.parse` and `kit` | 84 | `.tune` in a name, `.tune(` of `kit`, `Song.parse` |
| `reveals` | roofs and walls that open round somebody, `kit.Kit.reveal` and `gfx.Batch.may_open` | 15 | `.reveal(`, `.may_open(` |
| `takes` | motion capture as `.bvh`, `gltf` and `kit` | 200 | `.bvh`, `.learn_file(`, `.recorded(` |
| `making` | models made over several frames during play, `live`: without it they are made at once | | `.model(`, `.build(`, `.ask(`, a scene |
| `dressing` | people of `cast` whose near model comes later: without it all at once | | `.actor(`, `.cast(`, `npc` |
| `gear`, `forged` | people who change what they wear and hold, `Actor.equip` of `kit`; such things from files | 65, 24 packed | `.equip(`, `.wear(mut`, `k.gear`, `gear.txt`, a block `gear`, `npc wears=`; a line with `= file` in it. Mods alone do not bring them; where the game has `gear`, they bring `forged` and `crafted` |
| `crafted` | things from recipes of `model` that are not made ready when the game is built | 380 packed | `k.gear =`, a list in the code; as above |
| `tuning` | edits of a running scene: `Level.edit`, `Level.open_with` | 83 | `.edit(`, `open_with(` |
| `hits` | `Kit.hit`: blows that are felt | 57 | `kit.Hit`, `.hits(`, `.landing(` |
| `scenes` | no code: without it the kit compiles nothing for scenes, effects and pools when it starts | 0 | `.show(`, `open_scene`, `open_view`, `gfx`, `.frame` |
| `effects` | effects from words, `vfx` | | `.effect(`, a block `effect` |
| `senses` | what happens (`the boss lands`) and the files of library/effects, `vfx` and `kit` | 72 | a sentence that says more than what an effect is made of, or words that are worked out. Mods alone do not bring it |
| `signs` | marks on things in the world, `Kit.prompt_at` and its kin | 34 | `.prompt_at(`, `.bar_over(`, `.number_at(`, `.marker_at(`, `.says_at(` and the same of `ui`; `mark` in a screen |
| `ui_abilities` | a row of abilities in a screen | 10 | `abilities` in a `.ui` file |
| `ui_wheels` | a wheel in a screen | 12 | `wheel` in a `.ui` file |
| `tells` | what a game tells its maker, `telemetry` | 109 in a small 3D page | `tells:` in the code, or `telemetry.` |
| `styles` | art styles of models and drawings, `style` | 30 | `style.Choice`, `style.gather`, `art=` |
| `serif` | `ui.SERIF`, the theme Parchment | 74 | `SERIF`, `Parchment`, `strong 3`, `font: 3` or a `font:` that is worked out, `draw.pictures(` |
| `heavy` | `ui.HEAVY`, the theme Redline | 62 | `HEAVY`, `Redline`, `strong 2`, as above |

The last two are not lost: a build without them has them as files in `fonts/`, and `ui` fetches one when it is first drawn, as when a player picks that theme in the settings. Until it is there, the bold letters stand in.

Each number is what leaves when that part alone does; all of them together are 3.1 MB, for they share code. The words are in `tools/wasm/held.mjs`; `node tools/wasm/held.mjs --why GAME` shows which file asks for what. How it works, what it brings and what to
do after a new Blood: [docs/PERFORMANCE.md](../../docs/PERFORMANCE.md#size).

## Pictures
`held.picture(bytes, caps)` reads a picture with what the build has, and `held.unread(bytes)` says why not. Whoever reads pictures in the engine calls these and not `image.decode`, which brings every format. What `held.mjs` goes by is the file and not its name: a `.png` that is a JPEG gets both. It looks into `.glb` and `.gltf` for the pictures inside, and most have none. An FBX, a `.pack` and a model that is named but does not lie in `assets` may hold anything, so they keep all three; so does code that calls `art.read`, `image.` or `gltf.` itself, or takes files that a player drops on the game. The numbers in kB for these four are from `ex_ocean`, a small 3D page with one JPEG, which lost 1.12 MB of 2.11 with them and `models`.

## A new part
Something large that only words in a file lead to. A function here, a pattern in `PARTS`, `if held.PART()` in front of **every** way into it (one left
over keeps all of it), then `node tools/wasm/held.mjs --make`, and the new numbers in `tools/test/size.mjs`. Ask in two packages at least: a function
that a single object calls never reaches the linker, and the part stays (`tools/test/size.mjs` tells).

## Limits
- Code of a game that calls `gltf`, `vehicle` or `ruin` itself keeps them in any case: only what `kit`, `town` and `cast` reach is asked for.
- Games that take grafts or belong to a realm hold everything that a file can name, for players may bring any file. `senses`, `space`, `reliefs`, `squeezed` and `gear` stay out too unless the game itself has them: a normal map that a mod brings then leans only roughly as it was baked, and a squeezed KTX2 map in it is left out, both with a line in the log. A mod cannot bring equipment to a game that has none: a `gear.txt`, a block `gear` or `npc wears=` of a mod is then passed over, with one line in the log. In a game that has some, mods bring new pieces, from recipes and models too. `takes` stays out until the game's own code asks: a recorded move is taken by `learn_file` and `recorded`, and no scene or other file leads there. A `.bvh` that a graft names all the same is refused in the log, with the reason.
- A word put together at run time (`"veh" + "icle"`) is not seen. The game then says in its log what is missing; `BONES_WITHOUT= tools/build-web.sh GAME` holds everything, `BONES_WITH="gear crafted" tools/build-web.sh GAME` these parts besides what the files name.
