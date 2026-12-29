### Added
- `cast.adopt_lods`: takes a figure in up to three levels of detail out of a file, all on one skeleton. `bones character adopt`, `sheet`, `film` and `check` take every level a file has.
- `bones character keep FILE.glb`: a figure from a file, or a person, with levels, pictures and moves as one `.cast` file. A game loads it with `store.load` and `cast.from_store`, or opens its bytes with `cast.open`.
- `bones character export NAME --lods`: all three levels of a person in one `.glb`.
- `cast.Actor.both`: something long in both hands, for every person and every figure from a file. `Actor.lead` takes it along a path while a move lasts.
- `cast.Actor.moves`: every move that is to be seen just now, how far it is, and how much of it shows.
- A move in three parts: `loop FROM TO` in the head of a recipe. It begins, goes round between the two keys as long as it is played, and ends by itself on `Actor.stop`: sit down, sit, stand up. A second `stop` breaks off.
- `gaze off` in the head of a recipe: head and eyes belong to the move while it plays, and `Actor.look` waits.
- `bones character film WHO --move moves.txt:NAME`: films recipes of your own. `--stop SECONDS` ends the move there, so that the last part of a `loop` is seen.
- `bones character`: several files with commas, as in `sheet a.glb,b.glb`.
- `face female=0..1`: how far a natural face has a woman's form. `face taper`, `arch` and `throat`: a face that narrows to the chin, brows that rise, a slim neck, for everybody in `look real`.

### Changed
- `look real` with `sex=female` has a woman's face: full cheeks, a short round chin, open eyes, a short nose, a slimmer neck, a round hairline. Until now it was nearly a man's. Girls grow into it. `face female=0` keeps the old one. People without `sex=female`, and those in flat planes or painted, stay as they were.
- `hair crop` on such a woman is parted at the side, fuller and a little longer; behind it follows the skull down to the neck, with the ears free. Numbers in the recipe win.
- Necklines and collars lie close to a slim throat.

### Fixed
- `cast.adopt`: a file whose finger joints are called `fingers` or `curl`, as Bones writes them, comes back with all fingers. The middle one stayed straight.
- `cast.adopt`: the brows of a figure that Bones wrote no longer swing like a tail.
- `cast.adopt`: the skirt and the cloak of a figure that Bones wrote come back on the joints they left with. A ranger had 197 joints instead of 141, over the limit, and its cloak swung like a tail.
- A person who bends, crouches or sits down leans back as far as the lap needs, and keeps the forearms above a skirt that lies on the knees. Belly and thighs went into each other there, and with them whatever was worn between: a shirt came 23 mm through a vest in `pick_up`, trousers 43 mm in `stand_up`. Such moves look a little more upright now, most of all on heavy people.
- `bones character check`: works on a figure from a file, where it crashed, and says what it cannot know of one.
- `bones character sheet --view top` and `behind`: show a person from above and from behind. Both showed the front.
- `anim.describe`: a word that belongs to another part of the body says to which.
- Painted people: an open mouth is dark inside. Skin filled it.
- `Anim.mirrored` and `Anim.retargeted` keep what a move says about standing still.
- `bones character check --move`: a name that no move has is a fault. It said "no faults".
