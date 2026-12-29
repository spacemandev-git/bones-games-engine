### Changed
- `sculpt`: marks laid `around=` an axis that lies nearly level keep the side on which their numbers count when the axis leans a little. With an axis that sloped slightly to the left they lay mirrored. Whoever turned the numbers round to mend that turns them back; `bones sculpt look` shows it.
- `sculpt`: materials with `glow=` keep their colour in a picture. Light brighter than about 1 came out nearly white, whatever colour it had, because each channel ends at white by itself. Models exported anew glow in stronger colours.
- `sculpt`: the material in an exported file has the name of the text, no longer always `skin`. Whoever looks for it by name asks for the new one.

### Added
- `sculpt`: `look` and `export` say with line and reason what a text asks for and the model does not have: marks that meet no surface, lie behind their board, on the other side of a mirrored part or wholly under another part; plates beside what they are laid over; parts and boxes thinner than their net; lines `age` that reach nothing; `reach`, `point`, `grip` and `hold` for joints that are not there. `sculpt.Made.lost` has these sentences.
- `sculpt`: the first line of `look` and `export` names the part with the most triangles; `fine=0.7` on its line takes fewer. `sculpt.Made.most` has it.
- `sculpt`: a part on a joint such as `shin` that reaches over the middle and would tear between both legs is told, with `bone=shin_l` and `bone=shin_r` for one side.

### Fixed
- `sculpt`: a corner of an inset or another rim could slide along the face beside it when the finished mesh was made light, and the mesh lay folded onto itself. Such a part is now made once more with rims that keep their place, and what is still folded is told with its place, its line and what helps.
- `sculpt`: `scale=` moves joints, stances and what they carry with the mesh. Before only the mesh grew or shrank.
- `sculpt`: all levels of a piece of clothing have the same joints; a far level that had lost a finger had fewer, and its numbers meant others.
- `sculpt`: a far level that is left out because it would save next to nothing is told. It was left out in silence.
- `sculpt`: stones that lie on the ground beside a thing are no longer called a fault.
- `sculpt`: `hold` says which of its keys is missing.
- `model`: in the pictures of a clip the floor stays where the model stands at rest. It was drawn under the lowest point of each moment, so that nobody ever jumped or sank.
