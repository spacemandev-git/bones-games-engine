### Added
- Videos in browsers, by `engine/video` and `kit`: `k.roll("intro.mp4")` shows an opening film or a cutscene, with subtitles (`.srt`, `.vtt`) and skipped with any key, tap or button; `k.screen("news.mp4", kit.Screen { … })`, or `video file=news.mp4` in a scene, is a television with its sound; `k.clip("jump.webm")` is a clip for a page of the interface. A film that cannot be played is left out, and the log says why. A game without a video grows by nothing.

### Known limits
- Natively no video plays yet: the game goes on without it and says so in the log.
