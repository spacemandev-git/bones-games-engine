# Bones 0.9: plan and shared brief

Begun 27 December 2026 (evening) from 60f5df6d7, the public `main` of 0.8.0 on Blood 0.0.25. The rules of [agents.md](agents.md) hold; where it says 0.8, read 0.9. Everything is joined on `join/0.9`.

The user's words: "I want to focus on building iOS and Android apps for this release, testing them, making sure that different things work. … keyboard problems and things like that. In 0.9, I also want there to be a big focus on better modeling. Maybe we can use Fable 5.2 as an adversarial agent to see what good low poly models look like. Specifically, faces, I don't think are done pretty well. So we should take a look at what different faces can be done, how we can improve that, animations, etc. I'll probably have more scope for 0.9."

## Scope so far
1. **Phones**: one source also gives an app for iOS and one for Android; built, started and played by command; tested on what a phone does that a PC does not. Issue 8 (the keyboard of an iPhone comes up as soon as a game opens) belongs here. Decided by the user: the files are ready for the App Store and Google Play; the user does every upload.
2. **Modeling**: faces first, then their motion, then low-poly models in general. A critic (Fable 5.2) judges against the makers, round by round.
3. **WebGL2 made faster** (added the same evening): the browsers without WebGPU. Research first, by four agents (Fable 5.2): [webgl-0.9.md](webgl-0.9.md); then what pays is queued here.
4. **Issues 7, 10 and 11** from GitHub: three mends for Windows and fast screens (`v09/issue-7`), scanned floor plans read faster (`v09/issue-10`). Issue 11 (added 28 December): short ways of `nav` that are longer than they have to be (`v09/issue-11`).
5. **Easier for language models** (added the same evening): what they read, how the skill is cut, what commands answer. Two agents (Fable 5.2), a tester and a maker: [llm-0.9.md](llm-0.9.md).
6. **Physics, the best of its class in a browser** (added 28 December): measured in real pages beside all the others, then what is lost is mended: [physics-0.9.md](physics-0.9.md).
7. **World building** (added 28 December): is what the makers of levels and worlds give sensible, interesting, novel, fun? Judges first, who are themselves tested, then mends and tools: [worlds-0.9.md](worlds-0.9.md).
8. **Special effects, really well done** (added 28 December): a critic, effects without WebGPU, then better looks that follow the style of a game: [effects-0.9.md](effects-0.9.md).
9. **Interfaces for games, very easy to make** (added 28 December, after the effects): ready game screens, screens that change without code, own parts as short as ready ones: [ui-0.9.md](ui-0.9.md).
10. **Playing together, fairer and safer** (added 28 December): hits judged by what the shooter saw, values that only some receive, a better line for browsers (measured first, then the user decides), a recording of a server session: [net-0.9.md](net-0.9.md).
11. **Videos on the screen and in the world** (added 28 December): an opening film, a clip in a menu, a television in the game, in browsers, natively and on phones: [video-0.9.md](video-0.9.md).

Phones that count: iPhone 12 and newer, above all 14 and newer. Decided by the user: people in games that exist get the new faces by themselves; one word in the recipe keeps the earlier one.

With part 8 the list is closed (28 December): what comes later goes into the next release, except small mends.

## What a phone asks for (parts 1 and 2 share this list)
- Start, picture at the full resolution of the screen, 60 pictures a second, a stable temperature.
- Touch: several fingers, the engine's own touch controls (`KitDesc.touch_controls`), nothing under the notch, the round corners or the home bar (safe areas).
- The keyboard: hidden until a text field asks, shown with it, gone after it; the field stays visible above it; typing, deleting, autocorrection, emoji and Return arrive once each.
- Turning the phone; a call or another app in between: sound stops, the game waits, the graphics card's surface is lost and comes back, nothing is lost when the system ends the app meanwhile.
- Saves and assets where the system wants them; sound with the silent switch and with headphones; a gamepad; the network.
- App icon, name, version, start picture, orientation: from the game's own few lines, no project file to edit by hand.
- One command each to build, install, start, take a picture and send touches, so that an agent can judge its own game there: the same words as today (`screenshot`, `playtest`) with a new target if that fits.

## What is wrong with the faces of 0.8 (seen by the coordinator on 27 December, a beginning, not the verdict)
- `facet`: `oval round long square heart broad` cannot be told apart; all people share one face and differ by hair. A child of nine has a grown face, a man of seventy is not old.
- `painted`: the same half smile on everybody, dark blotches beside nose and mouth.
- `real`: like wax, small eyes without life.
- With `seed N`, `body sex=female` can still get a full beard, and `age=9` grey hair and grey brows.
- `character list moods` shows whole figures: the faces are some 40 pixels high, so nobody can judge a mood by them.

## Pieces of the first round
| Branch | Where | Who | What |
| --- | --- | --- | --- |
| `v09/ios` | Mac Mini | Opus 5.6 | iOS: build, shell, simulator, issue 8; owns the changes to `engine/plat/native` and `engine/rhi/native` that both phones need |
| `v09/android` | Mac Mini | Opus 5.6 | Android: build, package, emulator; its own files beside those of `v09/ios` |
| `v09/face-critic` | SpaceTower | Fable 5.2 | the measure for faces and their motion, the verdict on 0.8, a sheet that shows faces as they should be judged |
| `v09/model-critic` | SpaceTower | Fable 5.2 | the same for low-poly models: props, animals, bodies |
| `v09/face-tries` | SpaceSpark | Opus 5.6 | three directions for a low-poly face, as pictures, for the user to choose from |

Second round, after the user has chosen a direction: one maker for the shape of faces (`engine/figure`), one for their motion (`engine/anim/face.blood`), one for models (`engine/model`, `library`). The critic judges each state without being told who made what or what changed.

### Second round, models (begun after the verdict in [models/verdict-0.8.md](models/verdict-0.8.md))
| Branch | Where | Who | What |
| --- | --- | --- | --- |
| `v09/low-poly` | SpaceSpark | Opus 5.6 | faults 1, 2, 4, 5, 8 to 12: `style art=low-poly` becomes a way of building; the rule of the set in guide and `check`; `look` at 40 pixels. Then the first ten props of a low-poly set |
| `v09/beasts` | SpaceTower | Opus 5.6 | fault 6: animals pushed to the same rule, bodies of their own, `character sheet`, `check`, `text` and `export` for them |

Fault 7 (bodies of people) goes with the faces, for both live in `engine/figure` and must fit each other. The library of 0.8 stays as it is, for its own look is well made: the low-poly set comes beside it.

### Second round, faces (begun after the user's choice)
The user chose the carved figure (C) and wants it clearly better: [faces/round-2.md](faces/round-2.md). Two makers compete, `v09/face-tries` (C2) and `v09/face-sculpt` (D); `v09/face-hair` serves both.

## How critic and makers work together
- The critic never mends; makers never judge themselves finished. A finding names the picture, the place in it, why it is wrong, and what a good one does there.
- Pictures are judged at three sizes: a portrait (face 400 pixels high), a conversation (150), play (40).
- A blind test decides, not a feeling: "are these two the same person?", "how old?", "which mood?", each asked of pictures without their names.
- Models from outside are for looking only. Their pictures belong to others: never into the repository, on the exchange or into a report; name them in words and by link.
- Old recipes go on working. If a face changes for people who already have a game, there is a word that keeps the earlier one, as `drawn as=0.7` does for bodies.

## Part 12: finely detailed characters (added by the user on 28 December 2026)
Characters with painted detail and shapes that are not a person's, brought in from other programs: [the first result](detailed-first-0.9.md) and [relief](detailed-relief-0.9.md). And made inside Bones, without a finished file: [the way](sculpt/ways.md), [the bar](sculpt/bar.md), [the marks](sculpt/marks.md) and [how it came out](sculpt/round-strict.md).
