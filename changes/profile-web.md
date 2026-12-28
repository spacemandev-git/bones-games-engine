### Fixed
- `tools/profile-web.mjs`: the first visit stays long enough for a game to write down what it made, so that the second one, which is measured, always finds it. Before, it was chance, and a start came out up to 0.4 s too long.
