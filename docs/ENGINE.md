# Rules for work on the engine

For whoever changes `engine/`, `tools/`, `library/`, `docs/` or a game that ships with Bones. You make a game, a model or a sound of your own? None of this is for you: [AGENTS.md](../AGENTS.md).

Read [ARCHITECTURE.md](ARCHITECTURE.md) once. Learn Blood with `blood guide` and `blood guide std`; copy the shape of `games/starter` and `games/contract`.
Every game builds natively (through wgpu) and for browsers (WebGPU) from the same source. It runs on macOS (Metal)
and on Linux x86-64 and arm64 (Vulkan, tried on NVIDIA cards); on Windows x86-64 it is new and was tried on one PC ([WINDOWS.md](WINDOWS.md)).
[RECIPES.md](RECIPES.md) has short snippets for common wishes; they live in `games/recipes`, and `node tools/recipes.mjs` writes the document. [README.md](README.md) is the map of all documents.

Not a maintainer's agent? Open no pull requests here: outside work comes in as issues only, see [CONTRIBUTING.md](../CONTRIBUTING.md).

## Commands
Always use `tools/blood`, not `blood`: it caps how many compilers run at once on this machine.

| Do | Command |
| --- | --- |
| After a new checkout, a merge or an update: the libraries in `package.lock` | `tools/blood pkg fetch` (a message about a "dependency path" that "cannot be verified" means this) |
| A second checkout, with all it needs, in a second | `tools/worktree.sh NAME [FROM]`; name your session once with `BONES_SESSION` when several work in one |
| Type check everything (1 s; 10 s to two minutes the first time) | `tools/blood check` |
| Lint | `tools/blood lint` (ignore lines from `blood/v1/pkgs`) |
| After an edit: types, the tests of the packages you edited, what is written wrong | `tools/test.sh --quick` (2 to 15 s) |
| Before a commit: tests of what you changed and of what uses it, check, lint, side by side | `tools/test.sh --changed` (one game: 40 s); without `--changed` everything that has not passed yet with the same content (nothing: 2 s; all of it: with `--fresh` the suites that need a graphics card or a browser took 56 min in three lanes on 8 cores, 29 December 2026; of the others, what GitHub checks took 8, 7, 7 and 3 min in its four parts, 4 cores each) |
| Everything again, whatever passed before: for a release, or when you doubt a pass | `tools/test.sh --fresh` |
| Hand over what you tested on another machine, with your branch | there `tools/test.sh --export FILE`, here `tools/test.sh --import FILE` (new, not yet tried between two real machines) |
| Tests of some packages, or suites | `tools/test.sh geo net host`; `tools/blood test engine/NAME -k TEXT` for one test |
| Broken input for every parser | `tools/blood test games/fuzz`; long runs: `node tools/fuzz.mjs NAME-PART COUNT` |
| Every package's own tests, one line each | `tools/test-all.sh [--no-gpu] [--jobs N] [PACKAGE…]` |
| Native picture, no window | `tools/shot.sh GAME build/out.png [frames] [WxH]` |
| Build for the browser | `tools/build-web.sh GAME` |
| Browser picture; fails on any GPU error | `node tools/web-shot.mjs GAME build/out.png [frames] [query]` |
| The same in Safari's engine, on a Mac: a web build or a whole site; `--cold` as on a first visit | `swift tools/test/safari.swift build/web/GAME` |
| Tests of the C and JavaScript hosts under `rhi` and `plat` | `tools/test-host.sh` and `node tools/test-web-host.mjs` |
| Threads in browsers: the same bits, and every way back to one thread | `tools/test.sh threads` |
| Thousands of players, honest and hostile, against a world server | `tools/test/realm.sh short`, `foes` or `long`; [tools/swarm](../tools/swarm/README.md) |
| What a player sees over a bad line, in Chromium, Firefox and natively (Linux) | `tools/net_line/build.sh`, then `tools/net_line/line.sh OUT 100 20 2 1 60`; [tools/net_line](../tools/net_line/README.md) |
| Long runs, bad treatment, sanitizers | `tools/soak.sh` (a minute), or `long`, `abuse`, `web`, `asan`, each with games to pick |
| Organs, modules that extend the engine: make, add, remove, list them | `tools/bones organ new NAME`, see `docs/ORGANS.md` |
| Optional: a native library that can trace rays in hardware (needs Rust) | `tools/build-wgpu-rays.sh`, see `docs/RAY_TRACING.md` |
| Two machines bake every model file to the same bytes: compare the two files | `sh tools/test/bake-all.sh OUT` on each |
| Version, changelog and the entries in `changes/` are right; what the next version says | `node tools/release.mjs check` |
| Everything as one tool or MCP server | `tools/bones help` (see `docs/AGENTS_GUIDE.md`) |
| Picture every demo, several at once | `tools/check-all.sh native` or `web` (with `BONES_GPU=low`) |
| The code in the guides still compiles | `node tools/test/docs.mjs` (half a minute); after a change to `games/starter`, `tools/bones new`, `tools/bones organ new` or a guide |
| Edit while it runs | `tools/dev.sh GAME [GRAFT…]` |
| Grafts, which are mods for Bones games: make, build, play, test, pack | `tools/bones graft new NAME GAME`, `build`, `play`, `test`, `pack` (`docs/GRAFTS.md`) |
| Play in a window | `build/GAME` after `tools/shot.sh` or `tools/blood build GAME.main -o build/GAME` |

`tools/test.sh` keeps what passed, for all checkouts of a machine (`~/.cache/bones/tests`), and does not run it again until a file, a tool or a setting it depends on changes; the last line says how much that was and since when.
The times above are from a Linux machine with 20 cores with others at work, load 35 to 70; but for `--quick` and `--changed`, which had about half of it. Where only games have changed, a suite does these games alone, or nothing if none of them is part of it (`games` in `tools/test/suite.mjs`). A failure is never kept. After a merge, test the merged result once: only what neither side has tested with the same content runs. From a machine of another kind only tests count that reach no file, clock or driver.
A program that `tools/bones` keeps is not built again after a change to `tools/bake.sh` or `tools/wasm/held/*.o` alone: build it once by hand.
"Too slow" is not "wrong": what only measures time is tried once more, alone, and the last line names it. When another package changes, only a sample of `cast`'s characters and clothes runs; `figure` by name, `all` and `--fresh` run every one.
No suite tries the text recipes inside the examples of our guides, only the code round them: build such a recipe once yourself.
At most two full runs at a time on one machine; a third goes to another machine or waits.
Do you measure on a machine where others work? `tools/bones measure -- COMMAND` takes the turn: it waits for the compilers that run, no new one begins, and suites and browsers wait. It says how far the number scatters, how busy the
machine was, and the clock of the graphics card; `--pair A -- B` compares two by turns. A build that has waited five minutes goes on with two cores. A test that runs already is not stopped, and a game that you start by hand does not ask
([quiet.mjs](../tools/quiet.mjs)). By hand: set `BONES_CARD_LOCK=FOLDER` for everybody there, `mkdir` that folder with an empty file `NAME.PID` in it, and remove both afterwards. `node tools/test/numbers.mjs --save` keeps a dozen numbers for this kind of machine, and the suite `numbers` fails when they get worse.
A new suite is a file in `tools/test/suites` (its fields: `tools/test/suite.mjs`); `node tools/test/audit.mjs NAME` (Linux, `strace`) finds files that it reads and does not name.

### Settings of a game
Games read settings from environment variables natively and URL parameters on the web: `BONES_HEADLESS=1`, `BONES_SIZE=WxH`, `BONES_FRAMES=n`,
`BONES_SHOT=out.png`, `BONES_SCRIPT=file` (lines of `frame kind code x y`, played as input), `BONES_ASSETS=dir`, `BONES_SAVE=dir`,
`BONES_EARLY=0` (in browsers: the game waits for the graphics card before it starts, see [`rhi`](../engine/rhi/README.md)),
`BONES_KEPT=0` (in browsers: neither reads nor keeps what an earlier visit made, see [`kept`](../engine/kept/README.md)),
`BONES_GPU=low` (only what WebGPU promises everywhere), `webgl2` (as in a browser without WebGPU), `small` (as in the simulator of iOS and on some old phones: no indirect draws and four storage buffers for a shader, so that Bones takes the way of `webgl2` by itself), `software` (as in a browser without a graphics card) or `none`. A machine whose Vulkan driver is the processor (lavapipe, SwiftShader) gets the plainer picture by itself; `card` draws there in full, as players with a card see it, only slowly. Native only: `BONES_RAYS=0` (no hardware rays), `BONES_RESIZE=30:400x300,60:1x1` (window sizes from those frames on),
`BONES_MODELS=1` (names the models that have two colours in one plane, which flickers), `BONES_SHADERS=FILE` (writes every shader text into FILE as it goes to the driver, each behind its length: `bones screenshot` tries those of the game by the rules of a browser),
`BONES_DRAW=0` with `BONES_HEADLESS=1` (no graphics card or driver needed: the game runs, nothing is drawn, and nothing it reads back from the GPU ever comes),
`BONES_COUNT=n` (prints living GPU objects every n frames) and `BONES_LOSE=n` (loses the GPU at frame n). Without a window
`BONES_SOUND=out.f32` keeps what was heard (48 kHz, stereo, 32-bit floats; `ffmpeg -f f32le -ar 48000 -ac 2 -i out.f32 out.wav`). Use `app.env("NAME")` for your own.

## Rules
- **Few packages in `games/`**: every one is carried along by each change of the engine or the compiler. An example goes into the README of its package or into `docs/RECIPES.md`. A new package
  needs a reason: a kit that `tools/bones new` copies, one of the five demos of the site, a tool, or a test that no other package can hold. Older demos are in the tag `v0.4.0`; take them from there, do not bring them back.
- Own your folders (`engine/NAME`, `games/NAME`). Touch shared packages (`plat`, `rhi`, `app`, `input`, `gfx`, `geo`, `par`, `tools`) only for a bug or a small missing
  piece you need: keep it additive, in its own commit, and say so in your report. Never change a public name others use.
- Engine packages depend on foundation packages only; games combine them. An engine package that needs another system takes plain data or a function: `|x, z| -> f32` for ground, `geo.Hit` for casts, `geo.Heights`, `geo.Mesh`, `geo.Model`.
- Organs (`organs/NAME`) are modules that extend the engine, for games of others: one `impl organ.Organ`, pure, with `caps` as small as can be. Something every game needs belongs in `engine/`, something a game may want in `organs/`.
- Simulation is deterministic: fixed 60 Hz ticks, seeded randomness, no clocks, no hash-map iteration order, results never depend on thread count. f32 maths is bit-identical native and in wasm.
- Shaders are WGSL inside `const X: str = """…"""`, prefixed by `gfx.PRELUDE`. Browser limits apply: 8 storage buffers and 16 sampled textures per stage (the frame's group takes 11), 4 bind groups, no 64-bit, no subgroups, no hardware ray tracing.
- Do not allocate GPU objects every frame. Do not read back from the GPU inside a frame except with `rhi.read_start`.
- Everything here is original work, but for the few parts named in `THIRD_PARTY.md`. Use published papers and general knowledge, never another engine's source, shaders, assets or names. Record the paper in the package README, and anything taken over, however short, in `THIRD_PARTY.md`.
- Code is short and plain. Doc comments (`///`) say what a caller must know. No dead code, no TODO, no stubs that pretend: if something is missing, the README says so.

## Putting systems together in a game
- Shadows: `for k in g.frame.shadows() { begin_shadow(k) … cast … end }`. This also gives lamps shadows and skips cascades that did not change.
- Sky: `sky.Sky.new(mut frame, …)`, `prepare` gives the `gfx.Environment`, `compute` after the shadow passes, `draw` last in the opaque pass, `draw_late` in the late pass after water. Every lit surface then reads its light, air and cloud shadows.
- Bounce light: `gi.Gi.new(mut frame, …)`. Look: `frame.post`; `gfx.Post.STILL` gives pictures that repeat exactly.
- Late pass order: water (writes depth), `sky.draw_late`, glass (`batch.draw_late`), particles. Between the clouds and the glass, `fx.draw_behind(mut frame, batch, mut c)` puts smoke behind the glass. Then `Frame.finish`, then interface.
- Models face -Z; glTF files face +Z.

## Done means
1. `tools/test.sh --changed` passes; `lint` shows nothing new from your files.
2. The demo renders natively **and** in the browser with `"gpuErrors":0`.
3. You opened both pictures, looked critically, and fixed what was ugly or wrong. Several rounds. A picture that merely renders is not finished.
4. Measured: GPU time by timer slot, CPU time by `std.perf.now_ns` (always 0 in a browser: there use `plat.Plat.now_ms()`). Goals at 1080p on an M4: 16 ms for a whole game, so each system must stay small. Numbers go in the README. One that is still to be measured is marked with `TODO` and, in brackets right behind it, `number: what, where`; no release is made while such a mark stands in a paper.
5. `engine/NAME/README.md`: what it does, the API by example, numbers, limits. One screen.
6. A file of your own in `changes/`, such as `changes/quick-shadows.md`, has an entry for whatever a game maker will notice: a feature, a repair, more speed, a changed name and what to do about it.
   One line each, `- …`, below `### Added`, `### Changed`, `### Removed`, `### Faster` or `### Fixed`, in the same commit as the change ([how](../changes/README.md)); `node tools/release.mjs check` reads it.
   Do not write into `CHANGELOG.md`, where branches would meet, and never touch its released versions or the version number.
7. What you changed in one of the five uses stands in its guide in `docs/uses` too. Every command there has been run and every output is a real one: run yours again and paste what came.
8. Everything committed on your branch. Do not push, merge or touch other worktrees.

## Releases
Every update that reaches `main` for users is a version; maintainers only, when the user asks for it. `tools/test.sh --fresh` first, on the very commit, for a release never rests on kept passes; then `node tools/release.mjs check`, then `patch` (only repairs and speed) or
`minor` (anything added, changed or removed): it puts **Unreleased** and the files of `changes/` under the new number, removes those files, sets the version, commits and tags. Pushing the tag makes the release page.
The demos of the web site are a file of the release, `site-demos.tar`; the repository holds only its sum, in `release.txt` of `site/demo`, and that is committed before this step. So: `node tools/site-demos.mjs make X.Y.Z` with the number that comes next, on the state that is released and with Clang and LLD 23.1.8 or newer (it says which made them), `tools/build-site.sh OUT` (OUT new or empty), `node tools/test/site.mjs OUT --pictures=DIR` (on a Mac for WebKit), `node tools/test/visit.mjs OUT DIR` (clicks every demo as a visitor does; `--browser=firefox` in the installed Firefox, on Linux), then `git add site/demo`. After the step, `tools/build-site.sh OUT2`, as GitHub does it: the foot of the page has to say the new version. Then publish in this order: `git push origin vX.Y.Z`; once its run has made the release page, `gh release upload vX.Y.Z build/site-demos.tar`; then `git push origin HEAD:main`. With `main` first, the workflow Pages does not find the demos, leaves the old page online and has to be run again. No text may still say `TO MEASURE` (`git grep 'TO MEASURE' -- ':!docs/ENGINE.md'`).
A new Blood compiler version is a `patch`, with a line under Fixed, when games need no change; else a `minor`, with a line under Changed. Lines of older branches under Unreleased in `CHANGELOG.md` stay valid; after merging one, look that they stand there and not in a released version; `check` finds those that do not.

## Blood, learned the hard way
- A package that does not load stops the whole `tools/blood check`. `tools/blood check games/NAME`, `test` and `build` of one package leave out what it does not need, say so, and go on. `tools/blood check GAME.main` looks only at what that `main` reaches: functions nobody calls yet stay unchecked, so the whole `check` is the one that counts.
- Packages: `Dep { name: "geo" }`; first-party libraries: `Dep { name: "math", source: .Blood }`; `rhi` and `plat` always with `allow_ffi: true`.
  Threads: `Dep { name: "par", caps: [.Scheduler] }` plus `caps: [.Scheduler]`. New libraries need `tools/blood pkg lock`.
- Games need `ffi: Ffi { symbols: ["bones_start", "bones_frame"] }`.
- A function that uses a service says `needs { rhi.Host }` (GPU) or `needs { plat.Plat }` (window, files, audio). Only `main`, tests and `@export` functions may `provide`.
- A package that draws nothing names neither `rhi` nor `gfx`, nor what uses them: every change to the graphics would run its tests. `plat` has files, sound and network; `input` and `figure` are `app` and `cast` without a graphics card, under the same names.
- Tests that use the GPU are refused in engine packages. Put them in a test package like `games/gputest` (`ffi: Ffi { symbols: [] }`).
- Threads: `par.chunks(mut items, chunk, f) needs { std.tasks.Tasks }`. Native `main` and tests provide `std.tasks.PoolTasks`; `bones_start` and `bones_frame` provide `par.Web`. Browsers use up to four threads where the page may share memory, else one (`docs/WEB_THREADS.md`); `tools/dev.sh` uses one without a `GAME_dev` package.
- `region` is a keyword. A test title and a function may not share a name. `///` must touch the item below it.
- Closures are parameters only: they cannot be stored in variables or fields. A closure parameter that you hand on to `par.chunks` or `std.tasks` needs an effect row: `f: |u64, mut [f32]| -> () from {}`.
- No operator overloading: `a.add(b)`, `v.scale(s)`. No `.R32F` shorthand for struct constants (`rhi.Format.R32F`); enum variants do have it (`.Alpha`).
- Floats are `f32` in game code: `1.0f32` when inference needs help. `std.f32.from_bits`, `x.to_bits()`; `std.i32.cast_unsigned(x)` for `i32`.
- A method that takes `mut` is called as `x.f()`; a free function needs `f(mut x)`. A fresh `Vec` cannot be passed as `mut [T]`: bind it first.
- Integer overflow traps. Hashes and random numbers need `@overflow(wrap)` on the function.
- `push` on a `Vec` costs about as much as writing by index (20,000 items of 16 bytes: 0.68 and 0.66 ns each natively on x86-64, 0.9 and 0.8 in wasm). Structs of arrays beat arrays of structs for thousands of items.
- Browsers are stricter about WGSL than native: write `(a & b) << c` with its parentheses, and test shaders in both.
- `var<workgroup>` memory does not start at zero natively (wgpu-native turns that off), though it does in browsers: clear it first, then `workgroupBarrier()`. `node tools/test/workgroup.mjs` finds shaders that forget.
- `%` of a negative `i32` is wrong natively on NVIDIA (`-1 % 6` gives 3): wrap with `let r = a - a / n * n; select(r, r + n, r < 0)`.
- A shader's own global must not carry the name of a WGSL function (`step`, `mix`, `sign`): the prelude uses them.
- **Apple's cards cut a large triangle into pieces** and shade the pixels on a cut once a piece, each in the middle of what that piece covers (`centroid`), so a test that counts pixels sees other colours there. Lay the floor of such a test in squares of 2 m, or draw it twice with the triangle placed differently.
- **Tests of `gputest` run by hand need `BONES_HEADLESS=1`**, as `tools/test.sh` sets it: `BONES_HEADLESS=1 tools/blood test 'gputest.…' --release`. Without it each opens a real window, and what is made at once without one comes over several frames. Without `--release` some pass the limit of 30 s.
- Builds side by side: `tools/bones` gives each its own store. By hand, two with one store can cancel each other ("superseded by a newer owner"): `BONES_STORE=NAME tools/blood build …`.
- What `is` binds is a copy, and since 0.0.21 changing it is refused: `if g.o is .Some(v) { v.push(2) }` never reached `g.o`. Take the value out with `std.mem.take(mut g.o)`, change it and put it back; or make your own copy, `let x = v`.
- Since 0.0.23 compiler stores and fetched libraries lie in `~/.cache/blood/v1`, and a `BLOOD_DB` inside the checkout is refused. Removing a worktree does not free its stores there: the file `origin` in each folder of `v1/ws` names its checkout. `tools/libs.mjs` finds the libraries.
- Since 0.0.23 `lerp` of `math.Vec2`, `Vec3`, `Vec4` and `std.f32` is slow (12 times as slow as `mix` in 0.0.28 where each waits for the last, 50 times over a list): write `a.mix(b, t)`, which `geo` has for all four.
- Since 0.0.24 a struct cannot be made of a borrowed one with `T { ..xs[i] }` where that would keep text, lists or the like from it: write `xs[i].clone()`, or `..x.clone()`. And `for m in move std.mem.take(mut l.list)` where the loop moves parts of `m` away.
- Since 0.0.24 a closure cannot hand a part of a captured `mut [T]` to a callback while `T` is open (`view_escapes`, also with `T: std.Storable`): make it a function that takes both, as `par.team`. With a type in place of `T` it is accepted.
- Since 0.0.24 only Blood itself may write the operations of `std.tasks.Tasks`; a layer of one's own hands them on with `..`, or is a bundle, as `par.Web`. A test that can fork in `Tasks.Deterministic`, and so in `par.Web`, runs in Blood's interpreter, where a heavy one meets the limits of memory and steps: `par.chunks` therefore names `PoolTasks` where it forks.
- A version of Blood may change the last bits of its maths, as 0.0.24 did with `sin`, `cos` and the `atan2` of `f64`, and 0.0.27 with `Vec3.cross` and `Quat.integrate`. `tools/same.sh` compares the machines of one build, so no test sees it: compare the numbers after its names with those of the version before.
- Since 0.0.20 a `view Vec<T>`, such as `map.get_view(k)` gives, is refused where a generic function takes `[T]`: pass `v.view_of()`.
- The next version of Blood: `node tools/blood-version.mjs X.Y.Z` changes every place that names it, the lock, the checksums and `engine/p256`, and says what is left to do, such as trying the claims of this section again. `node tools/blood-version.mjs check` finds a place that disagrees. A compiler takes only a lock that names its own version.
- zsh does not split `$VAR` into words, and macOS has no `timeout`.
