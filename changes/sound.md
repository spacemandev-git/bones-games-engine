### Added
- `mixer.Play.most`, `within`: no more than so many of one sound at once, or in the last so many seconds; the nearest and loudest are the ones heard.
- `mixer.Recipe.takes`: `takes 4` in an `.sfx` file, or the word "varied" (`k.sound("step", "boot in dust, varied")`), makes four versions of a sound; the same never plays twice in a row.
- `bones sound page DIR`: every `.sfx` file of a folder on one page, to listen to and to mark what you do not like. It needs no net.
- `bones sound alike a,b,c`, `mixer.Clip.alike`, `mixer.pairs_alike`: how much sounds resemble each other; above 0.7 they are easily taken for each other.
- `mixer.Mixer.gaps`: how often the loudspeakers ran dry, to measure on a phone. Print it after ten minutes of play.
- `mixer.Mixer.forget`: a long loop made from a recipe gives its memory back after 180 seconds in which nobody played it, and is made again when it is played. `std.f32.INFINITY` keeps them all.

### Faster
- `mixer`: finished sounds and the notes of songs are kept in 16 bit instead of 32: half the memory (60 sounds: 24 MB instead of 48, a song 4.5 to 10 MB instead of 9 to 20).

### Fixed
- `mixer`: instruments with `wide` no longer click at the start of a note.
- `bones sound analyse`: a loop that is louder on one side of its seam than on the other is found.
