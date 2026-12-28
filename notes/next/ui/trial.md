# Strangers make a shop and a fight, 28 December 2026

Eight sessions, then two more as the proof on the joined state: [the last part](#the-proof-on-the-joined-state) says how it ended.

Two small models got two orders in plain words, each in a fresh copy of the repository, with `AGENTS.md` and what it leads to and nothing else (our notes on the interface, the critic's games and the change files were taken out). At most 25 calls each, eight sessions in all, `claude -p`, no web, no helpers. The orders:

- **shop**: "a shop where I buy three potions with coins and see them in my bag"
- **fight**: "four abilities with cool-downs, a tool wheel on Q and health bars over the enemies"

(An older trial, of the ways to write a screen, is in the folder `trial/`.)

## Raw rows

Lines are without blank ones and comments: Blood with the starter's own and the tests, then the text files. "Refused" are calls that the trial's own permission rules turned down; from `1-shop-sonnet` on they do not count among the 25. Every session was stopped at 25 calls; none said by itself that it was done.

| session | as it was left | calls (refused) | minutes | Blood + text | guide found at call | faults told by `check` |
| --- | --- | --- | --- | --- | --- | --- |
| 1 fight Haiku | does not compile, one error left | 25 (1 of them) | 3.1 | 282 + 0 | never the words of play | 2 |
| 1 fight Sonnet | compiles, one fault in the screen file | 25 (3 of them) | 4.1 | 364 + 20 | 2 | 5 |
| 1 shop Haiku | **runs**: buys, shows it in the bag, 5 tests; it moved the call itself | 25 | 9.8 | 214 + 44 | 3 | 16 |
| 1 shop Sonnet | compiles, no fault told, **but both windows stay unseen (our fault, below)** | 25 (2) | 2.2 | 163 + 40 | 1 | 0 |
| 2 fight Haiku | compiles, 4 tests; one word refused in the screen file, which is accepted now: **runs as written** | 25 (2) | 4.2 | 244 + 22 | 4 | 2 |
| 2 fight Sonnet | **runs**: three waves, all that was asked, 5 tests | 25 (2) | 6.8 | 436 + 32 | 2 | 2 |
| 3 fight Haiku | compiles, plays, 1 of its 3 tests wrong in itself; **abilities and wheel unseen (our fault)**; with the call moved: runs | 25 (1) | 3.2 | 249 + 16 | 6 | 1 |
| 3 shop Haiku | compiles, no fault told, 4 tests; **both windows unseen (our fault)**; with the call moved: runs | 25 (0) | 4.0 | 189 + 45 | 3 | 0 |

Rounds: 1 before any mending, 2 after the words were made easy to find, 3 after the ready screen `abilities`. The machine was full most of the time, so the minutes are only a hint.

## The fault that mattered

`bones ui add` put the call of a screen at the end of `frame`, after `g.k.show()`, where the picture is finished. In 29 of the 30 forms of our starters a window then opens, stops the round and is never seen; only marks over things appear, one picture later. `check`, the tests and the playtest were silent, and so were our own: the test asked only that the call stands after `drawing()`. It hit three of the four sessions that used `ui add`; the fourth moved the line without a word. Now:

- the call goes right before what finishes the picture, tested in every kind of game;
- the engine names what is drawn too late: "`window head` is drawn after the picture was finished, so nobody sees it: call it before `k.show()`".

The three games were taken as the strangers left them and only the call moved: Haiku's shop and fight were then looked at and work. The two sessions of the proof tried it afterwards.

## What they guessed

| guessed | now |
| --- | --- |
| `column top-left gap=6` as the outermost box (Sonnet) | accepted |
| `text small "words"` (Haiku) | accepted, also `heading`, `title`, `number` |
| `sets=chosen` with the tool's name in place of its number (Sonnet) | the wheel finds the part by its name too |
| icon `snow` (Sonnet) | `check` names it, with its line and the icons that exist |
| `.normalize()` of a direction (Sonnet) | `check` writes `.normalize_or_zero()`; before it pointed to a call for images |
| `[for x in xs { f(x) }]` (Haiku, twice) | `check` writes `[f(x) for x in xs]` |
| a closure in the head of an `if`; `catch {}`; moving a parameter that is only read; using a moved value | Blood's own messages were enough: one call each |

## What else was mended

- `new --idea` said "Not understood: abilities, wheel" and, for the shop, "no word of the idea names a ready technique": it names the ready screens now. The plan recommended `u.slot` and `u.dialog`, `api --find` said "Not there yet: a cool-down": both lead to the text files.
- Haiku spent ten calls of round 2 looking for a game that uses the words. The ready screen `abilities` answers that: four abilities, a wheel on Q, bars over foes, their keys bound. In round 3 it was in the game at call 7, and nothing was guessed.
- The playtest called the wheel's key dead, since an open wheel said nothing of itself. It does now.

## In a real browser

The four screens were played in Chromium with real keys, mouse and touch, without an error on any page: WebGPU 1280x720 (keys and mouse), WebGL2 1280x720 (keys and mouse) and WebGL2 as a phone, 844x390 (touch): casting and waiting, the wheel by Q and by holding a finger, prompt, marks, learning in the tree, stacking and moving in the bag. One fault: over an empty place of a part of the file's own stood a blank tip; mended and looked at again.

## Not known

- Whether a model finishes and says so: neither 25 calls (eight sessions) nor 35 (two) were enough for one to end by itself.
- `mark over={at}` needs a 3D camera; in a flat game the ready screen shows abilities and wheel, no bars.

## The proof on the joined state

Two new strangers, both Haiku, one after the other, on `join/0.9-untested` 66676f1d1 with the same orders, 35 calls in place of 25, `BONES_SLOTS=3`. Their games were judged as they were left, nothing in them was touched.

| session | runs | seen in a picture | done by itself | calls (refused) | minutes | Blood + text | faults told by `check` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 4 shop Haiku | yes: check clean, 3 tests, playtest passes | shop window; after three clicks the bag with three potions and 10 of 100 coins | no: stopped at 35 while it tried the browser build once more; at call 25 it had seen shop and bag itself | 35 (1) | 4.9 | 173 + 47 | 0 |
| 4 fight Haiku | yes: check clean, 3 tests, all 10 keys and 11 pad buttons work, each foe falls | abilities with their waits, wheel on Q; **bars over hurt foes not seen (our fault, below)** | no: stopped at 35 while it made the foes easier; its own goal "won" is not reached by the playtest (4 of 5 goals) | 35 (1) | 12.9 | 224 + 16 | 0 |

Both used `ui add` at call 5, compiled at the first check and guessed no word. The fight spent calls 17 to 35 on a goal that it had set itself for the playtest: five runs of `go`, the last four of 57 to 144 seconds each.

**The bars.** The foes were boxes, 1.8 m high and lifted by 0.9 m, and the ready screen hangs its bar 2 m over their feet: inside the box. "Walls hide marks" then counted the foe's own body as the wall, and the bar of a hurt foe was never there. `Level.sees` leaves out now what the place itself is inside of; a wall before it still hides it (test in `kit`). The same game, untouched, shows the bar with this. A full bar is hidden on purpose, and the guide says so. This last mend was not tried by a new stranger.
