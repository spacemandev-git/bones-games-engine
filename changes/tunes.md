### Added
- `mixer.Song.parse`: a tune as a text that you write, read and change. Voices, key, tempo, chords, notes in letters, parts that repeat, loud and soft. Every mistake is told with its line and what would be right. It plays, changes and takes stingers like a composed song.
- `library/tunes`: six tunes for different games, found with `bones assets search "boss music"`.
- `k.tune("harbour", text)` and `k.layer("danger", true)` in `kit`: play a tune, and turn the voices `with danger` on and those `without danger` off from the next bar.
- `bones sound render FILE.tune`: what is in it, notes outside the key, clashes, clicks, how much repeats, the loudness of every voice, and the memory it takes.
- `bones sound level FILE.tune`: measures a tune and writes the level that brings it to the loudness of the others, by the measure that sounds are held to. Of sounds it names those far louder or softer than the rest.
- `bones sound page DIR` shows and plays tunes beside sounds, at rest and with all their layers.
