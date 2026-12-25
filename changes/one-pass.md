### Added

- gfx: `Frame.seam`, `rejoins`, `rejoin` and `recalls`, for games that record their own passes: a frame that needs nothing of its finished scene can draw what is blended at the end of the opaque pass.
- rhi: `Caps.reads_scene` says that a shader or a group of the game reads the finished scene; `Cmd.back_to` takes back what was recorded since a place.

### Faster

- kit, stage: a picture in which nothing reads the finished scene (no glass, water, heat, marks on the ground or clouds in front of things) is drawn in one pass instead of two, and the copy of the scene for the second is not made. Sparks, dust and smoke no longer cost that pass. Nothing has to be called for it, and a game that reads the scene in a shader of its own keeps both passes.
