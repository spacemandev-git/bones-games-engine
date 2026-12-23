# record_check

Reads a data set as a stranger would, and says which episode and frame is wrong, and how. Written from the agreement in `engine/episode`, never from the recorder's code: the two share
nothing, so a mistake must be made twice to go unseen.

```
tools/bones record --check data/my_game                  or: tools/blood build record_check.main --release -o build/record_check; build/record_check data/my_game
build/record_check data/my_game --with data/again        the same episodes, played or drawn again: states bit for bit, cameras, pictures
build/record_check --sample data/sample                  writes a small set with exact labels, to try a reader or a loader on
build/record_check --sheet data/my_game out.png 12 3    12 moments from all over the set as one picture, all layers side by side; 3 is any number, or name frames: E000001-000040
build/record_check --film data/my_game E000001 | ffmpeg -f rawvideo -pix_fmt rgb24 -s 1920x1080 -r 60 -i - film.mp4     one layer after the other; with `bands` all at once, `half` for half the size, `at=1.2,2.4` for the seconds of the changes
build/record_check data/my_game --quick                  two stretches of every episode; --no-sum leaves out SHA-256
```

| Rule | What it finds |
| --- | --- |
| `files`, `form`, `counts` | missing, cut off, changed or unfinished files; gaps between frames; arrays of another shape or type; numbers in the JSON files that are not true |
| `time`, `end`, `hash` | ticks that do not go on evenly; both or neither of `terminated` and `truncated`; missing hashes |
| `marks` | surfaces marked as described by nobody that have a class all the same |
| `depth`, `flow` | every pixel is carried by its depth and both cameras into the picture before: there must be a surface at that depth, and the flow must point to the same place. Depth along the ray instead of the axis; `seen` marked wrongly |
| `ids`, `class`, `normals` | an object that changes its number or class on the way; numbers that no list explains; normals against the slope of the depth |
| `picture` | edges of the picture that fit those of the labels better some ticks along the motion: the picture is older or newer than its labels |
| `action` | the motion must begin to change in the frame after the action does, not before and not later. It may build up slowly, as the turn of a car does, and a player who steers against a turn is not taken for its cause; the vector must agree with the input of every tick |
| `cut`, `still`, `autopilot`, `interface` | jumps of the camera; many pictures that show nothing of the one before (a few are only noted); long standstill; a player who walks on by itself without input; edges that stay on the picture while the world moves under them |
| `leak`, `repeat` | a seed, variant or saved moment in two splits; the same episode twice |
| `private`, `again` | paths of the machine in the files; episodes that go another way when played again |

It tells also what it could *not* judge, such as too few changes of the action. `sample.blood` makes a small world of boxes whose labels are computed exactly; `break_tests.blood` breaks it in 39 ways, one at a
time, and expects each to be found by its rule.

## Limits
- A picture late by one tick is only seen where things move at least one pixel a tick across their own edge, and after 1500 such pixels in an episode.
- `interface` finds what keeps its place. Words that move with the world look like part of it.
- Mirrors, glass and smoke move otherwise than the surface whose depth is recorded; rules that count pixels allow for a share of them.
