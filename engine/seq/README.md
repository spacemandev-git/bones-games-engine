# seq: cameras and film

Gameplay cameras, a sequencer, a shot language, a critic that watches the result, and films written to disk.
Everything but the overlay and the recorder is plain CPU code: same input, same answer. Demo: `games/seq_demo`.

**Rigs.** Orbit, shoulder, chase, first, top, iso, side, fly, fixed, group and watch, each a line of numbers.
```blood
let .Ok(desc) = seq.RigDesc.parse("chase distance 8 speed_fov 20") else { … }   // the error says what to change
let rig = seq.Rig.new(desc)
let view = rig.tick([hero, foe], input, dt, { from, dir, max => world.cast(from, dir, max) })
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

**Recorder.** Fixed steps, motion blur, depth of field and smooth edges from subframes; writes AVI (Motion-JPEG), PNGs, contact sheets
and two timings side by side. In the demo:
`BONES_HEADLESS=1 BONES_SIZE=1280x720 BONES_SUB=12 BONES_VIDEO=build/film.avi BONES_SHEET=build/film.png build/seq_demo`
(`BONES_COMPARE=1`, `BONES_CRITIC=1`, `BONES_RIG=orbit`, `BONES_TIME=9` also work).

**Numbers.** M4, taken while many other builds and games shared the machine (load average near 37), so read them as loose upper
bounds and measure again on a quiet one. Demo at 1920x1080, quietest of 8 runs, last frame of each: opaque 4.2 ms, late 3.3 ms,
post 3.8 ms of GPU; the busiest runs read many times that. Game CPU 0.24 to 0.98 ms a frame. Sampling the 20 s film (480 samples)
2.5 to 4 ms, its critique 0.1 to 0.16 s. The film at 1280x720 with 12 subframes took 4 min 25 s to record, 44 MB.

**Limits.** The recorder is native only, and web builds must not reach `Recorder.capture`: LLVM 23 cannot compile the `image`
library's JPEG encoder for wasm (`Cannot select CONVERT_LOW_U`); the demo calls it from `main` only. Output folders must exist. A
video is kept in memory until the end and holds no sound. Depth of field shows in recorded films only; live, `View.focus` and
`View.stop` are there for a post effect. Fewer than 16 subframes show rings in strong blur. Sounds, animations and effects are
reported by name; the game plays them. Rigs frame for a 1.6:1 picture or wider. The font has Latin letters without accents.

**Read for this.** Critically damped springs solved exactly; camera shake from squared trauma over smooth noise (S. Eiserloh, GDC 2016);
S. Gibson, *Constrained elastic surface nets* (1998), for the demo's figures; the R2 sequence
(M. Roberts, 2018) for subpixel shifts; Microsoft's AVI RIFF file reference.
