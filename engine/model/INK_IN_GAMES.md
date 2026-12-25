# Ink and paper in a running game: a proposal

Nothing of this is built. `model.Ink` draws still pictures on the processor. This page says how `gfx` could give the same look in motion, in which files, and
what it would cost. It comes from reading `gfx`. **Costs marked "guess" were not measured**; the others stand in `engine/gfx/README.md`.

## What is there already

| Part of the look | In `gfx` today | What is missing |
| --- | --- | --- |
| Light in steps | `geo.Paint.Plain`, shader `fs_paint` in `paint.blood`: soft bands, brush marks, highlights | hard steps, a colour that stays that of the material |
| Contour | `inked` in `paint.blood`: the far side of the mesh, made larger by `Material.contour` pixels | ink of one's own colour, more than 3 mm of width, no tears at hard edges |
| Lines between parts | none; `Frame.truth` knows things, distance and normals for every pixel, in one more pass over the geometry | a number for each part of a model, and the pass that draws the lines |
| Hatching | none | a few lines in the shader |
| Paper | `post.soft_sun`, `Environment.contact` | nothing new; a thin gap needs the contact shadow, as a shadow map is too coarse for 2 mm |

## Step 1: light in steps (small)

- `engine/geo/geo.blood`: `Paint.Cel` beside `Plain` and `Hair`. The numbers of the look (steps, shade, hatch, ink) belong to the frame, not to each material:
  a new `gfx.Ink` in `Environment`, so that a style changes one place.
- `engine/gfx/paint.blood`: `fs_cel`. Light is `dot(n, sun)` times shadow, cut into steps; each border is softened over one pixel with `fwidth`, so it neither
  shimmers nor blurs. Shadow maps give soft values: cut them at one half.
- Lamps: add up their light first and cut the sum, else each lamp draws its own rings.
- Colour: exposure and tone curve change a palette. Either the game sets `post.auto_exposure = 0` and a neutral grade, or `fs_cel` multiplies by the inverse of
  the exposure. The first is honest and free.
- Hatching: strokes in screen space, moved with the middle of the object, so that they do not swim while it walks. Fade them out below 4 pixels of spacing.
- Cost: less than `fs_paint`, which it replaces for those materials (guess). It is one more pipeline for each kind of mesh, so make it only when a model asks
  for it, as for `paint`.

## Step 2: contour (small)

- `inked` stays. New: the colour of `gfx.Ink`; the limit of 3 mm becomes a setting, as board games want bold lines on small figures.
- A hull tears where a hard edge has two normals. `Batch.add_model` would average the normals of all vertices at one place. Vertices are 8 words with no
  room left, so this takes a second small vertex buffer, 4 bytes a vertex, only for meshes with a contour.
- Cost: the vertices of inked models once more, pixels only along the outline. That is so today.
- Limit: a hull lies outside and cannot spare a narrow gap. A gap closes when it is narrower than two lines. The picture renderer keeps a third of it open.

## Step 3: lines between parts (medium)

- Each part needs a number. `geo.Mesh.pieces` has the parts since this release. `Batch.add_model` writes a number for each vertex, 1 to 255, chosen so that parts
  that touch differ, into the same second buffer. The number of the thing is mixed in with it, so that two figures get a line between them too.
- New file `engine/gfx/ink.blood`: a pass that draws numbers and depth of inked models into an `R16Uint` target, and a pass over the screen. For each pixel it looks
  at 8 neighbours at the distance of the line. Is one of another number nearer to the eye, the pixel is ink: the line lies on the surface behind, as in `model.Ink`.
- Place: after the opaque pass and before the late one, so that smoke and glass lie over the lines. `Chain.before_late` in `post.blood` is where depth is copied
  already. `add_effect` is no place for it: an effect sees colour only.
- Smooth edges: numbers cannot be averaged. Either draw them with 4 samples and read each (4 times the reads), or with one sample and let `taa` smooth them.
  Begin with one sample and FXAA, and look at a slow pan before paying for more. Whether every browser takes `R16Uint` with 4 samples must be tried first.
- Browser limits: the frame's group holds 11 of 16 textures. The line pass needs its own small layout, not that group.

## Cost at 1920x1080

| Pass | M4 Max | plain M4 | From |
| --- | --- | --- | --- |
| steps instead of `fs_paint` | 0 or less | 0 or less | guess |
| hull contour | as today | as today | reading |
| numbers and depth of inked models | 0.1 to 0.3 ms | 0.4 to 1.2 ms | guess: one more pass over that geometry at one sample |
| lines over the screen, 9 reads a pixel | 0.1 to 0.2 ms | 0.4 to 0.8 ms | guess: like other full-screen passes |
| memory, one sample | 12 MB | 12 MB | 2 bytes for the number and 4 for depth, for 2.07 million pixels |

A plain M4 is taken as four times an M4 Max, as the README of `gfx` does. Off, it must cost nothing: no pass, no target, the same shaders, as for `taa` and labels.

## Order, and what must be shown

1. Steps and contour colour, with one demo: the board of the field report. They give most of the look for the least risk.
2. Lines between parts, once the first step has been seen in motion.
3. Paper needs no code: matt materials, `contact` near the gap of the layers, and `stack` in recipes. Write it as a short recipe in `docs/RECIPES.md`.

Tests: the same bits with ink off; a yellow shield before dark armour at 11 and 54 degrees, beside the picture of `model.Ink`; a thin spear in a slow pan without
dashes; natively and in a browser with `"gpuErrors":0`; GPU time from the timer slots on an M4, not the guesses above.

Open question for the owners of `gfx`: may a mesh have the second vertex buffer of steps 2 and 3? Without it, contours tear at hard edges and parts have no number.
