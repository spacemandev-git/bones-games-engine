### Added
- Printed surfaces in model recipes: `print=king.png face=front`, or one picture of a sheet, `print=cards.json#king face=top`, with `turn=`, `flip=` and `uv=`. They show in `bones model` pictures, in `.glb` files, with `--atlas` and in every level of detail; clear places show the material beneath. `bones model guide prints` tells which way is up on each side. In Blood: `model.read_files` and `model.build_text_with`.
- `bones model view --view above`: from the top like a map, with north (-Z) up.
- `bones model look` and `view` take `--transparent`: the model alone as an RGBA picture, without ground, backdrop and shadow, with clean edges on every ground. In Blood: `model.View { back: .Clear }` with `model.png_clear`, and `model.turntable_clear`.
