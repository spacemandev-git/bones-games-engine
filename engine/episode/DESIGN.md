# episode: training data for world models out of any game (working design)

Whoever makes a game with Bones can turn it into as much training data as they like: pictures, the actions that led to them,
exact labels, and the state behind them; every episode can be made again from a few hundred bytes. For anyone, for any game, with
standard file formats and no service in between. What people record is theirs.
This file is the agreement between those who build the parts. It becomes README.md when they stand. Games named here that are not in `games/` are in [v0.4.0](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games).

```
tools/bones record my_game --hours 10 --size 256x256 --fps 20 --players explore,goals,random --out data/my_game
tools/bones record --again data/my_game --size 1024x576 --layers rgb,depth,ids      # the same episodes, other pictures
tools/bones record --check data/my_game
```

## What it must do
1. **Any game.** A game that uses `agent.Agent` (all starters, everything on `kit`) records without a change. A few optional calls give more:
   `variant()`, `reward(name, value)`, `done(why)`, `varied(name, words)`; a class for a model with `gfx.Batch.name`.
2. **Actions as they were made**: keys, buttons, sticks and mouse, tick by tick, in one described action space per game; also as a fixed vector.
3. **Layers**, all of the same moment and pixel: `rgb` (as shown, or without interface), `depth` (metres), `ids` (which object), `classes`, `normals`,
   `flow` (where each pixel comes from in the picture before, with what was hidden), and per frame the camera (position, rotation, lens matrix), the state the
   game shows (`probe`, `note`, `marker`, `goal`, events, rewards) and, if wanted, sound.
4. **Repeatable.** An episode is: build of the game, seed, variant, start, actions. Played again it gives the same state in every tick, proven by a hash per
   second, on any machine. So a data set can be passed on as its recipe and drawn again in another size or with more layers.
   Pictures from different graphics cards may differ in the last bits: say so, never claim otherwise.
5. **What if.** From one saved moment, several continuations with different actions (`--branches 4`).
6. **Variety on purpose**: seeds for layout, light, weather, look, figures, camera; what was varied is written down; `--hold-out` keeps some variants for testing only.
7. **Players**: random with sticky actions, explorers that seek places not yet seen, goal seekers, a mix with mistakes, or a player of your own over the link.
8. **Splits without leaks**: train, validation and test differ by seed and variant, not by cutting episodes apart; repeated episodes are dropped.
9. **Live too**: `reset(seed)`, `step(actions) -> pictures, rewards, done` for many games at once, to train players or to try a world model against the real thing.
10. **Runs for days**: many processes, stops and goes on, a crash of one game costs one episode (which is kept as a finding), disk use told beforehand.

## Files (version 1)
`dataset.json` (what, how, by which version, action space, layers with units, splits, counts, seeds), `episodes.jsonl` (one line each, with the recipe), and shards
`train-00000.tar`…: plain tar, files of one frame share a name, as WebDataset readers expect:
`E000123-000456.rgb.png  .labels.npz (depth float16, metres, inf for sky; ids uint32; classes uint16; normals; flow float16, 3: x, y, seen; marks)  .json (action, camera, state, reward)`.
Everything opens without our tools. *Not made yet*: `--video`, which would store rgb per episode as lossless FFV1; PNG is lossless too, and takes about 135 kB at 256x256.

## What the data must keep to (added by `proof`: what spoils a data set, and the rule that prevents it)
Two published interfaces are followed where they apply: **WebDataset** (files of one sample share the name up to the first dot and stand next to each other in the tar) and
**Gymnasium** (`terminated` is not `truncated`). Array files are NumPy's NPY 1.0. Everything marked *needed* is checked by `tools/record check`.

**Time.** A label or an action one frame off is the worst fault of all: a model trains on it without complaint.
- Ticks are 1/60 s. `fps` divides 60 (60, 30, 20, 15, 12, 10); `every = 60 / fps` is constant in a data set. Frame `k` shows the state after tick `t0 + k*every`. *needed*
- All layers, camera and `state` of frame `k` are of that one tick. **The picture too:** `kit` draws things `alpha` of the way from the last tick to this one, and after an
  exact step `alpha` is 0, so the picture shows the tick *before* the state. While recording, `alpha` is 1 (`logic.Clock`, every game that interpolates itself). `agent.alpha` does it, and `kit` calls it.
- `action` in frame `k` is what was done *from* frame `k` *to* frame `k+1`: the input of the ticks `t+1 ..= t+every`. Its first effect is seen in frame `k+1`, never in `k`.
  `reward` is what that action earned. The last frame has `"action": null`, and in `reward` what was still earned after it, before the episode ended. *needed*
- A key tapped between two frames must not be lost: `action.vector` holds the share of the ticks a key was down (0..1), the sum of mouse travel, the mean of a stick. The input of every
  single tick stands in `E000123.actions.npy` (`float32`, ticks x width, row 0 is tick 0 of the episode, so frame `k` begins at row `first + k*every`). The recipe in `episodes.jsonl` holds the events themselves. *needed*

**One episode is one shot.** No cut, teleport, respawn, menu, loading picture or change of camera mode inside.
- `kit` starts a new round by itself when a tool plays (`Kit.over`), games put a fallen player back: both end the episode. A game says so with `done(why)`; a jump it does not
  report the recorder sees by the camera moving farther in one tick than `cut_metres` (in `dataset.json`), and ends the episode there. *needed*
- `end` in `episodes.jsonl`: `{"terminated": bool, "truncated": bool, "why": "…"}`. Reaching the time limit is *not* the end of the game; value learning breaks if they are mixed. *needed*

**The picture shows the world and nothing else.**
- `rgb` is **without interface** unless asked for (`--hud`): no score, menu, caption, name tag, aiming mark or arrow, also none drawn into the scene. *needed*
- Motion blur, depth of field, grain and film bars are off, and the render scale is fixed at 1: `Post.target_ms` lowers it by the speed of the machine, so two machines would record
  different pictures (`rally` does that also without a window, and blurs with speed). *needed: `gfx.Frame` ignores all of these while labels are asked for, so no game must think of it*
- What moves only when it is drawn moves too slowly when one tick in three is drawn. `rally` moves its camera and its dust there. Cameras and effects move in the tick, drawn or not.
  `check` cannot see this in one recording; it draws an episode again at 60 fps and compares cameras. *each game's maker*
- Exposure, clouds and bounce light settle over time. The first `warm` ticks (24 or more, all drawn) are played and not recorded.
- Edges in `rgb` are smoothed; labels never are. A label is of the one sample at the pixel's middle, never a mean: the mean of two object numbers is a third object.

**Who acts.** A game that plays itself when nobody touches it (`show_neon`), steering help (`rally` steers and brakes by itself whenever a tool plays) or an attract mode makes pictures move with an empty action. While recording it is off, or its
input is written as the action. *needed: `check` looks for motion of the player under empty input*

**Splits.**
- No seed, no variant and no saved moment in two splits. All branches of one moment go to **one** split, for they share their past. *needed*
- What *is* shared is said: `"shared": ["level"]` when all splits play the same map. A test set on the same map measures something else than one on new maps, and only honest words help there.
- Two episodes with the same final hash are the same episode; one is dropped. *needed*
- Drawing again (`--again`) keeps the split and the name of every episode.

**Balance**, measured and written, not guessed: per episode `still` (share of frames in which neither player nor camera moved), `idle` (share with empty input), mean brightness, metres
travelled; for the set the histogram of every action. An episode in which nothing moved for `max_still` seconds (10) ends there. Some idling stays: a model must learn that nothing done
means nothing happens.

**Fields that were open.** Axes: right-handed, metres, Y up; the camera looks along its -Z, X right, Y up. (OpenCV's camera has Y down and Z ahead: negate the second and third column of the rotation.)
- `camera`: `{"pos":[x,y,z], "rot":[x,y,z,w], "k":[fx,fy,cx,cy], "near":n}`; `rot` turns camera to world; `k` in pixels of this size. The middle of the upper left pixel is (0.5, 0.5).
- `depth`: along the camera's axis (planar), **not** along the ray; `inf` where there is only sky. `float16` keeps 1 part in 2048: 5 cm at 100 m. Over 65 km becomes `inf`.
- `flow`: `float16`, **three** channels, not two: `(x, y, seen)`. For pixel `p` of frame `k`, `p + (x, y)` is where that same spot of that same object was in frame `k-1`, in pixels, y down.
  `seen` is 1, or 0 when it was hidden there or outside the picture; `x, y` hold the true motion also then, except where nobody knows it (water, cloth and what docs/WORLD_DATA.md lists): there they hold what the camera did. Without `seen`, "hidden" needs a magic number in the motion. First frame: all 0.
  It is the motion between recorded *frames*, not ticks. Sky moves as if it were endlessly far: only by the turning of the camera.
- `ids`: 0 is nothing (sky). An id belongs to one object for the whole episode and is never used again in it. `E000123.objects.json` lists `{"id", "name", "class"}`, and `episodes.jsonl` says
  which one is the player (`"player_id"`, 0 in first person). `"count": n` stands for the `n` numbers from `id` on, `kind` is the number in `classes`. Without that list the numbers mean nothing. *needed*
- `classes`: `uint16`, 0 nothing, 1 not said, from 64 on a game's own: 64 + hash of the name % 65472. The table is `classes` in `dataset.json`, name to number (a list would have 65 thousand places), and is the same for all episodes, whatever the seed. `normals`: `int8` x 3, divided by 127, world axes, all 0 for sky.
- `rgb`: 8 bits, sRGB, no alpha.
- `sound`: `E000123.wav`, 48 kHz; its first sample is the tick of frame 0.

**Files.**
- One episode lies in **one** shard, frames in order, so that a clip is a run of neighbours in the tar. `dataset.json` lists each shard with bytes, episodes, frames and SHA-256. A shard is written as
  `NAME.part` and renamed when whole. *needed*
- Labels are **one `E…-000456.labels.npz` a frame**, packed with deflate at its fastest; `numpy.load` opens it and reads only the arrays that are asked for. Measured in `start_third` at 256x256, 61 and 201 frames:
  raw arrays 1,115 kB a frame, packed 254 and 267 kB (flow 183 to 198, normals 29 to 32, depth 28 to 31, ids 6 to 7, classes and marks 2); the picture as PNG 132 to 135 kB. zlib's level 6 saves another 7 % and takes 3.7 times as long.
  Its arrays: `depth ids classes normals flow`, and with `ids` also `marks` (`uint8`: 1 where something one can see through, such as glass, smoke or a spark, changed the picture in front of what the labels
  show, 2 where what is there has no label, 4 at an edge, where the smoothed pixel holds another surface too). *settled by `recorder`*
- No machine name, user name or absolute path in any file. `dataset.json` has `license` (empty until the maker fills it) and `assets` with their licences.
- `hash` says what it covers. It covers the state of the simulation, not the picture.

## Names in the JSON files (what `check` and the guide read; a field more does no harm, one less does)
```
dataset.json    {"format": "bones-episodes", "version": 1, "game", "build", "size": [w, h], "fps": 20, "every": 3, "warm": 24, "cut_metres": 3.0,
                 "layers": {"rgb": {"file": "rgb.png"}, "depth": {"file": "labels.npz", "array": "depth", "type": "<f2", "unit": "m"}, …},
                 "actions": [{"name": "forward", "kind": "key", "low": 0, "high": 1, "unit": "share of ticks held"}, {"name": "mouse_x", "kind": "mouse", "unit": "px", "radians": 0.0025}, …],
                 "classes": {"nothing": 0, "unsaid": 1, "ground": 2, …, "tree": 5521}, "shared": ["level"], "license": "", "assets": [],
                 "splits": {"train": {"episodes", "frames", "shards": [{"file", "bytes", "episodes", "frames", "sha256"}]}, "val": …, "test": …}}
episodes.jsonl  {"id": "E000123", "split": "train", "shard": "train-00000.tar", "seed": 7, "variant": 7, "varied": {"weather": "rain", …}, "moment": null, "player": "explore", "frames": 400,
                 "ticks": 1200, "t0": 24, "end": {"terminated": false, "truncated": true, "why": "time"}, "hash": ["16 hex digits", …], "player_id": 1, "still": 0.02, "idle": 0.1, "light": 0.41}
E…-000456.json  {"tick": 1392, "camera": {…}, "state": {"player": [x, y, z, yaw], "values": {…}, "notes": {…}, …}, "action": {"vector": […]}, "reward": {"coin": 1.0}}
```
`frames` counts pictures; `ticks` is `(frames - 1) * every`, the rows of `E….actions.npy`; `hash` has one entry for `t0` and one for every 60 ticks after it. `moment` names the saved moment a branch
starts from. `E….actions.npy`, `E….objects.json` and `E….wav` stand in the tar before the frames of their episode.

## Parts and owners
| Part | Files | Owner |
|---|---|---|
| layers: ids, classes, depth, normals, flow; small pictures quickly back from the graphics card | `engine/gfx/labels.blood` and hooks in the packages that draw | layers |
| recorder, files, playing again, hashes, live stepping | `engine/episode/*.blood`, verbs in `engine/agent` | recorder |
| players, variety, the program that runs many games: `tools/record/` in Blood, reached as `tools/bones record` | `tools/record/` | players |
| proof: checks, example data, reading guide, three games made ready, measured numbers | `tools/record_check/` (a program of its own that shares no code with the recorder; `tools/bones record --check DIR` runs it), `docs/WORLD_DATA.md`, `games/start_third`, and `rally` and `show_neon` of [`v0.4.0`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games) | proof |

## Layers: how they are made (owner `layers`)
1. `Frame.finish` draws the scene once more: it walks through the commands recorded for the opaque and the late pass and repeats every draw whose pipeline has a *twin*, a pipeline with the same
   vertex stage that writes number, class, normal, depth and the former place in the world instead of light. A game changes nothing; a package with shaders of its own adds one call, `gfx.twin`, after `c.pipeline`.
2. The second drawing has one sample a pixel at its middle and a depth buffer of its own: no smoothing, no jitter, no post effect can reach it. It may have another size than the picture; `rgb` is then averaged down.
3. While labels are asked for, `gfx.Frame` itself sets the render scale to 1 and leaves out motion blur, depth of field, lens faults and grain, so picture and labels are the same pinhole picture.
4. What no twin describes is found by comparing with the depth of the real picture: class 1 (`unsaid`), id 1, normal 0, `seen` 0, 2 in `marks`; its depth is right. Never the label of what lies behind.
5. One number for all of a kind: 0 sky, 2 ground (with its rocks), 3 water, 4 plants of `foliage` (trees, grass, flowers), 5 debris of `vfx` and meshes painted by `mat`, 10 `cloth`; in a `city` 4 trees, 5 things, 6 people, 7 cars, 9 road. Everything in a `gfx.Batch` has a number of its own from 256 on,
   every thing of a `town` one from 16777216 on, every building of a `city` from 33554432 on, every copy of `vgeo` from 50331648 on.
6. Things pushed anew every frame are followed by model, order and place; things out of sight keep their number. `Batch.thing(key)` makes it certain and joins parts into one thing. The same frames give the same numbers.
7. Flow: each twin works out where its spot was in the last *labelled* frame, by the thing's own pose, joints, bend or wind then, seen by the camera then. Water, cloth, debris of `vfx`, meshes of `mat`, `globe`, and in a `city` cars, people and what is closer than 60 m have no known motion: `seen` 0.
8. `seen` is 1 only if the labels of that frame show the same number at the depth expected there. After a jump of over 20 m or 90 degrees, after `cut` and in the first frame nothing is.
9. See-through things (glass, smoke, particles, sprites) have no labels: the layers show the first solid surface behind, and 1 in `marks` where they changed the picture by over 2 %. To tell, the late draws that have a twin
   are repeated on a copy of the opaque picture, and the result is compared with the finished scene, sample by sample. Water and whatever else has a twin counts as solid. What blends inside the opaque pass is not noticed. Clouds that the sky lays over the rim of an outline before it are an edge, not see-through. 4 in `marks` is an edge: the smoothed pixel holds another surface as well.
10. One buffer holds all layers of a frame; copies of it come back while the next frames are drawn, 12 at most on their way, then the oldest is waited for. Without labels none of this is made.

## Agreement
```blood
// gfx/labels.blood, all of it methods of `gfx.Frame`
pub struct Layers { rgb, depth, ids, classes, normals, flow: bool }      // Layers.ALL
pub struct CameraPose { pos: Vec3, rot: Quat, k: [f32; 4], near: f32 }    // k: fx fy cx cy in pixels of the shot
pub struct Shot { w, h, tick, rgb: Vec<u8>, depth: Vec<f32>, ids: Vec<u32>, classes: Vec<u16>, normals: Vec<i8>, flow: Vec<f32>, marks: Vec<u8>, camera: CameraPose }
pub struct Thing { id, count: u32, name, class: str, kind: u16 }           // ids id ..< id + count
f.labels(layers, w, h, tick)            // before every `begin` that is to be recorded; `tick` comes back in the shot
f.take_labels(wait) -> Option<Shot>     // after the submit, until None; in order, none lost. At the end with wait = true until f.labels_waiting() is 0
f.label_things() -> [Thing]             // the object table; f.forget_labels() starts numbering anew: call it with each new episode, before its first `labels`
f.cut()                                 // the next frame has nothing to do with the last: nothing counts as seen
gfx.CLASSES                             // names of classes 0..10; a game's own class is 64 + hash of its name % 65472, the same in every run; two names with one number: no shots, f.label_error() names both

// For games, all of it optional, in `agent`:
if g.agent.variant() is .Some(v) { g.build(v) }     // once, on the first frame of an episode; the world comes from this number alone
agent.between(v, "sun height", 8.0, 60.0)           // also chance, choose: each choice has a name and does not disturb the others
g.agent.varied("weather", "rain")                   // for `varied` in episodes.jsonl
g.agent.seed("loot", 7)                             // where random numbers begin: 7 for players, another number in every episode
g.agent.vary("fog", 0.2)                            // 0.2, unless the tool chose another number for this episode
g.agent.reward("coin", 1.0)   g.agent.done("fell")   if !g.agent.recording() { g.help() }
// For whoever draws without `kit`, which does all this:
s.clock.alpha = s.agent.alpha(s.clock.alpha)        // 1 in an episode
s.agent.label(mut s.frame)                          // just before Frame.begin; without it only rgb is recorded, as the screen shows it, in the window's size
s.agent.labelled(mut s.frame)                       // after submit; saves a frame of waiting when a tool steps picture by picture
if !s.agent.bare() { s.hud() }                      // no interface in a recording
if s.agent.begins() { s.sky.renew() }               // forget what the graphics card kept of earlier episodes; `label` does it for gfx.Frame
// For tools, in `episode`: tar_add, tar_end, tar_body (join archives), npy, npz, wav, png, bytes_…, mix, mix_text, hex
```
`done` ends the episode with this tick. While recording a game leaves its world as it is then, instead of starting anew: the last picture shows how it ended.
`App.time` is 0 when an episode starts. `BONES_VARIANT=7` shows a variant without a recorder.

### The link, line by line (`ID VERB …`, answered by one JSON line)
- `episode SEED VARIANT [name=number …]`: starts the episode of this process at tick 0. Then the full state with `hash`, `seed`, `variant`, `varied`, `layers` (what this game can record) and `actions` (as in `dataset.json`, and with `key` and `pad`).
  **Start every process with the same line in `BONES_EPISODE`**: a game that asks for `variant` or `seed` builds its world from it at once, and refuses without. `{"ok":false,"fresh":true}`: only a new process can play this.
- **One process plays one episode.** Three ways back to the start were compared. *A new process* leaves nothing: two of them with the same line write the same bytes, pictures and sound included (rally, show_neon, start_third, flight, voyage). *A copy of the game*
  goes on alike to the last bit, but its pictures do not: the graphics card holds what came later (1 % of the values in start_third at night, up to 28 % in flight, most of them by a few steps of 255). *A game's own reset* leaves whatever its maker forgot.
  A start takes 1.4 to 5 s, more under load, so start the next process while one still plays.
- `act N [kind:code:x:y[@TICK] …]`: input, at that tick of these `N`, then `N` ticks. Answers the state, `hash`, `reward` (sums since the last answer), and `done` (with `cut`) once the episode is over: it stops in that very tick.
- `watch LAYERS WxH EVERY PATH`: from now on a picture every `EVERY` ticks, the first of this very moment; answers `tick` and `actions`. The game writes `PATH.tar` itself: `E….actions.npy`, `E….objects.json`, `E….wav`, then the frames,
  named after the last part of `PATH`. With `-` for PATH pictures come over the link: a JSON line without `id`, with `layers` and `bytes`, then that many bytes and a line break: the layers one after another, as they are in memory
  (rgb 3 bytes a pixel, depth `<f4`, ids `<u4`, classes `<u2`, normals 3, flow 3 `<f4`). An `act` answers after its last picture. Besides the layers there are the words `hud`, `sound` and `none` (states only, nothing is drawn).
  After every 64 MB a piece goes to the disk as an archive of its own, `PATH.1.tar`, `PATH.2.tar` and so on, so that a long episode does not fill the memory. `PATH.tar` is written last, by `watch off`, with what belongs to the whole episode at its beginning; until it is
  there the episode is not whole. `tools/record` puts all of it into the shard, the beginning first, so that a shard looks the same however many pieces there were. When a piece cannot be written the episode is `done` at once, and `watch off` says why.
- `watch off`: writes the file, then answers what `episodes.jsonl` needs: `frames`, `first` (= `t0`), `every`, `ticks`, `hash` (a list), `player_id`, `idle`, `still`, `light`; `classes` (name and number of those seen), `bytes` and `parts` (pieces besides `PATH.tar`). When the graphics card reported any error, pictures never came back or the disk is full, it answers `ok: false` with `error`, `errors` and `lost`, writes no `PATH.tar` and empties the pieces: play the episode again in a new process.
  `step 24 all` before `watch` lets light and exposure settle.
- `hash`: covers every value, note, goal, marker, cue and the player after every tick since the start, so one hash speaks for all ticks before it. Not the picture, and not the seed: two episodes that went alike have one hash.
- `save K`, `load K` (from 0, without gaps), in games that call `agent.rewind`: for trying things out, not for recording. The state is exact, the picture nearly. Branches play the same undrawn beginning again, each in a process of its own.

## Rules
- Everything in Blood, no new C, no foreign library; new tools are Blood programs (`tools/bones` only starts them). One exception, to be kept tiny: an example of
  how to read the files in Python, because that is where people train; it uses only the standard library and numpy.
- With recording off, a game pays nothing: same pictures, same speed, no larger web build worth speaking of.
- Labels are exact or absent. Where a package cannot say which object a pixel shows (glass, smoke, particles), the rule is written down.
- Numbers are measured, with machine load; frames per second is counted after files are written.
- Each owner works on a branch `episode-PART` from `episode`; `recorder` joins them in `episode`. Change a signature here first and tell the others.
