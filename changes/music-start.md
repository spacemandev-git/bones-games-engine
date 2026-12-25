### Changed
- `mixer.Mixer.play_music` no longer renders a song's instruments before it returns. `pump` does it a little in every frame, and the song begins with its first bar when they are ready. Nothing to do; `render`, tests and films play it at once, as before.

### Faster
- A game with music shows its first picture sooner: `show_players` computed all notes of its song in its first frame, 85 ms on an M4.
