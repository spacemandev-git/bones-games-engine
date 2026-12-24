# seq: cameras and film

Gameplay cameras, a sequencer, a shot language, a critic that watches the result, and films written to disk.
Everything but the overlay and the recorder is plain CPU code: same input, same answer. In a game: [a cutscene](../../docs/RECIPES.md#a-cutscene).

**Rigs.** Orbit, shoulder, chase, first, top, iso, side, fly, fixed, group and watch, each a line of numbers.
```blood
let .Ok(desc) = seq.RigDesc.parse("chase distance 8 speed_fov 20") else { … }   // the error says what to change
let rig = seq.Rig.new(desc)
let view = rig.tick([hero, foe], input, dt, { from, dir, max => world.cast(from, dir, max) })
let at = view.billboard(hero.pos, math.Vec2.new(1.0, 0.5))   // transform of a unit +Z quad in this view, size in metres
rig.shake.add(0.5); rig.kick(0.2)
switch.want(1, 10); let v = switch.tick([a.out(), b.out()], dt)   // priorities and blends
```
**Film.** One text holds shots, moves, lights, floats, colours, animation, sound, effects, events, speed, subtitles, fades, bars
and nested clips; `Script.text()` prints it back. Any time can be asked for: scrubbing and playing are the same call.
```blood
let .Ok(film) = seq.Script.parse("sequence meet 6\nshot\n 0 \"slow dolly in on the hero from low angle, then orbit left\"\n 4 \"close-up of the queen, f2\" blend 1", actors) else { … }
let m = film.at(0, 2.5, actors, { x, z => ground(x, z) })   // m.view, m.subjects, m.playing, m.fade …
for e in player.tick(film, dt) { … }                         // sounds, effects and events that fire now
```
Shots know sizes (extreme wide to extreme close), angles, sides, thirds, lenses, f-stops, over-the-shoulder, two shots, and the
moves dolly, truck, pan, tilt, crane, orbit, zoom, dolly zoom, whip, rack focus, tracking, handheld. Unknown words in a script are
errors with the nearest known one; inside a shot they are ignored and listed in `Shot.notes` and by `Shot.plan`.

**Critic.** `Script.take(…)` samples the path (or push the views of a gameplay camera). Then `critique` (framing, headroom, hidden
subjects, walls and ground, speed, the 180-degree line), `visibility`, `ask("can you still see the palace when she turns?")`,
`compare(a.only(3), b.only(3), …)` for two timings, and `Script.advise` for words that fix a shot.

**Narrow pictures.** `film.fit(w / h)` and `rig.aspect = w / h` frame for the picture there is. Below 4:3 they take in more height, stand
less to the side and lead less, so that people keep their shoulders. Subtitles fold into lines and know the accents of Latin letters.

**Focus.** `View.opening()` is the width of the lens in metres: `frame.post.lens = view.opening(); frame.post.focus = view.focus`.

**Recorder.** Fixed steps, motion blur, depth of field and smooth edges from subframes; writes AVI (Motion-JPEG with 16-bit stereo sound),
PNGs, contact sheets and two timings side by side, and makes missing folders. The shape of a frame, sound included (`theatre.Stage.dub` does the
sound part for a film):
```blood
if tape.opens() { let v = Vec.filled(tape.samples() * 2, 0.0f32); mix.render(mut v); tape.hear(v) }
let v = view_at(tape.time());  let cam = tape.camera(v)
tape.fill(mut frame, v, view_at(tape.before()))     // each subframe blurs over its own part of lens and shutter: 8 look like 96
… draw through cam, submit …;  tape.capture(w, h)
```
`tools/bones seq sheet FILE.film` pictures a film in its scene, `critic` judges it. The demo of the numbers below is [`seq_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/seq_demo) of v0.4.0.

**Numbers.** Live focus makes the demo's 1080p frame 1.1 to 2.2 ms longer (M4 Max: 2.9 to 4.6 ms without it in the quieter runs, 4.3 to 6.4 ms with it; other
work was running). The demo's CPU time is 0.35 ms a frame there.
Sampling the 20 s film (480 samples) 2.5 to 4 ms, its critique 0.1 to 0.16 s. Recording takes 21 to 26 ms of CPU a subframe at 480x270 and
25 to 108 ms from 360p to 720p on a busy M4. In a recorded film the sounds began 0 to 1.9 ms after the picture they belong to.

**Limits.** Films are recorded by native games; in a browser `capture` ends the film with a message. A video stays in memory until its end
and must stay below 4 GB, as the sizes in an AVI are 32-bit. `fill` blurs by the motion of the camera: what moves by itself and fast shows its steps below 16
subframes. The live lens is a picture effect: it cannot see round what stands in front, as subframes do. Sounds, clips and effects are only
names here; `engine/theatre` plays them. Shots are framed for 16:9 until `fit` is called.

**Read for this.** Critically damped springs solved exactly; camera shake from squared trauma over smooth noise (S. Eiserloh, GDC 2016);
S. Gibson, *Constrained elastic surface nets* (1998), for the demo's figures; the R2 sequence
(M. Roberts, 2018) for subpixel shifts; H. Vogel (1979) for the points on the lens; ITU T.81 (JPEG); Microsoft's AVI RIFF file reference.
