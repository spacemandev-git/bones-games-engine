### Added
- Films play in native games too, by the same lines as in browsers, with what the system has: Media Foundation on Windows, for `.mp4` with H.264 and AAC, and `.webm` where Windows has its codec; AVFoundation on macOS and iPhone, for `.mp4` and `.mov`; MediaCodec on Android, for `.mp4` and `.webm`. No decoder is bundled but on Linux. Their sound is mixed by the game, and is their clock. The program grows by 38 kB.
- `Mixer.guests` and `Mixer.join`: sound that somebody else decodes joins a bus of the mixer. `Mixer.at_ears` is `reach` without the faders.
- `tools/film-look.sh FILE` tells what a system makes of a film. `WHEN="60P 180J"` presses the keys of `games/video_demo` where nobody can.

### Fixed
- Films in browsers that let nothing play before a touch, such as Safari with "Never Auto-Play": they never began, not even after it. Now they wait for the first touch or key, and then play with their sound.
- A film over the screen stays where `k.videos[n].video.pause()` stopped it; it went on by itself.

### Known limits
- Films on iPhone and Android were tried in the simulator and the emulator only, not on a phone.
- See-through parts of a `.webm` are black on Windows. Windows N and KN need the "Media Feature Pack" for any film.
