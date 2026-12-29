### Added
- `dungeon`: the word `grand` in a sentence, or the line `grand yes` in a recipe, makes levels with round halls and round towers, courts open to the sky, galleries over high halls with a stair up to them, chapels, colonnades and a great hall as the goal. `tools/bones world many "grand crypt with 14 rooms" --seeds 6` shows six of them. Without the word a level stays what it was, tile for tile.
- `dungeon`: four plans for grand levels: `citadel` (a ring round one great hall), `cloister` (round a court), `nave` (a long hall with rooms on both sides) and `rotunda` (a round hall with a walk about it). Without `plan` the seed picks one.
- `dungeon.Area.round` and `Area.open` say whether a room is round or has no ceiling, `Dungeon.decks` holds the galleries and `Dungeon.blocks` what stands lower than a ceiling, for rules and maps of your own.
- `town`: `castle plan rotunda` in the text of a town, or `building kind=castle plan=rotunda` in a scene, whose block `building` has the field `plan` now: a round great hall in the yard with a throne, tables, a gallery and a way from that into the keep. `Castle.middle` is where the hall stands. Seeds go on choosing among the six older plans, so no castle changes.
### Fixed
- `tools/bones world many`: a hall with something in its middle and piers around it counted as a place nobody gets to with `--body no`. It looks at nine spots of a room now, not five.
### Known limits
- A grand level with a gate to a landscape has no open courts: they are roofed.
- With `breaks=yes` the gallery of a round great hall is left out.
