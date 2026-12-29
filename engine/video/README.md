# video

Films from files: over the whole screen, on things in the world, in the interface. In browsers, and natively with what the system has: [what plays where](#what-plays-where).

```blood
k.roll("intro.mp4")                                                                  // in `init`: the opening film; later: a cutscene. Any key, tap or button skips it
let tv = k.screen("news.mp4", kit.Screen { at: math.Vec3.new(0.0, 1.2, -3.0) })      // once: a television, with its sound
if k.clip("jump.webm") is .Some(i) { k.ui.picture(i, 320.0, 180.0) }                 // every frame: a clip in a page
```
In a scene a television is one line of an entity: `video file=news.mp4 wide=1.6`. The files lie in the game's `assets`.

**Which file**: any film you have, made fit with one command. The game names `intro.mp4`; which file is taken where is Bones' business.
```sh
tools/bones video add film.mov my_game --name intro    # games/my_game/assets/intro.mp4 and intro.webm; ffmpeg does the work
tools/bones video check my_game                        # which films do not play somewhere, and what to do; `bones check my_game` says it too
```
The `.mp4` holds H.264 and AAC, for browsers, Macs, phones and Windows; the `.webm` AV1 and Opus, for Linux and for browsers without H.264.
A film of a phone may be turned: it stands upright. H.265 (HEVC), which many phones write, plays in few places: `video add` converts it.

## What plays where
| | `.mp4`: H.264, AAC | `.webm`: AV1, VP8, VP9 | See-through parts | Tried |
| --- | --- | --- | --- | --- |
| Browsers | yes | yes | `.webm`, not in Safari | see the [guide](../../docs/GUIDES.md#videos) |
| Linux, with the small player that comes along | where GStreamer is installed | AV1 with Opus; VP8, VP9 with GStreamer | no | x86-64; arm64 only the pictures |
| Windows, with Media Foundation | yes | where Microsoft's VP9 extension is, as on most PCs | no: they are black | on one PC, Windows 10 |
| macOS, iPhone, iPad, with AVFoundation | yes, and H.265 | no | `.mov` with HEVC and alpha | macOS 26.2 on an M4; iPhone only in the simulator, iOS 26.5 |
| Android 9 and newer, with MediaCodec | yes; H.265 with 8 bits | yes | no | only in the emulator, Android 16 |

- **Windows N and KN** have no Media Foundation: their owner adds the "Media Feature Pack" in the settings, under optional features. Without it the game goes on without films and says so in the log.
- A release for one system holds only the file of the pair that plays there; the page holds both, and a player fetches one.
- On Linux the game brings the decoder ([below](#linux)); elsewhere the player's system decodes, and whoever ships the game brings none.

| Layer | What it has |
| --- | --- |
| `kit` | `roll`, `roll_with` (subtitles `.srt` or `.vtt`, `wait`, `skip`, `gain`), `rolling`, `rolled`, `skip_roll`; `screen`, `video_mesh` for a surface of your own; `clip`, `video_image`; `k.videos[n].video` for the rest |
| `video` | `Video.open`, `play`, `pause`, `seek`, `set_speed`, `set_ears`, `close`; `state`, `at`, `length`, `ended`, `problem`; `picture`, a texture |
| `gfx` | `Frame.print` turns a picture into a map for the lit world, with smaller sizes for the distance |
| `mixer` | `Mixer.reach` says how loud a place is in each ear; the browser plays the sound itself. Natively `Mixer.guests` and `Mixer.join` put it on a bus of the game: `EFFECTS` for a screen in the world, a bus of its own, heard alone, for a film over the screen |
| `rhi` | `video_open`, `video_do`, `video_facts`, `video_show`, `video_why`, `video_sound` |

- **A film never stops a game.** One that is missing, damaged or refused is left out, and the log says why. A damaged one plays as far as it goes and keeps its last picture.
- **A film is picture, not rule.** Ask `rolled()` or `ended` for a menu or a scene, never for what `tick` decides. In tools and films (`Kit.at_once`) the picture follows the game's own seconds: the same moment is the same picture, without sound.
- **While a film is over the screen no tick runs**; the world is built behind it. It begins when it can be seen, not behind the loading picture.
- **Before the first touch** browsers let nothing sound. A film then runs muted until somebody touches or presses something, and that first touch does not skip it; with `wait: true` it stands still under a sign to touch.
  Where a browser lets not even a silent film begin (Safari with "Never Auto-Play", some phones that save their battery) every film waits for the touch in that way.
- **Many screens of one file** show one video, read once. Its sound comes from the nearest.
- A game that names no video file carries nothing of all this. One that does fetches `video.js`, 4 kB packed.

## Natively: the two halves
[film.h](../rhi/native/film.h) in `rhi` is the border between whoever decodes and everything else.

| Half | What it does |
| --- | --- |
| `film.c`, the same everywhere | a thread for each film, 4 pictures and half a second of sound in store, the clock, the ears, loops without a gap, jumps, speed at the same pitch, exact pictures for tools, the way onto the card: YUV becomes RGB in a shader, with the film's own colours and range, upright and without the decoder's rim |
| a `FilmWay`, one for each system | opens a file, gives the next picture and the next piece of sound, jumps, closes. Five functions |

**A new way** is such a table and a line in `ways` of `film.c`. They are asked in turn; the first that opens the file plays it.
- All five functions run on the film's thread, one after another: no locks, and each may take its time. No other half ever calls them from the game's thread.
- `picture` hands over **one** picture with `film_picture`, in the order of showing; `sound` any piece up to a second with `film_sound`. film.c asks for whichever it needs sooner, so a way reads the two apart: what it finds of the other
  meanwhile it keeps. Both answer `FILM_MORE`, `FILM_END` or `FILM_BAD`.
- Everything handed over is copied before the call returns. Pictures: NV12, I420, both with 10 bits, BGRA, RGBA, each with a see-through plane if there is one. Sound: floats, any rate, mono, stereo or 5.1. Colours the file does not name are guessed by its height.
- `jump(at)` goes to a picture from which decoding can begin, at or before `at`. film.c leaves out what is too early, and calls `jump(0)` for the next round of a loop.
- Systems get the edit list of an `.mp4` wrong, which nearly every film from ffmpeg has: Media Foundation gives its pictures 133 ms and its sound 43 ms too late. [film_due.h](../rhi/native/film_due.h) reads from the file when the first sample is due, and the way takes the difference from all times.
- Sound often begins **before** 0, by a block of AAC. A time below 0 is no fault and no end.
- Times are seconds from the beginning of the film, in `double`. A way that does not know the length says 0.
- What cannot be played says why with `film_why` and gives `NULL`. A file that nobody can open is looked for under the same name with `.mp4`, `.webm`, `.mov` or `.m4v`: so `intro.webm` beside `intro.mp4` plays where only that one can.

### Linux
Systems there have no player that is on every machine, so a packed game that names a video brings its own: [webm.c](../rhi/native/webm.c) reads the file, dav1d (VideoLAN) decodes AV1 and Xiph's decoder Opus. `tools/build-player.sh` builds the two from
pinned sources, `tools/fetch-native.sh` calls it. They add 0.67 MB to the program, 0.34 MB packed; a game without a video, and other systems, get nothing of them.
1. `intro.webm`, also when the game says `intro.mp4`.
2. Without one: GStreamer, if the player's machine has it, for whatever it can decode ([gstreamer.c](../rhi/native/gstreamer.c)).
3. Otherwise the film is left out, and the log says why and what makes the file. A television stays dark, and the game goes on.

It plays 8 bits a colour, 4:2:0, up to 8192 pixels a side, with film grain; sound in mono, stereo or 5.1. One thread for each film.
**Opus and not Vorbis** for the sound: its decoder is 65 kB packed, a small one for Vorbis would be 20, but nearly every AV1 `.webm` has Opus, every ffmpeg writes it well, it sounds better at the same size, and its decoder is tested against damaged files all the time.

Patents: the Alliance for Open Media gives AV1 away without fees, but a patent pool, [Sisvel](https://www.sisvel.com/licensing-programmes/audio-and-video-coding-decoding/video-coding-platform-av1/), claims fees for it from whoever sells devices or products that play it; this is no legal advice.

`tools/test-webm.sh` tests the reader with a film of `games/video_demo`: every picture against known sums, jumps, and damaged files.

**The sound is the clock.** Natively the game mixes: once a picture it takes the film's next samples from `rhi.Host.video_sound`, gives them to `mixer` and says how many samples lie before them until the loudspeaker. From that film.c knows which moment
is heard now, and shows the picture of that moment. A game that stands still for a second stops the film as well, and nothing drifts apart. Films without sound, and all while nobody hears anything, go by the clock on the wall.

| Way | File | Tried |
| --- | --- | --- |
| Media Foundation | `film_windows.c` | on Windows 10: all below |
| AVFoundation | `film_apple.m` | on macOS 26.2: all below. In the simulator of an iPhone: it plays, over the screen, in the world and in a page |
| MediaCodec | `film_android.c` | in the emulator of Android 16, without a loudspeaker: it plays in all three places, also after a while in the background |
| dav1d and Opus | `webm.c` | on Linux, without a window and without a loudspeaker: all below |
| GStreamer | `gstreamer.c` | the same, with version 1.28 |

**On Windows 10** (RTX 5080, Ryzen 7 5800X, other work beside it), a film of 1920x1080 with 30 pictures a second:

| | |
| --- | --- |
| From `roll` to the first picture | 68 to 95 ms |
| The game's own thread, in a frame | 0.3 to 0.6 ms on average. 0.7 ms with the larger half of a picture, 0.5 ms with the rest, 1.2 ms where both fall into one frame |
| Decoding, on the film's thread | 2.4 ms a picture |
| Sound and picture | 0 to 10 ms apart, by SDL's record of what the loudspeaker gets; what the loudspeaker adds is taken from what the system says |
| 100 films one after the other | `.mp4`: memory and handles as after the first ten. `.webm`: two handles a film stay behind in Windows |
| The program | 38 kB larger, whether a game has a film or not |

**On a Mac** (mini, M4, macOS 26.2, other work beside it):

| | |
| --- | --- |
| Opening, until the first picture is decoded | 85 to 310 ms, the first film of a program the longest |
| Decoding, on the film's thread | 90 pictures of 1920x1080 with their sound in 0.03 to 0.07 s |
| Sound and picture | 19 ms before to 12 ms after each other at 30 beeps, by the times at which SDL took the sound and the picture was drawn; what lies in the sound device is taken off |
| 40 films one after the other | 525 to 532 MB from the first to the last, threads and files as before. In the simulator of an iPhone 42 to 44 MB, in the emulator of Android 104 |
| Colours | nine films, tagged and not, both ranges, 8 and 10 bits: at most 5 of 255 from ffmpeg's, by the means of 14 strips |

**On Android** the sound of an `.mp4` comes 11 ms late, half a block of AAC, by the decoder that all Androids bring; Opus 6 ms. Android gives back what lies between a game and its media service only now and then: up to 200 open files more after 100 films, and
fewer again later (300 films tried).

**On Linux** (Core Ultra 9 285K, much other work beside it). No graphics card and no loudspeaker took part, both had stand-ins; decoding was timed on one of the small cores:

| | |
| --- | --- |
| From opening to the first picture | 40 ms on average over 50 films, 155 at worst; by GStreamer 0.4 to 0.5 s, and up to 2.4 s with a version before 1.18 |
| The game's own thread, in a frame | 0.03 ms for two films, without what the card's driver does |
| Decoding 1920x1080, on the film's thread | 5.6 ms a picture for a film from `bones video add` (17 % of such a core at 30 pictures a second), 7 ms at 8 Mbit a second, 10 ms for noise at 15 |
| Sound and picture | three runs of ten minutes, one of them a single film, with a pause, a jump, a stutter of 0.4 s and twice the speed: at 1800 beeps 8 to 17 ms apart on average, 37 at worst, and no more at the end than at the beginning. Only the first sound of a film comes 43 to 59 ms after its first picture, for the queue of the loudspeaker fills first. With compilers at work beside it 5 of 1240 beeps were up to two pictures of the film (67 ms) apart |
| 50 films one after the other | 13.8 MB after ten, 14.0 after fifty; no thread, file or texture stays behind |
| Damaged files | 900 with the address sanitizer and 67,000 runs of a fuzzer: no crash |
| Exact pictures | 840 pictures of three films, the same bytes as from ffmpeg |

**To try it on another system:** `sh tools/test-films.sh` tests `film.c` with a film made in the test, and then, on macOS and Windows, what the system makes of twenty files, turned, silent, odd and damaged; on Linux `tools/test-webm.sh` does that. `tools/test-films.sh android` does it on the phone or emulator
that is connected. `tools/film-look.sh FILE` tells of one, with `--android` before the file there.
Then see and hear `games/video_demo`; `WHEN="60P 120P 180J 240F 300G"` presses its keys in those frames: stop, on, jump, twice as fast, as it was. The bar on top of its films counts sixtieths of a second, and a beep comes with each full one.

## Not tried on a real machine
Whoever has one of these can tell us more than another test here. `games/video_demo` is made for it.
- **A real iPhone, iPad or Android phone.** Simulator and emulator decode by other means than a phone: how a chip of Qualcomm, MediaTek or Samsung lays out its pictures, what the battery says, and whether sound and picture agree on their loudspeakers, nobody knows.
- **A Mac with an Intel chip**, another macOS than 26.2, and headphones by Bluetooth on any system.
- **Linux with a window and a loudspeaker.** Every picture of a game with a film was drawn without a window and in software, and runs without a window have no sound. So nobody has seen it on a card by AMD, Intel or NVIDIA, or heard it through PipeWire, PulseAudio or ALSA.
- **Linux on a slow machine**: a Steam Deck, a laptop of 2015. From the numbers above we expect about 37 % of a core that is 2.2 times slower; that is reckoned, not measured.
- **Linux on arm64**: on one machine the player builds and its pictures are right. Its sound, film grain and damaged files were not tried, nor a packed game.
- **Another Linux than ours.** The packed game was unpacked and run on the machine that made it. That it needs no more than glibc 2.31 is checked by the names in it, not on an old system.
- **GStreamer** in other versions, and with the decoders of a graphics card, which we leave aside on purpose.
- **Large files.** The longest film had ten and a half minutes, but only 12 MB. A file of a gigabyte nobody has played.
- **Windows** 11, N and KN, and cards by AMD and Intel; one PC with Windows 10 was tried.
- **The pair in browsers.** Chromium 148 and Firefox 150 on Linux play both `.webm` files of `video_demo`, and with a broken `.mp4` the game in Chromium goes over to the `.webm`. In Firefox the game itself did not start without a window, for want of WebGL there. Edge and Safari have not seen the pair.
- **`bones video add`** with another ffmpeg than one with libx264 and SVT-AV1, on Linux. Fedora's `ffmpeg-free` brings another encoder for H.264, and for that the call is written but has not run.

## What was turned down
- **A `Film` object that the game steps and draws itself.** Three calls every frame instead of one line, and each forgotten one is a black screen.
- **A video as a kind of material or as a picture file of a model.** Then nobody could pause it or ask how far it is.
- **Video in `ui` or `gfx`.** Both would carry a decoder's package for every game.
- **WebCodecs in the game's worker.** It gives pictures and nothing else: reading the files (16 kB packed with Mediabunny, 37 kB with mp4box.js, by Mediabunny's own table), sound, its clock and loading would all be ours. Firefox takes its pictures onto a WebGPU texture only by way of a bitmap, as those of a `<video>`.
- **`importExternalTexture`.** It saves a copy, but lives for one frame only, needs another kind of texture in every shader that may show a video, and Firefox has none.
