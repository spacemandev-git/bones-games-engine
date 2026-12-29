# mixer

All sound of a game, made in Blood: synthesised effects, engines, voices and music, placed in a world, mixed, and described in words and pictures for agents that cannot hear.

```blood
let m = mixer.Mixer.new()
let door = m.add_recipe(mixer.Sfx.describe("heavy metal door slam with long echo"))   // or Sfx.preset("coin", seed), Sfx.impact(geo.METAL, geo.WOOD, 0.8, seed), Sfx.footstep(geo.SNOW, 0.5, seed)
let steps = m.add_recipes(list)                                                       // many sounds at once: a [Recipe] in, a sound for each
let v = m.play_at(door, pos)                                                          // m.play(door, Play { pitch: 0.9, looped: true, at: m.now + 4800, place: .Some(Place { pos, far: 60.0 }) })
m.move_to(v, pos, velocity)                                                           // Doppler; Area.Line for rivers, Area.Box for crowds, cones by Place.dir
let car = m.play_motor(mixer.MotorDesc.muscle(), Play { place: .Some(Place { pos }) })
m.drive(car, mixer.Drive { rpm: 4200.0, throttle: 0.8, load: 0.6, speed: 30.0, slip: 0.1, surface: geo.ASPHALT })
let song = m.play_music(mixer.Player.new(mixer.compose(mixer.SongDesc { mood: .Epic, key: 2, seed: 7 })))
m.intensity(song, 0.9)                                                                // layers and sections follow at bar lines
if mixer.Stinger.preset("win") is .Some(s) { let _ = m.sting(song, s, .Bar) }           // in the song's key, on its bar; returns the wait in seconds
song = m.change_music(song, move next, mixer.Change { when: .Section, how: .Rise })     // Cut, Fade, Fill or Rise; tempos glide into each other
let line = mixer.Talker { pitch: 180.0, feeling: .Happy }.say("Hello, stranger!")       // or Talker.preset("witch", seed)
let clip = std.mem.replace(mut line.clip, mixer.Clip {})
let voice = m.play_once(move clip, Play { bus: mixer.SPEECH, place: .Some(Place { pos }) })
let face = line.mouth(seconds)                                                        // open, wide, round, press; line.shown(t) and line.word(t) for subtitles
m.listener = mixer.Listener { pos, forward }                                          // head: 0.06 hears like a child
m.zones = [mixer.ReverbZone { pos, half, room: mixer.Room { size, walls: geo.ROCK } }]  // rooms blend by distance
m.bend { a, b => if wall_between(a, b) { 0.8 } else { 0.0 } }                         // your ray cast; or `occlude`: one ray a voice, straight through
m.pump(app.dt)                                                                        // once a frame; or m.record("name", seconds) offline
```

- **Buses**: `MASTER > MUSIC, EFFECTS, SPEECH, AMBIENCE` and your own with `bus`; `set_bus`, `mute`, `solo`, `send`, `duck`, `add_fx` (EQ, compressor, limiter, reverb, delay, chorus, distortion). Speech ducks music. A limiter at -1 dB ends the chain. Every change glides; loops crossfade; starts are exact to the sample.
- **Files**: `decode` and `add_stream` (which decodes while playing) read Ogg Vorbis, QOA and WAV (16 and 24 bit, float, IMA and MS ADPCM; `decode` also 8 bit, A-law, mu-law). Loop points are kept, in Ogg as LOOPSTART and LOOPLENGTH; up to 8 Vorbis channels fold to two. `wav_encode`, `qoa_encode` write; `credits()` lists where sounds came from.
- **Corners**: `bend` learns the openings around the ears from your ray cast, a few rays a frame, and moves a hidden sound to the last corner before the ears: later, duller, from there. `m.way(voice)` is the path, `m.corners` its settings (height of the grid, rays, loss).
- **Head**: delay, shadow, shoulder and outer ear per direction, so above, below, front and back differ. `m.folds` 0 turns the outer ear off, for loudspeakers.
- **Voices**: 12 `TALKERS` (man to monster), 6 feelings, English spelling rules; questions rise, `!` and CAPITALS are louder. Babble: the melody and mouth of the text, not clear words.
- **Music**: 19 `MOODS` in 4/4, 3/4 and 6/8; 7 `STINGERS`; `m.until(song, .Beat)` keeps a game in time.
- **Recipes** are text: `recipe.text()`, `Recipe.parse`. `Sfx.explain(words)` tells how each word was understood. 52 presets in `PRESETS`.
- **Takes**: `varied` in the words, or `takes 4` in the text, makes four versions of a sound, and none comes twice in a row. `Play { most: 4 }` lets four of one sound be heard at once, the loudest; with `within: 0.3` four that began in 0.3 s.
- **Recordings of speech**: `m.say(name, bytes, text, Play {})` plays one with the music lower, `m.mouth(voice)` is the shape of the lips, worked out from the sound; `lipped` puts them behind a file, about 100 bytes a second, and the game has nothing to work out. A game of `kit` writes `k.say`: `tools/bones guide voices`.
- **Memory**: a long loop made from words gives its memory back after `m.forget` (180) seconds without a listener and is made again when it is played. `m.gaps` counts how often the loudspeakers ran dry.
- **For agents**: `analyse(clip).text()` gives LUFS, peaks, bands, pitch, onsets and faults (silence, clipping, clicks); `spectrogram`, `sheet`, `png` draw; `m.text()`, `m.level(voice)`, `m.spectrum(n)`, `m.meter(bus)` show a running mix.
- **Listen without ears**: `tools/bones sound render "heavy wooden door slams"` writes a report and a spectrogram, `sound analyse x.wav` describes a file. [`mixer_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/mixer_demo) of v0.4.0 plays every kind and prints the table below (`MIXER_BENCH=1`).

## Tunes as text
A tune that you can write, read and change; six for a start: `tools/bones assets search "boss music"`.

```
tune harbour                              # also: time 3/4 · swing 0.1 · hall 1.8 · level -3.5
key D major                               # or minor dorian lydian mixolydian phrygian harmonic hijaz octatonic
tempo 92
play intro, A A B A                       # before the comma once, the rest goes round; `play A B once` ends
voice melody flute mf                     # a name, an instrument, how loud: pp p mp mf f ff
voice bass upright mp
voice pad strings p low D4 wide           # also: as lead · pan -0.3 · short · tuned -5 · from 0.5 · to 0.4 (of the intensity)
voice drum taiko f with danger            # only while the game has the layer `danger` on; or `without danger`
part intro
  chords  D | A7
  pad     *w                              # the whole chord, moving as little as possible
part A
  chords  D | Bm | G Em | A7              # D/F# has another bass, `.` lets a chord go on, % is the bar before
  melody  F#5h E5q D | B4q. C#5e D5h | B4h G4 | A4w     # letter, octave, length w h q e s; both stay until they change
  bass    1h 5,                           # steps of the chord: 1 its root, 3 5 7 8; a comma an octave down, ' one up
  pad     *w
  drum    X... x.o.                       # a bar in equal steps: X loud, x plain, o soft
part B f
  chords  G | D
  melody  B4q ~e A4 G4h | rh < F#4!        # ~ goes on, r rests, ! stresses, `t` behind a length: three in the time of two; < and > lead to the next loudness
  bass    1h 5,
```
A line shorter than its part repeats. `tools/bones sound render harbour.tune` tells mistakes by line, notes outside the key, clashes and the loudness of every voice; a wrong instrument gets the list of all. In a scene `sound name=harbour file=harbour.tune loop=no`, in a game of `kit` `k.tune("harbour", text)` and `k.layer("danger", true)`. Without the kit:

```
match mixer.Song.parse(text) { .Ok(s) => { song = m.play_music(mixer.Player.new(s)) } .Err(why) => app.mistake(why) }
```

## Numbers
One thread, both machines busy; a 60 Hz frame carries 16.7 ms of sound.

| per frame | M4, 0.4 | Linux x86-64 |
| --- | --- | --- |
| empty mixer | 0.06 ms | 0.01 ms |
| 64 placed voices, resampled, head model, room reverb | 0.60 ms | 0.60 ms |
| `bend` with all 64 behind a wall: median, worst tenth | 0.07, 0.4 ms | 0.04, 0.2 ms |
| 64 flat voices | 0.12 ms | 0.08 ms |
| 8 engines | 0.14 ms | 0.11 ms |
| 8 streams, Vorbis or ADPCM | | 0.30 ms |
| full music | 0.09 ms | 0.04 ms |

A line of speech takes 2 to 4 ms per second of it, on the calling thread; a band 0.1 to 0.6 s, an effect 10 to 80 ms, the crowd 0.2 to 0.6 s, spread by the mixer itself as told below. No GPU.
A room in which nothing sounds any more rests until the next sound, and a bus that is silent costs only its meters.
Against ffmpeg: 56 Vorbis files within 4e-7 of full scale, 3 to 8 channels folded within 3e-7, ADPCM bit for bit, loudness and peak to 0.1 dB. Ears 0.81 ms apart at 90°, 22 dB at 5 kHz. Stingers and new songs start within 4 ms of the beat.

## When the work is done
`add_recipe` and `play_music` return at once, and a game has to order nothing.

- **Sounds are made behind the pictures**, from the second `pump` on, in small steps: those that somebody plays first, then the song's next notes, then the rest. The share of a frame that goes into it, 1/32 to 1/4, follows from whether the frames keep their beat, and is twice that, at least 1/8, while somebody who can hear waits for a sound. `m.text()` tells how many are still to be made.
- **A sound that is played before it is there** comes as soon as it is made, from its beginning, and is never lost. A song begins when its first bar can be heard as written; a note that is not ready by its turn is made at once.
- **Before the first click** a browser lets nobody hear. Time passes all the same: what began meanwhile is, at the click, where it would have been. Of each frame's sound only the last 5 ms are mixed, so that `level`, `meter` and `spectrum` go on, the spectrum a little coarser. Streams are read as ever.
- **`render`, `record`, tests, films and games without a window** wait for every sound, so their sound is the same to the bit in every run.

## Limits
- No MP3, no Vorbis floor 0 (encoders before 2002); of chained Ogg files only the first link plays.
- The head is modelled, not measured: one shape for everybody, only its size changes. Height is a hint.
- One way per voice, at ear height or 2.5 m above, on a grid of 1.25 m within 17 m; name doors that are narrower or farther in `corners.openings`.
- Voices are babble, not speech; other scripts get a syllable per letter. `Sfx.describe` knows about 150 words and skips the rest.
- Browsers keep silent until the first click or key; after that 60 to 160 ms of delay hide slow frames. All mixing runs on the calling thread, because games read and change the mixer between two frames.

## Papers
Bristow-Johnson, Audio EQ Cookbook. Zavalishin, The Art of VA Filter Design. Välimäki and Huovilainen 2007 (PolyBLEP). Karplus and Strong 1983. van den Doel and Pai 1998 (modal sound). Fletcher and Rossing, The Physics of Musical Instruments. Roads, Microsound. Peterson and Barney 1952 (vowels). Schroeder 1962, Jot and Chaigne 1991 (reverb). Brown and Duda 1998, Algazi et al. 2001, Raykar et al. 2005 (head, shoulder, outer ear). Hebrank and Wright 1974, Blauert 1969 (height). Maekawa 1968 (sound round edges). Klatt 1980, Klatt and Klatt 1990 (voices). Xiph Vorbis I specification, RFC 3533 (Ogg). Sabine, Eyring (rooms). Baldan et al. 2015 (engines). Bello et al. 2005 (onsets). McLeod and Wyvill 2005 (pitch). ITU-R BS.1770-4 (loudness). QOA format specification 2023. Kellet's pink noise filter.
