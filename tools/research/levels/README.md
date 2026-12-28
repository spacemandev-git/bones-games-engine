# A test bench for 2D levels

It asks of what `gen` makes: does it make sense, is it interesting, is it novel, would one play it again? It changes no maker. What it found: [notes/next/worlds/levels.md](../../../notes/next/worlds/levels.md).

```sh
sh tools/research/levels/run.sh        # everything by counting, about four minutes: dump, rivals, counts, sheets
node show.mjs data/crypt.jsonl 7 bones way=1 out=build/show      # one level: the map and a storyboard of six moments
node count.mjs mine=FILE.jsonl out=build/counts                   # any maker's levels in the plain form
node judge/make.mjs DIR && node judge/tasks.mjs DIR                # the kits for blind judges, outside the clone
node judge/sentences.mjs DIR; node judge/score.mjs DIR             # after the judges wrote their answers
node page/serve.mjs                    # the page for people, on the local network only
```

## The second judging
After the maker was mended, the same questions again on fresh seeds, the old maker beside the new one: [notes/next/worlds/levels-2.md](../../../notes/next/worlds/levels-2.md).

```sh
OLD_DUMP=path/to/old/levels_dump sh tools/research/levels/run2.sh   # dump old and new on seeds-2.txt, rivals, counts, sheets, the page's pairs
node judge/make2.mjs DIR && node judge/make2x.mjs DIR && node judge/tasks.mjs DIR     # kits: old against new, a second agent, rot.js; then the first agent
LJ_ROUND=judge2 node judge/sentences.mjs DIR sonnet; LJ_ROUND=judge2 node judge/score.mjs DIR
```
`recipes/` holds the texts of the joined state, `recipes/old/` those round one judged. The dumper for the old ones is built from the commit of round one (`git checkout 0e69ce1e5`, build `levels_dump.main`, come back). `rivals/agent2/` is the second agent's work. `judge/sentences.mjs` keeps an order once written, so a second run no longer shuffles it.

## Parts
| | |
| --- | --- |
| `seeds.txt` | 400 seeds, drawn from a hash before a level was looked at. The first 300 are used. Levels for pictures, judges and the page are taken in this order, never picked |
| `recipes/old/`, `recipes/` | the texts under test: `gen`'s own five and those of the starters `rogue` and `platform`; `old/` as round one judged them, the others as the mended state has them |
| `dump/` | a small Blood program: a text and seeds in, one line of JSON a level out, with rooms, things, what was left out, and the way the engine's own proof took |
| `lib/plain.mjs` | **the plain form** every level has here, whoever made it: letters for cells, a start, a goal, a list of things |
| `lib/draw.mjs` | one plain drawing for all, so that nobody knows a maker by its looks: map, storyboard, sheets |
| `lib/walk.mjs`, `lib/jump.mjs` | the bench's own players, from above and from the side, and what is counted. They agree with the engine's proof on all 2,100 levels of Bones |
| `lib/dress.mjs` | things for makers that give only walls and floor, placed the same way for each |
| `rivals/` | `fetch.sh` gets rot.js (BSD-3), NetHack's level files (NGPL) and SuperTux's levels (GPL-2+ and CC-BY-SA) into `build/`; nothing of theirs is kept. `agent/` holds two generators an agent wrote alone, from `TASK.md`, in under ten minutes |
| `judge/` | kits with pictures under names that say nothing, planted bad levels among them, the tasks, and the scoring |
| `page/` | two levels, play both, which again? Keyboard and touch. Answers go to `page/answers.jsonl` |

## What is counted
From above: can it be won; cells and things nobody reaches; **loops** (lumps of rock of six cells or more with open ground all round); **side ways** (parts on no way from start to goal that does not cross itself), how deep they are and whether anything is in them; along the way that wins, the longest run of steps with no foe, key, gate or chest within four cells, and where on it the foes stand; how far two seeds lie apart (cells open in one only, of those open in either), for every pair, and for each level the one most like it; windows of 7 x 7 cells that come again; how many fields of a fixed grid the levels fill.

From the side, with a hero of the bench's own that has the numbers of the platform starter: can it be won; pits without a way out; coins nobody gets; jumps the level asks for; the longest run of columns in which nothing is asked; how much is asked in each tenth of the way; columns with two heights to go on at; windows of eight columns that come again.

## Limits
- The bench's hero from the side is rougher than the engine's: "can be won" holds for it, "cannot" is weaker than the engine's proof.
- A side way two cells wide counts as part of the way: one could walk in on one lane and out on the other.
- rot.js and NetHack give no things. What stands in their levels is the bench's own doing, the same for each; so the blind rounds compare their **layouts**, dressed alike, with whole levels of Bones and of the agent.
- The SuperTux reader keeps ground, thorns and where foes stand. It loses bonus blocks, coins in blocks, moving platforms and what foes do.
- The page plays every level with one plain set of rules (walk, strike, jump). It is not the starter games.
