### Added
- Videos in browsers and in games for Linux, by `engine/video` and `kit`: `k.roll("intro.mp4")` shows an opening film or a cutscene, with subtitles (`.srt`, `.vtt`) and skipped with any key, tap or button; `k.screen("news.mp4", kit.Screen { … })`, or `video file=news.mp4` in a scene, is a television with its sound; `k.clip("jump.webm")` is a clip for a page of the interface. A film that cannot be played is left out, and the log says why. A game without a video grows by nothing.
- `tools/bones video add film.mov my_game` makes the two files of a video that together play everywhere, and `bones check` says when one is missing. A release holds only the one its system plays.
- Games for Linux bring a small free player for their videos (dav1d and Opus, 0.34 MB packed), and nothing of it when they name none. A checkout from before needs `tools/fetch-native.sh` or `tools/build-player.sh` once.

### Known limits
- On Macs, phones and Windows no video plays natively yet: the game goes on without it and says so in the log.
