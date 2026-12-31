# Bring your game to the newest Bones

```sh
git pull
tools/blood pkg fetch      # the libraries of the new version
tools/blood check          # names what your game has to change, with line and cure
```

Then **build your game again**, for browsers too: more speed comes with the build, not with the checkout. Upload all of `build/web/GAME` together. Do friends play it together? Raise `version` in its `net.RoomDesc` or `realm.RealmDesc` first, or old and new builds meet in one room and drift apart.

A project in a folder of its own has a lock of its own: `blood toolchain use VERSION` there with the version that `workspace.blood` of Bones names, then `blood pkg lock`; where its `package.blood` takes Bones by a git tag, write the new tag first.
The compiler comes by itself, after a question in a terminal; where nobody can answer, as in CI, `blood toolchain install VERSION` or `BLOOD_TOOLCHAIN_AUTO=1`. One compiler takes one version of Bones: 0.10.0 needs Blood 0.0.26, as does 0.9.0; 0.8.0 needs 0.0.25, 0.7.0 and 0.6.0 need 0.0.23, `BLOOD_TOOLCHAIN=0.0.26 tools/blood check`.

What each version brought: [CHANGELOG.md](CHANGELOG.md). Below stands only what may ask something of you. Search your game for the words on the left.

## From 0.10 to 0.11
- **The compiler is a newer Blood**, the one that `workspace.blood` of Bones names. It comes by itself, as said above; a project in a folder of its own needs `blood toolchain use VERSION` and `blood pkg lock`.
- **Record again what you play back, and raise `RoomDesc.version` and `RealmDesc.version`**: turns and cross products round more exactly, so physics gives other last bits, and old and new builds would drift apart in one room. The folder of a realm stays readable.
- `if plain { names[i] } else { "${names[i]}_l" }`, kept in a variable, is refused: write `names[i].clone()`. `tools/blood check` names the line.
- Models of `sculpt` with modules that fit each other, and tiles of ground: make them again, and their joints close.

## From 0.9 to 0.10

### Every game for browsers: what a link may say
Anybody can write a link, so a build for players takes from its address only how the game looks, an invitation, and what the game names. All else is left out, and the console says so. On `localhost` everything counts as before.

| Before | After |
| --- | --- |
| `https://…/?LEVEL=3`, read by `app.env("LEVEL")` | in the game's `package.blood`, as a remark: `// web_settings: ["LEVEL"]` |
| `https://…/?REALM_URL=wss://play.example.org` | in the page: `<meta name="bones-set" content="REALM_URL=wss://play.example.org">` |
| `https://…/?BONES_RELAY=wss://relay.example.org` | in the page: `<meta name="bones-relay" content="wss://relay.example.org">` |
| `https://…/?BONES_SCRIPT=…` | only on `localhost`, or in a build with `BONES_AGENT=1` |

`game.threads.wasm` is gone: `game.wasm` serves both visits. Take it out of a list of files of your own.

### Every game for browsers: the compiler's tools
Clang and LLD 23.1.0 to 23.1.7 can make wrong code of a loop, and builds for players refuse them. Take 23.1.8 or newer: `brew upgrade llvm lld` on a Mac, the [release of LLVM](https://github.com/llvm/llvm-project/releases) on Linux, MSYS2 on [Windows](docs/WINDOWS.md#build-on-windows-itself). Was your game built with one of those? Build and publish it again.

### Names that are gone
`tools/blood check` finds those in code, `bones check` those in scenes and recipes.

| Before | After |
| --- | --- |
| `needs { rhi.Plat }`, `rhi.Net` | `needs { plat.Plat }`, `plat.Net`, and in `package.blood` `Dep { name: "plat", allow_ffi: true }` |
| `KitDesc { theme: "old" }`, `"old Timber"` | `theme: "Timber"`, or no line: then the game gets one that suits it. In a theme's text take out `old false` |
| `drawn as=0.7`, `drawn as=0.8` in a recipe, `cast.Cast.old` | take the line out. To keep the figure: export it with 0.9 (`tools/bones character export`) and load the file |
| `s.hair_comb(…)` on a `cast.Sculpt` | `s.hair_cap` for the ground, `s.lock` for each broad lock |
| `globe.Plan`, `House`, `Room` | `town.Kit.from_plan` with a `plans.Plan` |
| `scene.merge` | two branches keep their things in scene files of their own, `level.also("shop")` |
| `Built.id_view`, `pick`, `label` | `Kit.spot` and `Kit.under`: what lies under the pointer; `Kit.pixel_of` for a name over it |
| `anim.contact_sheet` | `tools/bones character film WHO --move walk` |
| `anim.morph` · `lobby.Lobby.ticks` · `cast.close_hand` | `anim.morph_mesh` · `tick` · `anim.shape_hand` |
| `fluid.CoatDesc.BLOOD` · `StrandDesc.fur` | `CoatDesc {}` · `StrandDesc {}` |
| `tools/card-free.sh` | `node tools/quiet.mjs`; `BONES_MEASURING=1` in place of an empty `BONES_CARD_LOCK` |
| `games/first_game`, `show_space`, `show_pixels` | [Your first game](docs/FIRST_GAME.md), and the [games of 0.9](https://github.com/spacemandev-git/bones-games-engine/tree/v0.9.0/games) |

A few more that nothing used stand in the [changelog](CHANGELOG.md) under Removed.

### Things that do something else now

| Yours has | What changed | To have it as before |
| --- | --- | --- |
| `k.burst` with an effect that goes on, such as `fire` | it is one event: the effect plays for its own seconds and fades | `let f = k.emit("fire", vfx.Place { pos })`, until `k.fx.stop(f)` |
| `Input.wheel` times a number of yours | a notch is 1 on every machine; on a Mac it was anything from 0.04 to 4 | look once whether your number still fits. `Input.steps` counts whole notches, and an action on `Wheel` is pressed once for each |
| the `x` of `EV_WHEEL` | above 0 to the right in browsers too | take out a sign that you turned for browsers, or read `Input.wheel_x` |
| `foliage.Forest.compute` in a frame of your own | it changes the forest | `fn Game.draw(mut g: Game)` where it was `g: Game` |
| a shader of your own that moves points | its mesh is always drawn, also out of sight, unless you say how far | `// @reach 1.2` in the shader, in metres of the mesh |
| `cast.from_text(…)?.finish()?` | it takes the steps that nobody took; before, the figure had no body | nothing to do |
| a file of yours named like a sign of the engine, `assets/coin.png` | the sign is shown; `bones check` says so | another name, or `screens.picture` |
| a phone's first visit | it begins with the step below Low and stays there, only the picture gets larger; later visits go up | `KitDesc.lean = false` |
| something new in the middle of play, in a browser: a model with a shader of its own, a burst | the pictures go on, and it appears a moment later | `BONES_WHOLE=1` in the address, to compare |
| a level that you ask right after opening it, in a browser | it is built in pieces: `spawn_of` answers with the middle of the world and `way` with nothing until it stands | ask once `Level.ready` is true, or `Level.follow` says so |
| the open leaf of a house door | people and loose things pass through it | a shut door is a wall as before |
| two things with a face in exactly the same plane | the other one may show, or change as the camera moves | move one by a millimetre |
| `one_sample: true` without `taa` | it did nothing, now it draws one sample a pixel: much faster on phones, thin lines a little rougher | take it out |
| a weak graphics card | a step below Low comes by itself, with a line in the log | `KitDesc.lean = false` |
| `look real` with `sex=female` | a woman's face, and `hair crop` parted at the side | `face female=0` |
| stars, a planet or `sky look=space` in a scene | no grass and small stones by themselves | `cover meadow` on the `terrain` |
| a text of the interface at more than 100 % | it keeps the letters for reading, and grows only as far as its words have room | nothing to do; look once |
| lamps of a scene by day | no shadow while sun and sky outshine them. With `k.frame.lamps_yield = true` after `k.ready()`, as new games have it, no light either, which is quicker | `Light.daylit` below 0 for a lamp of your own |
| `Level.edit` through an experiment of `agent.variant` | builds for players leave out what edits a running scene | `Level.open_varied`, or `BONES_WITH=tuning` |
| `bones new NAME`, called from a folder outside the engine | it makes the game there and no longer in the engine's `games/` | call it from the engine's folder |
| `bones go` before you publish, `bones phone start` before you measure | quick builds, neither small nor fast | `--full` at the end |
| an Android app of an older checkout on your phone | trials are signed with one key for the computer | if the phone refuses the new one, take the old app off once |

### Files made anew
- **Materials** of `model export --atlas` and `sculpt export` have the name of the model or of your text, no longer `atlas` or `skin`. Code that looks for them by name asks for the new one.
- **Levels of detail** that save less than an eighth are left out: ask `gltf.levels(bytes)` how many there are, instead of taking number 2.
- **Large parts of `sculpt`** whose net has more than three million points get wider cells, and it says so.
- **`glow=` in `sculpt`** keeps its colour and comes out stronger. Marks `around=` an axis that slopes a little to the left are no longer mirrored: turn numbers back that you had turned round.

### Saves and recordings
Saves of 0.9 load as they are. Recordings (`BONES_RECORD`) of a game with an `Inventory`, `Facts`, `Journey` or `Talk` report a difference at the first tick: record them anew.

| Before | After |
| --- | --- |
| writing into `column.gen` | `column.set(e, x)`, `column.drop(e)`; `gen` is only to read |
| a quest's goal `- Find the key [has_key]` | the same works. Before you change its words or order give it a name, `- @key Find the key [has_key]`; a goal whose words began with `@` has its first word as its name now, and two words in a condition, `[has ore]`, are a question to your game. For saves of 0.9 call `Journey.recall` after loading |
| a talk that greets again: `{met = 1}` above `? [met]` | the line with `[met]` above the one that sets it |

### A shared world on a server
- **`World.leave` comes before `World.admit`** when somebody comes in twice with one account. A world without accounts reads what it kept in `enter`, not in `admit`.
- **Put `realm.prepare() { … }` round `serve` and what comes before it**, such as baking a map on all cores. Without it `serve` warns on Linux, and from 0.11 on it will not start:

```blood
fn main() -> u8 {
    realm.prepare() {                      // new, round both
        let land = baked()                 // on all cores
        realm.serve(desc, mut Town { land })
    }
}
```
- **`--origins` keeps out other web pages, no longer native games**, which send no `Origin`. Keep players out in `World.admit`.
- `AccountsDesc.workers: 0` counts as 1. `--proxy-from` with an address of IPv6 is refused in words; it never matched. A server of 0.9 does not read recordings of 0.10.
- **Residents**: `event:robbed:Bob` is `event:robbed:17` now, the number of the visitor; what one visitor said is in no talk with another unless `village.gossip = true`; the habit waits up to 20 s for the thinker, `village.late` for fewer. A `Tape` of 0.9 is refused. With `--thinker`: update soon, for a visitor whose name was part of another's was told their words.

## From 0.8 to 0.9
- `tools/bones check` names the lines that `package.blood` lacks, mostly `Dep { name: "input" }`: Blood wants every package named whose types you touch.
- A server's world is brought over once: [how](engine/realm/README.md#the-tool-toolsrealm-data).
- Record replays again: some functions of the compiler's library give other last bits. Seeds give other levels, dungeons, villages and castles.

## From 0.7 to 0.8
- Record again what you play back, and raise `RoomDesc.version` and `RealmDesc.version`: contacts and joints give other bits.
- Your game looks better without being asked. What shall stay as it was, one word each: `cover none` (bare ground), `sky black=1` (nights as dark as before), `materials=1` in a model recipe.
- A tool of your own that drives a page over `BONES_LINK` needs a build with `BONES_AGENT=1`.

## From 0.6 to 0.7
- Lakes wider than 300 m are a sea now.
- A shader of your own that calls `bones_shaped` or `bones_decals` between `//#more` and `//#end` needs `//#shaped` or `//#decals` there ([why](engine/rhi/README.md#parts-of-a-shader-for-later)).

## From 0.5 or older
- Record again what you play back: the lengths of vectors are worked out more exactly.
- `sh tools/fetch-native.sh`, from 0.4 or older: SDL3 lies in a new place.
