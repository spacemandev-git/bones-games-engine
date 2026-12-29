# Rules of games in everyday words

Somebody says "each room remembers what I broke". Each file here is one such rule, written down once for four readers: `bones guide "…"` finds it in a
sentence, `bones guide mechanic NAME` prints it with its example, an agent builds from it, and the tests hold it to what it says.

A rule has up to four files, all named after it: `library/mechanics/NAME.txt` (this text), `games/mechanics/NAME.blood` (a whole example with its test, at most
45 lines, rules alone), and, where the engine lacked the core, `engine/rule/NAME.blood` with `NAME_tests.blood`.
All examples are one package: give your constants and functions names of their own (`LOCKED_DOORS`, not `DOORS`), or `tools/blood check games/mechanics` refuses the second one.

```text
# rooms: places that remember
traits  alters lasts
says    $place + remember|remembers + broke|broken|left
not     villager|friend + remembers = somebody's memory of you
does    What was broken in a place is so when somebody comes back.
decide  Do foes come back? The dead stay dead.
build   … `rooms.leave("cellar", g.room)` …
show    Splinters stay where the crate stood.
with    rewind: Keep the room one stands in inside what goes back.
test    Break a crate, leave, come back: that crate is broken and no other.
kinds   side third first
code    rooms
hear    each room remembers what I broke
miss    the villagers remember what I said to them
```

| Field | What it holds |
| --- | --- |
| `says` | One pattern a line. Groups with a plus between them must all stand near each other in one sentence, in any order. In a group a bar parts words that mean the same; two words stand side by side; `$name` is a list of `words.txt`; `=word` that form alone, else endings do not matter (`turning` is `turn`, `died` is not `die`). |
| `not` | The same, for what sounds alike and means something else, with `= what it means`. |
| `does` | One sentence. |
| `decide` | One question a line with the answer we would take, so that nobody has to be asked. Three, seldom four. |
| `build` | How it is made with Bones: what is kept, what happens in a tick, the calls. At most 420 letters: where room is short only its first sentence and the first one with a call are shown, or that one alone, so put a real call into it, not a tuple such as (name, price, when). |
| `show` | What the player sees and hears of it. |
| `with` | `other: what the two ask of each other`. Only what `together.txt` does not say already from the `traits` of both. |
| `traits` | undoes rolls lasts slows counts hides repeats turns shares alters. |
| `hear`, `miss` | Sentences as players say them: the first have to be found, the others must not be. Sentences in which no rule at all may be heard stand in `tools/agent/test/mechanics-ordinary.txt`: add ten with each new rule, with its words in another meaning. |

A "not" is read alike however it is spelled: `cannot`, `can not` and `can't` are one word, so are `do not`, `does not` and `don't`; write one of them. A bare `not` in a pattern means any of them.
Written anew from how a rule works, in our own words and with our own examples; no game is named. A new list of words or a new trait goes into `words.txt` or `together.txt`.
`node --test tools/agent/test/mechanics.test.mjs` reads every entry, tries `hear` and `miss`, and looks up each call; `tools/blood test games/mechanics` runs the examples.
