### Added
- `kit.Actor.behind`: `hero.look.behind = .Outline` shows a figure as an outline wherever a wall, a roof or a tree stands before it, in the colour `line`; for friends and foes too. The same with WebGPU, with WebGL2 and with the short light of phones. Off unless a game asks.
- `gfx.Batch.outline` and `gfx.Outline`: the same for figures that a game draws without the kit.
- `bones look` and `bones playtest` name what a camera from above or from the side never shows: people, doors, benches, chests, goals and things to pick up that lie behind something from nearly everywhere one can stand near them, with their place and what hides them. The tag `use` adds any other thing.
- `kit.Level.unseen`: the same list for a test of your own.
- `kit.Kit.reveal(at, radius)`: the roof over somebody and the walls between them and the camera open softly round them, and all shadows stay. For games seen from above: `k.reveal(g.hero.at(k.alpha()), 3.0)` right after `film`. Buildings, models and meshes of the level open, not the ground, nor planted forests, nor houses that can break. A game that never calls it pays nothing.
- `gfx.Batch.open`, `may_open` and `open_wide`: the same for games that draw without the kit.
- Scenes: `behind=outline` in an `npc` block shows that person as an outline behind walls and roofs.
- `start_top` and `start_click`: the hero, foes and the keeper show as outlines behind things, and each has a small house to walk into whose roof opens; a heart that heals lies in one, an ember in the other.
### Fixed
- `kit.Level.hides` and `Level.sees` count the shut door of a house, as they always said.
- `start_top` and `start_click`: no bite and no blow goes through a wall or a shut door.
