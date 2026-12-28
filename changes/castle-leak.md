### Fixed
- Browser builds of games with houses but no castle leave the castle out altogether: 17 kB less of `game.wasm` in `start_third`. Since castles have several plans, five places brought it along without asking.
