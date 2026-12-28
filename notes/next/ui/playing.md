# The parts a player sees while playing, as words of the screen file

Continues [parts.md](parts.md) (the parts as Blood calls) and [built.md](built.md) (screens as text files). How to use them: `tools/bones guide screens`, "While playing".

| Screen of the critic | Before | As calls | As a text file (text + Blood) | |
| --- | --- | --- | --- | --- |
| bar and wheel | 70 | 21 | 8 + 11 = 19 | 27 % |
| marks in the world | 82 | 22 | 6 + 16 = 22 | 27 % |
| bag | 97 | 35 | 19 + 14 = 33 | 34 % |
| skill tree | 62 | 31 | 19 + 9 = 28 | 45 %, **a third missed** |
| together | 311 | 109 | 102 | 33 % |

The tree's six skills with their sentences are eight lines in themselves; the other twenty are the window, the card and the Blood. The files are in `tools/research/ui/screens/`. All blank lines and comments count, as in the critic's table.

| Mark | Measured on 28 December 2026, browser builds with one thread | |
| --- | --- | --- |
| nothing added to a game without a screen file | `start_third` 8612.3 kB before, 8612.5 after: 0.2 kB | met |
| a screen that uses none of the new words | the starter with the ready `bag`: 6139.3 kB before, 6154.7 after: 15.4 kB (6.9 as it is sent) for lists of the file's own, looking up kinds, and what is open | known |
| the new words come only where a file says them | wheel 12.4 kB, abilities 10.0, marks 47.4 | met |
| a slip is named with its line | a key that is not bound, an entity that is not there, a list, a value, an icon, a part in the wrong place: tests in `engine/ui/form_play_tests.blood` and `tools/agent/test/ui.test.mjs` | met |
| in order everywhere | `ui check` on all four: every theme, six sizes, letters of 150 %, right to left, empty lists | met |

Played natively: ability by key, finger and gamepad, and one that still waits stays silent; the wheel by mouse and stick; the prompt near and far; dragging, stacking and the tooltip in the bag; learning by mouse, choosing by keys in the tree. Pictures in `playing/`.

## Known, small
- A mark over an entity stands where the scene file has it. What a script or the physics moves is a place of the game: `over={at}` with a `math.Vec3`.
- Such a mark comes one picture late, for only the level knows where entities are. Without a `kit.Level` that is drawn, only `over={at}` shows anything.
- Prompts of a screen are for one player; for several at one screen there is `k.prompt_at`. Numbers that jump up stay a call, `k.number_at`: they are something that happens, not something that is.
- An ability has no tooltip.
- Not tried: a real phone and a gamepad in the hand. Chromium was tried later: `trial.md`.
