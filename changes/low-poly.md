### Changed
- `style art=low-poly` (now version 2) builds models with few faces instead of flattening them: round things get their sides from their share of the whole, no edge is softened that the recipe leaves sharp, each face has one shade, and all that is opaque is one material. A chair has 192 triangles instead of 304, a house 260 instead of 694, the models of the library about a quarter of what they had in this style. For the look before write `style art=low-poly@1`. Models without the style are the same to the byte.

### Added
- Styles for models: `coarse=1` builds with few faces, `coarse=2.5` and more the same recipe for far away. `bones model lods` and `export --lods` build the far levels of such a recipe anew, whole and coarser, instead of thinning them out; in code `Kit.farther`.
- The word `far` in a recipe: 0 near by, 1 and 2 for the far levels of a style with few faces, so that a recipe says itself what goes there: `if far<2`.
- Colour that shapes: `color=[brown,green]` runs from the foot of a part to its top (`(z,a,b,c)` along another axis), and `paint=(top,white)` gives the faces that look up another colour or material. Both on parts, blobs and `edit`; `paint=(odd,brown)` every other face round about, as the staves of a barrel; neither costs a material. `color=(0.8,0.2,0.1)` is red, green and blue.
- `bones model look` shows the model at 40 pixels, the size of play, with its black outline, in its last cell; a clip takes the place of the lower close-up. `--transparent` has the cells it had.
- `bones model check` and `look` name the parts that are a hair or gone at 40 pixels and how thick they should be, print the triangles of a low-poly model against what such a thing may have, and say when glass stands before a wall.
- `bones model guide lowpoly`: the rule of a low-poly set on one page, with its colours; page one has a low-poly example and a stool with thicker legs.
- Ten low-poly props in the library, in one hand: `lowpoly_` barrel, crate, chair, table, lantern, house, tree, pine, cart and fence, 96 to 554 triangles each and one draw (the lantern two), made to the measure of a person of 1.75 m; from far away barrel, crate, table, house, pine and fence have a third. `bones assets search "low poly barrel"`.
- `mirror x in=window` mirrors about the middle of a part.

### Fixed
- `use FILE` found no parts in a recipe whose parts all stand below `if` and `else`.
- A part in a mirror that stands on or in a part outside of it lands about the middle of the model, not of that part: `check` now says so, with the line to write.
- `color=[a,b]` in a recipe was taken in silence and did nothing. Now it is a run of colours, and where it cannot be one (a group, `style`, a tool that cuts) the line says so.
- A game in the browser whose recipes write `style art=…` had an error 404 in its console for the style of its own that it does not have, and `bones playtest --quick` failed for it.
