### Changed
- `look facet`: all hair and beards are new, carved from a few large masses with an outline of their own on every level. Recipes stay as they are. `drawn as=0.8` keeps the old hair.
- `look facet`: `seed N` and `person:N` deal other people than before, face and hair together, ruled by the age and the sex of the recipe. `drawn as=0.8` gives the people of 0.8.

### Added
- `hair bald`: a bare scalp in every look; a `seed` deals no hair to it. In `look facet` also `hair balding`, a wreath round a bare top, and `hair choppy`, short tufts that lie forward.
- `check` names a key that a `hair` line without a cut does not know, and the cut it means: `hair kind=bald` was passed over in silence.
- `hair … grey=0.4 thin=0.6`: white from the temples on, and hair that recedes until a wreath is left, in `look facet`. Beards and brows grey along.

### Fixed
- `look facet`: hair below the brim of a hat no longer vanishes on heads with a low `crown`.
- A head that lies on the ground rests on its hair and no longer sinks into it.
