# 0.9, part 11: videos on the screen and in the world

Wanted by the user on 28 December 2026: "video playback. ... I think we have pictures already, but I want to be able to play videos on screen as well."

## What is there (seen by the coordinator)
No video at all. Near it: `seq` stages cutscenes from the game's own world and writes films to disk; `engine/vfx/footage.blood` reads Motion-JPEG out of an AVI for a tool; `mixer` decodes long sounds while they play and places them; the browser host draws in a worker where there is WebGPU, and a worker has no `<video>`.

## What a game maker wants
1. **On the screen**: an opening film, a cutscene, a background of the menu, a clip inside a page of the interface: one line of code or one line in a screen's text, with sound, fitted to the screen without stretching, words below (subtitles), and skipped with any key, tap or gamepad button.
2. **In the world**: a television, a cinema, a shop window, a hologram: a video as the picture of any surface, lit as a lamp or not, its sound coming from there, the same video on many screens for the price of one.
3. **Without a background**: a video with a see-through part, for figures and effects.
4. Play, pause, seek, loop without a gap, speed, end as an event; know the length and where it stands.

## Marks, set before the work
- Drop `intro.mp4` or `.webm` into the game's `assets`, one line, and it plays: in Chrome, Edge, Firefox and Safari, on Windows, macOS and Linux, on iPhone and Android. `tools/bones check` says in plain words when a file will not play somewhere, and names the command that mends it.
- 1080p at 30 pictures a second: under 1 ms a picture of the game's thread and under 1 ms of the card on the M4 and the RTX 5080; no picture of the game longer than before while it starts. Two at once are fine.
- Sound and picture never more than 40 ms apart, also after ten minutes, a pause, a hidden tab, a stutter.
- From the call to the first picture under 0.3 s for a file that is there; it can be asked for in advance. Playing begins while the file still loads.
- **A game without video grows by nothing** (the starters are close to their limit); one with video by under 10 kB in browsers.
- A missing, broken or refused video never stops a game: the game goes on, and the reason stands in the log. Where a browser forbids sound before the first touch, it plays muted or waits for the touch, as the maker says.
- Video is picture, not rule: `tick` never depends on it. For pictures in tests (`screenshot --play`, headless) the same moment gives the same picture.
- A small model puts an opening film and a television into a starter in at most 6 calls, without reading engine source.

## The hard question: who decodes
In browsers the browser does it, from a `<video>` on the page or WebCodecs in the worker, straight onto the card (`importExternalTexture` or `copyExternalImageToTexture`; `texImage2D` with WebGL2). Natively there are three ways; measure and compare, do not assume:
- **the system's own decoder**: AVFoundation, Media Foundation, MediaCodec: fast, no licence of ours, but three pieces of glue, and Linux has none that is always there;
- **a small free library** for a free format (AV1 by dav1d, VP9 or VP8 by libvpx; MPEG-1 by a single file): the same everywhere, but size, builds for every system, its licence in our notices;
- **our own decoder in Blood** for a simple free format: no dependency, any size of game and platform, but larger files.
To look at with each: formats and patents (H.264, H.265 and AAC cost licences where one brings the decoder oneself; the system's decoders are licensed already), what a maker has to convert and with what (many have only an .mp4 from their phone), see-through video, bytes, battery on a phone. A library that is to be bundled is put to the user first.

## Pieces
| Branch | What |
| --- | --- |
| `v09/video` | first the form (how it is called, how it sits in `kit`, `ui`, `gfx`, `mixer`) and browsers whole, for that is where most play; then the comparison of the native ways with a trial of each that is in question, and one recommendation; then native |
| later, if it is worth it | phones on real devices, subtitles in all languages, see-through video |

## Rules
- Test films are made by ourselves (`seq` writes films) or are free with their source named; nobody else's film enters the repository.
- `engine/rhi/web/webgl.js` and `host.js` have other makers at work in 0.9 (WebGL2, effects without WebGPU): small changes, in files of its own where possible.
- Nothing is fetched from another address than the game's own unless the maker names it.
