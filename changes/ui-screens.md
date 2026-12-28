### Added
- Screens from files say what a player sees while playing: `abilities LIST action=…` is the row of abilities with keys, cool-downs and thumb buttons, `wheel LIST "{name}" action=…` a wheel that is open while a key is held, and `mark over=door` puts a `bar`, a `prompt`, a `marker` or a speech bubble (`says`) over an entity of the scene, over each of a list (`mark foes over="foe_{nr}"`) or over a `math.Vec3` of the game. `g.screens.did("cast")` tells a press only when the ability is ready. Bars hide behind walls. The words: `bones guide abilities`. What a screen does not name stays out of the browser build.
- `given` in such a file holds lists that never change: tools, kinds of things, skills. The game's list of the same name adds what does change, `{kind.icon}` finds the row that begins with a thing's `kind`, and a short list stands in one line: `tools name icon: Axe sword, Key key`. `-` is an empty place.
- `Vec<Option<Item>>` is a bag whose places may be empty, and `ui.put_down` puts a thing onto its like or changes places. `tip="Name" says="more"` is a tooltip of two lines. A tree works out by itself what is `open`, and `x=`, `y=` and `after=` may be left out where the values have these names.
- `tools/bones check` names the line of a screen whose key is not bound with `k.bind` or whose entity is not in the scene. `tools/bones ui look` shows abilities, an open wheel and marks as well.

### Changed
- The ready screen `skills` has no field `open` and no `Skills.look` any more: the tree knows it.

### Fixed
- What tells of a chosen thing (`card things at=chosen`) puts its lines below each other; they stood side by side unless a `column` was around them. A grid whose slots stand in a part of the file's own keeps their size on a phone, and a single column of slots lies down there. `prompt wheel` in a screen shows the key of the action `wheel`.
