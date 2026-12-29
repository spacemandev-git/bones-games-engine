### Added
- `sculpt`: `head … moves` makes a sculpted head that blinks, talks and shows feelings: eyes that turn, lids that close, lips, teeth and a tongue, on the joints that every figure of Bones has in its face. It needs no `fine=` and hardly more triangles. After `cast.adopt` it answers `a.face = anim.Face.of(.Happy)`, `k.speaker` and what it looks at, as all others do. The farthest level keeps still. Heads without the word stay as they were.
- `sculpt`: `eye eyes gold (0.09,0.34,-0.16) r=0.03 look=(1,0,-0.3)` gives a creature with `bone` lines a pair of eyes that turn, with a lid above and below; `open=` how wide, `pupil=0.01,0.05` for a slit, `lid=` its material. With `bone jaw … of=head` the mouth opens too.
- `sculpt look --face happy,talk,blink`, or `all`: a text or a `.glb` with these faces side by side, from the front and from one side; one alone from three sides, `--near 2` nearer.
- `sculpt export --shapes`: the face also as 29 shapes under the usual names, `jawOpen`, `eyeBlinkLeft` and so on, for programs that know no joints of a face; 1 to 3 MB more.
- `anim.Acting.face`, `gaze` and `seed`: a figure with its own clips shows feelings, talks and looks aside if its file has the joints of a face, and blinks by itself if it has lids. The jaw goes on from where a clip holds it.
- `anim.lids_of(model)`: how far the lids of a model have to turn to close, for `FaceRig.shut` and `shut_low`.
- Library: `hermit`, an old man who talks; `traveller` and `beast` have faces that move.

### Fixed
- `cast.adopt`: lids of a file with our joints close exactly, by its own eyes and not by a usual measure; and one that has the shapes of face capture beside the joints is no longer moved by both.

### Known limits
- `sculpt`: a face moves one pair of eyes; further ones, as `beast` has, stay open. A sculpted head as a piece for others (`wear … slot=head hides=head`) moves on painted figures, with `down=0.12` for enough neck; on low-poly ones its eyes stand wrong.
