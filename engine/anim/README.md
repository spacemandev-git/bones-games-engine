# anim

Characters and their motion as plain data: rigs, compressed clips, blending, state machines, inverse kinematics, and people and
animals generated from numbers, so nothing needs motion capture or a modelling tool. No GPU code: it hands `gfx.Batch` skinning matrices.
Metres, +Y up, facing -Z. Everything is deterministic, whatever the number of threads.

```blood
let c = anim.HumanDesc { height: 1.7, hair_style: .Ponytail }.make()   // skinned geo.Model + Rig; HumanDesc.random(seed)
let model = batch.add(c.model)

// Clips: from numbers, from text, from the library (move_names()), from a glTF model (Anim.from_clip).
let walk = anim.bake_stride(c.rig, "walk", anim.Move { forward: 1.4, turn: 0.3, style: anim.Style.of(.Sad) })
let hail = anim.describe(c.rig, "0 idle; 0.2 arm_r up 150 elbow_r bend 40; 0.8 hold; 1.1 idle")?   // errors say what to fix
let kick = anim.clip(c.rig, "kick")?
let img = anim.contact_sheet(c, walk, anim.SheetDesc { turn: 90.0 })   // geo.Image: look at it before you trust a motion

// Playing a clip.
walk.sample(t, mut pose);  anim.to_world(c.rig, pose, mut world);  c.rig.palette(world, mut skin)
batch.push_skinned(model, place, skin)
walk.root_step(t0, t1)   walk.fired(t0, t1)   walk.mirrored(c.rig)   walk.retargeted(c.rig, other.rig)?

// Live, any speed, on real ground: no clips at all. `ground` may cast rays.
walker.tick(c.rig, anim.Move { forward: 3.0 }, dt, mut pose, mut world) { x, z => heights.height(x, z) }
```

| File | What |
|---|---|
| `machine` | State machines as text (format at the top of the file): blend spaces, triggers, masked and additive layers. `Machine.parse`, `Player.set/tick/show` |
| `blend`, `pose` | `Space` (1D and 2D), `blend`, `blend_masked`, `add`, `Inertia` |
| `ik` | `reach` (two bones), `hand_to`, `chain_to` (CCD with `Limit`), `fabrik`, `look_at`, `Feet` |
| `gait`, `walker` | `Style`, `Mood`, `Stride`, `Walker`: `tick` moves it by itself, `follow` takes its place from physics or navigation and lifts it smoothly over steps. Planted soles follow the ground's path exactly, so they cannot slide |
| `recipe`, `moves` | Pose words and 30 ready moves: jump, climb, swim, sit, throw, punch, death, dances |
| `creature` | `BeastDesc.dog/horse/cat` (walk, trot, gallop by speed), `BirdDesc`, `BugDesc`; `settle` fits them to a slope |
| `spring` | `Spring` for tails, ears, hair, feelers; `ragdoll`, `drives`, `from_bodies` hand over to any physics |
| `face` | `Face.of(mood)`, `blinking`, `speak(text, 14.0)`, `morph` for blend-shape meshes |
| `crowd` | `Crowd.tick` with `par`: members beyond `near` metres refresh every 2nd, 4th, 8th tick |

`games/anim_demo` shows it all: `SCENE=hills|walk|crowd|animals|faces|sheet|bench`. `SHEET=walk,kick,horse` picks the sheets.

## Numbers

Apple M4, busy with other work; best and typical of 300 runs. `SCENE=bench` prints them again.

| | |
|---|---|
| Clip to palette, crowd person (23 joints), one thread | 0.7 us, 0.75 us |
| 1000 people at full rate / with distance, all cores | 0.13 ms, 0.23 ms / 0.09 ms, 0.14 ms |
| `Walker.tick` with foot placement / dog | 10 us, 22 us / 3.4 us, 4.5 us |
| Filling and uploading the batch for 1000 people | 0.39 ms |
| GPU 1080p, best pass times, 1000 people / hills scene | opaque 4.7 ms / 1.1 ms (shadow passes are not timed) |
| Walk clip, 1 s | 10 KB, within 6 mm |
| Slide of a planted foot over a whole step, baked clips | 1 to 3 mm, 8 mm on a tight turn |
| Person | 1.7k, 8k or 18k triangles (detail 0, 1, 2) |

## Limits

- Scale is uniform per joint. Distant crowd members step rather than interpolate.
- Compression only lowers the sample rate and packs values; it does not fit curves.
- `Feet` is for two legs. Beasts and insects use `settle`, which has no foot locking when speed changes.
- Speech is guessed from spelling, not sound. `morph` leaves normals alone, and `gfx.Batch` has no morph targets, so generated faces use joints.
- Ragdolls are target data; `phys` does the simulating. No cloth, muscles, motion matching or climbing on real holds.

## Sources

Bollo, "Inertialization", GDC 2018. Johansen, "Automated Semi-Procedural Animation", 2009. Alexander, "Principles of Animal
Locomotion", 2003. Aristidou and Lasenby, "FABRIK", 2011. Winter, "Biomechanics and Motor Control of Human Movement", 1990.
