# mixer

All sound of a game, made in Blood: synthesised effects, engines and music, placed in a world, mixed, and described in words and pictures for agents that cannot hear.

```blood
let m = mixer.Mixer.new()
let door = m.add_recipe(mixer.Sfx.describe("heavy metal door slam with long echo"))   // or Sfx.preset("coin", seed), Sfx.impact(geo.METAL, geo.WOOD, 0.8, seed), Sfx.footstep(geo.SNOW, 0.5, seed)
let v = m.play_at(door, pos)                                                          // m.play(door, Play { pitch: 0.9, looped: true, at: m.now + 4800, place: .Some(Place { pos, far: 60.0 }) })
m.move_to(v, pos, velocity)                                                           // Doppler; Area.Line for rivers, Area.Box for crowds, cones by Place.dir
let car = m.play_motor(mixer.MotorDesc.muscle(), Play { place: .Some(Place { pos }) })
m.drive(car, mixer.Drive { rpm: 4200.0, throttle: 0.8, load: 0.6, speed: 30.0, slip: 0.1, surface: geo.ASPHALT })
let song = m.play_music(mixer.Player.new(mixer.compose(mixer.SongDesc { mood: .Epic, key: 2, seed: 7 })))
m.intensity(song, 0.9)                                                                // layers and sections follow at bar lines
m.listener = mixer.Listener { pos, forward }
m.zones = [mixer.ReverbZone { pos, half, room: mixer.Room { size, walls: geo.ROCK } }]  // rooms blend by distance
m.occlude { ear, source => if wall_between(ear, source) { 0.8 } else { 0.0 } }        // your ray cast
m.pump(app.dt)                                                                        // once a frame; or m.record("name", seconds) offline
```

- **Buses**: `MASTER > MUSIC, EFFECTS, SPEECH, AMBIENCE` and your own with `bus`; `set_bus`, `mute`, `solo`, `send`, `duck`, `add_fx` (EQ, compressor, limiter, reverb, delay, chorus, distortion). Speech ducks music. A limiter at -1 dB ends the chain. Every change glides; loops crossfade; starts are exact to the sample.
- **Files**: `decode` reads WAV (8 to 32 bit, float, A-law, mu-law, IMA and MS ADPCM, loop points) and QOA; `wav_encode`, `qoa_encode` write. `add_stream` decodes QOA and plain WAV while playing. `credits()` lists where every sound came from.
- **Recipes** are text: `recipe.text()`, `Recipe.parse`. `Sfx.explain(words)` tells how each word was understood. 52 presets in `PRESETS`.
- **For agents**: `analyse(clip).text()` gives LUFS, peaks, bands, pitch, onsets and faults (silence, clipping, clicks); `spectrogram`, `sheet`, `png` draw; `m.text()`, `m.level(voice)`, `m.spectrum(n)`, `m.meter(bus)` show a running mix.
- **Demo**: `MIXER_OFFLINE=dir build/mixer_demo` writes all sounds, sheets and `report.txt` (`MIXER_ONLY=sfx|steps|words|motors|space|music`); `MIXER_FILE=x.wav` describes a file; `MIXER_BENCH=1` prints the table below.

## Numbers
M4, one thread, best of many runs on a busy machine; a 60 Hz frame carries 16.7 ms of sound.

| | per frame |
| --- | --- |
| 64 placed voices, resampled, head model, room reverb | 0.46 ms |
| 64 flat voices | 0.11 ms |
| 8 engines | 0.14 ms |
| full music | 0.09 ms |
| empty mixer | 0.06 ms |

Making a band takes 0.1 to 0.5 s (`Player.prepare` spreads it over frames), an effect 30 ms on average, the crowd 0.6 s: make them while loading. The mixer uses no GPU; the demo draws at 1080p in 2.5 ms opaque, 2.0 ms late, 0.5 ms CPU. Loudness and peak agree with ffmpeg's `ebur128` to 0.1 dB, also for ten files in different encodings.

## Limits
- No OGG Vorbis or MP3: convert to QOA. ADPCM files are decoded whole, not streamed.
- The head model is one formula for everybody; height barely changes the sound. No measured HRTFs.
- Occlusion is one number per voice; sound does not find its way round corners.
- Speech is not synthesised. `Sfx.describe` knows about 150 words and skips the rest.
- Browsers keep silent until the first click or key; after that 60 to 160 ms of delay hide slow frames. All mixing runs on the calling thread.

## Papers
Bristow-Johnson, Audio EQ Cookbook. Zavalishin, The Art of VA Filter Design. Välimäki and Huovilainen 2007 (PolyBLEP). Karplus and Strong 1983. van den Doel and Pai 1998 (modal sound). Fletcher and Rossing, The Physics of Musical Instruments. Roads, Microsound. Peterson and Barney 1952 (vowels). Schroeder 1962, Jot and Chaigne 1991 (reverb). Brown and Duda 1998 (head model). Sabine, Eyring (rooms). Baldan et al. 2015 (engines). Bello et al. 2005 (onsets). McLeod and Wyvill 2005 (pitch). ITU-R BS.1770-4 (loudness). QOA format specification 2023. Kellet's pink noise filter.
