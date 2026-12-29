### Added
- `sculpt look --view 35:30 --fov 28 --beside ref.jpg`: the finished thing from the place and with the lens of a reference picture, both on one sheet. Several views with `;` between them, several texts and `.glb` files with commas: a row each, on one scale or with `--fit each` as large as each fits. `--size 960x540` for pictures that are not square, `--at` and `--clip "walk 0.4"` as before.
- `sculpt look --map 512`: a look in about half the time.
- `model.View` has `fov`, the lens in degrees, and `far`, how far off the camera stands; `model.Scene.near` tells from where a lens sees all of a model.
