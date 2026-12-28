# video

Films from files: over the whole screen, on things in the world, in the interface. So far in browsers; natively every video says that it does not play, and the game goes on.

```blood
k.roll("intro.mp4")                                                                  // in `init`: the opening film; later: a cutscene. Any key, tap or button skips it
let tv = k.screen("news.mp4", kit.Screen { at: math.Vec3.new(0.0, 1.2, -3.0) })      // once: a television, with its sound
if k.clip("jump.webm") is .Some(i) { k.ui.picture(i, 320.0, 180.0) }                 // every frame: a clip in a page
```
In a scene a television is one line of an entity: `video file=news.mp4 wide=1.6`. The files lie in the game's `assets`.

**Which file**: an `.mp4` with H.264 and AAC plays in every browser. `ffmpeg -i in.mov -c:v libx264 -pix_fmt yuv420p -c:a aac -movflags +faststart out.mp4` makes one. `.webm` (VP9 or AV1) is smaller; Safari plays AV1 only on newer devices.

| Layer | What it has |
| --- | --- |
| `kit` | `roll`, `roll_with` (subtitles `.srt` or `.vtt`, `wait`, `skip`, `gain`), `rolling`, `rolled`, `skip_roll`; `screen`, `video_mesh` for a surface of your own; `clip`, `video_image`; `k.videos[n].video` for the rest |
| `video` | `Video.open`, `play`, `pause`, `seek`, `set_speed`, `set_ears`, `close`; `state`, `at`, `length`, `ended`, `problem`; `picture`, a texture |
| `gfx` | `Frame.print` turns a picture into a map for the lit world, with smaller sizes for the distance |
| `mixer` | `Mixer.reach` says how loud a place is in each ear; the browser plays the sound itself |
| `rhi` | `video_open`, `video_do`, `video_facts`, `video_show`, `video_why` |

- **A film never stops a game.** One that is missing, damaged or refused is left out, and the log says why. A damaged one plays as far as it goes and keeps its last picture.
- **A film is picture, not rule.** Ask `rolled()` or `ended` for a menu or a scene, never for what `tick` decides. In tools and films (`Kit.at_once`) the picture follows the game's own seconds: the same moment is the same picture, without sound.
- **While a film is over the screen no tick runs**; the world is built behind it. It begins when it can be seen, not behind the loading picture.
- **Before the first touch** browsers let nothing sound. A film then runs muted until somebody touches or presses something, and that first touch does not skip it; with `wait: true` it stands still under a sign to touch.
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
- Times are seconds from the beginning of the film, in `double`. A way that does not know the length says 0.
- What cannot be played says why with `film_why` and gives `NULL`. A file that nobody can open is looked for under the same name with `.mp4`, `.webm`, `.mov` or `.m4v`: so `intro.webm` beside `intro.mp4` plays where only that one can.

**The sound is the clock.** Natively the game mixes: once a picture it takes the film's next samples from `rhi.Host.video_sound`, gives them to `mixer` and says how many samples lie before them until the loudspeaker. From that film.c knows which moment
is heard now, and shows the picture of that moment. A game that stands still for a second stops the film as well, and nothing drifts apart. Films without sound, and all while nobody hears anything, go by the clock on the wall.

`tools/test-films.sh` tests `film.c` with a film that is made in the test, without a screen or a sound device.

## What was turned down
- **A `Film` object that the game steps and draws itself.** Three calls every frame instead of one line, and each forgotten one is a black screen.
- **A video as a kind of material or as a picture file of a model.** Then nobody could pause it or ask how far it is.
- **Video in `ui` or `gfx`.** Both would carry a decoder's package for every game.
- **WebCodecs in the game's worker.** It gives pictures and nothing else: reading the files (16 kB packed with Mediabunny, 37 kB with mp4box.js, by Mediabunny's own table), sound, its clock and loading would all be ours. Firefox takes its pictures onto a WebGPU texture only by way of a bitmap, as those of a `<video>`.
- **`importExternalTexture`.** It saves a copy, but lives for one frame only, needs another kind of texture in every shader that may show a video, and Firefox has none.
