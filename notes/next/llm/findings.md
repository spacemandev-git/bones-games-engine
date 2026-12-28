# Where models get lost: findings of the tester

General findings only: what was sought, which page or answer failed, how many letters it cost. The jobs, their wording and the transcripts stay with the tester. This page grows; the newest part is at the top of each section.

States measured: `join/0.9` at 6067baaa8 (the old state), and the maker's second (d774d1e57) and third (6bab1b6be). Sessions: fresh headless Claude Code 2.1.358 in a clean clone, with nothing but the checkout (its `CLAUDE.md`, `AGENTS.md` and the `bones` skill). Letters are characters of tool answers.

## End run on the maker's third state (6bab1b6be), beside the old state and the second

Same jobs, same judging. Each cell: model calls · letters of answers · list price, one entry per session; "not done" where the judging failed. Minutes are left out: the machine was filled by others during this run (one game took 67 minutes of which the model worked 3), so they say nothing about the engine.

| job, model | old state (6067baaa8) | second state | third state |
| --- | --- | --- | --- |
| 3D game, Haiku 5.5 | 58 · 95,000 · 0.51 $; 37 · 74,000 · 0.16 $ (not done); 63 · 85,000 · 0.39 $ | 26 · 63,000 · 0.14 $; 31 · 65,000 · 0.13 $ | 31 · 73,000 · 0.07 $; 49 · 75,000 · 0.31 $; 26 · 45,000 · 0.05 $ |
| 3D game, Sonnet 5.6 | 29 · 73,000 · 0.75 $; 53 · 84,000 · 1.11 $ | 33 · 87,000 · 0.92 $ | 30 · 91,000 · 0.84 $; 28 · 86,000 · 0.75 $ |
| 3D game, Opus 5.6 | 22 · 114,000 · 1.76 $ | | 22 · 131,000 · 1.69 $ |
| a second 3D job of another kind, Sonnet 5.6 | 43 · 110,000 · 1.21 $ | 43 · 120,000 · 1.20 $ | 47 · 102,000 · 1.23 $ |
| 2D game, Haiku 5.5 | 58 · 80,000 · 0.48 $ | 25 · 63,000 · 0.17 $ | 22 · 44,000 · 0.04 $ |
| change to a game, Haiku 5.5 | 19 · 31,000 · 0.03 $ | | 18 · 33,000 · 0.03 $ |
| change to a game, Sonnet 5.6 | 9 · 40,000 · 0.27 $ | 10 · 37,000 · 0.27 $; 10 · 60,000 · 0.31 $ (both with MCP) | 8 · 46,000 · 0.29 $ |
| model as `.glb`, Haiku 5.5 | 7 · 16,000 · 0.02 $ | | 7 · 15,000 · 0.02 $ |
| model as `.glb`, Sonnet 5.6 | 10 · 18,000 · 0.24 $ | | 8 · 19,000 · 0.20 $ |
| person as `.glb`, Haiku 5.5 | 24 · 40,000 · 0.03 $ | | 43 · 53,000 · 0.05 $ (not done); 12 · 44,000 · 0.02 $ |
| question, Haiku 5.5 | 4 · 34,000 · 0.01 $ | | 3 · 26,000 · 0.01 $ |
| the 3D game with no engine, Sonnet 5.6 | 15 · 5,000 · 0.44 $; 14 · 10,000 · 0.43 $ | | |

Rounds sent back by a tool in the 3D game (a refusal, a failed build, a finding): Haiku 6, 8 and 7 on the old state, 1, 0 and 2 on the third. Sonnet 2 and 4 on the old state, 3 and 8 on the third (some of the 8 are waits for the graphics card of the test machine, counted as failed commands). Opus 2 and 3.

### Against the marks set at the beginning
1. **Letters for a small 3D game at most 100,000, with no engine source: reached for Haiku and Sonnet, not for Opus.** Haiku 45,000 to 75,000, Sonnet 86,000 and 91,000, Opus 131,000 (114,000 before). One Haiku session of three still read engine source (7,600 letters of `engine/agent`, looking for how the log of a replay is read).
2. **Price at most 1.3 times the same job with no engine: not reached.** Sonnet with the engine 0.75 $ and 0.84 $, without 0.43 $ and 0.44 $: 1.8 times. On the old state it was 0.75 $ and 1.11 $: 2.1 times.
3. **Haiku and Sonnet with no more tries than Opus on the old state (22 calls, 2 rounds): reached in rounds for Haiku, not in calls.** Haiku 26, 31 and 49 calls with 0 to 2 rounds; Sonnet 28 and 30 calls.
4. **Fewer wrong turns: yes for Haiku, no for Sonnet and Opus** (see the rounds above).
5. **Nothing worse: nearly.** A game, a model and a person made on the old state pass the same judging on the third. All jobs were done on the third state but one of two rows of the person. Letters rose for Opus and a little for Sonnet.

### What changed, by model
- **Haiku: much easier.** Three of three 3D games done instead of two of three; the middle price fell from 0.39 $ to 0.07 $, the 2D game from 0.48 $ to 0.04 $; calls halved. Two of three 3D games now stay under 100,000 tokens of context, where the small model's price is a fifth; the one that crossed it cost 0.31 $. What sent that one over: twelve `guide` calls, ten `api` calls and nine `screenshot` calls, looking for how a second figure walks a fixed route (`api --find`, a part of the game page, then `engine/agent`).
- **Sonnet: the same as before.** Two old rows give 0.75 $ and 1.11 $, two new ones 0.75 $ and 0.84 $; the 0.92 $ of the second state lies inside the old pair. So it does not spend more than before, and not clearly less. Where its money goes is unchanged: it writes as much as the session with no engine (23,000 against 22,000 tokens), but makes twice the calls (28 to 30 against 14 to 15) over a context that ends at 100,000 tokens instead of 54,000. Of those 100,000, 23,000 to 27,000 are there before the first call, some 22,000 are the answers it read (of them 9,000 to 13,000 the game page and its parts), 23,000 its own writing with its thinking, the rest pictures and what wraps each call.
- **Opus: the same price, more letters.** 1.69 $ against 1.76 $. It read 72,000 letters of game-page parts in eleven `guide` calls (35,000 before, in one): the page in parts by name is asked for part by part and adds up to more than the page whole.

### What the new things did
- `go`: used by every game session, 2 to 7 times.
- `screenshot --until lost`: found and used by six of the eight game sessions; it took the place of the hand-steered proofs of the second state. Two refusals: with `--menus` (`until and menus cannot be combined`), and in a game whose loss needs the player to meet a hazard (`that did not happen in 600 s of play`).
- Near names in `check`: no session failed a build on the matrix's name any more.
- Goals: one game that declared none still got `goals 0/0` from its first `go`, one round. No other goal finding.
- The game page in parts: read by all; Haiku's letters fell, Sonnet's and Opus's rose (above).

### What still costs most, by model
- **Haiku:** crossing 100,000 tokens of context. Below it a 3D game costs 0.05 $ to 0.07 $, above it 0.31 $. And one fault of `character check` with no remedy that works: a garment that comes through another in one pose (`shirt comes 47 mm through the coat during pick_up`). One session fought it for 22 rounds, changing hems, ease and tucks, and delivered with the fault; a second session chose other clothes and passed in 12 calls.
- **Sonnet:** the size of what stays in context and the number of calls that read it again (above). In the second 3D job, a figure of a kind the word lists lack: each refusal names what exists, but it took 9 refusals and 19 `character` calls to settle on the nearest.
- **Opus:** what it reads before writing: half its price is writing 111,000 tokens into the cache once.

### Seen again, unchanged
- `character describe` with plain words for a child in a named garment still gives a warrior with a sword; both sessions of that job wrote the recipe by hand and said so.
- A material word the library lacks (`material say="…"`) fails `check` with `1 name that points to nothing`; two rounds in one session.

## Probe of the maker's second state (d774d1e57)

Seven sessions, same jobs and same judging as the baseline. All seven finished their job.

| job, model | old state: calls · letters · price · minutes | second state: calls · letters · price · minutes |
| --- | --- | --- |
| 3D game, Haiku 5.5 | 58 · 95,000 · 0.51 $ · 26 (done) and 37 · 74,000 · 0.16 $ · 6 (not done) | 26 · 63,000 · 0.14 $ · 11 and 31 · 65,000 · 0.13 $ · 11 (both done) |
| 2D game, Haiku 5.5 | 58 · 80,000 · 0.48 $ · 25 | 25 · 63,000 · 0.17 $ · 11 |
| 3D game, Sonnet 5.6 | 29 · 73,000 · 0.75 $ · 9 | 33 · 87,000 · 0.92 $ · 13 |
| a second 3D job of another kind, Sonnet 5.6 | 43 · 110,000 · 1.21 $ · 11 | 43 · 120,000 · 1.20 $ · 24 |
| change to a game, Sonnet 5.6 | 9 · 40,000 · 0.27 $ · 3 (no MCP) | 10 · 37,000 · 0.27 $ · 4 (with `bones mcp`) and 10 · 60,000 · 0.31 $ · 7 (with `bones mcp --few`) |

Minutes of the second state are high because another agent held the graphics card; six of the seven sessions waited for it once or twice.

- **The small model got there much more cheaply.** Rounds sent back by a tool fell from 6 and 8 to 0 and 2 in the 3D game on Haiku. Neither session read engine source or a shipped game. No `CAMERA JUMPS` in any session.
- **Sonnet did not get cheaper.** Its 3D game cost more than on the old state; one pair cannot say whether that is noise. The further letters were `api` answers (26,000), the further calls the matrix name and the proof of the losing branch (both below).
- **`go` was found and used by all seven by themselves**, 2 to 6 times each. It took the place of most single `check`, `test` and `playtest` calls (`playtest` fell from 5 to 14 a game to 0 to 5). `screenshot` stayed at 3 to 8 a game, for the first reason below.
- **`guide blood` was read by every session that wrote Blood**, in place of the first screen of `blood.md`.

### What still sent them round, worst first
1. **Showing a rule that the best run does not pass through** (losing, a penalty, the time running out). `go` shows the winning run only. Every game session then steered by hand with key holds through `screenshot --play`, 3 to 8 further calls; one tried 15 inputs in loops to come to the right place, others waited 90 to 100 seconds of game time. One session mixed `Enter` and `press Enter` under `--menus` and went to `help` twice.
2. **A goal for the automatic player that is not "walk to a marker".** A goal in two steps got `GOAL NOT REACHED` and cost 5 calls with `playtest --paths --strategy seek` and the session's own reading of the path file. Gathering in the 2D game got `goals 0/1` and needed two rounds of renaming a marker and a value until the hint's words fitted. A game that declared no goal got `goals 0/0`, one round.
3. **Placing a mesh at a point: the matrix's name is guessed.** `math.Mat4.translate(…)` and `math.Mat4.translation(…)` were written; it is `from_translation`. The refusal (`trait_impl: no trait impl providing translate for math.Mat4`) names nothing near, and the game page has no line with `Mat4`. Two of three runs of the 3D game; three build rounds on Sonnet.
4. **How a person starts the finished game** (natively, and the browser build served): both Sonnet game sessions searched `help`, the README, the references and `tools/` for it at the end, 2 to 3 calls each. The same as on the old state.

### The engine's tools over MCP
- The long list has 50 tools with 64,000 letters of definitions, the short one 15 with 16,000. `go` is not in the short list.
- **No tool of either list was called**, in one session each: both worked through the shell, as the start page tells them. Claude Code 2.1.358 keeps MCP tools as names until they are searched for, and neither session searched. The first call held 27,313 tokens with the long list and 26,972 with the short one, against about 26,500 without either.
- So in Claude Code, with the checkout's start page, the choice of list costs a few hundred tokens and decides nothing. A plugin used without that page was not tested.

## Camera in walled places: the shape

Read from the three sessions that met `CAMERA JUMPS`: their findings, their scene files at that moment, the two pictures each finding keeps, and a replay frame by frame of the one game whose last state still fires. Sessions are called S1 (Haiku), S2 (Haiku) and S3 (Sonnet).

**Does a jump of the hero explain it? No.** In no finding was the hero restarted or put back in that frame or near it. In the replay the hero moves 0.03 m along the ground and falls 0.07 m in the tick of the finding. In all three pairs of pictures the hero is not in the first picture and the camera looks down on the top of a wall or sits against a box; in the second it stands inside, close behind the hero. The camera moved. One thing in the finding's words is wrong, though: it says "though the view was not turned" also when a quick turn of the view is the cause (see the case below: the input is one turn of 90 degrees, the finding says 6 degrees round the player in that frame).

**A case that fires, on the empty third-person game, with the starter's camera and one box:**

```text
tools/bones new cam_case --kind third --empty
games/cam_case/assets/world.scene:
  entity start at=0,0.1,10                         (was 0,0.1,6)
  entity wall_a at=6.75,0,12                       (added: a wall whose end is 1.5 m to the side, 2 m behind the start)
    mesh box size=10.5,2.2,0.3 color=#8a6a4a
tools/bones playtest cam_case --strategy scripted --play "look left 90"
  1. CAMERA JUMPS at 0.2 s: from 4.5 m to 3.3 m away from the player in one frame, though the view was not turned, 6 degrees round them
```

The camera begins 5.2 m behind the hero, which is 3 m beyond the line of the wall, in the open beside the wall's end. The turn swings it through the wall.

| changed in the case | finding |
| --- | --- |
| as above | 4.5 m to 3.3 m at 0.2 s |
| wall 4 m high | the same |
| wall 1 m thick | 4.1 m to 2.1 m at 0.1 s |
| `look left 90 0.25s` | 4.5 m to 3.3 m |
| `look left 90 0.5s`, or `look left 45` | 3.4 m to 2.4 m at 0.3 s |
| `look left 90 1s`, or `look left 90 2s` | none |
| start 4 m inside the wall's line (`at=0,0.1,8`) | 5.0 m to 4.2 m at 0.1 s |
| start 6 m inside (the starter's place) | none |
| the wall whole, with no end near (24 m long, 2 m behind) | none: the camera starts inside |
| keys only (`hold A 2s`; `hold D 0.5s, hold A 3s`), `pad Left 0.3s` | none |
| no wall | none |
| four such walls round a square of 24 m with a gap of 3 m behind the start, default `playtest` (all strategies) | PASS, no finding: the random player did not turn fast enough at that place with its seed |

With `--strategy scripted` the playtest also reports the goals as not reached; only the camera line counts here.

**(a) The numbers of each finding.**

| session | state of the game | at | from … to | round the player | more |
| --- | --- | --- | --- | --- | --- |
| S1 | first walls | 4.7 s (frame 284) | 3.2 m to 2.5 m | 4 degrees | |
| S1 | walls 0.6 m thick instead of 0.3 m | 4.7 s (frame 283) | 3.2 m to 2.4 m | 6 degrees | |
| S1 | gap and start moved to another wall | 4.7 s (frame 283) | 3.3 m to 2.3 m | 8 degrees | 1 more |
| S1 | place 36 m instead of 24 m, start still 2 m inside the gap | 4.7 s | 3.3 m to 2.3 m | 8 degrees | 1 more |
| S2 | camera `distance 6.5 height 1.8` | 6.7 s | 3.7 m to 9.9 m | 2 degrees | 50 more, with `CAMERA LOSES THE PLAYER` and `CAMERA BEHIND A WALL` |
| S2 | the same | 1.1 s (frame 66) | 2.5 m to 1.8 m | 8 degrees | |
| S2 | camera `distance 4.5 height 1.6`, start 5 m inside | 16.6 s (frame 996) | 4.2 m to 3.5 m | 4 degrees | 1 more |
| S3 | first state | 0.9 s (frame 53) | 4.0 m to 3.0 m | 3 degrees | 2 more |

Every jump but one is 0.7 to 1.0 m inwards. No finding says more about the tick than "in one frame".

**(b) How the walls were made.** All three: plain `mesh box` lines on `entity` blocks in `world.scene`, some through a `prefab`. No model, no body made in code, no level from a text.
- The place: a square of 24 m by 24 m in all three, on the starter's `terrain` (relief 0 to 5, flat 30 to 34).
- Height 2.0 m (S2), 2.2 m (S1), 2.4 m (S3). Thickness 0.3 m and then 0.6 m (S1), 0.4 m (S2, S3). S2 made each wall of four boxes of 6 m end to end; S1 and S3 of one box a side.
- One gap in one wall, in the middle: 3 m wide and open (S1); 6 m wide and open between two posts of 0.5 by 2.6 by 0.5 m (S2); 2.7 m wide and shut by a thinner, lower box of 2.7 by 2.1 by 0.16 m between two posts of 0.55 by 2.9 by 0.55 m (S3).
- **The hero starts 2 to 3 m inside that gap with his back to it** (S1, S2: 2 m; S3: 3 m). So the starter's camera, 5.2 m behind him, begins outside the walls and looks in through the gap, or over the lower box.
- Inside stand several thin posts (a cylinder 0.12 to 0.16 m thick and 1.5 to 2.2 m high with a small box of 0.3 to 0.42 m on top, at 1.65 to 2.5 m).

**(c) The camera words, and what each session changed.**
- S1 kept the starter's words to the end: `orbit distance 5.2 height 1.5 pitch -14 recenter 2.5`, and the starter's `rig.face(hero.yaw, -0.1)` at the start. It changed, in order: walls from 0.3 m to 0.6 m thick (the jump grew from 0.7 m to 0.8 m); the gap and the start to another wall (1.0 m); the place from 24 m to 36 m with the start still 2 m inside the gap (the same). Then it shut the gap with the wall and put the start 6 m inside: passed. It read the rig's source for `pull_in` and `ease_out` and changed neither.
- S2 began with `orbit distance 6.5 height 1.8 pitch -14 recenter 2.5`. It went to `distance 4.5 height 1.6` and moved the start from 2 m to 5 m inside the gap: the finding at the start was gone, and one at 16.6 s remained, far from the gap (below). It left that in.
- S3 began with `orbit distance 5.6 height 1.6 pitch -24 recenter 2.5` and `rig.face(0.0, -0.42)`. It lowered the walls from 2.4 m to 2.1 m and the posts from 2.9 m to 2.3 m and made the camera steeper (`distance 5.2 … pitch -32`, `face(0.0, -0.56)`): passed in one round. The camera then looks over everything.

**(d) What moves, roofs, low things.** No roof anywhere. One other figure walks about in each game; in the pictures it is 10 m and more from the camera's line. S3 has low things one can stand on (boxes of 0.7 to 1 m, a tube 0.8 m high); none is near in its finding. In S2's last finding the hero himself is in the air: he comes down from a jump of 1.07 m.

**(e) Which player ran, and what it did just then.**
- S1: the random player (keys, Space and mouse). A mouse move of 127 pixels stands 7 frames before the finding, and the hero was still near the gap: the wall's end is in the second picture. First picture: the camera looks down on the top of the wall. This is the case above, as far as I can tell.
- S3: the gamepad check. `pad Left` was held from 0.5 s to 0.8 s, nothing else; the view was not turned. By the positions, the hero stepped sideways while the camera stood outside, above the lower box in the gap, and one of the taller posts beside it came into the line from the side. 3.0 m is the distance from the hero to that post along the camera's line (2.7 m on the ground, at 24 degrees). First picture: the camera just above the wall's top, against the post.
- S2 at 1.1 s: the random player, keys only (back for 0.6 s, then right for 0.2 s), 2 m inside the open gap of 6 m with its two posts. Which edge it was I cannot say.
- S2 at 16.6 s: the random player. The hero falls beside a wall (heights of 0.29, 0.22, 0.15 m in three ticks), walking at 0.03 m a tick, no mouse move in the 54 frames before. First picture: the camera sits against the small box on top of a thin post; that post stands 3.6 m from the hero, and the camera lands at 3.5 m. My reading, from the positions: with `height 1.6 pitch -14` the line to the camera passes 0.2 to 0.3 m above that box while the hero is in the air and comes down into it as he lands, so the box enters the line from below.

**What I could not make fire on the empty game** (starter camera, scripted input): a thin post with a small box on top 3 m and 3.6 m behind the hero, with jumps and a held jump; a single box of 0.4 m or 1 m, 1.7 to 2.2 m high, 3 m behind, with jumps; jumping with the back to a whole wall of 2.0, 2.2 and 3 m; a wall 1.7 m high with two posts of 2.4 m, 3 m behind, with a step to the side, `pad Left` and a turn of 30 degrees. So the cases of S3 and of S2's last finding stand here as described, not as a scene of mine; they may need those sessions' camera words (`pitch -24`, `height 1.6`).

**The shape in one sentence (my reading):** the finding fired when an edge came into the line between hero and camera from the side or from below while the camera stood beyond it: the end of a wall beside a gap on a quick turn, a taller post beside a lower stretch on a sidestep, a small box on a post as the hero landed. A wall met head-on never fired. What the three games share is the start: 2 to 3 m inside a gap, back to it, so that the camera begins outside the walls.

The finding does carry a hint (`let the rig move it: change rig.desc, not the view, and give follow the walls; if the game wants it so, let it say agent.busy("scene")`). No session could turn it into a change: none had moved the view by hand, and all had given `follow` the walls through the starter's own lines.

## Added: the small 3D game on Sonnet 5.6 and Opus 5.6, and the same game without an engine

The baseline is whole now: twelve sessions on `join/0.9` at 6067baaa8. Eleven finished their job; the twelfth is the second Haiku game below, which plays as asked but left one playtest finding in. The game without an engine was checked less widely than the others (in a browser only, by a script of the tester's).

| model | job | done | model calls | letters of answers | of them guide · api · references · help | minutes | list price |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Sonnet 5.6 | 3D game | yes | 29 | 73,000 | 34,000 · 13,000 · 9,000 (with help) | 9 | 0.75 $ |
| Opus 5.6 | 3D game | yes | 22 | 114,000 | 35,000 (game page 24,000, model page 11,000) · 18,000 · 12,000 · 18,000 (and 9,000 the new game's own files) | 12 | 1.76 $ |
| Sonnet 5.6 | the same game with no engine (plain JavaScript and a drawing library) | yes (played to the end by the tester's own script in a browser; its 18 tests pass) | 15 | 5,000 | none | 6 | 0.44 $ |

- **With the engine the game costs 1.7 times the game without it on Sonnet** (0.75 $ against 0.44 $; the goal is 1.3). One pair, so the number is rough, but where the difference lies is plain. Both sessions wrote the same amount (24,000 and 22,000 tokens of output; 0.03 $ apart). The engine session made twice the calls (29 against 15) over a context that ended 38,000 tokens larger (92,000 against 54,000). Of the 0.31 $ between them, 0.14 $ is those further tokens written into the cache once (Claude Code writes it at twice the price of input) and 0.14 $ is reading the context again in the further calls. **The engine does not cost more writing; it costs more reading:** pages and answers that stay in the context, and rounds that read them again. To reach 1.3 the session has to lose about 0.17 $: some 20,000 tokens fewer held in context and five calls fewer would do it.
- **What Sonnet's calls went to** (of 30 tool calls): 5 before the first line (the game page, a new game, two `api` calls with 28 names); 1 for a build that failed on a number (`u64(x)` is not Blood, `x.to_u64()` is; the first screen of `blood.md` warns of `x as f32` only); 4 for one `CAMERA JUMPS`; 4 for finding the lines the game had logged after a playtest (the playtest's `logs` folder, `console.txt`, a search of `drive.md` for `bones log`, then a replay of the best run); 9 for looking at pictures and tuning the light; 3 for the browser; the rest was writing and playing. The no-engine session spent its 18 on writing, its tests and a script that played the page.
- **No session on Sonnet or Opus read engine source or another game**, and none failed. The stronger models stay inside `guide`, `api`, `help` and the references. The source and the shipped games were read only by Haiku.
- **Opus reads most and costs most: 114,000 letters, over the goal of 100,000.** It asked more before writing than the others: the game page, 150 lines of `blood.md` (11,000), `scene blocks` with three `assets search` (12,000), the model page (11,000, for a model recipe it then dropped), and 18,000 letters of `api` for 37 names. Half of its price (0.90 $ of 1.76 $) is writing 112,000 tokens into the cache once. It then needed two build rounds, and no finding of a playtest was counted. So for the strong model the lever is how much it is given per question, not the number of rounds.
- **One rule of Blood cost Opus a build:** `service_wiring: this call needs plat.Plat, which the enclosing definition does not hold — write needs { plat.Plat }`. The answer names the remedy and it was mended in one call. It happens in a helper function of one's own that logs or reads the scene; the game page's example has none.
- **All three models looked for where a logged line can be read after a playtest** (number 3 below): Haiku in the source, Sonnet in the playtest folders and `drive.md`, Opus by a search for `app.log` over four references before it wrote a line. It is the one thing sought by every 3D game session and told by no page that was opened.
- **`CAMERA JUMPS` in a walled place met three of the four 3D games** (number 2 below). Sonnet lowered its walls, made the camera steeper and passed in one round; Haiku needed five rounds once and left it in once. Opus never met it. The finding costs the small model most because its hint did not lead to a change that helps (see the section on the camera above).

### Tries of the small models against Opus (goal 3)

| job | Haiku 5.5 | Sonnet 5.6 | Opus 5.6 |
| --- | --- | --- | --- |
| 3D game, model calls | 58 and 37 (one of the two not clean) | 29 | 22 |
| 3D game, rounds sent back by a tool (failed build, playtest finding, refusal) | 6 and 8 | 2 | 2 |

Sonnet is at Opus's number of rounds already and a third above it in calls. Haiku needs two to three times the calls and three to four times the rounds; nearly all of its extra rounds are numbers 1 to 3 below.

## Added: first Sonnet 5.6 sessions, and a second 3D game on Haiku

| model | job | done | model calls | letters of answers | of them guide · api · references | minutes | list price |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Sonnet 5.6 | change to a game | yes | 9 | 40,000 | 0 · 3,000 · 34,000 (25,000 of it the game's own source, read in the same call) | 3 | 0.27 $ |
| Sonnet 5.6 | model as `.glb` | yes | 10 | 18,000 | 12,000 · 0 · 0 | 1 | 0.24 $ |
| Haiku 5.5 | 3D game, second session | plays as asked, but the playtest still has a finding | 37 | 74,000 | 23,000 · 4,000 · 11,000 (and 7,000 engine source) | 6 | 0.16 $ |

- **Sonnet needed half the calls of Haiku for the change** (9 against 19) and about as many for the model (10 against 7), with no wrong turn at all in the change; its only refusal in the model was a recipe line (`cylinder does not know what to do with 0.022; its length is the way between from and to`), mended in one call. It read the same pages as Haiku: `model guide` and one call for topics; for the change the first 200 lines of `blood.md` and three `api` calls. It did not grep other games for an example of the bar, although `api ui.Ui.bar` gave it none: it guessed the values right.
- **Its price is the start, not the engine.** A Sonnet session of 9 or 10 calls costs 0.24 to 0.27 $, and about 0.11 $ of that is writing the 26,500 tokens every session begins with into the cache, before the first command. The engine's share of those tokens is the start page and one line in the list of skills, some 2,000. For small jobs on Sonnet the engine's texts are not what costs.
- **Two like sessions differ widely.** The same 3D game on Haiku: 58 calls, 26 minutes and 0.51 $ once, 37 calls, 6 minutes and 0.16 $ the second time. Both met the same `CAMERA JUMPS` finding of a walled place (number 2 below). The first fought it for twenty minutes and won; the second left it in and said so. So for games on Haiku a difference under about a factor of three in price or of one and a half in calls is noise from one pair; the cause of the difference is one finding. The second session also read `engine/` (7,000 letters), again for the camera.
- The second session ended with: it could not confirm the last log lines of a won round, for a replay of the playtest's best run stopped before the end. That is number 3 below a second time: a best run replays to its end only with `--frame N`, which the playtest's own answer does not say for the best run.
- **A person's walk and run cannot be written into a `.glb`** (an animal's can: `stand`, `walk`, `run`). `character export NAME --move walk` answers `no built-in move "walk"; near it: talk`, which sends the reader to a wrong word instead of saying that people walk by rule and have no such clip. Seen by the tester while preparing; not yet met by a session.

## First six sessions (Haiku 5.5, one each: small 3D game, small 2D game, a change to a game, a model, a person, a question)

All six finished their job. That is the first number: on this state the small model gets there. What it costs:

| job | model calls | letters of answers | of them guide · api · help · references · docs · engine source · other games | minutes | list price |
| --- | --- | --- | --- | --- | --- |
| 3D game | 58 | 95,000 | 23,000 · 10,000 · 2,000 · 4,000 · 0 · 5,000 · 24,000 | 26 | 0.51 $ |
| 2D game | 58 | 80,000 | 25,000 · 600 · 9,000 · 7,000 · 0 · 2,000 · 2,000 | 25 | 0.48 $ |
| change to a game | 19 | 31,000 | 0 · 6,000 · 0 · 8,000 · 0 · 0 · 2,000 | 3 | 0.03 $ |
| model as `.glb` | 7 | 16,000 | 10,000 · 0 · 0 · 0 · 0 · 0 · 0 | 1 | 0.02 $ |
| person as `.glb` | 24 | 40,000 | 18,000 · 0 · 0 · 0 · 17,000 · 0 · 0 | 2 | 0.03 $ |
| question | 4 | 34,000 | 0 · 0 · 0 · 27,000 · 0 · 6,000 (a package's paper) · 0 | 0.2 | 0.01 $ |

### What the price is made of
- Every session has 26,700 tokens in its context before its first call (Claude Code's own text and tools, the list of skills, the start page). The start page is about 1,500 of them. Nothing to win there.
- A game ends with 156,000 to 167,000 tokens in context, yet its tool answers are only 80,000 to 95,000 letters, about 25,000 tokens. The rest is what the session itself wrote and thought (84,000 to 89,000 tokens) and pictures. **In a game the answers are about a sixth of the context. The number of rounds is the larger lever than the length of a page:** each round that a tool sends the session back for (see below) adds thinking, an edit, a build answer and often a picture, and all of it is read again in every later call.
- Haiku costs five times as much per token once a prompt is over 100,000 tokens. Both games crossed that line after about a third of their calls (41 and 42 of 58 calls were over it): 0.51 $ instead of the 0.14 $ the same tokens cost below the line. **For the small model, staying under 100,000 tokens of context is worth a factor of three to four in price.** The four small jobs stayed at 41,000 to 66,000.
- Of 25 minutes, 6 were the model; the rest was building, playing and waiting.

### What was sought and not found, dearest first
1. **How the automatic player learns the goal of "gather all N things".** Both games declared one goal by name and got `GOAL NOT REACHED: it has no marker and no value named "… distance" to walk towards` from the first playtest. The remedy was learnt from the failure and its hint, not from the one-page guide read before writing. In the 2D game the player was then killed by the game's hazard "again and again" (the hint: give the tester a calm world). 2 to 3 playtest rounds each, the largest single cause of rounds.
2. **A camera in a walled place.** `CAMERA JUMPS` was found by the playtest five times in a row. The finding's hint did not fit the case (the view was not moved by hand, and `follow` had the walls); `api seq.RigDesc` did not help either, so the session read `engine/seq/rig.blood` for `pull_in` and `ease_out` (4,400 letters of source) and in the end rebuilt its walls four times. About 8 minutes and 12 calls.
3. **Where a line of `app.log` goes and how to read it after a playtest or a screenshot.** Both games needed to see what the game had logged. Neither `help playtest` nor `help screenshot` says it. Both sessions searched `engine/` and `library/` for `fn log` and `console.log` (3,700 letters of source) and the playtest folders; one found `console.txt` of `playtest --keys`, one replayed the best run and read the state. `bones log` is only told for a game started with `run`.
4. **Two languages for input.** The start page shows `playtest --keys "Enter, hold W 2s, …"`. The same words given to `play` are refused: `"Enter" is not a step`. One refusal, one more look into `help`.
5. **A widget by its purpose.** `api --find "draw a bar"` lists the right call fifth, after a sculpting bar and a floor-plan bar. `api ui.Ui.bar` then gives as its example `u.bar(name, value, icon, tone, text, w)`: the signature again, no values. The session grepped other games for a real call (2,000 letters). An example with real values would have ended it one call earlier; the same holds for `ui.Ui.gauge`, `ui.Ui.progress`, `kit.Kit.hearts`.
6. **What a number can do in Blood.** `api --find "max min clamp"` finds nothing that fits; `tools/blood guide std` and `tools/blood show f32 --sig` were tried and refused. The first screen of `blood.md` does not list the methods of `f32`.
7. **A refusal without a line.** `character export` answered a recipe that `character check` had just passed with `mesh "part": loose must hold one value per vertex` and `Do: mend that line`, naming no line and no word of the recipe. The session found the garment by trying variants (4 calls). Seen by the tester too: plain words for `character describe` that name a garment the language lacks give four variants with other clothes, a sword and a mood nobody asked for, and say only `not used: …`.
8. **A fact, at the size of the question.** Three yes-or-no facts about what the engine can do cost 34,000 letters: `limits.md` and `web.md` were read whole (27,000) and a package's `MORE.md` searched (6,000). All three answers were right. There is no command that answers "can it …?": `guide "idea"` plans a game, `api --find` finds calls.

### Which text earned its place
- **Read and used:** `model guide` and one call for four of its topics (10,000 letters, then a faultless model in 7 calls; the best ratio seen). `guide third`, `top`, `tiles` (the game was built from the page). The first screen of `blood.md`: all three sessions that wrote Blood read it, and none had a build fail for a rule of the language. `api NAME NAME …` for names taken from the guide. The hints inside playtest findings (they were followed word for word).
- **Read, hardly used:** a second game page read to choose between two kinds (14,600 letters for a choice that one line per kind would settle); the bare `guide` list (2,700); the source of shipped games read as examples after the guide page (24,000 letters in the 3D game: a starter's whole `.blood`, although the guide page holds a whole game and `new --empty` then prints a third one); `docs/CHARACTER_WORDS.md` and `docs/CHARACTERS.md` searched by `grep` for garments and body words (17,000 letters, a few lines used); `limits.md` and `web.md` whole for three facts.
- **Needed and not found:** see 1 to 8.
- **Found only in the source:** the camera's `pull_in` and `ease_out`; where a log line goes.
- **Never opened in six sessions:** `SKILL.md` (the start page in context says the same), every reference except `blood.md`, `limits.md`, `web.md` and one search over all of them; `tools/bones docs`; `guide "an idea"`; `assets search`; `character describe`.

### Noise, and what is not known yet
- Spread is known for one pair only (the 3D game on Haiku, twice): a factor of three in price and of one and a half in calls. Every other cell holds one session. Differences smaller than that pair's are not findings.
- The 2D game, the person and the question ran on Haiku only; the change and the model on Haiku and Sonnet; Opus made the 3D game only.
- Wrong turns are counted by rule from the answers (a refusal with `Do:`, a build with errors, a `FAIL` of a tool, the same lookup twice) and were read by eye where a session went wrong. A command made of several commands is counted under one source of letters.
- All sessions ran at Claude Code's default effort. Nothing is known about other efforts.
- The 2D game waited three times for the graphics card of the test machine (another agent measures there); that is the machine, not the engine, and is counted apart.
