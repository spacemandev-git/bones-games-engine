### Added
- People change what they wear and hold while the game runs: `hero.equip(mut g.k, "steel helmet")`, `unequip`, `wear` for a whole outfit from one line of text that is saved and sent like any other, `ready` to make things ahead. The things are lines of `assets/gear.txt`: a name, facts for your rules, and what it looks like: words of a character's recipe, or a model of your own. Slots, two-handed things, and what does not go together are seen to. Guide: `bones guide equipment`.
- A ready screen `wardrobe`: `bones ui add my_game wardrobe` puts a window with slots and bag beside the hero into a game, with a list of things and saving.
- Armour that was made round one body is fitted to slim and stout people when its file says how wide that body was (`body=` in the note `gear`).
- `npc wears="head=steel helmet; main hand=iron sword"` in a scene, and `gear name="steel helmet"` for a thing that lies about, with `pickup` to be taken.
- `window "…" side=left` or `side=right` in a screen's file: the window stands at the edge and the game beside it stays clear.
- Models that people wear are made ready when a game is built, so a change costs no more than a few pictures: a cuirass of 7.7 MB travels as 2.6 MB.

### Changed
- `bones ui add` brings the other files a ready screen needs, and makes the hero a character that can change clothes where the screen asks for it.
- A game that uses none of this grows by 1.3 kB packed, also one that takes mods: a mod brings new pieces to a game that has equipment, and none to one that has not; the log says so. A game that wants them all the same is built with `BONES_WITH="gear crafted" tools/build-web.sh my_game`.
- `Kit.unlearn`, which a game calls when its mods have changed, also reads the list of things to wear again, and makes those from files anew. Where a mod brings another model for a thing, the browser no longer takes the one made ready with the game.
