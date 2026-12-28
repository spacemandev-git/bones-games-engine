### Changed
- `style art=low-poly` (now version 2) builds models with few faces instead of flattening them: round things get their sides from their share of the whole, no edge is softened that the recipe leaves sharp, each face has one shade, and all that is opaque is one material. A chair has 160 triangles instead of 304, a house 260 instead of 694, the models of the library about a quarter of what they had in this style. For the look before write `style art=low-poly@1`. Models without the style are the same to the byte.

### Added
- Styles for models: `coarse=1` builds with few faces, `coarse=2.5` and more the same recipe for far away. `bones model lods` and `export --lods` build the far levels of such a recipe anew, whole and coarser, instead of thinning them out; in code `Kit.farther`.
