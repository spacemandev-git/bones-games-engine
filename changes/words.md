### Added
- `sculpt look --view 35:30 --fov 28 --beside ref.jpg`: the finished thing from the place and with the lens of a reference picture, both on one sheet. Several views with `;` between them, several texts and `.glb` files with commas: a row each, on one scale or with `--fit each` as large as each fits. `--size 960x540` for pictures that are not square, `--at` and `--clip "walk 0.4"` as before.
- `sculpt look --map 512`: a look in about half the time.
- `sculpt`: `mat visor #0e1418 clear=0.5` is glass: a material of its own in the file, it hides nothing and throws no baked shade on what is behind it; far levels have it closed and dark.
- `sculpt`: `mat accent #b03418 dye` keeps the colour out of the maps: parts of it have a material `accent` at every level, and the game sets `materials[i].albedo` where `material_name(i)` is `accent`.
- `sculpt`: `point muzzle at=(0,1.2,-0.8) to=(0,1.2,-2) bone=hand_r` puts an empty node with that name into the file, looking towards `to=`, on a joint or module; `pair` on both sides. `anim.Acting.at(own, model, "muzzle")` finds it while the figure moves; `sculpt look` shows it as a red thorn.
- `model.View` has `fov`, the lens in degrees, and `far`, how far off the camera stands; `model.Scene.near` tells from where a lens sees all of a model.
