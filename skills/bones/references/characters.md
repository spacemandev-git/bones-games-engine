# Characters

People and other figures come from text recipes: no files to load, one skeleton, and every move of `anim` works on all of them. Look at what is ready before you make one.

| Ready | ranger, explorer, knight, witch, robot, fox, giant, keeper; `baker-7` and other trades with a number are townspeople |
| --- | --- |

**In a scene file**, one line for a person who stands or wanders and says something:
```
entity nina at=2,0,11
  npc who=ranger color=#6a2f4a seed=5 does=stand say="Mind the well."
```
`tools/bones scene blocks` lists every field. Without `who` the seed chooses, so a crowd is a few lines with other seeds.

**The player**, in a `kit` game:
```
let hero = kit.Hero.cast(mut k, mut level.world, "knight", cast.Options { height: 1.75, without: ["sword"] }, math.Vec3.ZERO, 0.0)
```
`cast.Options` also has `colours` (`cast.colours(name)` lists the words), `seed`, and `extra` for more lines of recipe.

**Your own figure.** A picture takes seconds, and nothing is built after an edit:
```sh
tools/bones character new hero --look facet     # games/hero: a figure to walk and turn; its recipe is the text in hero.blood
tools/bones character describe "old smith with a grey beard and a limp|fat ginger cat" --look facet   # recipes from sentences, with a picture
tools/bones character sheet hero                # all sides in one picture
tools/bones character sheet hero --view portrait,nape,hands
tools/bones character check hero                # what comes through clothes, budgets, flicker, weights
tools/bones character film hero --move wave     # a move from start to end
```
A recipe is a line a thing: `look facet`, `hair crop`, `wear tunic color=teal sleeves=1`. Looks: `facet` (flat planes), `painted` (smooth, brushed), `real` (weave, strands of hair); one look for all people of a game.
`tools/bones character list haircuts --look facet` shows what there is, also `wardrobe`, `gear`, `poses`, `moods`, `faces`, `moves`; `character words face` looks a word up; `character text ranger` prints a ready one to go on from.
Build a recipe in your game with `cast.from_text(name, text, options)`. Step by step, with creatures and rigged figures from elsewhere: the checkout's `docs/CHARACTERS.md`; every word: `docs/CHARACTER_WORDS.md`.

Ask of each picture: does the outline say who this is? Do the eyes look somewhere? Is something of the body outside its clothes? Do the feet stand on the ground? Judge walking with `film` or `tools/bones sheet`, never on one picture.

Limits: realistic faces are good at the distance of a conversation, not in a close-up. No figure looks like a certain living person. An animal that walks on four legs is in `anim`. The rest: "What it cannot do" in `docs/CHARACTERS.md`.
