### Added
- `net`: shots judged by what the shooter saw. `Server.hull` says what can be hit; `Server.shot`, `fly` (what flies) and `ball` (blows and blasts) ask where it stood on the shooter's screen, at most `ServerDesc.recall` ticks ago. Clients of this version need no new line for it, and older ones are judged by their newest snapshot. `Client.drawn` tells from which picture a shell sets out.
- `net`: what only some players may know. `Field.to` gives a number to the owner, the group or the holders of a key (`Server.keys`); `Place.key` and `Server.hide` do the same for whole things. Everybody else gets the same packets as if it were not there.
- `net`: `Place.turn`, for boxes that turn.
- `start_world`: F throws an apple, and whoever it meets on your screen catches it. How many somebody has in the pocket only they are told. Its `VERSION` is 5.
- `net_bench` takes a number of shots a tick, and two hidden numbers.

### Known limits
- A room with rollback cannot hide anything: every machine there knows the whole state.
- Across a border between zones `Server.hide`, `Place.key`, `Place.group`, `Place.turn` and heights do not pass; a thing with a key is not shown there at all.
- Whoever has just stepped behind a wall can still be hit by somebody on a slow line.
