### Added
- `model export --light`: the model as a level of a game makes it, in a file about 40 % smaller. `gltf.write(m, true)` and `gltf.write_lods(m, true)` write such files from code.
- `kept`: results that took long, kept in one file under a key of all that they were made from.

### Faster
- Levels with model recipes (`model file=X.txt`) are ready sooner, in browsers and packed games: the build works out what takes longest (shade, blobs, cuts, hulls) and lays it beside the scene as SCENE.scene.baked, as far as that saves more time than its bytes take at 50 Mbit/s. The same scene gives the same file, however busy the machine that builds. Nothing to do, and the same picture; `BONES_BAKE=0` leaves the files out.
- `model`: the shade in corners and gaps of every recipe is worked out sooner, with the same bits as before: rays look at two boxes and four triangles at a time, and a corner that several triangles share is asked for once.
- A pattern such as wood or brick is drawn once for all models of a level, not once for each.
- `gltf.write` and `bones model export`: files are smaller with nothing lost. A picture that several materials share lies in the file once, and opaque colours have no alpha.
- `app.Quality`: a game that builds its world quickly is no longer judged by the pictures in which its shaders are still being made. It took a step to Medium there and another to High a second later, each with a hitch; now it goes up once.
- Browsers: a game that has built its world before its shaders are ready no longer drags the pictures of those frames along: once nothing is missing, the page catches up with them and takes its cover away sooner.
