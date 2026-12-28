### Added
- `bones sculpt export` writes three levels of detail that share one set of maps, and the maps as JPEG at 42 decibels: a figure with maps of 2048 takes 5.7 MB instead of 10.1. `--exact` keeps PNG, for who paints on or packs for the card.
- `gltf.write(…, jpeg: 92)` and `gltf.write_lods(…, jpeg: 92)`; `gltf.read_lods` reads every level of a file; `gltf.notes_of` carries over what a file says of itself.
- `blocks.cook(…, thrift: 8.0)`: blocks of BC7 and ASTC that pack a quarter to a third smaller for the download.
- `gfx`: maps of 1024 and more are kept in blocks by themselves, in builds that can read models and on cards that have BC7 or ASTC: four of 2048 take 22 MB there instead of 87. The shader for it is made with the first such map, but only until the first picture of the game: a large map that comes later, in a game that had none before, stays plain rather than stop the game for half a second. A game that wants the same for its small maps calls `pack_textures` as before.
- `gfx`: a model with three maps of 2048 is taken in in 6 ms instead of 19: pictures that are there already are recognised six times faster.
- `sculpt`: several things in one text that share one set of maps, a line `module` for each: walls, windows, gates and corners that can be set beside each other in any order, without a joint to be seen. Example `library/sculpts/masonry.txt`.
- Scenes: `model file=set.glb part=wall` takes one thing out of a file that holds several, at the origin, and its placement rules measure that part. The file is read once and the parts share its pictures on the card. In code `gltf.part` and `gltf.parts`.

### Changed
- `model.atlas`, `model export --atlas`: patches are packed by their outline and no longer by the box round it. They fill 62 to 77 % of the texture instead of 19 to 60 %, so the same size shows up to three times as many texels: the scales of the library's dragon are sharp now. `atlas` needs `std.tasks.Tasks`. `model.pack` does the same for whoever cuts a surface himself.
- Browser builds: a game that takes mods is 24 kB smaller. What serves only normal maps of model files, and squeezed KTX2 maps in them, is there when a file of the game has such a map (parts `reliefs` and `squeezed` of `held`). A mod that brings one to a game without gets a line in the log: the relief leans only roughly as it was baked, and a squeezed map is left out.

### Fixed
- Scenes: the coarse levels of a model whose pictures lie beside it had none, and each level unpacked the same pictures again.
- `sculpt`: parts of a mesh lay folded flat onto themselves and showed as dark shards. A step that would turn a triangle over is refused now, and `sculpt look` tells when more than a thousandth of the surface is folded.
- `sculpt`: melted boxes that end in one plane had holes there, and long straight edges notches of several centimetres. Both are gone.
- `sculpt`: with very few triangles a far level was empty and the export failed. It makes the fewest that still look like the thing, and says so.
- `sculpt`: narrow grooves that run askew had stairs and dots in the relief, and the dark line and light rim along them broke up into dashes. Where the shape turns within a texel or two, the texel is now told as a whole: what is narrower fades, and a line stays one line. It costs 7 to 11 % more processor time.
- `assets texture MODEL OUT etc2`: bumps too small to see from afar become roughness on older phones too, whose normal maps cannot say it.
- `assets texture MODEL.glb` kept only the finest level of detail and lost the notes of a file (where a piece of armour is worn, its art style). It keeps both.
- `model export` said "CHANGED on the way" of a sound file when the reader gave a corner of a mirrored seam one vertex more than the export had. It compares what each corner shows now, not the numbers of vertices.
