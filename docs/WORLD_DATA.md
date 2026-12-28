# Training data out of your game

Any game made with Bones can record itself as data for models that learn how a world looks and what actions do to it: pictures, the input
that led from each to the next, exact labels, and the state behind them. Every episode can be made again from a few hundred bytes. The files
are plain tar, PNG, NumPy and JSON; nothing of ours is needed to read them.

![One moment of a street at night in the rain, six times: the picture, depth, directions of the surfaces, a colour for every thing, a colour for every class, and motion](world_data_layers.webp)

What happens depends on what is done. Four recordings of a street at night begin with the same picture, byte for byte; then the player goes left, straight on, right, or back:

![Four rows of five pictures: the first of each row is the same, the others show four ways through the same street](world_data_futures.webp)

If you drive a browser game yourself over `BONES_LINK`, build the page with `BONES_AGENT=1 tools/build-web.sh GAME`. The [tool link](../engine/agent/README.md#the-link) comes with the copy that `tools/bones` builds for itself.

## From a game to a data set
```
tools/bones new sheep_run --kind third                       or a game you have
tools/bones record sheep_run --hours 0.1 --size 256x256 --fps 20 --layers rgb,depth,ids,classes,normals,flow --out data/sheep_run
tools/bones record --check data/sheep_run                    does everything fit together?
tools/bones record --again data/sheep_run                    is it the same when played once more?
python3 docs/world_data.py data/sheep_run                    what is in it, read from outside
```
Without `--layers` it records the pictures alone, a quarter of the size. `--again` needs the game as it was: after a change to it, record anew.
[tools/record](../tools/record/README.md) explains the players, how to let your own program play, how a run goes on after a stop, and what is left out.

To train an agent that acts by itself, hold the games and step them one by one: [engine/episode](../engine/episode/README.md) has a class for Python that does it.

Look at the pictures before you record for days. A set in which every episode shows the same hill teaches one hill.

**Give it variety.** A game that says nothing records the same world each time. One question changes that:
```blood
if g.agent.variant() is .Some(v) { g.build(v) }              // once, when an episode begins: make the world from this number alone
let height = agent.between(v, "sun height", 8.0, 60.0)       // each choice has a name, so a new one does not disturb the others
let trees = 5 + agent.choose(v, "trees", 40)
if agent.chance(v, "rain") < 0.3 { g.rain() }
g.agent.varied("weather", "rain")                            // written down with the episode
g.agent.reward("coin", 1.0)                                  // what the last action earned
g.agent.done("fell into the lake")                           // before you put the player somewhere else: an episode has no cuts
if !g.agent.recording() { g.hud() }                          // the picture shows the world and nothing else
```
`BONES_VARIANT=7 tools/shot.sh sheep_run out.png` shows variant 7 without recording. Two games do all of it: `games/start_third` (a village on foot:
other houses, hills, season, light, people) and `games/show_worlds` (a street at night in the rain, and other worlds). [`rally`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/rally) of v0.4.0 is one with a car (place on the road, season, hour, weather, rivals, seat).
`show_isle` begins elsewhere for every number, at another hour. In `kit` games, `Level.open_with(k, "village", edits)` turns a number into edits of the scene file.

While recording, nothing may move by itself in the player's name: no autopilot, no steering help, or the actions are not what moved the picture. What follows
the clock (a camera that eases, dust) moves in the tick and not while drawing, since only some ticks are drawn.

## What is in a set
`dataset.json` says what and how: game, size, `fps`, `every` (ticks from one frame to the next; a tick is 1/60 s), layers, the names of the actions, the classes
by name with their numbers, and for each split its shards with sizes and SHA-256. `episodes.jsonl` has one line for each episode: `id`, `split`, `shard`, `seed`,
`variant`, `varied` in words, `player` (who acted), `frames`, `ticks`, `end`, `hash`, and how lively it is (`still`, `idle`).

A shard is a tar file. An episode lies in one shard, its frames in order. Files of one frame share their name up to the first dot, as WebDataset readers expect.

| File | Type and shape | What it holds |
| --- | --- | --- |
| `E000123.actions.npy` | float32, ticks x actions | the input of every tick: with seed and variant, the whole recipe |
| `E000123.objects.json` | list | `id`, `name`, `class` of every object; with `count` n the numbers from `id` to `id + n - 1` are n things of that kind |
| `E000123-000456.rgb.png` | 8 bits, sRGB | the picture, without interface |
| `E000123-000456.labels.npz` | a zip file, for `numpy.load` | the arrays below, one for every label |
| … `depth` | float16, h x w | metres **along the camera's axis**, not along the ray; `inf` where there is only sky |
| … `ids` | uint32, h x w | which object: 0 sky, 1 nobody said, 2 ground, 3 water, 4 plants, 5 to 9 things, people, cars, buildings and road that have one number for all of a kind, 10 cloth, from 256 on single things |
| … `classes` | uint16, h x w | the number of a class, by name in `classes` of `dataset.json`; 0 nothing, 1 nobody said, from 64 on a game's own |
| … `normals` | int8, h x w x 3 | direction of the surface in the world, times 127; 0 for sky |
| … `flow` | float16, h x w x 3 | `x, y`: pixels to where the same spot of the same thing was **in the frame before**, y down. `seen`: 1 when it was to be seen there, else 0. Never beyond 65504, the largest float16: a spot that was almost at the lens would be further away |
| … `marks` | uint8, h x w | a sum: 1 something see-through lies in front of it; 2 nobody described this surface; 4 an edge, where the smoothed picture holds another surface too |
| `E000123-000456.json` | object | `tick`, `camera`, `state`, `action`, `reward` |

Arrays have their first row at the top. A label belongs to the one point in the middle of its pixel and is never a mean, while the picture has smooth edges.

**Time.** Everything of frame `k` is of one tick, the picture too. `action` in frame `k` is what was done from frame `k` **to frame `k+1`**: its first effect
is in frame `k+1`. The last frame has `null`. `action.vector` follows `actions` in `dataset.json`: a key is the share of the ticks it was held (0 to 1), a mouse
the sum of its travel in pixels, a stick its mean. `reward` is what this action earned.

**Ends.** `terminated` means that the game was over, `truncated` that only the time was up. A learner of values must not mix them.

**Space.** Right-handed, metres, Y up. The camera looks along its own -Z, with X to the right and Y up. `camera` is `pos`, `rot` (a unit quaternion x, y, z, w that
turns camera to world), `k` (fx, fy, cx, cy in pixels) and `near`. The middle of the upper left pixel is (0.5, 0.5). OpenCV's camera has Y down and Z ahead:
negate the second and third column of the rotation matrix.

**Splits** differ by seed and variant; no episode is cut in two. `shared` in `dataset.json` names what all splits have in common all the same, such as the one
valley of a rally: a test there asks for new drives, not for new country.

## Reading it
[world_data.py](world_data.py) is a complete reader in one file. Copy what you need; the standard library is enough, and with numpy the arrays are numpy's.
```python
def to_world(camera, u, v, depth):
    """The place in the world, in metres, of what is seen at (u, v); the middle of the first pixel is (0.5, 0.5). Numbers or whole arrays."""
    fx, fy, cx, cy = camera["k"]
    p = turn(camera["rot"], ((u - cx) / fx * depth, (cy - v) / fy * depth, -depth))
    return tuple(a + b for a, b in zip(camera["pos"], p))
```
```python
def labels(data):
    """All arrays of one labels.npz by their names: depth, ids, classes, normals, flow, marks."""
    if np:
        return dict(np.load(io.BytesIO(data)))
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        return {name.removesuffix(".npy"): array(z.read(name)) for name in z.namelist()}
```
Clips to train on, never across two episodes:
```python
def clips(folder, length, split="train"):
    """What a world model trains on: `length` pictures and the `length - 1` actions between them, never across two episodes."""
    for _, _, frames in episodes(folder, split):
        for start in range(0, len(frames) - length + 1, length):
            part = frames[start:start + length]
            yield [picture(f["rgb.png"]) for f in part], [json.loads(f["json"])["action"]["vector"] for f in part[:-1]]
```
To try your own loader without recording anything: `tools/blood build data_check.main -o build/record_check`, then `build/record_check --sample data/sample` writes three
episodes of a small world of boxes whose labels are exact.

## What to rely on, and what not
- **The same again.** The simulation repeats bit for bit on any machine with the same build of the game; `hash` holds its state once a second and `--again` compares. **Pictures and labels** of the same variant and actions came out the same, byte for byte,
  on one machine with one build, each episode in a process of its own; but where grass is dense, two blades at the same depth may change places: 8 pixels in 402 frames of a rally. No second graphics card has been tried: expect colours to differ there in their last bits and an edge by a pixel, as cards and drivers round differently. The hash covers the state, never the picture.
- **What one can see through.** Labels show the first solid surface behind it. Glass, smoke, rain, sparks and light in the air have no depth, number or flow of their own; they are in the picture only, and `marks` has bit 1 where they change it. Leaves and fences are solid where they are drawn and open in their holes.
- **Mirrors and water** carry the depth of their surface, not of what is reflected in it. How a spot of water or cloth moved is not known: `seen` is 0 there. The same goes for debris of effects, meshes painted by `mat`, a planet of `globe`, and in a `city` for cars, people and whatever stands closer than 60 m. Their `x, y` tell only what the camera did.
- **What nobody described** (what `fluid` draws in the opaque pass, such as thick liquids, coats and hair, and any shader of the game's own without `gfx.twin`) has number and class 1, bit 2 in `marks`, true depth, normal 0 and `seen` 0. Leave it out of a loss instead of learning it as a thing. A game that submits its opaque pass by itself, before the rest of the frame, has it everywhere.
- **Unmarked.** What blends inside the opaque pass, instead of the late one, gets no bit 1.
- **float16.** Depth comes in steps of 1 part in 1024 to 2048: 6 cm at 100 m, 1 mm at 2 m. Beyond 65504 m it is `inf` too, as for a planet seen from space: `classes` tells it from sky. Slopes taken from depth far away are stairs; use the normals.
- **Shadows and light** have no flow: a shadow that moves over the ground is a change of colour on ground that stands still.
- **It is a game.** Physics, light and people are as simple as the game made them. A model learns those, not nature.
- **Policies.** `player` says who acted. Random and goal-seeking players do not act like people; do not read habits out of their actions.

### What is still missing
- **Players know keys, places and markers, not rules.** In a sailing game the ship never leaves the harbour, because somebody must first be talked to. In games seen from the side, such as `start_side`, they fall early, so episodes are short. Let your own program play there (`--yours`).
- **Light and weather.** In a `kit` game the recorder varies the light by itself. A game without `kit` that does not ask for its variant has the same light and the same world in every episode. Rain is never varied by the recorder: only a game that draws rain and turns it on by its variant has it.
- **The camera can be inside something.** Tree crowns do not stop the camera of `kit`, so for a few pictures leaves may fill the view. The labels are right there too; `record_check` names pictures in which nothing of the picture before can be seen.
- **Slow controls.** Whether actions stand at the right frame can be proven only where a control acts at once, or soon. For a boat, a plane or a car on a rough road `record_check` says that it cannot tell.
- **No film files.** Pictures are single PNG files.

## How fast and how large
Measured with one process on one computer (24 cores, a fast graphics card of 2025) that was busy with other work, at 20 pictures a second of play. Games named here that are not in `games/` are in [v0.4.0](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games).

| Game | 256x256, all layers | only the picture | 512x512, all layers | A frame at 256 / 512 |
| --- | --- | --- | --- | --- |
| `show_neon` | 115 to 130 a second | 397 | 46 | 0.42 / 1.5 MB |
| `start_third` | 108 | 145 | 40 | 0.40 / 1.4 MB |
| `rally` | 59 to 63 | 105 | 25 | 0.61 / 2.0 MB |

So an hour of play takes 9 to 20 minutes at 256x256 and 29 to 44 GB. A second process beside the first gave 1.5 to 1.8 times as much together. Each episode starts a process, which takes 0.3 to 3 seconds more. What is
recorded goes to the disk in pieces of 64 MB while the game runs, so long episodes need no more memory than short ones.

## Whose data it is
What you record from your own game is yours: Bones and its makers claim nothing, and nothing is sent anywhere. Models, sounds and fonts that are not your own must allow it: a licence for use in a game does not always cover data sets or training.
Say in `dataset.json` under `license` what others may do, and list the foreign parts under `assets`; both are empty until you fill them. Recording other people's play needs their consent.
