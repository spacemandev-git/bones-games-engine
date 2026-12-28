### Changed
- `bones character export` writes people and animals that face +Z, as glTF files and `bones model export` do; they faced -Z, so other programs saw their backs. Skeleton and clips turn along. If you turned such files by hand, or with `gltf.turn` after `gltf.read`, leave that out for files that you export anew. `cast.adopt`, `kit` and levels take old and new files alike. `Cast.export` and `Creature.export` in code still give models that face -Z: call `gltf.turn` before `gltf.write` when the file is for other programs.

### Fixed
- `hair crop` of low-poly people no longer looks like the ears of a cat from afar.
- Low-poly people: no skin shows through short hair, curls and braids at the back of the head, near or far.
- Low-poly women and children: no hard dark patch on the forehead beside the fringe.
- `bones model look FILE.glb` shows exported animals from the front, if they were exported with this version.
