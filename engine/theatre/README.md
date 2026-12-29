# theatre: plays a film for real

`seq` only says what a film wants: sound `wind` for 19 s, clip `bow` for the queen, effect `dust` at the gate. `theatre` does it, by name,
with `mixer`, `vfx` and `anim`. It is the only engine package that knows them all; `seq` knows none of them.

```blood
let st = theatre.Stage {}
st.add_sound(mut mix, "wind", mixer.Sfx.describe("soft wind").render(), mixer.Play { looped: true, bus: mixer.AMBIENCE })
st.add_sound(mut mix, "theme", theatre.score(mixer.compose(mixer.SongDesc { mood: .Epic }), 20.0, 0.6), mixer.Play { bus: mixer.MUSIC })
st.effect("dust", fx.define(vfx.preset("dust") ?? vfx.Effect {}), vfx.Place { scale: 0.5 })
st.cast(film, "queen", character.rig)                 // clips from anim's library; st.clip(who, name, clip) for your own
st.voice(mut mix, film, "queen", mixer.Talker.preset("woman", 7)?, play)   // she speaks her subtitles: `say queen`
st.spot("gate", pos)                                  // names for places that are no actor
for p in st.problems(film, actors) { app.log(p) }     // "no sound called 'wnid' (did you mean 'wind'?)"

// Every frame, paused or not.
let fired = player.tick(film, dt)
let m = film.at(player.index, player.time, actors, ground)
st.follow(film, player, fired, m, dt)
st.hear(mut mix, m); mix.pump(dt)                     // sounds, and the ears at the camera
st.spark(mut fx, m)                                   // effects; before fx.tick()
if st.pose("queen", m, mut pose) { … }                // clips, blended as the cues say
if st.shapes("queen", m, anim.SHAPE_NAMES, mut w) { anim.set_face(rig, anim.Face.read(anim.SHAPE_NAMES, w), mut pose) }   // faces and speech

// Recording: the sound of the next frame, instead of `follow`, `hear` and `pump`.
if st.dub(mut mix, mut tape, film, 0, actors, ground) is .Some(end) { st.spark(mut fx, end) }
```

- **Names.** A line's name says who plays it: `sound queen` comes from the queen and moves with her, `sound` from nowhere. Actors, `move`
  tracks and spots count. What nobody registered is in `unknown`, one sentence each, once.
- **Length.** `wind for 19` lasts 19 s (a `looped` sound repeats until then); `bell` plays once to its end.
- **Recordings.** `st.recording(mut mix, "queen", text, "queen.ogg", bytes, play)?` lets a file say that line, and her mouth moves with it. Give recordings first: `voice` speaks what has none.
- **Voices.** `say queen` with a text shows it and, once she has a `voice`, speaks it from where she stands; `voice("", …)` reads a plain
  `say`. `mouth` tells how her mouth stands. `shapes` gives weights by name, also for the morph targets of a mesh (`anim.Fit`).
- **Live music.** `music(name, song, change)` plays a song by its own instruments; the cue of the next song leads over in time, and
  `stinger("win", …)` sounds in its key, on its beat. A `float intensity` track turns it up and down.
- **Jumps.** Set `player.time` to scrub. Everything stops; when the film runs on, lasting sounds go on from their middle, and so do long sounds
  without a length. Paused, sounds wait in silence.
- **Time.** A cue inside a tick starts at its own moment, never early and at most 3 ms late, at any frame rate.

**Leaving.** `clear()` ends everything at the next `hear` and `spark`.

**Limits.** Effects cannot start in their middle: after a jump lasting ones begin anew and bursts that are over are left out. A streamed sound
starts at its beginning after a jump; use a clip for what must keep its place. Live music begins anew after a jump; `score` makes a clip of it that does not. Voices are the
mixer's babble: melody and mouth of the text, not clear words. The `speed` track slows the cues, not the pitch or tempo of
what they play.
