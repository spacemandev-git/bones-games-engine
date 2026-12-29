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

// Playing a clip.
walk.sample(t, mut pose);  anim.to_world(c.rig, pose, mut world);  c.rig.palette(world, mut skin)
batch.push_skinned(model, place, skin)
walk.root_step(t0, t1)   walk.fired(t0, t1)   walk.mirrored(c.rig)   walk.retargeted(c.rig, other.rig)?
take.grounded(theirs, c.rig)?   take.part(c.rig, 2.0, 9.5).looping(c.rig)?          // recordings: feet held where they stand, a stretch of it, and a loop out of that

// Live, any speed, on real ground: no clips at all. `ground` may cast rays.
walker.tick(c.rig, anim.Move { forward: 3.0 }, dt, mut pose, mut world) { x, z => heights.height(x, z) }
walker.steer(anim.Move { forward: 3.0 }, dt) { x, z => heights.height(x, z) }       // the first half of `tick`, every tick: only where it is. For crowds
walker.stride(c.rig, since, mut pose, mut world) { x, z => heights.height(x, z) }   // the second, once a picture and only for who is seen: the pose, for all the time since the last
walker.weight = 0.165                                                   // on the Moon: long, slow steps
walker.shove(velocity)                                                  // staggers; past 1.7 m/s use a Doll
beast_walker.tick(dog, anim.Move { forward: 6.0, turn: 1.0 }, dt, mut pose, mut world) { x, z => heights.height(x, z) }

// Morph weights travel with clips: words in a recipe, `Speech.clip`, or a glTF weight animation.
let hi = anim.describe(c.rig, "0 idle face happy; 0.5 arm_r up 150 shape cheekPuff 1; 1.2 idle face blink_l 1 say hello there")?
let fit = anim.Fit.new(machine.shapes, mesh)                            // once: by name, face-capture names too
fit.apply(player.shapes, mut weights)                                   // one per target, in the mesh's order
c.rig.nodes(world, c.model)                                             // a matrix per node; gfx.Batch.push_posed takes both
```

| File | What |
|---|---|
| `machine` | State machines as text (format at the top of the file): blend spaces, triggers, masked and additive layers, `layer face shapes`. `Machine.parse`, `Player.set/tick/show` |
| `blend`, `pose` | `Space` (1D and 2D), `blend`, `blend_masked`, `add`, `Inertia`; `cross_fade` goes from pose to pose of a person: feet take the straight way, arms never pass through the body |
| `ik` | `reach` (two bones), `hand_to`, `chain_to` (CCD with `Limit`), `fabrik`, `look_at`, `Feet` |
| `body` | `Controls`: about seventy numbers that describe any pose; `solve`. `Hand`, `HANDS`, `shape_hand`: relaxed, fist, point, spread, grasp, thumb_up; in a recipe also part of the way, `hand_r spread 0.4` |
| `rig` | `Rig`: roles, the fifteen joints of a hand (`HAND_JOINTS`), and twist joints (`arm_twist_l`, `fore_twist_l`, `thigh_twist_l`), which `palette` places by itself so that shoulders, wrists and hips do not wring |
| `gait`, `walker` | `Style`, `Mood`, `Stride`, `Walker`: `tick` moves it by itself, `follow` takes its place from physics or navigation and lifts it smoothly over steps. Planted soles follow the ground's path exactly; the hips go from foothold to foothold on one smooth curve, and a foot lands beside a step's edge, not on it. `Style.limp` spares a leg, -1 the left to 1 the right: a short step on it, a dip and a lean. `steady` is the place a camera should follow, without the bumps of the ground |
| `stand` | How somebody stands who does nothing: breath, weight that goes from leg to leg over planted feet, and hands that rest in changing ways; `Walker` uses it by itself |
| `shell` | `Shell.of(rig, meshes, loose)`: the outline of a dressed body. `part` keeps arms, fingers and what they carry beside it and beside the moving thighs, `rest_on` lays a kneeling, falling or lying body on the ground, shoes and all (`shod` measures them on finer meshes). On a slope it lies level |
| `recipe`, `moves` | Pose words and 48 ready moves: jump, roll, dodge, climb, swim, crawl, push, carry, ride, sit, kneel, throw, punch, death, getting up, dances, and signs such as point, nod, shrug, clap and beckon. `loop` repeats, `stay` keeps the last pose. `ride` has the seat at the height of standing hips: put the rider's place that far below the saddle |
| `support` | `Rig.set_pads` learns from points of a finished model how thick trunk and head are. Clips compiled for that rig then lie on pack, belly or horns instead of sinking in: hips are raised, chest and head tipped, planted hands and feet stay. `cast` does it for every character |
| `leap` | For a body that physics moves. `Leap`: the body leaves the ground at once, the picture crouches, pushes off, leads with a knee out of a run and gives as it lands. `Facing`: the body turns at once, the picture leans in with head and chest first |
| `brace` | `Brace`: leans on a crate or barrel and pushes it, palms held on its edge, short steps, the leg behind straightening; `Load.piled` says how far the edge is below the top of its box |
| `wrist` | `Wrists`: hands lag a few frames behind their arms and swing out when the arm stops, fingers last |
| `creature` | `BeastDesc.dog/horse/cat` (walk, trot, gallop by speed), `BirdDesc`, `BugDesc`; `settle` fits them to a slope; `BeastWalker` steers a beast live and keeps planted paws where they are |
| `treads` | `Treads`: feet for bodies with any number of legs up to 12. `tick(move, dt, ground)` moves the body and keeps standing feet where they landed; `spot(i)` is foot `i` in the body's space, for `bend`; `pole_of` gives it a knee that turns with the leg. `load()` is where the standing feet have their middle, `poise()` and `sway` the same and the bounce of the steps without jolts |
| `knobs` | `Knobwork.parse(name, knobs, "0; 0.3 low 1 jaw 20; 0.42! low -0.4; 0.42 mark thud; 1.2 rest")`: a move for a body of any shape turns the knobs that body names; `!` arrives at full speed |
| `spring` | `Spring` for tails, ears, hair, feelers; `ragdoll`, `drives`, `from_bodies` hand over to any physics |
| `own` | `Own`: a figure from a file with the skeleton and the clips it came with, whatever it is built like. `Own.of(m, 1.8)`, then for each figure `actor()`, `go(kind, "walk")`, `once(kind, "attack")`, `tick`, `nodes`: clips are found by what they are for. In a game that runs, `Own.begin(m, 1.8)` and one `step(m)` a tick read one clip at a time. How: the head of [`own.blood`](own.blood) |
| `doll` | `Doll`: a powered ragdoll as data: stagger, fall, brace, lie, get up. Physics glue to copy into a game: `games/together/doll_phys.blood` |
| `face` | `Face`: weights of `SHAPE_NAMES`. `Face.of(mood)`, `Face.named("happy+brow_up:0.4")`, `Face.of_move("punch")`, `blinking`, `saccade`, `speak(text, 14.0)` with lips that close on m, b, p and brows that rise on stressed words. `FaceRig.new(rig)` finds the joints of any face by name, `FaceRig.pose` puts a face and a gaze on them; a rig may lack what it does not need; `FaceRig.smile` gives each face a smile of its own |
| `talk` | `Talk`: the body of who speaks a line: a nod or two on the words that matter, weight from leg to leg, one hand after the other |
| `shapes` | `Shapes` (weight tracks), `Fit`, `morph_mesh` (places and normals), `Character.with_shapes` (a generated face as morph targets) |
| `crowd` | `Crowd.tick` with `par`: members beyond `near` metres refresh every 2nd, 4th, 8th tick and move evenly in between; ticks shorter than a 60th of a second count together, so at 500 pictures a second those near get 120 poses, not 500. Beyond half of `near`, whoever only plays a clip that at least four there play shows the nearest of 240 poses a second, each worked out once; see [`reel.blood`](reel.blood) |

Look at moves with `tools/bones character film WHO --move walk`. [`anim_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/anim_demo) of v0.4.0 has a scene for each part: hills, a crowd, animals, faces, morphs, a ragdoll.

## Numbers

Apple M4, busy with other work; best and typical. `SCENE=bench` prints the costs again, tests hold the rest.

| | |
|---|---|
| Clip to palette, crowd person (23 joints), one thread | 0.7 us, 0.75 us |
| 1000 people at full rate / all far away, all cores | 0.13 ms, 0.23 ms / 0.06 ms, 0.08 ms |
| Far members against full rate, refreshed every 2nd / 4th / 8th tick | 0.4 / 1.9 / 7 mm on average (3.8 / 11 / 25 mm when stepping, `smooth: false`) |
| `Walker.tick` / dog posed / `BeastWalker.tick`, on a slope | 10 us, 22 us / 3.9 us / 4.5 us |
| Slide of a planted foot over a whole step, baked clips / `Walker`, inputs changing all the time | 1 to 3 mm, 8 mm on a tight turn / 5 mm |
| Slide of a planted paw through speed-up, braking, turns and gaits on rough ground: dog, horse, cat | 0.5, 1.4, 0.2 mm on average (81, 250, 30 mm with `settle` alone); worst 13, 20, 7 mm |
| Hips rise and fall in a step at 0.6, 1.0, 1.4, 1.9 m/s, running at 2.4, 4 and 6 | 1.4, 2.5, 3.8, 5.2 cm; 4.2, 5.1, 3.7 cm (height 1.75 m; `Style.bounce` scales it) |
| How high the sole passes over level ground, walking at 1.4 and 1.9 m/s, jogging at 2.2, 2.8 and 3.2, running at 4 | 4.0, 4.6 cm; 5.0, 8.6, 11.7 cm; 15.0 cm |
| Largest change of the hips' speed in a tick, walking: level, slope of 25 %, rough ground, stairs down | 0.06, 0.09, 0.07, 0.14 m/s |
| `Doll`, 24 kg ball at 9 m/s, any side | down, up and steering again after 4.8 to 6 s; joints of the shown pose never step over 0.15 m a tick |
| Three heads morphed and skinned on the CPU | 0.8 ms |
| GPU 720p, opaque pass: morphs, ragdoll, animals, hills, 1000 people | 0.6 ms, 1.1 ms, 1.4 ms, 1.4 ms, 7.9 ms |
| Walk clip, 1 s | 10 KB, within 6 mm |
| Person | 1.7k, 8k or 18k triangles (detail 0, 1, 2) |

Motion matching is left out: over 40000 generated frames, with random speeds and turns for 90 s, its best setting slid 8 mm a step against
5 mm for `Walker` and 9 mm for a state machine with `Feet`, shook 2.5 times as much, and took 0.46 s instead of 0.37 s to reach a new speed.

## Speeds

A person 1.75 m tall walks up to about 2.1 m/s, jogs easily from there with low feet and little flight, and runs in earnest from about 4 m/s.
For somebody who should look calm, ask for 1.3 to 1.6. `Style { stride: 1.1 }` makes longer, slower steps.

## Limits

- Scale is uniform per joint. Compression only lowers the sample rate and packs values; it does not fit curves.
- `Feet` is for two legs, `BeastWalker` for four; insects and birds only have `settle` or nothing.
- A `Walker` that starts running, stops from a run or turns at once can skim a foot 4 cm, at worst 5 cm, along the ground.
- Running down stairs it takes some steps with the heel on the edge; walking it does not.
- `Doll` gets up as if the ground were roughly level, and grabs nothing. A heavy ball that lies against somebody who gets up can knock them over again. No cloth, muscles or climbing on real holds.
- Speech is guessed from spelling, not sound. Closed lids of generated faces bulge a little.

## Sources

Bollo, "Inertialization", GDC 2018. Johansen, "Automated Semi-Procedural Animation", 2009. Alexander, "Principles of Animal
Locomotion", 2003. Aristidou and Lasenby, "FABRIK", 2011. Winter, "Biomechanics and Motor Control of Human Movement", 1990.
Orendurff et al., "The effect of walking speed on center of mass displacement", J. Rehabil. Res. Dev. 41, 2004 (how much people
rise and fall at which speed; `Stride` follows it). Zordan and Hodgins, "Motion capture-driven simulations that hit and react", 2002. Clavet, "Motion Matching", GDC 2016 (tried, see above).
Ekman and Friesen, "Facial Action Coding System", 1978 (which muscles make which expression). Evinger, Manning and Sibony, "Eyelid movements", Invest. Ophthalmol. Vis. Sci. 32,
1991 (lids fall faster than they rise, and go along with the gaze).
