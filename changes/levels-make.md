### Changed
- `gen`: a seed gives another level than in 0.8, also with an old text: rooms get the size the text wants, places on finished land lie far apart with one unbroken road, no piece from the side comes twice running, and ground that nobody can reach becomes the rock, wood or sea beside it. A game that keeps seeds in saves should count those of 0.8 as gone.
- `gen`: `apart=` also keeps away from things of the same name that an earlier line has placed.
- The starters `rogue` and `platform` have new levels: floors with a great hall, two ways round or a short cut, a chest at every dead end; stages that climb, crest or dip, each with a sight drawn by hand, high and low ways and hills over passages. So have the texts `crypt`, `cave`, `isle`, `farm` and `ridge` of `bones level new`.

### Added
- `gen`: `via=hall` on a `way` or `loop` for the rooms that are always on it; `place … each in=ROLE` for one thing in every such room; `height 0.1,0.9,0.4` for the line of the ground from the side; `roof` for hills over passages and cliffs that hang down; room shapes `cross` and `ring`.
- `bones level check` and `bones level many` say in plain words what is dull, in how many levels, at which line and what to write instead: no foe on the way, end rooms with nothing in them, long stretches of nothing, a piece again and again, one plan for all seeds, seeds nearly alike. In code: `gen.Spread.dull`.
- `gen.Level.tour`: the cells that whoever wins a level walks through, keys and gates in order. `gen.Level.way`, `gen.Level.loops`.

### Fixed
- The starter `platform` no longer paints the dark wall of a cave into the open sky below a cliff.
