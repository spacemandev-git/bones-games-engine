# 0.9: Bones made much easier for language models

The user, 27 December 2026: "I also want to add another feature into 0.9, which is making it a lot easier for LLMs to be able to use it, whether that is to optimize the skill, maybe break up the skill, however we want to do it."

So the goal is fixed and the way is open. This page says what is known, who does what, and how we will know that it became easier.

## What is known
Whole games from words, made by Claude Code (Opus 5.6) with the engine and in an empty folder without it. One to six sessions a job: directions, not proofs.

| | with Bones 0.7 | with 0.8, before its last tool mends | without an engine |
| --- | --- | --- | --- |
| list price | 1.6 times | 2.2 times | 1 |
| letters of tool answers for a 3D game | 440,000 | 264,000 to 559,000 | 7,500 to 14,000 |
| of them the engine's own source | 178,000 | 21,000 to 86,000 | none |
| judges' votes on the look | none | 5 of 9 | 4 of 9 |
| judges' votes on "which would you play" | not asked | 2 of 9 | 6 of 9 |

- What a session **writes** costs the same on both sides. The whole gap is **context**: in one pair of sessions 85 calls of the model against 13, and 5.10 dollars against 0.26 for reading the same context again. A text that is read early is paid for in every later call.
- The papers loaded at the start were not the weight (about 3,500 tokens). What came after them was: `guide`, `api` and `help` (85,000 letters in one game), papers and references (75,000), source (178,000).
- One session read 334,000 letters before its first line of game.
- Dear places named by makers: a lever that is held and the automatic player; names of sounds, pictures and materials that `check` passes and only a log finds wrong; the words of models and clothes; pictures of a page that came out black; buttons in scripted runs; five rules of Blood that cost one failed build each.
- Codex set the engine's picture aside in 24 of 24 sessions and wrote its own, because it did not see that tuning, testing the delivered page and logging were as direct with ours.
- After those sessions three pieces landed in 0.8 (answers of `guide` and `api`, `check`, `playtest`). **Nobody has measured the state since.** The first thing we need is today's number.

What stands in the repository today, in bytes: `AGENTS.md` 5,748 and `skills/bones/SKILL.md` 6,016 (they must say the same; a test holds them together); 26 references of 1,600 to 23,349, the largest `first`, `side`, `third`, `gameplay`, `packages-world`; `docs/` 830,000; `tools/bones help` 3,787. One skill for everything, also as a plugin (`.claude-plugin`) and over MCP (`tools/agent/mcp.mjs`).

## Wanted
Measured on jobs that the maker does not know, before against after, same model and effort:
1. **Letters of answers for a small 3D game: at most 100,000, no engine source.** Halfway to that is worth having, too.
2. **List price at most 1.3 times** the same job without an engine.
3. **A small model gets there.** Haiku 5.5 and Sonnet 5.6 finish the small jobs, and need no more tries than Opus 5.6 needs today.
4. Fewer wrong turns: refused commands, builds that fail for a reason the papers could have told, the same thing looked up twice.
5. Nothing gets worse: the look, the finished games, the suites.

A remedy must help every task of its kind. What only fits a job somebody saw is left out.

## Two agents, both Fable 5.2
Whoever makes does not judge, and whoever judges does not mend.

### `v09/llm-tester`: finds out where models get lost, and whether it got better
- Writes about six jobs of its own, small to middle: a small 3D game, a small 2D game, one change to a game that exists, one model as `.glb`, one person or animal, one question ("can it …, how?"). Each has a checker that decides without taste whether it is done. **The jobs, their words and the transcripts stay outside the repository, in a folder of the tester's; the maker never sees them, not in a report either.** What it tells the maker is general: what was sought, which page or answer failed, how many letters it cost.
- Gives them to fresh sessions in clean checkouts, with nothing but the checkout or the installed skill, as a user would have it: Haiku 5.5, Sonnet 5.6, Opus 5.6. Records per session: done or not, calls, letters read by source (skill, references, `guide`, `api`, `help`, docs, source), tokens and list price, minutes, wrong turns with their cause, first picture.
- Works out **which text earned its place**: read and used, read and not used, needed and not found, found only in the source.
- First the baseline on `join/0.9`, then each state the maker pushes, then the end. Differences smaller than the spread between two like sessions are called noise.
- Size: about 12 sessions for the baseline and 12 for the end, at most 40 in all, the small models first. No more than two at once. Report the share of the week used after the baseline; if the whole would go over 10 % of it, ask the coordinator first.

### `v09/llm-maker`: changes what models read and what the commands answer
Owns `AGENTS.md`, `skills/`, `.claude-plugin/`, `tools/install-skill.sh`, and of `tools/agent` what answers questions: `guide`, `api`, `docs`, `idea`, `words`, `search`, `names`, `habits`, `mcp`, and the help texts in `tools/bones`. Other files (error texts of a package, `check` in `engine/`) after a word with the coordinator, for other branches work there.

Does not wait for the baseline: begins with an audit of its own (every text a model may meet, what it is for, what it says twice, what it leaves out), then proposes **two or three ways** on one page before building the best. Ways worth weighing, none decided:
- **several small skills** instead of one (making a game; changing one; models; people and animals; 2D and icons; sound; playing together; shipping, now also phones), each with a description that fires for its own task only, and a short common part;
- **one skill, a shorter first page**, and answers from commands the size of the question;
- **commands that do the reading for the model**: one call that takes the idea and gives back a running start with only the pages this idea needs; `api` that answers "how do I …" with signature and one working example; a refusal that contains the right line to paste;
- **one word for one thing** throughout: the same names for settings in every recipe language and command;
- **checking early**: an unknown name of a sound, picture, material or word is refused by `check`, with the nearest right one.

A split has a price as well: descriptions of all installed skills are in every session's context, and a model that opens three skills for one game has read more than before. Say what each way costs at the start, in the middle and in the worst case, in letters.

Holds to: old names, commands and install ways go on working (`tools/install-skill.sh`, the plugin, MCP, a copied skill); other programs than Claude read `AGENTS.md`, so nothing important may stand only in a skill; everything shown as code is compiled by the tests; the suites `docs`, `snippets`, `tools`, `mcp`, `lint` pass.

### Together
- The tester pushes general findings to `notes/next/llm/findings.md` on its branch; the maker reads that file and answers in `notes/next/llm/ways.md` on its own.
- The maker pushes a state worth measuring with one line in the commit about what should have become easier. No more than three such rounds.
- The new commands for phones (`v09/ios`, `v09/android`) and the new people come into the same papers later: leave them a place.
- The coordinator joins, and lets other jobs that neither of the two knows be done at the very end.

## Rules for both
[agents.md](agents.md) holds. SpaceTower, own clone, own branch from `join/0.9`. Browser and card only when nobody measures there (the lock says whose it is); builds at `nice 19`. Nothing is published, no other provider than Claude, no spending beyond the subscription. Clean up at the end.
