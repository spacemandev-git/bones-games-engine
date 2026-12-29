### Changed
- The empty games `third`, `first`, `side`, `top`, `click` and `tiles` begin as a game with a choice: points are carried home, a full load counts by its square, and a shade hunts the faster the more one carries. Three hearts, three waves, a kept best. Before, all of them were "gather five points in ninety seconds", won in about twelve seconds by walking.
- The empty games `race`, `boat` and `flight` give time only at gates and less of it each lap; a chain of gates gives more; the best is kept.
- With `CALM=1` in the environment nothing catches the hero of these games: so the playtester, which walks straight on, can reach the goal.
- The pages of `third`, `first`, `side`, `top`, `tiles` and `race` show a pursuer with an answer (`k.hit`, a sound, hearts) in place of a silent loss of seconds.
- Games that exist already stay as they are.

### Added
- `bones guide play`: seven rules of play before a game counts as done (a goal in the first ten seconds, somebody against the player, a choice, a rise, an answer to every press, chance, a reason to play again), with the call for each. Every page of a kind of game names them in one line.
- `bones playtest` names what makes a game dull, after a pass and never as a fault: who stands still is never in danger, only the clock can be lost to, the first try wins at once, half a minute without anything heard, a key without any answer, one sound for everything, no number kept, no chance. Of a game of moves, one without a figure, it asks no pursuer, no longer round and no chance.
- Pages for agents are shorter: `bones guide third` (also `first`, `side`, `top`, `tiles`) shows of the empty game what one changes first, and names the rest by its line; the answer of `bones new --empty --idea` says the rules of an idea once, not twice.
